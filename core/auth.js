(function () {
  'use strict';

  var ORIGINS = ['https://veya.ca', 'http://127.0.0.1:5500'];
  if (location.hostname === 'www.veya.ca') {
    document.documentElement.style.visibility = 'hidden';
    location.replace('https://veya.ca' + location.pathname + location.search + location.hash);
    return;
  }

  var CONFIG = {
    domain: 'dev-k7dfq4yl22d1fvwk.us.auth0.com',
    clientId: 'cTXaTd9EdcigoXQe54UG2vStGbGGtTCs',
    origin: ORIGINS.indexOf(location.origin) !== -1 ? location.origin : ORIGINS[0],
    claims: 'https://veya/',
    audience: 'https://dev-k7dfq4yl22d1fvwk.us.auth0.com/api/v2/',
    scope: 'openid profile email read:current_user update:current_user_metadata',
    driveScope: 'https://www.googleapis.com/auth/drive.file'
  };
  var FRESH_KEY = 'veya:auth:fresh';
  var LAST_KEY = 'veya:auth:last';
  function Remembered() {
    try {
      var L = JSON.parse(localStorage.getItem(LAST_KEY) || 'null');
      return L && L.email ? L : null;
    } catch (E) {
      return null;
    }
  }
  function Remember(User) {
    if (!User || !User.email || String(User.sub || '').indexOf('google-oauth2|') !== 0) return;
    try { localStorage.setItem(LAST_KEY, JSON.stringify({ email: User.email, name: User.name || '' })); } catch (E) {}
  }
  function Forget() {
    try { localStorage.removeItem(LAST_KEY); } catch (E) {}
  }

  var ROLES = ['staff', 'manager', 'admin'];
  var ROLE_LABELS = { admin: 'Company admin', manager: 'Company manager', staff: 'Company staff' };
  var ERROR_KEY = 'veya:auth:error';
  var PERSON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';

  var Root = document.documentElement;
  var Params = new URLSearchParams(location.search);
  var Returning = Params.has('state') && (Params.has('code') || Params.has('error'));
  if (Returning) Root.style.visibility = 'hidden';

  var State = { status: 'loading', user: null, error: null };
  var Client = null;
  var Settle;
  var Ready = new Promise(function (Resolve) { Settle = Resolve; });

  function Done(Status, User, Err) {
    State.status = Status;
    State.user = User || null;
    State.error = Err || null;
    if (Status === 'in') Remember(User);
    Root.style.visibility = '';
    Root.setAttribute('data-auth', Status);
    Paint();
    Settle(State);
  }

  function SafeReturn(P) {
    P = String(P || '');
    return /^\/(?!\/)[^\\\s]*$/.test(P) ? P : '';
  }
  function SaveError(Err) {
    try { sessionStorage.setItem(ERROR_KEY, JSON.stringify(Err)); } catch (E) {}
  }
  function TakeError() {
    try {
      var Raw = sessionStorage.getItem(ERROR_KEY);
      sessionStorage.removeItem(ERROR_KEY);
      return Raw ? JSON.parse(Raw) : null;
    } catch (E) {
      return null;
    }
  }

  function Start() {
    if (location.origin !== CONFIG.origin) {
      return Done('error', null, { code: 'origin', message: 'Sign-in only works at ' + CONFIG.origin + '.' });
    }
    if (!window.auth0 || !window.auth0.createAuth0Client) {
      return Done('error', null, { code: 'sdk', message: 'The sign-in service didn’t load. Check your connection, then reload.' });
    }
    window.auth0.createAuth0Client({
      domain: CONFIG.domain,
      clientId: CONFIG.clientId,
      cacheLocation: 'localstorage',
      authorizationParams: { redirect_uri: CONFIG.origin + '/', audience: CONFIG.audience, scope: CONFIG.scope }
    }).then(function (C) {
      Client = C;
      if (!Returning) return null;
      return Client.handleRedirectCallback().then(function (Result) {
        history.replaceState({}, '', location.pathname);
        try { sessionStorage.setItem(FRESH_KEY, String(Date.now())); } catch (E) {}
        var Target = SafeReturn(Result && Result.appState && Result.appState.returnTo);
        if (Target && Target !== location.pathname) {
          location.replace(Target);
          return 'leaving';
        }
        return null;
      }, function (Err) {
        history.replaceState({}, '', location.pathname);
        SaveError({ code: Err.error || 'callback', message: Err.error_description || Err.message || 'Sign-in didn’t finish.' });
        var Back = SafeReturn(Err.appState && Err.appState.returnTo).split('?')[0] || '/account.html';
        location.replace(Back);
        return 'leaving';
      });
    }).then(function (Leaving) {
      if (Leaving) return;
      return Client.isAuthenticated().then(function (Yes) {
        return Yes ? Client.getUser() : null;
      }).then(function (User) {
        Done(User ? 'in' : 'out', User);
      });
    }).catch(function (Err) {
      Done('error', null, { code: (Err && Err.error) || 'init', message: (Err && (Err.error_description || Err.message)) || 'Sign-in isn’t available right now.' });
    });
  }

  function Login(Opts) {
    Opts = Opts || {};
    return Ready.then(function () {
      if (!Client) return;
      var Params = {};
      if (Opts.signup) Params.screen_hint = 'signup';
      if (Opts.connection) Params.connection = Opts.connection;
      if (Opts.connection === 'google-oauth2') {
        Params.connection_scope = CONFIG.driveScope;
        var Last = Remembered();
        if (Opts.other) Params.prompt = 'select_account';
        else if (Opts.hint || Last) Params.login_hint = Opts.hint || Last.email;
      }
      return Client.loginWithRedirect({
        authorizationParams: Params,
        appState: { returnTo: SafeReturn(Opts.returnTo) || location.pathname + location.search }
      });
    });
  }
  function Logout() {
    Metadata = null;
    if (!Client) return;
    Client.logout({ logoutParams: { returnTo: CONFIG.origin + '/' } });
  }

  var Metadata = null;
  function ApiToken() {
    if (!Client) return Promise.reject({ code: 'init', message: 'Sign-in isn’t ready yet.' });
    return Client.getTokenSilently().catch(function (E) {
      var C = (E && E.error) || '';
      var Again = /^(login_required|consent_required|interaction_required|missing_refresh_token)$/.test(C);
      throw { code: Again ? 'relogin' : C || 'token', message: Again ? 'VEYA needs your OK to save details to your account.' : (E && (E.error_description || E.message)) || 'Couldn’t reach your account.' };
    });
  }
  function Mgmt(Method, Body) {
    if (!State.user) return Promise.reject({ code: 'signed-out', message: 'Sign in first.' });
    var Url = 'https://' + CONFIG.domain + '/api/v2/users/' + encodeURIComponent(State.user.sub) + (Method === 'GET' ? '?fields=user_metadata&include_fields=true' : '');
    return ApiToken().then(function (T) {
      return fetch(Url, {
        method: Method,
        headers: { Authorization: 'Bearer ' + T, 'Content-Type': 'application/json' },
        body: Body ? JSON.stringify(Body) : undefined
      }).catch(function () {
        throw { code: 'offline', message: 'Couldn’t reach Auth0. Check your connection.' };
      });
    }).then(function (R) {
      if (R.ok) return R.json();
      return R.json().catch(function () { return {}; }).then(function (J) {
        throw { code: R.status === 401 || /scope/i.test(J.message || '') ? 'relogin' : 'http', status: R.status, message: J.message || 'Auth0 answered with an error (' + R.status + ').' };
      });
    }).then(function (U) {
      Metadata = (U && U.user_metadata) || {};
      return Metadata;
    });
  }
  function GetMetadata(Fresh) {
    return Metadata && !Fresh ? Promise.resolve(Metadata) : Ready.then(function () { return Mgmt('GET'); });
  }
  function SaveMetadata(Patch) {
    return Ready.then(function () { return Mgmt('PATCH', { user_metadata: Patch }); });
  }
  function Reauth(ReturnTo) {
    return Login({ connection: 'google-oauth2', returnTo: ReturnTo || location.pathname + location.search });
  }

  function Roles(User) {
    var R = User && User[CONFIG.claims + 'roles'];
    return Array.isArray(R) ? R.map(function (X) { return String(X).toLowerCase(); }) : [];
  }
  function Role(User) {
    var Mine = Roles(User), Best = '';
    ROLES.forEach(function (R) { if (Mine.indexOf(R) !== -1) Best = R; });
    return Best;
  }
  function Company(User) {
    return (User && User[CONFIG.claims + 'company']) || '';
  }
  function DisplayName(User) {
    if (!User) return '';
    if (User.name && User.name !== User.email) return User.name;
    return User.given_name || User.nickname || User.email || 'Your account';
  }
  function Initials(User) {
    var Words = DisplayName(User).replace(/@.*/, '').split(/[\s._-]+/).filter(Boolean);
    return ((Words[0] || '?').charAt(0) + (Words.length > 1 ? Words[Words.length - 1].charAt(0) : '')).toUpperCase();
  }
  function Esc(S) {
    return String(S == null ? '' : S).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function Avatar(User, Size) {
    var Pic = User && /^https:\/\//.test(User.picture || '') ? User.picture : '';
    return '<span class="Avatar' + (Size ? ' Avatar' + Size : '') + '" aria-hidden="true"><span>' + Esc(Initials(User)) + '</span>' +
      (Pic ? '<img src="' + Esc(Pic) + '" alt="" referrerpolicy="no-referrer">' : '') + '</span>';
  }
  document.addEventListener('error', function (E) {
    var T = E.target;
    if (T && T.tagName === 'IMG' && T.parentNode && T.parentNode.classList && T.parentNode.classList.contains('Avatar')) T.remove();
  }, true);

  function Paint() {
    var User = State.user;
    var Btn = document.getElementById('AccountBtn');
    if (Btn) {
      Btn.innerHTML = User ? Avatar(User, 'Sm') : PERSON;
      Btn.title = User ? 'Your account' : 'Sign in';
      Btn.setAttribute('aria-label', Btn.title);
      Btn.classList.toggle('IsSignedIn', !!User);
    }
    var Side = document.getElementById('AccountBtnSide');
    if (Side) {
      var Label = Side.querySelector('.SidebarActionLabel');
      if (Label) Label.textContent = User ? DisplayName(User) : 'Sign in';
      Side.title = User ? 'Your account' : 'Sign in';
    }
  }
  function MountChrome() {
    if (document.body && document.body.getAttribute('data-page') === 'account') return;
    var Bar = document.getElementById('TopbarActions') || document.querySelector('.TopbarRight');
    if (Bar && !document.getElementById('AccountBtn')) {
      var A = document.createElement('a');
      A.id = 'AccountBtn';
      A.className = 'TopbarIcon TopbarAccount';
      A.href = 'account.html';
      Bar.appendChild(A);
    }
    Paint();
  }

  function Boot() {
    MountChrome();
    Start();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', Boot);
  else Boot();

  window.Veya = window.Veya || {};
  window.Veya.auth = {
    config: CONFIG,
    ready: Ready,
    state: function () { return State; },
    login: Login,
    signup: function (Opts) { Opts = Opts || {}; Opts.signup = true; return Login(Opts); },
    logout: Logout,
    remembered: Remembered,
    forget: Forget,
    TakeError: TakeError,
    metadata: GetMetadata,
    SaveMetadata: SaveMetadata,
    reauth: Reauth,
    roles: Roles,
    role: Role,
    RoleLabel: function (R) { return ROLE_LABELS[R] || ''; },
    company: Company,
    DisplayName: DisplayName,
    avatar: Avatar,
    esc: Esc
  };
})();
