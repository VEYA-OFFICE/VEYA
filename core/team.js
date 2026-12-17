(function () {
  'use strict';

  var D = window.Veya && window.Veya.drive;
  if (!D || window.Veya.team) return;
  var U = D.urls;

  var CONFIG = {
    pickerKey: 'AIzaSyDI6ZHeVOIcgT7J6r3Uur0Za4IVgvghHFc',
    appId: D.config.clientId.split('-')[0],
    pickerScript: 'https://apis.google.com/js/api.js'
  };
  var TIERS = ['company', 'operations', 'work'];
  var LABEL = { company: 'Company', operations: 'Operations', work: 'Work' };
  var JSON_TYPE = 'application/json';

  function Enc(V) { return encodeURIComponent(V); }
  function Json(R) { return R.json(); }
  function Lower(E) { return String(E || '').trim().toLowerCase(); }
  function Now() { return new Date().toISOString(); }

  function Create(Meta, Content) {
    var B = 'veya' + Math.random().toString(16).slice(2);
    var Body = '--' + B + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(Meta) +
      '\r\n--' + B + '\r\nContent-Type: application/json\r\n\r\n' + JSON.stringify(Content) + '\r\n--' + B + '--';
    return D.request('POST', U.upload + 'files?uploadType=multipart&fields=id', Body, 'multipart/related; boundary=' + B).then(Json);
  }
  function Read(Id) {
    return D.request('GET', U.api + 'files/' + Enc(Id) + '?alt=media').then(Json);
  }
  function Write(Id, Doc) {
    Doc.updatedAt = Now();
    return D.request('PATCH', U.upload + 'files/' + Enc(Id) + '?uploadType=media&fields=id', JSON.stringify(Doc), JSON_TYPE);
  }
  function Change(Id, Fn) {
    return Read(Id).then(function (Doc) {
      var Out = Fn(Doc) || Doc;
      return Write(Id, Out).then(function () { return Out; });
    });
  }
  function Details(Co) {
    return { id: Co.id, name: Co.name, email: Co.email || '', phone: Co.phone || '', address: Co.address || '', website: Co.website || '' };
  }

  function Find(Co) {
    var Q = "trashed=false and appProperties has { key='veyaCompany' and value=" + D.quote(Co.id) + ' }';
    return D.request('GET', U.api + 'files?spaces=drive&fields=files(id,mimeType,appProperties)&q=' + Enc(Q)).then(Json).then(function (L) {
      var Out = { folderId: '', files: {} };
      (L.files || []).forEach(function (F) {
        var P = F.appProperties || {};
        if (P.veyaRoot === 'company') Out.folderId = F.id;
        else if (TIERS.indexOf(P.veyaTier) !== -1) Out.files[P.veyaTier] = F.id;
      });
      return Out.folderId && TIERS.every(function (T) { return Out.files[T]; }) ? Out : null;
    });
  }
  function Build(Co, Admin) {
    return D.request('POST', U.api + 'files?fields=id', JSON.stringify({
      name: 'VEYA · ' + Co.name,
      mimeType: 'application/vnd.google-apps.folder',
      appProperties: { veyaRoot: 'company', veyaCompany: Co.id },
      writersCanShare: false
    }), JSON_TYPE).then(Json).then(function (Folder) {
      var Drv = { folderId: Folder.id, files: {} };
      var Docs = {
        company: { veya: 'company', company: Details(Co), admin: { email: Lower(Admin.email), name: Admin.name || '' }, members: [], drive: Drv },
        operations: { veya: 'operations', company: Co.id, properties: [], buildings: [] },
        work: { veya: 'work', company: Co.id, joined: {} }
      };
      return TIERS.reduce(function (P, T) {
        return P.then(function () {
          Docs[T].updatedAt = Now();
          return Create({
            name: 'VEYA ' + LABEL[T] + ' · ' + Co.name + '.json',
            mimeType: JSON_TYPE,
            parents: [Folder.id],
            appProperties: { veyaCompany: Co.id, veyaTier: T },
            writersCanShare: false
          }, Docs[T]).then(function (F) { Drv.files[T] = F.id; });
        });
      }, Promise.resolve()).then(function () {
        return Write(Drv.files.company, Docs.company).then(function () { return Drv; });
      });
    });
  }
  function Ensure(Co, Admin) {
    var Known = Co.drive && Co.drive.files && Co.drive.files.company;
    var Check = Known
      ? Read(Known).then(function () { return Co.drive; }, function (E) {
          if (E.code === 'missing') return null;
          throw E;
        })
      : Promise.resolve(null);
    return Check.then(function (Drv) { return Drv || Find(Co); }).then(function (Drv) { return Drv || Build(Co, Admin); });
  }

  function Share(Id, Email, Role, Note) {
    var Q = '?fields=id&sendNotificationEmail=' + (Note ? 'true&emailMessage=' + Enc(Note) : 'false');
    return D.request('POST', U.api + 'files/' + Enc(Id) + '/permissions' + Q, JSON.stringify({ type: 'user', role: Role, emailAddress: Email }), JSON_TYPE)
      .then(Json).then(function (P) { return P.id; });
  }
  function Unshare(Id, PermId) {
    if (!Id || !PermId) return Promise.resolve();
    return D.request('DELETE', U.api + 'files/' + Enc(Id) + '/permissions/' + Enc(PermId)).then(null, function (E) {
      if (E.code !== 'missing') throw E;
    });
  }

  function JoinLink(Drv) {
    return U.root + 'company.html?join=' + TIERS.map(function (T) { return Drv.files[T]; }).join('.');
  }
  function RoleName(R) { return R === 'manager' ? 'manager' : 'staff member'; }
  function Message(Co, Admin, Person, Link) {
    return (Admin.name || Admin.email) + ' invited you to join ' + Co.name + ' on VEYA as a ' + RoleName(Person.role) + '.\n\n' +
      'To join, open this link and sign in with Google as ' + Person.email + ':\n' + Link + '\n\n' +
      'VEYA will ask you to select the three ' + Co.name + ' files once. That lets VEYA open them for you.';
  }

  function Invite(Co, Admin, Person) {
    var Email = Lower(Person.email);
    var Role = Person.role === 'manager' ? 'manager' : 'staff';
    if (Email === Lower(Admin.email)) return Promise.reject({ code: 'self', message: 'That’s your own account. You’re already the admin.' });
    var Drv;
    return Ensure(Co, Admin).then(function (X) {
      Drv = X;
      return Read(Drv.files.company);
    }).then(function (Doc) {
      if ((Doc.members || []).some(function (M) { return Lower(M.email) === Email; })) {
        throw { code: 'exists', message: Email + ' is already on the team.' };
      }
      var Link = JoinLink(Drv);
      var Access = {};
      var Who = { email: Email, role: Role };
      return Share(Drv.folderId, Email, 'reader', Message(Co, Admin, Who, Link)).then(function (Id) {
        Access.folder = Id;
        return Role === 'manager' ? Share(Drv.files.operations, Email, 'writer') : '';
      }).then(function (Id) {
        if (Id) Access.operations = Id;
        return Share(Drv.files.work, Email, 'writer');
      }).then(function (Id) {
        Access.work = Id;
        return Change(Drv.files.company, function (C) {
          C.members = (C.members || []).concat({ email: Email, name: String(Person.name || '').trim(), role: Role, invitedAt: Now(), access: Access });
        });
      }).then(function () {
        return { drive: Drv, link: Link, message: Message(Co, Admin, Who, Link) };
      });
    });
  }

  function Remove(Co, Email) {
    var Drv = Co.drive;
    Email = Lower(Email);
    return Read(Drv.files.company).then(function (Doc) {
      var M = (Doc.members || []).filter(function (X) { return Lower(X.email) === Email; })[0];
      if (!M) return null;
      var A = M.access || {};
      return Unshare(Drv.folderId, A.folder).then(function () {
        return Unshare(Drv.files.operations, A.operations);
      }).then(function () {
        return Unshare(Drv.files.work, A.work);
      }).then(function () {
        return Change(Drv.files.company, function (C) {
          C.members = (C.members || []).filter(function (X) { return Lower(X.email) !== Email; });
        });
      }).then(function () {
        return Change(Drv.files.work, function (W) {
          if (W.joined) delete W.joined[Email];
        }).then(null, function () {});
      });
    });
  }

  function Roster(Drv) {
    return Promise.all([
      Read(Drv.files.company),
      Read(Drv.files.work).then(null, function () { return { joined: {} }; })
    ]).then(function (R) {
      var Doc = R[0], Joined = R[1].joined || {};
      return {
        company: Doc.company || {},
        admin: Doc.admin || {},
        members: (Doc.members || []).map(function (M) {
          var J = Joined[Lower(M.email)];
          return { email: M.email, name: (J && J.name) || M.name || '', role: M.role, invitedAt: M.invitedAt, joinedAt: J ? J.at : '' };
        })
      };
    });
  }

  function Publish(Co) {
    if (!Co.drive || !Co.drive.files) return Promise.resolve();
    return Change(Co.drive.files.company, function (C) { C.company = Details(Co); });
  }

  var PickerReady = null;
  function LoadPicker() {
    if (!CONFIG.pickerKey) return Promise.reject({ code: 'no-picker', message: 'Joining isn’t switched on yet: VEYA’s Google file picker key hasn’t been added.' });
    if (PickerReady) return PickerReady;
    PickerReady = new Promise(function (Resolve, Reject) {
      function Go() {
        window.gapi.load('picker', { callback: Resolve, onerror: function () { Reject({ code: 'offline' }); } });
      }
      if (window.gapi && window.gapi.load) return Go();
      var S = document.createElement('script');
      S.src = CONFIG.pickerScript;
      S.onload = Go;
      S.onerror = function () { PickerReady = null; Reject({ code: 'offline' }); };
      document.head.appendChild(S);
    });
    return PickerReady;
  }
  function Pick(Ids) {
    return LoadPicker().then(function () {
      var G = window.google.picker;
      var View = new G.DocsView(G.ViewId.DOCS).setMode(G.DocsViewMode.LIST).setMimeTypes(JSON_TYPE);
      if (Ids && Ids.length && typeof View.setFileIds === 'function') View.setFileIds(Ids.join(','));
      else View.setQuery('VEYA');
      return new Promise(function (Resolve) {
        new G.PickerBuilder()
          .setDeveloperKey(CONFIG.pickerKey)
          .setAppId(CONFIG.appId)
          .setOAuthToken(D.token())
          .setOrigin(location.protocol + '//' + location.host)
          .setTitle('Select all three VEYA files, then Select')
          .enableFeature(G.Feature.MULTISELECT_ENABLED)
          .addView(View)
          .setCallback(function (R) {
            if (R.action === G.Action.PICKED) Resolve((R.docs || []).map(function (X) { return X.id; }));
            if (R.action === G.Action.CANCEL) Resolve(null);
          })
          .build()
          .setVisible(true);
      });
    });
  }

  function Join(Ids, Me) {
    var Email = Lower(Me.email);
    return Promise.all(Ids.map(function (Id) {
      return D.request('GET', U.api + 'files/' + Enc(Id) + '?fields=id,appProperties').then(Json).then(null, function () { return null; });
    })).then(function (Found) {
      var By = {};
      Found.forEach(function (F) {
        var P = (F && F.appProperties) || {};
        if (!P.veyaCompany || TIERS.indexOf(P.veyaTier) === -1) return;
        (By[P.veyaCompany] = By[P.veyaCompany] || {})[P.veyaTier] = F.id;
      });
      var Id = Object.keys(By).filter(function (K) { return TIERS.every(function (T) { return By[K][T]; }); })[0];
      if (!Id) throw { code: 'pick-all', message: 'Select all three VEYA files (Company, Operations and Work) together, then press Select.' };
      var Files = By[Id];
      return Read(Files.company).then(function (Doc) {
        var M = (Doc.members || []).filter(function (X) { return Lower(X.email) === Email; })[0];
        var Name = (Doc.company && Doc.company.name) || 'this company';
        if (!M) throw { code: 'not-invited', message: Name + ' hasn’t invited ' + Email + '. Sign in with the Google account the invite was sent to, or ask the admin to invite this one.' };
        return Change(Files.work, function (W) {
          W.joined = W.joined || {};
          W.joined[Email] = { name: Me.name || '', at: Now() };
        }).then(function () {
          return {
            role: M.role,
            company: Details(Doc.company || {}),
            drive: { folderId: (Doc.drive && Doc.drive.folderId) || '', files: Files },
            joinedAt: Now()
          };
        });
      });
    });
  }

  function Explain(E, Email) {
    if (!E) return 'Something went wrong. Please try again.';
    if (E.code === 'auth') return 'Your Google Drive connection timed out. Reconnect Drive, then try again.';
    if (E.code === 'offline') return 'You seem to be offline. Check your connection and try again.';
    if (E.reason === 'invalidSharingRequest') return 'Google couldn’t share with ' + (Email || 'that address') + '. It has to be a Google account (Gmail or Google Workspace). Ask them which email they sign in to Google with.';
    if (E.code === 'missing' || E.status === 403) return 'Google Drive didn’t allow this. The company files may have been removed, or you no longer have access.';
    return E.message || 'Something went wrong. Please try again.';
  }

  window.Veya.team = {
    config: CONFIG,
    tiers: TIERS,
    ensure: Ensure,
    invite: Invite,
    remove: Remove,
    roster: Roster,
    publish: Publish,
    link: JoinLink,
    message: Message,
    pick: Pick,
    join: Join,
    explain: Explain
  };
})();
