(function () {
  'use strict';

  var Store = window.Veya && window.Veya.store;
  if (!Store || !Store.sync || (window.Veya.drive)) return;
  var S = Store.sync;
  var WS = Store.workspace;
  var CO = WS && WS.active() !== 'personal' ? WS.info() : null;

  var CONFIG = {
    clientId: '485691518772-vc3emoo1b5emhjsrupo9h9peq9f9ba6d.apps.googleusercontent.com',
    scope: 'https://www.googleapis.com/auth/drive.file',
    folderName: 'VEYA',
    authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
    revoke: 'https://oauth2.googleapis.com/revoke'
  };
  var OAUTH_KEY = 'veya:drive:oauth';
  var SILENT_KEY = 'veya:drive:silentAt';
  var BLOCK_KEY = 'veya:drive:blocked';
  var FRESH_KEY = 'veya:auth:fresh';
  var AUTO_KEY = 'veya:drive:auto';
  var AuthReturning = /[?&]state=/.test(location.search) && /[?&](code|error)=/.test(location.search);
  var CARRY_KEY = 'veya:drive:carry';
  var API = 'https://www.googleapis.com/drive/v3/';
  var UPLOAD = 'https://www.googleapis.com/upload/drive/v3/';
  var TOKEN_KEY = 'veya:drive:token';
  var MARKER = 'veya:kept-on-this-device';
  var DATA_URL = /^data:[\w.+-]+\/[\w.+-]+[^,]*;base64,/i;
  var SELF = document.currentScript && document.currentScript.src;
  var ROOT = SELF ? new URL('../', SELF).href : '';
  var REDIRECT = ROOT + 'account.html';

  var Status = 'idle';
  var LastError = null, Pulled = false, Running = null, Again = false, Timer = null, Notice = '';
  var Listeners = [];

  function Meta() {
    var M = S.meta();
    M.remote = M.remote || {};
    M.dirty = M.dirty || {};
    M.conflicts = M.conflicts || {};
    Object.keys(M.conflicts).forEach(function (K) {
      M.dirty[K] = M.dirty[K] || M.conflicts[K].at || Date.now();
    });
    M.conflicts = {};
    return M;
  }
  function State() {
    var M = Meta();
    return {
      connected: !!M.connected,
      owner: M.owner || '',
      folderId: CO ? CO.folderId : M.folderId || '',
      folderUrl: (CO ? CO.folderId : M.folderId) ? 'https://drive.google.com/drive/folders/' + encodeURIComponent(CO ? CO.folderId : M.folderId) : '',
      workspace: CO ? { id: CO.id, name: CO.name, role: CO.role } : { id: 'personal', name: 'Personal' },
      notice: Notice,
      lastSync: M.lastSync || 0,
      status: M.connected ? Status : 'off',
      pending: Object.keys(M.dirty).length,
      conflicts: Object.keys(M.conflicts),
      pulled: Pulled,
      blocked: !M.connected && Blocked(),
      full: Full || !!(LastError && LastError.reason === FULL),
      error: LastError
    };
  }
  function SetStatus(Next) {
    Status = Next;
    Emit();
  }
  function Emit() {
    Paint();
    var St = State();
    Listeners.forEach(function (Fn) {
      try { Fn(St); } catch (E) {}
    });
  }

  function Token() {
    try {
      var T = JSON.parse(sessionStorage.getItem(TOKEN_KEY) || 'null');
      return T && T.exp > Date.now() ? T.value : '';
    } catch (E) {
      return '';
    }
  }
  function SaveToken(R) {
    try {
      sessionStorage.setItem(TOKEN_KEY, JSON.stringify({
        value: R.access_token,
        exp: Date.now() + (Number(R.expires_in) || 3600) * 1000 - 60000
      }));
    } catch (E) {}
  }
  function DropToken() {
    try { sessionStorage.removeItem(TOKEN_KEY); } catch (E) {}
  }

  function Blocked() {
    try { return !!sessionStorage.getItem(BLOCK_KEY); } catch (E) { return false; }
  }
  function Block(On) {
    try {
      if (On) sessionStorage.setItem(BLOCK_KEY, String(Date.now()));
      else sessionStorage.removeItem(BLOCK_KEY);
    } catch (E) {}
  }

  function Authorize(Intent, Hint, ReturnTo, Silent, Only) {
    var Nonce = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)), function (X) {
      return ('0' + X.toString(16)).slice(-2);
    }).join('');
    try {
      sessionStorage.setItem(OAUTH_KEY, JSON.stringify({ state: Nonce, intent: Intent, silent: !!Silent, only: !!Only, hint: Hint || '', returnTo: ReturnTo || location.pathname + location.search, at: Date.now() }));
    } catch (E) {}
    var P = new URLSearchParams({
      client_id: CONFIG.clientId,
      redirect_uri: REDIRECT,
      response_type: 'token',
      scope: CONFIG.scope,
      include_granted_scopes: 'true',
      state: Nonce
    });
    var H = Hint || Meta().owner;
    if (H) P.set('login_hint', H);
    if (Silent) P.set('prompt', 'none');
    location.assign(CONFIG.authorize + '?' + P.toString());
    return new Promise(function () {});
  }

  function TakeRedirect() {
    var Hash = location.hash.replace(/^#/, '');
    if (!/(^|&)state=/.test(Hash) || !/(^|&)(access_token|error)=/.test(Hash)) return null;
    var P = new URLSearchParams(Hash);
    history.replaceState(null, '', location.pathname + location.search);
    var Saved = null;
    try {
      Saved = JSON.parse(sessionStorage.getItem(OAUTH_KEY) || 'null');
      sessionStorage.removeItem(OAUTH_KEY);
    } catch (E) {}
    if (!Saved || Saved.state !== P.get('state')) {
      return { intent: 'connect', error: { code: 'state', message: 'That Google response didn’t match this tab. Please try connecting again.' } };
    }
    var Out = { intent: Saved.intent, returnTo: Saved.returnTo, hint: Saved.hint || '' };
    if (P.get('error') && Saved.silent) {
      if (Saved.intent === 'connect') {
        if (Saved.only) Out.blocked = true;
        else Out.silentFail = true;
      }
      return Out;
    }
    if (P.get('error')) {
      Out.error = {
        code: P.get('error'),
        message: P.get('error') === 'access_denied' ? 'Google access was cancelled, so VEYA can’t save to Drive yet.' : 'Google said: ' + P.get('error') + '.'
      };
      return Out;
    }
    if ((' ' + (P.get('scope') || '') + ' ').indexOf(' ' + CONFIG.scope + ' ') === -1) {
      Out.error = { code: 'scope', message: 'VEYA needs the Google Drive box ticked on Google’s screen to save your work.' };
      return Out;
    }
    SaveToken({ access_token: P.get('access_token'), expires_in: P.get('expires_in') });
    return Out;
  }
  var Returned = TakeRedirect();

  function Api(Method, Url, Body, Type) {
    var T = Token();
    if (!T) return Promise.reject({ code: 'auth' });
    var Headers = { Authorization: 'Bearer ' + T };
    if (Type) Headers['Content-Type'] = Type;
    return fetch(Url, { method: Method, headers: Headers, body: Body }).then(function (R) {
      if (R.status === 401) {
        DropToken();
        throw { code: 'auth' };
      }
      if (R.status === 404) throw { code: 'missing', status: 404 };
      if (!R.ok) {
        return R.text().then(function (T) {
          var Reason = '', Said = '';
          try {
            var B = JSON.parse(T).error || {};
            Reason = (B.errors && B.errors[0] && B.errors[0].reason) || B.status || '';
            Said = B.message || '';
          } catch (E) {}
          throw { code: 'http', status: R.status, reason: Reason, said: Said, message: 'Google Drive answered with an error (' + R.status + ').' };
        });
      }
      return R;
    }, function () {
      throw { code: 'offline' };
    });
  }
  function Json(R) { return R.json(); }
  function Quote(V) { return "'" + String(V).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'"; }
  function FileName(K) { return String(K).replace(/^veya:/, '').replace(/[:/\\]+/g, '.') + '.json'; }

  function EnsureFolder() {
    var M = Meta();
    var Known = M.folderId
      ? Api('GET', API + 'files/' + encodeURIComponent(M.folderId) + '?fields=id,trashed').then(Json).then(function (F) {
          return F.trashed ? '' : F.id;
        }, function (E) {
          if (E.code === 'missing') return '';
          throw E;
        })
      : Promise.resolve('');
    return Known.then(function (Id) {
      if (Id) return Id;
      var Q = "mimeType='application/vnd.google-apps.folder' and trashed=false and appProperties has { key='veyaRoot' and value='personal' }";
      return Api('GET', API + 'files?spaces=drive&fields=files(id)&q=' + encodeURIComponent(Q)).then(Json).then(function (L) {
        if (L.files && L.files.length) return L.files[0].id;
        return Api('POST', API + 'files?fields=id', JSON.stringify({
          name: CONFIG.folderName,
          mimeType: 'application/vnd.google-apps.folder',
          appProperties: { veyaRoot: 'personal' }
        }), 'application/json').then(Json).then(function (F) { return F.id; });
      });
    });
  }
  function ListRemote(FolderId) {
    var Out = {};
    function Page(Next) {
      var Q = Quote(FolderId) + ' in parents and trashed=false';
      var Url = API + 'files?spaces=drive&pageSize=1000&fields=nextPageToken,files(id,version,modifiedTime,appProperties)&q=' + encodeURIComponent(Q) + (Next ? '&pageToken=' + encodeURIComponent(Next) : '');
      return Api('GET', Url).then(Json).then(function (L) {
        (L.files || []).forEach(function (F) {
          var K = F.appProperties && F.appProperties.veyaKey;
          if (K && !Out[K]) Out[K] = { id: F.id, version: String(F.version), time: Date.parse(F.modifiedTime) || 0, from: F.appProperties.veyaFrom || '' };
        });
        return L.nextPageToken ? Page(L.nextPageToken) : Out;
      });
    }
    return Page('');
  }
  function Download(Id) {
    return Api('GET', API + 'files/' + encodeURIComponent(Id) + '?alt=media').then(function (R) { return R.text(); });
  }
  function Upload(FolderId, K, Text, Existing) {
    var B = 'veya' + Math.random().toString(36).slice(2);
    var Info = Existing ? { appProperties: { veyaFrom: String(Existing.version) } }
      : { name: FileName(K), parents: [FolderId], mimeType: 'application/json', appProperties: { veyaKey: K } };
    var Body = '--' + B + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(Info) +
      '\r\n--' + B + '\r\nContent-Type: application/json\r\n\r\n' + Text + '\r\n--' + B + '--';
    if (Existing) return Api('PATCH', UPLOAD + 'files/' + encodeURIComponent(Existing.id) + '?uploadType=multipart&fields=id,version', Body, 'multipart/related; boundary=' + B).then(Json);
    return Api('POST', UPLOAD + 'files?uploadType=multipart&fields=id,version', Body, 'multipart/related; boundary=' + B).then(Json);
  }
  function Trash(Id) {
    return Api('PATCH', API + 'files/' + encodeURIComponent(Id) + '?fields=id', JSON.stringify({ trashed: true }), 'application/json');
  }

  var PIC_REF = /^data:image\/svg\+xml;veya=([\w-]+);base64,/;
  var PIC_ALL = /data:[\w.+-]+\/[\w.+-]+[^",\\]*;base64,[A-Za-z0-9+\/]*=*/g;
  var PLACEHOLDER = btoa('<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320"><rect width="480" height="320" fill="#e7ebf2"/><g fill="none" stroke="#8797b4" stroke-width="6" stroke-linejoin="round"><rect x="170" y="96" width="140" height="104" rx="10"/><path d="m182 190 40-44 30 30 20-20 26 30"/></g><circle cx="276" cy="126" r="10" fill="#8797b4"/><text x="240" y="248" text-anchor="middle" font-family="system-ui,sans-serif" font-size="20" fill="#56637d">Picture saved in Google Drive</text></svg>');
  function PicRef(Id) { return 'data:image/svg+xml;veya=' + Id + ';base64,' + PLACEHOLDER; }
  function IsRef(V) { return typeof V === 'string' && PIC_REF.test(V); }
  function RefId(V) { var M = PIC_REF.exec(V); return M ? M[1] : ''; }
  function IsPic(V) { return typeof V === 'string' && DATA_URL.test(V) && !IsRef(V); }
  var Hashes = new Map();
  function Hash(T) {
    var H = Hashes.get(T);
    if (H) return H;
    var A = 0x811c9dc5, B = 0x9747b28c;
    for (var I = 0; I < T.length; I++) {
      var C = T.charCodeAt(I);
      A = Math.imul(A ^ C, 16777619);
      B = Math.imul(B ^ C, 2246822519);
    }
    H = (A >>> 0).toString(16) + '-' + (B >>> 0).toString(16) + '-' + T.length.toString(36);
    if (Hashes.size > 400) Hashes.clear();
    Hashes.set(T, H);
    return H;
  }
  var PICS_KEY = 'veya:sync:pics' + (CO ? '@' + CO.id : '');
  var PicCache = null;
  function PicMap() {
    if (!PicCache) {
      try { PicCache = JSON.parse(window.localStorage.getItem(PICS_KEY) || '{}') || {}; } catch (E) { PicCache = {}; }
    }
    return PicCache;
  }
  function SetPic(H, Id) {
    PicMap()[H] = Id;
    try { window.localStorage.setItem(PICS_KEY, JSON.stringify(PicCache)); } catch (E) {}
  }
  function RefFor(V) {
    var Id = PicMap()[Hash(V)];
    return Id ? PicRef(Id) : '';
  }
  var PicData = {};
  var UNREADABLE_KEY = 'veya:drive:unreadable';
  var Unreadable = {};
  try { Unreadable = JSON.parse(sessionStorage.getItem(UNREADABLE_KEY) || '{}') || {}; } catch (E) {}
  function MarkUnreadable(Id) {
    Unreadable[Id] = 1;
    try { sessionStorage.setItem(UNREADABLE_KEY, JSON.stringify(Unreadable)); } catch (E) {}
  }
  var WantPics = {};

  function Clean(V) {
    if (typeof V === 'string') {
      if (IsRef(V)) return V;
      return DATA_URL.test(V) ? RefFor(V) || MARKER : V;
    }
    if (Array.isArray(V)) return V.map(Clean);
    if (V && typeof V === 'object') {
      var O = {};
      for (var K in V) if (Object.prototype.hasOwnProperty.call(V, K)) O[K] = Clean(V[K]);
      return O;
    }
    return V;
  }
  var BRAND_KEY = 'veya:app:settings';
  var LOGO_MAX = 400000;
  function InlineLogo(V) { return IsPic(V) && V.length <= LOGO_MAX; }
  function Strip(Raw, K) {
    if (Raw == null) return null;
    try {
      var O = JSON.parse(Raw);
      if (K === BRAND_KEY && O && typeof O === 'object' && !Array.isArray(O) && InlineLogo(O.logo)) {
        var Logo = O.logo;
        O = Clean(O);
        O.logo = Logo;
        return JSON.stringify(O);
      }
      return JSON.stringify(Clean(O));
    } catch (E) {
      return Clean(Raw);
    }
  }
  function LogoInline() {
    if (CO && CO.role !== 'admin') return;
    var L = S.read(BRAND_KEY);
    if (!L || L.indexOf('"logo":"data:') === -1) return;
    var Logo;
    try { Logo = JSON.parse(L).logo; } catch (E) { return; }
    if (!InlineLogo(Logo)) return;
    var Base = GetBase(BRAND_KEY);
    if (Base == null || Base.indexOf(Logo) !== -1) return;
    var M = Meta();
    if (M.dirty[BRAND_KEY]) return;
    M.dirty[BRAND_KEY] = 1;
    S.SetMeta(M);
  }
  function PicsIn(Raw) {
    var Have = {};
    String(Raw || '').replace(PIC_ALL, function (M) {
      if (!IsRef(M)) {
        var Id = PicMap()[Hash(M)];
        if (Id) Have[Id] = M;
      }
      return M;
    });
    return Have;
  }
  var DROP = {};
  function Fill(R, L, Have) {
    if (R === MARKER) return IsPic(L) ? L : DROP;
    if (IsRef(R)) {
      var Id = RefId(R), Got = Have[Id] || PicData[Id];
      if (Got) return Got;
      if (!Unreadable[Id]) WantPics[Id] = 1;
      return R;
    }
    if (Array.isArray(R)) {
      var A = [];
      R.forEach(function (X, I) {
        var V = Fill(X, Array.isArray(L) ? L[I] : undefined, Have);
        if (V !== DROP) A.push(V);
      });
      return A;
    }
    if (R && typeof R === 'object') {
      var O = {};
      for (var K in R) {
        if (!Object.prototype.hasOwnProperty.call(R, K)) continue;
        var V = Fill(R[K], L && typeof L === 'object' ? L[K] : undefined, Have);
        O[K] = V === DROP ? '' : V;
      }
      return O;
    }
    return R;
  }
  function Restore(Remote, LocalRaw) {
    var R, L = null, Have = PicsIn(LocalRaw);
    try {
      R = JSON.parse(Remote);
    } catch (E) {
      var One = Fill(Remote, LocalRaw, Have);
      return One === DROP ? '' : One;
    }
    try { L = JSON.parse(LocalRaw); } catch (E) {}
    var Out = Fill(R, L, Have);
    return Out === DROP ? '' : JSON.stringify(Out);
  }

  var FILES_KEY = 'veya:files:index';
  var FILE_REF = /veya-file:\/\/([A-Za-z0-9]+)/g;
  var Writer = Store.scope('');
  var FOLDER_MIME = 'application/vnd.google-apps.folder';
  var FULL = 'storageQuotaExceeded';
  var Full = false;
  function FilesIndex() {
    try {
      var O = JSON.parse(S.read(FILES_KEY) || '{}');
      return O && typeof O === 'object' && !Array.isArray(O) ? O : {};
    } catch (E) {
      return {};
    }
  }
  function SetFilesIndex(O) { Writer.SetText(FILES_KEY, JSON.stringify(O)); }
  function Lower(E) { return String(E || '').trim().toLowerCase(); }
  function Referenced() {
    var Out = {};
    S.keys().forEach(function (K) {
      if (K === FILES_KEY) return;
      String(S.read(K) || '').replace(FILE_REF, function (M, Id) { Out[Id] = 1; return M; });
    });
    return Out;
  }
  var FolderChecked = '';
  function FilesFolder() {
    var M = Meta();
    if (FolderChecked && FolderChecked === M.filesFolder) return Promise.resolve(FolderChecked);
    var Known = M.filesFolder
      ? Api('GET', API + 'files/' + encodeURIComponent(M.filesFolder) + '?fields=id,trashed').then(Json).then(function (F) {
          return F.trashed ? '' : F.id;
        }, function (E) {
          if (E.code === 'missing') return '';
          throw E;
        })
      : Promise.resolve('');
    var Tag = CO ? CO.id : 'personal';
    return Known.then(function (Id) {
      if (Id) return Id;
      var Q = "mimeType='" + FOLDER_MIME + "' and trashed=false and 'me' in owners and appProperties has { key='veyaFiles' and value=" + Quote(Tag) + ' }';
      return Api('GET', API + 'files?spaces=drive&fields=files(id)&q=' + encodeURIComponent(Q)).then(Json).then(function (L) {
        if (L.files && L.files.length) return L.files[0].id;
        return (CO ? Promise.resolve('') : EnsureFolder()).then(function (Parent) {
          var Info = { name: CO ? 'VEYA · ' + CO.name + ' · files' : 'Files', mimeType: FOLDER_MIME, appProperties: { veyaFiles: Tag } };
          if (Parent) Info.parents = [Parent];
          return Api('POST', API + 'files?fields=id', JSON.stringify(Info), 'application/json').then(Json).then(function (F) { return F.id; });
        });
      });
    }).then(function (Id) {
      var N = Meta();
      if (N.filesFolder !== Id) {
        N.filesFolder = Id;
        N.filesSharedAt = 0;
        S.SetMeta(N);
      }
      FolderChecked = Id;
      return Id;
    });
  }
  function ShareFiles(FolderId) {
    if (!CO || !CO.files || !CO.files.company) return Promise.resolve();
    if (Date.now() - (Meta().filesSharedAt || 0) < 10 * 60000) return Promise.resolve();
    return ReadDoc(CO.files.company).then(function (Doc) {
      var Me = Lower(Meta().owner), Want = {};
      if (Doc.admin && Doc.admin.email) Want[Lower(Doc.admin.email)] = 1;
      (Doc.members || []).forEach(function (X) { if (X && X.email) Want[Lower(X.email)] = 1; });
      delete Want[Me];
      return Api('GET', API + 'files/' + encodeURIComponent(FolderId) + '/permissions?fields=permissions(id,type,role,emailAddress)').then(Json).then(function (P) {
        var Have = {};
        (P.permissions || []).forEach(function (X) {
          if (X.type === 'user' && X.role !== 'owner' && X.emailAddress) Have[Lower(X.emailAddress)] = X.id;
        });
        var Chain = Promise.resolve();
        Object.keys(Want).forEach(function (E) {
          if (Have[E]) return;
          Chain = Chain.then(function () {
            return Api('POST', API + 'files/' + encodeURIComponent(FolderId) + '/permissions?sendNotificationEmail=false&fields=id', JSON.stringify({ type: 'user', role: 'reader', emailAddress: E }), 'application/json').then(null, Quietly);
          });
        });
        Object.keys(Have).forEach(function (E) {
          if (Want[E]) return;
          Chain = Chain.then(function () {
            return Api('DELETE', API + 'files/' + encodeURIComponent(FolderId) + '/permissions/' + encodeURIComponent(Have[E])).then(null, Quietly);
          });
        });
        return Chain;
      });
    }).then(function () {
      var N = Meta();
      N.filesSharedAt = Date.now();
      S.SetMeta(N);
    });
  }
  function Multipart(Info, Body, Type) {
    var B = 'veya' + Math.random().toString(36).slice(2);
    var All = new window.Blob(['--' + B + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(Info) + '\r\n--' + B + '\r\nContent-Type: ' + Type + '\r\n\r\n', Body, '\r\n--' + B + '--']);
    return Api('POST', UPLOAD + 'files?uploadType=multipart&fields=id', All, 'multipart/related; boundary=' + B).then(Json);
  }
  function UploadBlob(FolderId, Body, Name, Props) {
    var Type = Body.type || 'application/octet-stream';
    var Info = { name: Name || 'file', parents: [FolderId], appProperties: Props || {} };
    if (Body.size <= 5 * 1024 * 1024) return Multipart(Info, Body, Type);
    return Api('POST', UPLOAD + 'files?uploadType=resumable', JSON.stringify(Info), 'application/json; charset=UTF-8').then(function (R) {
      var Loc = R.headers.get('Location');
      if (!Loc) return Multipart(Info, Body, Type);
      return Api('PUT', Loc, Body, Type).then(Json);
    });
  }
  function DataUrlToBlob(V) {
    var Comma = V.indexOf(','), Head = V.slice(5, Comma), Type = Head.split(';')[0] || 'application/octet-stream';
    var Bin = atob(V.slice(Comma + 1)), Bytes = new Uint8Array(Bin.length);
    for (var I = 0; I < Bin.length; I++) Bytes[I] = Bin.charCodeAt(I);
    return new window.Blob([Bytes], { type: Type });
  }
  function BlobToDataUrl(B) {
    return new Promise(function (Resolve, Reject) {
      var R = new FileReader();
      R.onload = function () { Resolve(String(R.result || '')); };
      R.onerror = function () { Reject({ code: 'read' }); };
      R.readAsDataURL(B);
    });
  }
  var EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/svg+xml': '.svg', 'application/pdf': '.pdf' };
  function Quietly(E) {
    if (E && (E.code === 'offline' || E.code === 'auth')) throw E;
    if (E && E.reason === FULL) Full = true;
    try { console.warn('[VEYA] Drive files:', E && (E.reason || E.code || E.status), E && E.said || ''); } catch (X) {}
  }
  var ScannedAll = false;
  function PicsUp(GetFolder) {
    var M = Meta();
    var Keys = ScannedAll ? Object.keys(M.dirty) : S.keys();
    var Todo = [], Seen_ = {}, InKey = {};
    Keys.forEach(function (K) {
      if (!S.syncable(K) || K === FILES_KEY || K === BRAND_KEY || (CO && RefusedTier[TierOf(K)])) return;
      String(S.read(K) || '').replace(PIC_ALL, function (V) {
        if (IsRef(V)) return V;
        var H = Hash(V);
        if (!PicMap()[H]) {
          if (!Seen_[H]) { Seen_[H] = 1; Todo.push({ h: H, v: V }); }
          (InKey[H] = InKey[H] || {})[K] = 1;
        }
        return V;
      });
    });
    var Done = 0;
    if (!Todo.length) {
      ScannedAll = true;
      return Promise.resolve(0);
    }
    return GetFolder().then(function (FolderId) {
      return Todo.slice(0, 25).reduce(function (P, X) {
      return P.then(function () {
        if (Full) return;
        var Body = DataUrlToBlob(X.v);
        var Q = "trashed=false and 'me' in owners and appProperties has { key='veyaPic' and value=" + Quote(X.h) + ' }';
        return Api('GET', API + 'files?spaces=drive&fields=files(id)&q=' + encodeURIComponent(Q)).then(Json).then(function (L) {
          if (L.files && L.files.length) return L.files[0];
          return UploadBlob(FolderId, Body, 'picture-' + X.h.split('-')[0] + (EXT[Body.type] || ''), { veyaPic: X.h });
        }).then(function (F) {
          SetPic(X.h, F.id);
          Full = false;
          Done++;
          var N = Meta();
          Object.keys(InKey[X.h]).forEach(function (K) { N.dirty[K] = N.dirty[K] || 1; });
          S.SetMeta(N);
        }, Quietly);
      });
      }, Promise.resolve());
    }).then(function () {
      if (Todo.length > 25) Again = true;
      else ScannedAll = true;
      return Done;
    });
  }
  function FilesUp(GetFolder) {
    var F = Store.files;
    if (!F || !F.available || !F.available()) return Promise.resolve();
    var Refs = Referenced(), Idx = FilesIndex();
    return F.list().then(function (Local) {
      var Todo = (Local || []).filter(function (X) { return Refs[X.id] && !(Idx[X.id] && Idx[X.id].d); });
      if (!Todo.length) return;
      return GetFolder().then(function (FolderId) {
        return Todo.slice(0, 20).reduce(function (P, X) {
        return P.then(function () {
          if (Full) return;
          return F.get(X.path).then(function (Body) {
            if (!Body) return;
            return UploadBlob(FolderId, Body, X.name || X.id, { veyaFile: X.id }).then(function (R) {
              var I = FilesIndex();
              I[X.id] = { d: R.id, n: X.name || '', t: X.type || Body.type || '', b: X.bytes || Body.size || 0, tool: X.tool || '', r: X.recordId || '', by: Meta().owner || '', at: Date.now() };
              SetFilesIndex(I);
              Full = false;
            });
          }).then(null, Quietly);
        });
        }, Promise.resolve());
      }).then(function () {
        if (Todo.length > 20) Again = true;
      });
    });
  }
  var ScannedRefs = false;
  function PicsDown() {
    if (!ScannedRefs) {
      ScannedRefs = true;
      S.keys().forEach(function (K) {
        var Raw = S.read(K);
        if (!Raw || Raw.indexOf(';veya=') === -1) return;
        Raw.replace(/data:image\/svg\+xml;veya=([\w-]+);base64,/g, function (M, Id) {
          if (!Unreadable[Id]) WantPics[Id] = 1;
          return M;
        });
      });
    }
    var Ids = Object.keys(WantPics).filter(function (Id) { return !Unreadable[Id] && !PicData[Id]; }).slice(0, 12);
    var Got = 0;
    return Ids.reduce(function (P, Id) {
      return P.then(function () {
        return Api('GET', API + 'files/' + encodeURIComponent(Id) + '?alt=media').then(function (R) { return R.blob(); }).then(BlobToDataUrl).then(function (V) {
          if (!DATA_URL.test(V)) return;
          PicData[Id] = V;
          SetPic(Hash(V), Id);
          delete WantPics[Id];
          var Ref = PicRef(Id);
          S.keys().forEach(function (K) {
            var Raw = S.read(K);
            if (!Raw || Raw.indexOf(Ref) === -1) return;
            if (S.WriteSilent(K, Raw.split(Ref).join(V)) !== false) Got++;
          });
        }, function (E) {
          if (E && (E.code === 'offline' || E.code === 'auth')) throw E;
          if (E && (E.code === 'missing' || E.status === 403)) {
            MarkUnreadable(Id);
            delete WantPics[Id];
          }
        });
      });
    }, Promise.resolve()).then(function () {
      if (Got) {
        Pulled = true;
        Emit();
      }
    });
  }
  function FilesClean() {
    var Idx = FilesIndex(), Refs = Referenced(), Me = Lower(Meta().owner), Gone = [];
    Object.keys(Idx).forEach(function (Id) {
      var E = Idx[Id] || {};
      if (!Refs[Id] && E.d && Lower(E.by) === Me && Date.now() - (E.at || 0) > 10 * 60000) Gone.push(Id);
    });
    if (!Gone.length) return Promise.resolve();
    return Gone.reduce(function (P, Id) {
      return P.then(function () {
        return Trash(Idx[Id].d).then(null, function (E) {
          if (E && E.code !== 'missing') throw E;
        }).then(function () {
          var I = FilesIndex();
          delete I[Id];
          SetFilesIndex(I);
        }, Quietly);
      });
    }, Promise.resolve());
  }
  function MediaUp() {
    Full = false;
    var Folder = null;
    function GetFolder() { return Folder || (Folder = FilesFolder()); }
    var Share = CO && Meta().filesFolder ? GetFolder().then(ShareFiles).then(null, Quietly) : Promise.resolve();
    return Share.then(function () {
      return FilesUp(GetFolder);
    }).then(function () {
      return PicsUp(GetFolder);
    }).then(function () {
      if (CO && Folder && !Meta().filesSharedAt) return GetFolder().then(ShareFiles).then(null, Quietly);
    }).then(null, Quietly);
  }
  function MediaAfter() {
    return PicsDown().then(FilesClean).then(null, Quietly);
  }
  var PdfFolderId = '';
  function PdfFolder() {
    if (PdfFolderId) return Promise.resolve(PdfFolderId);
    var Tag = CO ? CO.id : 'personal';
    return FilesFolder().then(function (Parent) {
      var Q = "mimeType='" + FOLDER_MIME + "' and trashed=false and " + Quote(Parent) + " in parents and appProperties has { key='veyaPdfs' and value=" + Quote(Tag) + ' }';
      return Api('GET', API + 'files?spaces=drive&fields=files(id)&q=' + encodeURIComponent(Q)).then(Json).then(function (L) {
        if (L.files && L.files.length) return L.files[0].id;
        return Api('POST', API + 'files?fields=id', JSON.stringify({ name: 'PDFs', mimeType: FOLDER_MIME, parents: [Parent], appProperties: { veyaPdfs: Tag } }), 'application/json').then(Json).then(function (F) { return F.id; });
      });
    }).then(function (Id) {
      PdfFolderId = Id;
      if (CO && !Meta().filesSharedAt) FilesFolder().then(ShareFiles).then(null, Quietly);
      return Id;
    });
  }
  function SavePdf(Body, Name) {
    if (!Meta().connected || !Token()) return Promise.reject({ code: 'nodrive' });
    var Key = String(Name || 'Document.pdf');
    return PdfFolder().then(function (FolderId) {
      var Q = Quote(FolderId) + " in parents and trashed=false and appProperties has { key='veyaPdf' and value=" + Quote(Key.slice(0, 100)) + ' }';
      return Api('GET', API + 'files?spaces=drive&fields=files(id)&q=' + encodeURIComponent(Q)).then(Json).then(function (L) {
        var Old = L.files && L.files[0];
        if (Old) return Api('PATCH', UPLOAD + 'files/' + encodeURIComponent(Old.id) + '?uploadType=media&fields=id,webViewLink', Body, 'application/pdf').then(Json);
        return UploadBlob(FolderId, Body, Key, { veyaPdf: Key.slice(0, 100) });
      });
    }).then(function (F) {
      if (F.webViewLink) return { id: F.id, link: F.webViewLink };
      return Api('GET', API + 'files/' + encodeURIComponent(F.id) + '?fields=id,webViewLink').then(Json).then(function (G) {
        return { id: G.id, link: G.webViewLink || 'https://drive.google.com/file/d/' + G.id + '/view' };
      }, function () {
        return { id: F.id, link: 'https://drive.google.com/file/d/' + F.id + '/view' };
      });
    });
  }
  function FetchFile(Id) {
    var E = FilesIndex()[Id];
    if (!E || !E.d || !Meta().connected || !Token() || Unreadable[E.d]) return Promise.resolve(null);
    return Api('GET', API + 'files/' + encodeURIComponent(E.d) + '?alt=media').then(function (R) { return R.blob(); }).then(function (B) {
      return { blob: B.type ? B : new window.Blob([B], { type: E.t || 'application/octet-stream' }), name: E.n, tool: E.tool, recordId: E.r };
    }, function (Er) {
      if (Er && (Er.code === 'missing' || Er.status === 403)) MarkUnreadable(E.d);
      return null;
    });
  }
  function FileInfo(Id) {
    var E = FilesIndex()[Id];
    if (!E || !E.d) return null;
    return {
      name: E.n, type: E.t, bytes: E.b, tool: E.tool, recordId: E.r, by: E.by,
      view: 'https://drive.google.com/file/d/' + encodeURIComponent(E.d) + '/view',
      thumb: 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(E.d) + '&sz=w1600'
    };
  }
  if (Store.files && Store.files.SetRemote) Store.files.SetRemote({ fetch: FetchFile, info: FileInfo });

  function Usage() {
    return Api('GET', API + 'about?fields=storageQuota').then(Json).then(function (A) {
      var Q = A.storageQuota || {};
      return { limit: Number(Q.limit) || 0, usage: Number(Q.usage) || 0, drive: Number(Q.usageInDrive) || 0, trash: Number(Q.usageInDriveTrash) || 0 };
    });
  }
  function Norm(T) {
    if (T == null) return null;
    try { return JSON.stringify(JSON.parse(T)); } catch (E) { return T; }
  }

  function Same(A, B) { return JSON.stringify(A) === JSON.stringify(B); }
  function IsObj(V) { return !!V && typeof V === 'object' && !Array.isArray(V); }
  function IdOf(X) {
    if (!X || typeof X !== 'object' || Array.isArray(X)) return null;
    return X.id != null ? 'i:' + X.id : X.key != null ? 'k:' + X.key : null;
  }
  function Merge3(B, M, T, MineWins) {
    if (Same(M, T)) return M;
    if (B !== undefined && Same(M, B)) return T;
    if (B !== undefined && Same(T, B)) return M;
    if (IsObj(M) && IsObj(T)) {
      var Bo = IsObj(B) ? B : {}, Out = {}, Keys = {};
      [Bo, M, T].forEach(function (O) { Object.keys(O).forEach(function (K) { Keys[K] = 1; }); });
      Object.keys(Keys).forEach(function (K) {
        var InB = Object.prototype.hasOwnProperty.call(Bo, K), InM = Object.prototype.hasOwnProperty.call(M, K), InT = Object.prototype.hasOwnProperty.call(T, K);
        if (!InM && !InT) return;
        if (!InM) { if (!(InB && Same(T[K], Bo[K]))) Out[K] = T[K]; return; }
        if (!InT) { if (!(InB && Same(M[K], Bo[K]))) Out[K] = M[K]; return; }
        Out[K] = Merge3(InB ? Bo[K] : undefined, M[K], T[K], MineWins);
      });
      return Out;
    }
    if (Array.isArray(M) && Array.isArray(T) && M.concat(T).every(IdOf)) {
      var Bi = {}, Mi = {}, Ti = {}, Order = [];
      (Array.isArray(B) ? B : []).forEach(function (X) { if (IdOf(X)) Bi[IdOf(X)] = X; });
      M.forEach(function (X) { Mi[IdOf(X)] = X; if (Order.indexOf(IdOf(X)) === -1) Order.push(IdOf(X)); });
      T.forEach(function (X) { Ti[IdOf(X)] = X; if (Order.indexOf(IdOf(X)) === -1) Order.push(IdOf(X)); });
      var Arr = [];
      Order.forEach(function (Id) {
        var Bx = Bi[Id], Mx = Mi[Id], Tx = Ti[Id];
        if (Mx === undefined) { if (!(Bx !== undefined && Same(Tx, Bx))) Arr.push(Tx); return; }
        if (Tx === undefined) { if (!(Bx !== undefined && Same(Mx, Bx))) Arr.push(Mx); return; }
        Arr.push(Merge3(Bx, Mx, Tx, MineWins));
      });
      return Arr;
    }
    return MineWins ? M : T;
  }
  function MergeText(Bt, Mt, Tt, MineWins) {
    if (Norm(Mt) === Norm(Tt)) return Mt;
    if (Bt != null && Norm(Mt) === Norm(Bt)) return Tt;
    if (Bt != null && Norm(Tt) === Norm(Bt)) return Mt;
    if (Mt == null) return Tt;
    if (Tt == null) return Mt;
    var B, M, T;
    try { M = JSON.parse(Mt); T = JSON.parse(Tt); } catch (E) { return MineWins ? Mt : Tt; }
    try { B = Bt == null ? undefined : JSON.parse(Bt); } catch (E) { B = undefined; }
    return JSON.stringify(Merge3(B, M, T, MineWins));
  }

  var BASE_PREFIX = 'veya:sync:base:' + (CO ? CO.id : 'personal') + ':';
  function GetBase(K) {
    try { return window.localStorage.getItem(BASE_PREFIX + K); } catch (E) { return null; }
  }
  function SetBase(K, Text) {
    try {
      if (Text == null) window.localStorage.removeItem(BASE_PREFIX + K);
      else window.localStorage.setItem(BASE_PREFIX + K, Text);
    } catch (E) {}
  }
  var HIST_PREFIX = 'veya:sync:hist:' + (CO ? CO.id : 'personal') + ':';
  function GetHist(K) {
    try { return JSON.parse(window.localStorage.getItem(HIST_PREFIX + K)) || []; } catch (E) { return []; }
  }
  function AddHist(K, Version, Text) {
    if (!Version || Text == null || Text.length > 400000) return;
    var H = GetHist(K).filter(function (X) { return X.v !== Version; });
    H.push({ v: Version, t: Text });
    while (H.length > 3) H.shift();
    try { window.localStorage.setItem(HIST_PREFIX + K, JSON.stringify(H)); } catch (E) {
      try { window.localStorage.removeItem(HIST_PREFIX + K); } catch (E2) {}
    }
  }
  function HistText(K, Version) {
    var H = GetHist(K);
    for (var I = H.length - 1; I >= 0; I--) if (H[I].v === Version) return H[I].t;
    return null;
  }
  var Seen = {};
  function Apply(K, Raw, LocalRaw) {
    if (!Object.prototype.hasOwnProperty.call(Seen, K)) Seen[K] = [LocalRaw == null ? null : Strip(LocalRaw, K)];
    Seen[K].push(Raw == null ? null : Strip(Raw, K));
    if (Seen[K].length > 12) Seen[K].splice(1, 1);
    if (Raw == null) S.RemoveSilent(K);
    else S.WriteSilent(K, Raw);
    Pulled = true;
  }
  function Flat(V, P, Out) {
    if (Array.isArray(V)) {
      var ById = V.every(IdOf);
      V.forEach(function (X, I) { Flat(X, P + '[' + (ById ? IdOf(X) : I) + ']', Out); });
      if (!V.length) Out[P] = '[]';
    } else if (IsObj(V)) {
      var Ks = Object.keys(V);
      Ks.forEach(function (K) { Flat(V[K], P + '.' + K, Out); });
      if (!Ks.length) Out[P] = '{}';
    } else {
      Out[P] = JSON.stringify(V);
    }
    return Out;
  }
  function Distance(At, Bt) {
    if (Norm(At) === Norm(Bt)) return 0;
    var A, B;
    try { A = Flat(At == null ? null : JSON.parse(At), '', {}); B = Flat(Bt == null ? null : JSON.parse(Bt), '', {}); } catch (E) { return 1e9; }
    var N = 0, Keys = {};
    Object.keys(A).concat(Object.keys(B)).forEach(function (K) { Keys[K] = 1; });
    Object.keys(Keys).forEach(function (K) { if (A[K] !== B[K]) N++; });
    return N;
  }
  function StartedFrom(K, Mine) {
    if (!Object.prototype.hasOwnProperty.call(Seen, K)) return GetBase(K);
    var Best = null, BestD = Infinity;
    Seen[K].forEach(function (C) {
      var D = Distance(C, Mine);
      if (D <= BestD) { Best = C; BestD = D; }
    });
    return Best;
  }

  function Sync() {
    if (Running) {
      Again = true;
      return Running;
    }
    clearTimeout(Timer);
    Timer = null;
    if (!Meta().connected) return Promise.resolve();
    if (!Token()) {
      SetStatus('reconnect');
      return Promise.resolve();
    }
    SetStatus('syncing');
    Running = Run().then(function () {
      var M = Meta();
      M.lastSync = Date.now();
      S.SetMeta(M);
      LastError = null;
      SetStatus('idle');
    }, function (E) {
      LastError = E && E.code === 'auth' ? null : E;
      SetStatus(E && E.code === 'auth' ? 'reconnect' : E && E.code === 'offline' ? 'offline' : 'error');
    }).then(function () {
      Running = null;
      if (Again) {
        Again = false;
        return Sync();
      }
    });
    return Running;
  }
  function Run() {
    LogoInline();
    if (CO) return MediaUp().then(RunCompany).then(MediaAfter);
    return MediaUp().then(EnsureFolder).then(function (FolderId) {
      var M = Meta();
      if (FolderId !== M.folderId) {
        M.folderId = FolderId;
        M.remote = {};
        S.SetMeta(M);
      }
      return ListRemote(FolderId).then(function (Remote) {
        var Keys = {};
        S.keys().forEach(function (K) { Keys[K] = 1; });
        Object.keys(Remote).forEach(function (K) { if (S.syncable(K)) Keys[K] = 1; });
        Object.keys(Meta().dirty).forEach(function (K) { Keys[K] = 1; });
        var Chain = Promise.resolve();
        Object.keys(Keys).forEach(function (K) {
          Chain = Chain.then(function () { return SyncKey(FolderId, K, Remote[K] || null); });
        });
        return Chain;
      });
    }).then(MediaAfter);
  }
  function SyncKey(FolderId, K, Rem) {
    var M = Meta();
    var Base = M.remote[K] || null;
    var DirtyAt = M.dirty[K] || 0;
    var Local = S.read(K);
    var Changed = !!Rem && (!Base || Base.id !== Rem.id || Base.version !== Rem.version);

    function Record(R, Text) {
      var N = Meta();
      var Was = N.remote[K];
      if (Was && R && Was.id === R.id && Was.version !== String(R.version)) AddHist(K, Was.version, GetBase(K));
      if (R) N.remote[K] = { id: R.id, version: String(R.version) };
      else delete N.remote[K];
      if (N.dirty[K] === DirtyAt) delete N.dirty[K];
      S.SetMeta(N);
      SetBase(K, R ? Text : null);
      if (!R) { try { window.localStorage.removeItem(HIST_PREFIX + K); } catch (E) {} }
    }
    function Send(Text) {
      if (Text == null) {
        if (!Rem) return Promise.resolve(Record(null));
        return Trash(Rem.id).then(function () { Record(null); });
      }
      return Upload(FolderId, K, Text, Rem).then(function (R) { Record(R, Text); });
    }
    function Combine(Text, From) {
      var Mine = Local == null ? null : Strip(Local, K);
      var Out = MergeText(From !== undefined ? From : StartedFrom(K, Mine), Mine, Text, !DirtyAt || DirtyAt >= (Rem && Rem.time || 0));
      if (Norm(Out) !== Norm(Mine)) Apply(K, Out == null ? null : Restore(Out, Local), Local);
      if (Rem && Norm(Out) === Norm(Text)) return Record(Rem, Text);
      return Send(Out);
    }
    if (!Rem) {
      if (Base && !DirtyAt) {
        if (Local != null) Apply(K, null, Local);
        return Promise.resolve(Record(null));
      }
      return Send(Local == null ? null : Strip(Local, K));
    }
    if (!Changed) {
      if (!DirtyAt) return Promise.resolve();
      if (Object.prototype.hasOwnProperty.call(Seen, K)) return Download(Rem.id).then(Combine);
      return Send(Local == null ? null : Strip(Local, K));
    }
    var Overwrote = !!(Base && Base.id === Rem.id && Rem.from && +Rem.from < +Base.version);
    return Download(Rem.id).then(function (Text) {
      if (Norm(Local == null ? null : Strip(Local, K)) === Norm(Text)) return Record(Rem, Text);
      if (Overwrote) return Combine(Text, HistText(K, Rem.from));
      if (!DirtyAt && Base && !Object.prototype.hasOwnProperty.call(Seen, K)) {
        Apply(K, Restore(Text, Local), Local);
        return Record(Rem, Text);
      }
      return Combine(Text);
    });
  }
  function TierOf(K) {
    if (/:(view|active|activeBuilding|activeContact|ctx)$/.test(K)) return '';
    if (K === 'veya:app:prefs' || K === DETAILS) return '';
    if (K === 'veya:app:settings') return 'company';
    if (/^veya:unit-profiles:/.test(K)) return 'operations';
    if (K === 'veya:costs:approvals') return 'operations';
    return 'work';
  }
  var TIER_NOTE = {
    company: 'Only the company admin can change company settings.',
    operations: 'Only managers and the admin can change properties, buildings and cost approvals.',
    work: 'Your role can’t change this company’s work.'
  };
  function RunCompany() {
    var F = CO.files || {};
    var M0 = Meta(), Local = 0;
    Object.keys(M0.dirty).forEach(function (K) {
      if (!TierOf(K)) { delete M0.dirty[K]; Local++; }
    });
    if (Local) S.SetMeta(M0);
    var Chain = Promise.resolve();
    ['company', 'operations', 'work'].forEach(function (T) {
      if (F[T]) Chain = Chain.then(function () { return SyncTier(T, F[T]); });
    });
    return Chain.then(null, function (E) {
      if (E && (E.code === 'missing' || (E.status === 403 && (!E.reason || NOT_ALLOWED.test(E.reason))))) {
        throw { code: 'company-gone', message: 'VEYA can’t open ' + CO.name + '’s shared files any more. The admin may have removed you; check the Company page.' };
      }
      throw E;
    });
  }
  var DETAILS = 'veya:company:details';
  function KeepDetails(Doc) {
    var C = Doc && Doc.company;
    if (!C || typeof C !== 'object') return;
    var V = JSON.stringify(C);
    if (S.read(DETAILS) !== V) S.WriteSilent(DETAILS, V);
  }
  function ReadDoc(Id) {
    return Download(Id).then(function (Text) {
      var Doc = {};
      try { Doc = JSON.parse(Text) || {}; } catch (E) {}
      Doc.data = Doc.data && typeof Doc.data === 'object' ? Doc.data : {};
      return Doc;
    });
  }
  function EntryTag(E) { return E ? E.rev + '@' + (E.at || 0) + '@' + (E.by || '') : ''; }
  function TagRev(Tg) { return typeof Tg === 'number' ? Tg : parseInt(Tg, 10) || 0; }
  function SameEntry(Tg, E) { return !!E && (typeof Tg === 'number' ? Tg === E.rev : Tg === EntryTag(E)); }
  function Agree(N, K, E) {
    var Was = N.remote[K];
    if (typeof Was === 'string' && Was !== EntryTag(E)) AddHist(K, Was, GetBase(K));
    N.remote[K] = EntryTag(E);
    SetBase(K, E.v);
  }
  function SyncTier(T, FileId) {
    function Mine(K) { return TierOf(K) === T && S.syncable(K); }
    var M = Meta();
    M.files = M.files || {};
    var Local = S.keys().filter(Mine);
    var Waiting = Object.keys(M.dirty).filter(Mine).length || Local.some(function (K) { return M.remote[K] === undefined; });
    return Api('GET', API + 'files/' + encodeURIComponent(FileId) + '?fields=version').then(Json).then(function (Info) {
      var Ver = String(Info.version);
      if (Ver === M.files[T] && !Waiting && (T !== 'company' || S.read(DETAILS) != null)) return;
      return ReadDoc(FileId).then(function (Doc) {
        if (T === 'company') KeepDetails(Doc);
        var N = Meta();
        N.files = N.files || {};
        var Combined = {};
        Object.keys(Doc.data).forEach(function (K) {
          if (!Mine(K)) return;
          var E = Doc.data[K] || {};
          var Had = N.remote[K];
          if (SameEntry(Had, E)) {
            if (typeof Had === 'number') N.remote[K] = EntryTag(E);
            return;
          }
          var L = S.read(K), Here = L == null ? null : Strip(L, K);
          var Late = Had !== undefined && (E.rev < TagRev(Had) || (E.rev === TagRev(Had) && typeof Had === 'string'));
          var From;
          if (Late) {
            From = HistText(K, EntryTag(E));
            if (From == null) From = E.f ? HistText(K, E.f) : null;
            if (From == null && E.f && E.f === Had) From = GetBase(K);
          }
          var ChangedHere = Late || !!N.dirty[K] || (Had === undefined && L != null);
          if (!ChangedHere) {
            if (Norm(Here) !== Norm(E.v)) Apply(K, E.v == null ? null : Restore(E.v, L), L);
          } else {
            var OurAt = Late && typeof Had === 'string' ? +Had.split('@')[1] || 0 : 0;
            var Out = MergeText(Late ? From : StartedFrom(K, Here), Here, E.v, N.dirty[K] ? N.dirty[K] >= (E.at || 0) : Late ? OurAt >= (E.at || 0) : true);
            if (Norm(Out) !== Norm(Here)) Apply(K, Out == null ? null : Restore(Out, L), L);
            Combined[K] = 1;
            if (Norm(Out) === Norm(E.v)) delete N.dirty[K];
            else N.dirty[K] = N.dirty[K] || Date.now();
          }
          if (Late) {
            N.top = N.top || {};
            N.top[K] = Math.max(TagRev(Had), E.rev);
          }
          Agree(N, K, E);
        });
        var Push = RefusedTier[T] ? [] : Object.keys(N.dirty).filter(Mine);
        if (!RefusedTier[T]) Local.forEach(function (K) {
          if (N.remote[K] === undefined && !Doc.data[K] && Push.indexOf(K) === -1) Push.push(K);
        });
        if (!Push.length) {
          N.files[T] = Ver;
          S.SetMeta(N);
          return;
        }
        S.SetMeta(N);
        var Sent = {}, Stamp = Date.now();
        Push.forEach(function (K) {
          var L = S.read(K), Prev = Doc.data[K];
          var Here = L == null ? null : Strip(L, K);
          if (Object.prototype.hasOwnProperty.call(Seen, K) && !Combined[K]) {
            var Out = MergeText(StartedFrom(K, Here), Here, Prev ? Prev.v : null, true);
            if (Norm(Out) !== Norm(Here)) Apply(K, Out == null ? null : Restore(Out, L), L);
            Here = Out;
          }
          var Top = Math.max(Prev && Prev.rev || 0, N.top && N.top[K] || 0);
          Doc.data[K] = { v: Here, rev: Top + 1, by: N.owner || '', at: N.dirty[K] || Stamp, f: EntryTag(Prev) };
          Sent[K] = { rev: Doc.data[K].rev, at: Doc.data[K].at, text: Here, dirtyAt: N.dirty[K] || 0 };
        });
        Doc.updatedAt = new Date(Stamp).toISOString();
        return Api('PATCH', UPLOAD + 'files/' + encodeURIComponent(FileId) + '?uploadType=media&fields=id,version', JSON.stringify(Doc), 'application/json').then(Json).then(function (R) {
          return ReadDoc(FileId).then(function (After) {
            var Z = Meta(), Clean_ = true;
            Z.files = Z.files || {};
            Object.keys(Sent).forEach(function (K) {
              var E = After.data[K];
              var Ours = E && E.rev === Sent[K].rev && E.at === Sent[K].at && E.by === (Z.owner || '');
              if (Ours || (E && E.rev > Sent[K].rev)) {
                Agree(Z, K, { rev: Sent[K].rev, at: Sent[K].at, by: Z.owner || '', v: Sent[K].text });
                if (Z.top) delete Z.top[K];
                if (Z.dirty[K] === Sent[K].dirtyAt) delete Z.dirty[K];
                if (!Ours) Clean_ = false;
                return;
              }
              Clean_ = false;
            });
            Z.files[T] = Clean_ ? String(R.version) : '';
            S.SetMeta(Z);
            if (!Clean_) Again = true;
          });
        }, function (E) {
          return Refused(T, E, Sent);
        });
      });
    });
  }
  var RefusedTier = {};
  var NOTICE_KEY = 'veya:drive:notice';
  try {
    var Kept = JSON.parse(sessionStorage.getItem(NOTICE_KEY) || 'null');
    if (Kept && Date.now() - Kept.at < 120000) Notice = Kept.text;
  } catch (X) {}
  var NOT_ALLOWED = /^(insufficientFilePermissions|insufficientPermissions|forbidden|appNotAuthorizedToFile|cannotModifyViewersCanCopyContent)$/;
  function Refused(T, E, Sent) {
    if (!E || E.status !== 403 || (E.reason && !NOT_ALLOWED.test(E.reason))) throw E;
    RefusedTier[T] = E.reason || 'forbidden';
    var N = Meta();
    Object.keys(Sent || {}).forEach(function (K) {
      if (N.dirty[K] === Sent[K].dirtyAt) delete N.dirty[K];
    });
    S.SetMeta(N);
    Notice = (E.reason === 'appNotAuthorizedToFile'
      ? 'VEYA isn’t allowed to save into ' + CO.name + '’s ' + T + ' file from this Google account yet. Open the Company page to reconnect it.'
      : TIER_NOTE[T]) + ' Your work is kept on this device, but wasn’t shared.';
    try { sessionStorage.setItem(NOTICE_KEY, JSON.stringify({ text: Notice, at: Date.now() })); } catch (X) {}
    try { console.warn('[VEYA] Drive refused saving the ' + T + ' file: ' + (E.reason || E.status) + (E.said ? ' (' + E.said + ')' : '')); } catch (X) {}
  }

  function Schedule() {
    if (!Meta().connected) return;
    clearTimeout(Timer);
    Timer = setTimeout(Sync, 2000);
    Emit();
  }

  function Connect(Hint, ReturnTo, Opts) {
    Opts = Opts || {};
    return Authorize('connect', Hint || Meta().owner, ReturnTo || new URL(REDIRECT).pathname + '#drive', !!(Opts.quiet || Opts.only), !!Opts.only);
  }
  function Reconnect() {
    return Authorize('reconnect');
  }
  function FinishConnect(ReturnTo) {
    return Api('GET', API + 'about?fields=user(emailAddress)').then(Json).then(function (About) {
      var Email = (About.user && About.user.emailAddress) || '';
      var M = Meta();
      if (M.owner && Email && M.owner.toLowerCase() !== Email.toLowerCase() && S.keys().length) {
        DropToken();
        throw { code: 'other-owner', owner: M.owner, message: 'This browser holds VEYA work from ' + M.owner + '. Clear it from this browser before connecting ' + Email + '.' };
      }
      M.connected = true;
      M.owner = Email;
      S.SetMeta(M);
      LastError = null;
      Block(false);
      return Sync().then(function () {
        var Back = SafePath(ReturnTo).split('#')[0];
        if (Back && Back !== location.pathname) location.replace(Back);
      });
    }).catch(function (E) {
      LastError = E && E.code === 'auth' ? { code: 'auth', message: 'Google’s permission didn’t work. Please allow Google Drive again.' } : E;
      Block(true);
      Emit();
    });
  }
  function Disconnect(Opts) {
    Opts = Opts || {};
    var T = Token();
    if (Opts.revoke && T) {
      try {
        fetch(CONFIG.revoke + '?token=' + encodeURIComponent(T), { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }).catch(function () {});
      } catch (E) {}
    }
    DropToken();
    clearTimeout(Timer);
    var M = Meta();
    M.connected = false;
    M.remote = {};
    M.dirty = {};
    M.conflicts = {};
    S.SetMeta(M);
    Status = 'idle';
    LastError = null;
    Emit();
  }
  function ClearLocal() {
    Disconnect();
    Block(false);
    S.keys().forEach(function (K) { S.RemoveSilent(K); });
    S.SetMeta({});
    try {
      Object.keys(window.localStorage).forEach(function (K) {
        if (K.indexOf(BASE_PREFIX) === 0 || K.indexOf(HIST_PREFIX) === 0 || K === PICS_KEY) window.localStorage.removeItem(K);
      });
    } catch (E) {}
    PicCache = null;
    var P = Store.files && Store.files.clear ? Store.files.clear() : Promise.resolve();
    return P.then(function () { Emit(); });
  }

  var CLOUD = '<path d="M7 18.5h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.1 4.75 4.75 0 0 0 7 18.5z"/>';
  var MARKS = {
    ok: '<path d="m9.5 13.8 2 2 3.5-3.6"/>',
    busy: '<path d="M12 11v5M9.8 13.2 12 11l2.2 2.2"/>',
    warn: '<path d="M12 11v2.8M12 16.3v.01"/>',
    info: '<path d="M12 16V11M9.8 13.8 12 16l2.2-2.2"/>'
  };
  function Ago(Ts) {
    var S2 = Math.round((Date.now() - Ts) / 1000);
    if (S2 < 45) return 'just now';
    if (S2 < 3600) return Math.round(S2 / 60) + ' min ago';
    if (S2 < 86400) return Math.round(S2 / 3600) + ' h ago';
    return new Date(Ts).toLocaleDateString();
  }
  function Describe(St) {
    if (St.status === 'error' && St.error && St.error.code === 'company-gone') return ['warn', 'No access', St.error.message];
    if (St.full) return ['warn', 'Drive full', 'Your Google storage is full, so new work can’t be saved to Google Drive. It’s kept on this device until you free up space or add storage from Google.'];
    switch (St.status) {
      case 'reconnect': return ['warn', 'Reconnect Drive', 'Google’s permission ran out. Click to reconnect'];
      case 'error': return ['warn', 'Sync failed', 'Couldn’t save to Drive. Click to retry'];
      case 'offline': return ['warn', 'Offline', 'Changes will save to Drive when you’re back online'];
    }
    if (St.notice) return ['warn', 'Not shared', St.notice];
    if (St.pulled) return ['info', 'Updated from Drive', 'Reload to see the latest'];
    if (St.status === 'syncing') return ['busy', 'Saving…', 'Saving to Google Drive'];
    if (St.pending) return ['busy', 'Saving…', 'Changes waiting to save to Drive'];
    return ['ok', 'Saved', (CO ? 'Saved to ' + CO.name + '’s shared files in Google Drive' : 'Saved to Google Drive') + (St.lastSync ? ', ' + Ago(St.lastSync) : '')];
  }
  function Paint() {
    var St = State();
    var B = document.getElementById('SyncPill');
    if (B) {
      B.hidden = !St.connected && !St.blocked;
      var D = St.connected ? Describe(St) : ['warn', 'Allow Drive', 'VEYA isn’t saving to Google Drive yet. Click to allow it'];
      B.setAttribute('data-tone', D[0]);
      B.title = D[2];
      B.setAttribute('aria-label', D[2]);
      B.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + CLOUD + MARKS[D[0]] + '</svg><span class="SyncPillLabel">' + D[1] + '</span>';
    }
    var Side = document.querySelector('.SidebarStatusLabel');
    if (Side) {
      if (!Side.dataset.local) Side.dataset.local = Side.textContent;
      Side.textContent = CO
        ? 'Working in ' + CO.name + '. ' + (St.connected ? 'Saved to the company’s shared files in Google Drive.' : 'Not saving to Google Drive yet, so the team can’t see it.')
        : St.connected ? 'Personal workspace. Saved in this browser and in your Google Drive.' : Side.dataset.local;
    }
  }
  function OnPill() {
    var St = State();
    if (St.blocked) return Connect(null, location.pathname + location.search).catch(function () {});
    if (St.status === 'reconnect') return Reconnect().catch(function () {});
    if (St.full) {
      location.href = ROOT + 'account.html#drive';
      return;
    }
    if (St.status === 'offline' || St.status === 'error') return Sync();
    if (St.notice) {
      try { sessionStorage.removeItem(NOTICE_KEY); } catch (X) {}
      Notice = '';
      Emit();
      return;
    }
    if (St.pulled) return location.reload();
    location.href = ROOT + 'account.html#drive';
  }
  function Mount() {
    var Bar = document.getElementById('TopbarActions') || document.querySelector('.TopbarRight');
    if (Bar && !document.getElementById('SyncPill')) {
      var B = document.createElement('button');
      B.type = 'button';
      B.id = 'SyncPill';
      B.className = 'SyncPill';
      B.hidden = true;
      B.addEventListener('click', OnPill);
      Bar.insertBefore(B, Bar.firstChild);
    }
    Paint();
  }

  S.OnDirty(Schedule);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && Meta().connected) Sync();
  });
  window.addEventListener('online', function () {
    if (Meta().connected) Sync();
  });
  window.addEventListener('pagehide', function () {
    if (Timer) Sync();
  });
  setInterval(function () {
    if (!document.hidden && Meta().connected && Status !== 'reconnect') Sync();
  }, CO ? 30000 : 120000);

  var ChangeToken = null, Watching = false;
  function Matters(C) {
    var M = Meta(), F = C.file || {}, V = F.version == null ? '' : String(F.version), Hit = false;
    if (CO) {
      var Fs = CO.files || {};
      Object.keys(Fs).forEach(function (T) {
        if (Fs[T] === C.fileId && (C.removed || F.trashed || (M.files || {})[T] !== V)) Hit = true;
      });
      return Hit;
    }
    var Known = null;
    Object.keys(M.remote || {}).forEach(function (K) {
      var R = M.remote[K];
      if (R && R.id === C.fileId) Known = R;
    });
    if (Known) return !!(C.removed || F.trashed || Known.version !== V);
    return !!(F.appProperties && F.appProperties.veyaKey && !C.removed && !F.trashed);
  }
  function Watch() {
    if (Watching || Running || document.hidden || Status === 'reconnect' || !Meta().connected || !Token()) return;
    Watching = true;
    var Ask = ChangeToken
      ? Api('GET', API + 'changes?pageToken=' + encodeURIComponent(ChangeToken) + '&pageSize=1000&spaces=drive&includeRemoved=true&fields=nextPageToken,newStartPageToken,changes(fileId,removed,file(version,trashed,appProperties))').then(Json).then(function (L) {
          ChangeToken = L.nextPageToken || L.newStartPageToken || ChangeToken;
          if (L.nextPageToken || (L.changes || []).some(Matters)) Sync();
        })
      : Api('GET', API + 'changes/startPageToken?fields=startPageToken').then(Json).then(function (L) { ChangeToken = L.startPageToken || null; });
    Ask.then(null, function (E) {
      if (E && E.status >= 400 && E.status < 500 && E.status !== 429) ChangeToken = null;
    }).then(function () { Watching = false; });
  }
  setInterval(Watch, 8000);

  var LastEdit = 0;
  S.OnDirty(function () { LastEdit = Date.now(); });
  function Busy() {
    var F = document.activeElement;
    if (F && (/^(INPUT|TEXTAREA|SELECT)$/.test(F.tagName) || F.isContentEditable)) return true;
    if (document.querySelector('dialog[open], .Modal.IsOpen, [aria-modal="true"]:not([hidden])')) return true;
    return Date.now() - LastEdit < 15000;
  }
  setInterval(function () {
    if (!Pulled || document.hidden || Running || Object.keys(Meta().dirty).length || Busy()) return;
    if (document.body && document.body.getAttribute('data-page') === 'account') return;
    location.reload();
  }, 5000);

  function SafePath(P) {
    return /^\/(?!\/)[^\\\s]*$/.test(P || '') ? P : '';
  }
  function TrySilent() {
    if (AuthReturning) return false;
    var Last = 0;
    try { Last = Number(sessionStorage.getItem(SILENT_KEY) || 0); } catch (E) {}
    if (Date.now() - Last < 10 * 60000) return false;
    try { sessionStorage.setItem(SILENT_KEY, String(Date.now())); } catch (E) {}
    Authorize('reconnect', null, null, true);
    return true;
  }
  function Take(Key) {
    try {
      var V = sessionStorage.getItem(Key) || '';
      sessionStorage.removeItem(Key);
      return V;
    } catch (E) {
      return '';
    }
  }
  function AutoConnect() {
    var A = window.Veya.auth;
    if (!A || !A.ready) return;
    A.ready.then(function (Au) {
      if (!Au || Au.status !== 'in') return;
      var Fresh = Number(Take(FRESH_KEY) || 0);
      Fresh = Fresh && Date.now() - Fresh < 5 * 60000;
      var Auto = Take(AUTO_KEY);
      var Back = Auto === 'company' ? new URL('company.html', ROOT).pathname : location.pathname + location.search;
      if (Meta().connected) {
        if (Auto === 'company' && Back !== location.pathname) location.replace(Back);
        return;
      }
      if (Blocked() && !Fresh) return Emit();
      if (!Fresh) {
        var Last = 0;
        try { Last = Number(sessionStorage.getItem(SILENT_KEY) || 0); } catch (E) {}
        if (Date.now() - Last < 10 * 60000) {
          Block(true);
          return Emit();
        }
      }
      try { sessionStorage.setItem(SILENT_KEY, String(Date.now())); } catch (E) {}
      Authorize('connect', (Au.user && Au.user.email) || Meta().owner, Back, true, !Fresh);
    });
  }
  function Boot() {
    Mount();
    try {
      var Carried = JSON.parse(sessionStorage.getItem(CARRY_KEY) || 'null');
      sessionStorage.removeItem(CARRY_KEY);
      if (Carried) LastError = Carried;
    } catch (E) {}
    if (Returned) {
      var R = Returned;
      Returned = null;
      if (R.intent === 'reconnect') {
        var Back = SafePath(R.returnTo);
        if (Back && Back !== location.pathname + location.search) {
          if (R.error) try { sessionStorage.setItem(CARRY_KEY, JSON.stringify(R.error)); } catch (E) {}
          return location.replace(Back);
        }
        if (R.error) LastError = R.error;
      } else if (R.silentFail) {
        return Authorize('connect', R.hint, SafePath(R.returnTo), false);
      } else if (R.blocked) {
        Block(true);
        var Was = SafePath(R.returnTo);
        if (Was && Was !== location.pathname + location.search) return location.replace(Was);
      } else if (R.error) {
        LastError = R.error;
        if (R.intent === 'connect') Block(true);
      } else if (R.intent === 'connect') {
        return FinishConnect(R.returnTo);
      }
    }
    var M = Meta();
    if (!M.connected) {
      Emit();
      return AutoConnect();
    }
    if (!Token() && TrySilent()) return;
    Sync();
  }
  if (Returned && Returned.intent === 'connect') history.replaceState(null, '', location.pathname + location.search + '#drive');
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', Boot);
  else Boot();

  window.Veya.drive = {
    config: CONFIG,
    state: State,
    OnChange: function (Fn) { if (typeof Fn === 'function') Listeners.push(Fn); },
    connect: Connect,
    reconnect: Reconnect,
    sync: Sync,
    disconnect: Disconnect,
    ClearLocal: ClearLocal,
    ago: Ago,
    usage: Usage,
    SavePdf: SavePdf,
    request: Api,
    token: Token,
    quote: Quote,
    urls: { api: API, upload: UPLOAD, root: ROOT }
  };
})();
