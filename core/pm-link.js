(function () {
  'use strict';
  var V = window.Veya = window.Veya || {};
  var Src = (document.currentScript && document.currentScript.src) || '';
  var ROOT = Src.replace(/core\/pm-link\.js(\?.*)?$/, '');
  var FILES = ['util.js', 'data.js', 'store.js', 'model.js'];
  var Loading = null, Ready = false, Legacy = false;

  function Script(Url) {
    return new Promise(function (Ok, Bad) {
      var S = document.createElement('script');
      S.src = Url;
      S.onload = Ok;
      S.onerror = function () { Bad(new Error('Couldn’t load ' + Url)); };
      document.head.appendChild(S);
    });
  }
  function Scope() { return V.store.scope('pf_'); }
  function UnitSource() {
    var Up = V.store.Ns('unit-profiles');
    var Units = Up.get('units', []);
    var B = Up.get('buildings', []);
    return {
      units: Array.isArray(Units) ? Units : [],
      buildings: Array.isArray(B) ? B : B && Array.isArray(B.items) ? B.items : []
    };
  }
  function IsLegacy() {
    var Raw = Scope().GetText('state', ''), P = null;
    try { P = Raw ? JSON.parse(Raw) : null; } catch (E) { P = null; }
    return !!(P && window.PM.data.IsLegacy(P));
  }
  function Start() {
    Legacy = IsLegacy();
    if (Legacy) { Ready = false; return false; }
    window.PM.store.Init(Scope(), V.store.files);
    window.PM.model.SetUnitSource(UnitSource);
    window.PM.model.InvalidatePlaces();
    Ready = true;
    return true;
  }
  function Load() {
    if (Loading) return Loading;
    var Have = window.PM && window.PM.model && window.PM.store;
    Loading = (Have ? Promise.resolve() : FILES.reduce(function (P, F) {
      return P.then(function () { return Script(ROOT + 'tools/project-flow/js/' + F); });
    }, Promise.resolve())).then(Start).catch(function (E) {
      if (window.console) console.warn('Project Manager data unavailable', E);
      return false;
    });
    return Loading;
  }
  function Fresh() {
    if (!Ready && !(window.PM && window.PM.store)) return false;
    return Start();
  }
  function Summary() {
    if (!Ready) return null;
    var PM = window.PM, S = PM.store.get(), M = PM.model, U = PM.util, Today = U.today();
    var Overdue = S.tasks.filter(M.TaskOverdue).sort(function (A, B) { return A.due.localeCompare(B.due); });
    var OpenJobs = S.maintenance.filter(M.JobOpen);
    var Urgent = OpenJobs.filter(function (J) { return J.urgency === 'emergency' || J.urgency === 'high'; });
    var OpenClaims = S.claims.filter(M.ClaimOpen);
    var Soon = OpenClaims.filter(function (C) {
      var Ur = C.status === 'draft' && M.ClaimUrgency(C);
      return Ur && Ur.tier && Ur.tier !== 'past';
    });
    var Todays = M.CalendarItems(Today, Today, Object.assign({}, M.AllStaffLayers, M.AllGuestLayers));
    var Ins = Todays.filter(function (I) { return I.kind === 'checkin'; }).length;
    var Outs = Todays.filter(function (I) { return I.kind === 'checkout'; }).length;
    var Conflicts = M.conflicts(Today, U.addDays(Today, 30));
    return {
      overdue: { n: Overdue.length, sub: Overdue.length ? 'oldest ' + U.RelDay(Overdue[0].due) : 'all on time', tone: Overdue.length ? 'danger' : 'ok', view: 'tasks' },
      maintenance: { n: OpenJobs.length, sub: Urgent.length ? Urgent.length + ' urgent' : 'none urgent', tone: Urgent.length ? 'warn' : 'plain', view: 'maintenance' },
      claims: { n: OpenClaims.length, sub: Soon.length ? Soon.length + ' near deadline' : 'no deadlines close', tone: Soon.length ? 'warn' : 'plain', view: 'claims' },
      guests: { n: Ins + Outs, sub: Ins + ' in · ' + Outs + ' out', tone: 'plain', view: 'guestcal' },
      conflicts: { n: Conflicts.length, sub: 'next 30 days', tone: Conflicts.length ? 'danger' : 'ok', view: 'staffcal' }
    };
  }
  function Url(View, Coll, Id) {
    var H = View || '';
    if (Coll && Id) H += '/' + Coll + '/' + encodeURIComponent(Id);
    return ROOT + 'tools/project-flow/index.html' + (H ? '#' + H : '');
  }

  V.pm = {
    load: Load,
    ready: function () { return Ready; },
    needsOpen: function () { return Legacy; },
    fresh: Fresh,
    summary: Summary,
    url: Url
  };
})();
