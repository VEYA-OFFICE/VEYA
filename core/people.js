(function () {
  'use strict';

  var V = window.Veya;
  if (!V || !V.store) throw new Error('people.js requires core/veya-store.js first.');
  var Store = V.store;
  var Cache = Store.Ns('team');
  var CACHE_KEY = 'roster';
  var REFRESH_EVERY = 10 * 60 * 1000;

  function Lower(S) { return String(S || '').trim().toLowerCase(); }
  function Ws() { return Store.workspace.info(); }

  function Me() {
    var M = Store.sync.meta() || {};
    var Email = M.connected ? Lower(M.owner) : '';
    var Found = Email ? Team().filter(function (P) { return P.email === Email; })[0] : null;
    return { email: Email, name: (Found && Found.name) || (Email ? Email.split('@')[0] : '') };
  }
  function Role() {
    var W = Ws();
    if (!W) return 'admin';
    return W.role === 'admin' || W.role === 'manager' ? W.role : 'staff';
  }
  function CanManage() {
    var R = Role();
    return R === 'admin' || R === 'manager';
  }
  function Team() {
    var W = Ws();
    if (!W) return [];
    var C = Cache.get(CACHE_KEY, null);
    if (!C || C.company !== W.id || !Array.isArray(C.people)) return [];
    return C.people.slice();
  }
  function Remember(R) {
    var W = Ws();
    if (!W || !R) return;
    var Seen = {}, People = [];
    function Add(Email, Name, Role_) {
      Email = Lower(Email);
      if (!Email || Seen[Email]) return;
      Seen[Email] = 1;
      People.push({ email: Email, name: String(Name || '').trim(), role: Role_ });
    }
    if (R.admin) Add(R.admin.email, R.admin.name, 'admin');
    (R.members || []).forEach(function (M) { Add(M.email, M.name, M.role === 'manager' ? 'manager' : 'staff'); });
    Cache.set(CACHE_KEY, { company: W.id, at: Date.now(), people: People });
    Emit();
  }
  function Emit() {
    try { document.dispatchEvent(new CustomEvent('veya:people')); } catch (E) {}
  }

  var Busy = null;
  function Refresh(Force) {
    var W = Ws(), D = V.drive;
    if (!W || !W.files || !W.files.company || !D || !D.token || !D.token()) return Promise.resolve(false);
    var C = Cache.get(CACHE_KEY, null);
    if (!Force && C && C.company === W.id && Date.now() - (C.at || 0) < REFRESH_EVERY) return Promise.resolve(false);
    if (Busy) return Busy;
    Busy = D.request('GET', D.urls.api + 'files/' + encodeURIComponent(W.files.company) + '?alt=media').then(function (R) {
      return R.json();
    }).then(function (Doc) {
      Remember({ admin: Doc.admin, members: Doc.members });
      return true;
    }, function () {
      return false;
    }).then(function (Ok) {
      Busy = null;
      return Ok;
    });
    return Busy;
  }
  (function WhenDrive(Tries) {
    if (!Ws()) return;
    if (V.drive && V.drive.token) {
      Refresh();
      if (V.drive.OnChange) V.drive.OnChange(function () { Refresh(); });
      return;
    }
    if (Tries < 40) setTimeout(function () { WhenDrive(Tries + 1); }, 250);
  })(0);

  function MeValue() {
    var E = Me().email;
    return 'm:' + (E || 'me');
  }
  function Contacts() {
    return V.data ? V.data.contacts() : [];
  }
  function Choices() {
    var Out = [], MeV = MeValue();
    var People = Team();
    if (!People.length) {
      Out.push({ value: MeV, label: 'Me', group: 'Team' });
    } else {
      People.forEach(function (P) {
        var Val = 'm:' + P.email;
        Out.push({ value: Val, label: (P.name || P.email) + (Val === MeV ? ' (me)' : ''), group: 'Team' });
      });
    }
    Contacts().forEach(function (C) {
      Out.push({ value: 'c:' + C.id, label: (C.name || 'Unnamed') + (C.company ? ' · ' + C.company : ''), group: 'Contractors & contacts' });
    });
    return Out;
  }
  function Label(Value, Fallback) {
    Value = String(Value || '');
    if (!Value) return Fallback || '';
    if (Value === 'm:me') return 'Me';
    if (Value.indexOf('m:') === 0) {
      var Email = Value.slice(2);
      var P = Team().filter(function (X) { return X.email === Email; })[0];
      if (P) return P.name || P.email;
      return Fallback || Email;
    }
    if (Value.indexOf('c:') === 0) {
      var C = V.data ? V.data.contact(Value.slice(2)) : null;
      if (C) return C.name || C.company || 'Contact';
      return Fallback || 'Deleted contact';
    }
    return Fallback || Value;
  }
  function IsMe(Value) {
    Value = String(Value || '');
    if (!Value) return false;
    if (Value === 'm:me') return !Me().email || !Team().length;
    return Value === MeValue();
  }
  function NameIsMe(Text) {
    var T = Lower(Text);
    if (!T) return false;
    var M = Me();
    if (M.email && (T === M.email || T === M.email.split('@')[0])) return true;
    var Name = Lower(M.name);
    if (!Name) return false;
    return T === Name || T === Name.split(/\s+/)[0];
  }
  function OptionsHtml(Current, CurrentLabel, Placeholder) {
    var Esc = function (S) { return String(S == null ? '' : S).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
    var Html = '<option value="">' + Esc(Placeholder || 'Nobody yet') + '</option>';
    var Groups = {}, Order = [], Found = false;
    Choices().forEach(function (C) {
      if (!Groups[C.group]) { Groups[C.group] = []; Order.push(C.group); }
      Groups[C.group].push(C);
      if (C.value === Current) Found = true;
    });
    Order.forEach(function (G) {
      Html += '<optgroup label="' + Esc(G) + '">' + Groups[G].map(function (C) {
        return '<option value="' + Esc(C.value) + '"' + (C.value === Current ? ' selected' : '') + '>' + Esc(C.label) + '</option>';
      }).join('') + '</optgroup>';
    });
    if (Current && !Found) Html += '<option value="' + Esc(Current) + '" selected>' + Esc(Label(Current, CurrentLabel)) + '</option>';
    return Html;
  }
  function Stamp() {
    var M = Me();
    return { email: M.email || '', name: M.name || (M.email ? '' : 'Me') };
  }

  V.people = {
    me: Me,
    role: Role,
    canManage: CanManage,
    team: Team,
    remember: Remember,
    refresh: Refresh,
    MeValue: MeValue,
    choices: Choices,
    label: Label,
    IsMe: IsMe,
    NameIsMe: NameIsMe,
    OptionsHtml: OptionsHtml,
    stamp: Stamp
  };
})();
