(function () {
  'use strict';

  var A = window.Veya && window.Veya.auth;
  if (!A) return;
  var HERE = '/account.html';
  var AUTO_DRIVE = 'veya:drive:auto';

  function $(Id) { return document.getElementById(Id); }
  function Show(Name) {
    ['Loading', 'Error', 'Out', 'In'].forEach(function (V) { $('View' + V).hidden = V !== Name; });
    $('NavLabel').textContent = Name === 'In' ? 'Profile' : 'Sign in';
  }

  var METHODS = {
    'auth0': 'Email and password',
    'email': 'Email code',
    'sms': 'Text message',
    'google-oauth2': 'Google',
    'apple': 'Apple',
    'windowslive': 'Microsoft',
    'waad': 'Microsoft',
    'github': 'GitHub',
    'linkedin': 'LinkedIn',
    'facebook': 'Facebook'
  };
  function Method(User) {
    var Key = String((User && User.sub) || '').split('|')[0];
    return METHODS[Key] || (Key ? Key.charAt(0).toUpperCase() + Key.slice(1) : '—');
  }

  function ErrorText(Err) {
    if (!Err) return 'Something went wrong. Please try again.';
    if (Err.code === 'origin') return 'Sign-in only works when VEYA is opened at ' + A.config.origin + '.';
    if (/signup is disabled/i.test(Err.message || '')) return 'New accounts are turned off right now. If you already have an account, or your company invited you, sign in instead.';
    if (Err.code === 'access_denied') return 'Sign-in was cancelled or not allowed. ' + (Err.message || '');
    return Err.message || 'Something went wrong. Please try again.';
  }

  function RenderError(Err) {
    $('ErrorText').textContent = ErrorText(Err);
    var Retry = $('RetryBtn');
    if (Err && Err.code === 'origin') {
      Retry.textContent = 'Open ' + A.config.origin.replace(/^https?:\/\//, '');
      Retry.onclick = function () { location.href = A.config.origin + HERE; };
    } else if (Err && Err.code === 'sdk') {
      Retry.textContent = 'Reload';
      Retry.onclick = function () { location.reload(); };
    } else {
      Retry.textContent = 'Try again';
      Retry.onclick = function () { A.login({ returnTo: HERE, connection: 'google-oauth2' }); };
    }
    Show('Error');
  }

  function RenderProfile(User) {
    $('ProfileAvatar').innerHTML = A.avatar(User, 'Lg');
    $('ProfileName').textContent = A.DisplayName(User);
    $('ProfileEmail').textContent = User.email || '';
    $('ProfileEmail').hidden = !User.email || User.email === A.DisplayName(User);

    $('ProfileVerified').innerHTML = User.email_verified
      ? '<span class="Badge BadgeOk">Verified</span>'
      : '<span class="Badge BadgeWarn">Not verified</span><span class="ProfileHint">Check your inbox for the link from Auth0.</span>';

    $('ProfileMethod').textContent = Method(User);

    RenderCompany(User, null);
    A.metadata(true).then(function (Meta) {
      var W = window.Veya.store && window.Veya.store.workspace;
      if (W && W.reconcile((Meta && Meta.veya) || {})) return location.reload();
      RenderCompany(User, Meta);
      RenderWorkspace();
    }, function () {});

    var Kind = new URLSearchParams(location.search).get('new');
    var Note = '';
    if (Kind === 'company') Note = 'Account created. Next, set up your company profile.';
    else if (Kind === 'personal') Note = 'Account created. You’re signed in.';
    $('WelcomeNote').hidden = !Note;
    $('WelcomeText').textContent = Note;
    if (Kind) history.replaceState({}, '', location.pathname);

    UserEmail = User.email || '';
    RenderDrive();
    Show('In');
    if (location.hash === '#drive') $('drive').scrollIntoView({ block: 'center' });
  }

  function RenderCompany(User, Meta) {
    var V = (Meta && Meta.veya) || {};
    var Co = V.company && V.company.name;
    var Role = V.account === 'company' ? V.role || 'admin' : V.account === 'member' ? (V.role === 'manager' ? 'manager' : 'staff') : A.role(User);
    var Name = Co || A.company(User);
    var Link = new URL('company.html', location.href).pathname;
    $('ProfileCompany').innerHTML = Role
      ? '<span class="Badge BadgeRole BadgeRole' + Role.charAt(0).toUpperCase() + Role.slice(1) + '">' + A.esc(A.RoleLabel(Role)) + '</span>' +
        (Name ? '<a class="ProfileHint ProfileLink" href="' + Link + '">' + A.esc(Name) + (Role === 'admin' ? ' · Manage' : ' · Team') + '</a>' : '')
      : '<span class="ProfileMuted">Not part of a company yet</span><a class="ProfileHint ProfileLink" href="' + Link + '">Convert to a company profile</a>' +
        '<a class="ProfileHint ProfileLink" href="' + Link + '?join=">Invited? Find your invite</a>';
  }

  function RenderWorkspace() {
    var W = window.Veya.store && window.Veya.store.workspace;
    if (!W) return;
    var List = W.list(), Ids = Object.keys(List);
    $('WorkspaceRow').hidden = !Ids.length;
    if (!Ids.length) return;
    var Now = W.active();
    var Opts = [{ id: 'personal', name: 'Personal' }].concat(Ids.map(function (Id) { return List[Id]; }));
    $('WsSwitch').innerHTML = Opts.map(function (O) {
      var On = O.id === Now;
      return '<button type="button" class="WsOption' + (On ? ' IsOn' : '') + '" data-ws="' + A.esc(O.id) + '" aria-pressed="' + On + '">' + A.esc(O.name) + '</button>';
    }).join('');
  }
  document.addEventListener('click', function (E) {
    var B = E.target.closest('[data-ws]');
    if (!B || B.classList.contains('IsOn')) return;
    window.Veya.store.workspace.use(B.getAttribute('data-ws') === 'personal' ? '' : B.getAttribute('data-ws'));
    location.reload();
  });

  var D = window.Veya.drive;
  var UserEmail = '';
  var BADGES = {
    idle: ['BadgeOk', 'Saved'],
    syncing: ['', 'Saving…'],
    offline: ['BadgeWarn', 'Offline'],
    reconnect: ['BadgeWarn', 'Reconnect'],
    error: ['BadgeWarn', 'Sync failed'],
    off: ['', 'Not connected'],
    connecting: ['', 'Connecting…']
  };
  function ToolName(K) {
    if (K === 'pf_state') return 'Project Flow';
    if (K === 'veya:app:settings') return 'Branding & favourites';
    var Id = String(K).split(':')[1] || K;
    var T = (window.TOOLS || []).filter(function (X) { return X.id === Id; })[0];
    return T ? T.name : Id.replace(/-/g, ' ');
  }
  function DBtn(Label, Act, Cls, Extra) {
    return '<button type="button" class="Btn BtnSm ' + (Cls || '') + '" data-drive="' + Act + '"' + (Extra || '') + '>' + Label + '</button>';
  }
  function RenderDrive(St) {
    if (!D) {
      $('drive').hidden = true;
      return;
    }
    St = St || D.state();
    var Text, Acts = '';
    if (!St.connected && St.blocked) {
      Text = St.error
        ? 'Not saving to Google Drive yet, so your work is only in this browser.'
        : 'Google didn’t give VEYA permission to use Drive, so your work is only saved in this browser. Allow it to save your work to your own Drive and have it on your other devices.';
      Acts = DBtn('Allow Google Drive', 'connect', '');
    } else if (!St.connected) {
      Text = 'Connecting Google Drive…';
    } else if (St.status === 'reconnect') {
      Text = 'Google’s permission for this tab ran out. Reconnect to keep saving to ' + St.owner + '.';
      Acts = DBtn('Reconnect', 'reconnect', '');
    } else {
      var Co = St.workspace && St.workspace.id !== 'personal' ? St.workspace : null;
      Text = (Co ? 'Saving ' + Co.name + '’s work to the company’s shared files, as ' + St.owner : 'Saving your personal work to ' + St.owner) +
        (St.lastSync ? ' · last synced ' + D.ago(St.lastSync) : '') + '. Photos and attachments are saved there too, as their own files.';
      if (St.pulled) Acts += DBtn('Reload to see changes', 'reload', '');
      if (St.folderUrl) Acts += '<a class="Btn BtnSm BtnGhost" href="' + A.esc(St.folderUrl) + '" target="_blank" rel="noopener">' + (Co ? 'Open company folder' : 'Open VEYA folder') + '</a>';
      Acts += DBtn('Sync now', 'sync', 'BtnGhost');
    }
    var B = BADGES[St.connected ? St.status : St.blocked ? 'off' : 'connecting'] || BADGES.idle;
    if (St.connected && St.status === 'idle' && St.pending) B = ['', 'Saving…'];
    $('DriveBadge').className = 'Badge ' + B[0];
    $('DriveBadge').textContent = B[1];
    $('DriveText').textContent = Text;

    var Err = St.error && St.error.message;
    $('DriveError').hidden = !Err;
    $('DriveErrorText').textContent = Err || '';
    if (St.error && St.error.code === 'other-owner') Acts += DBtn('Clear this browser’s VEYA work', 'clear', 'BtnDanger');

    $('DriveActions').innerHTML = Acts;
    RenderUsage(St);
  }
  var UsageAt = 0, UsageData = null;
  function Size(N) {
    var G = N / 1073741824;
    return G >= 1 ? (G >= 100 ? Math.round(G) : G.toFixed(1)) + ' GB' : Math.max(1, Math.round(N / 1048576)) + ' MB';
  }
  function PaintUsage(St) {
    var El = $('DriveUsage'), U = UsageData;
    if (!U || !St.connected) { El.hidden = true; return; }
    var Pct = U.limit ? Math.min(100, Math.round(U.usage / U.limit * 100)) : 0;
    var Tone = St.full || Pct >= 95 ? 'IsBad' : Pct >= 85 ? 'IsWarn' : '';
    El.className = 'DriveUsage ' + Tone;
    El.innerHTML = '<div class="DriveUsageTop">Google storage<span>' + (U.limit ? Size(U.usage) + ' of ' + Size(U.limit) + ' used' : Size(U.usage) + ' used, no limit') + '</span></div>' +
      (U.limit ? '<div class="DriveMeter" role="meter" aria-label="Google storage used" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Pct + '"><span style="width:' + Pct + '%"></span></div>' : '') +
      '<p>' + (St.full ? '<b>Your Google storage is full.</b> New work stays on this device until there’s room. ' : Tone ? '<b>Nearly full.</b> ' : '') +
      'This is your own Google account’s space, shared with Gmail and Google Photos; VEYA’s files are a part of what Drive holds (' + Size(U.drive) + ')' + (U.trash ? ', and ' + Size(U.trash) + ' is sitting in Drive’s trash' : '') + '. ' +
      'To make room, delete or empty trash in <a href="https://drive.google.com/drive/quota" target="_blank" rel="noopener">Google Drive</a>, or add storage at <a href="https://one.google.com/storage" target="_blank" rel="noopener">Google One</a>.</p>';
    El.hidden = false;
  }
  function RenderUsage(St) {
    if (!D || !D.usage || !St.connected || St.status === 'reconnect') { $('DriveUsage').hidden = true; return; }
    PaintUsage(St);
    if (Date.now() - UsageAt < 5 * 60000 && !St.full) return;
    UsageAt = Date.now();
    D.usage().then(function (U) { UsageData = U; PaintUsage(D.state()); }, Quiet);
  }
  function Quiet() {}
  if (D) D.OnChange(function (St) { if (!$('ViewIn').hidden) RenderDrive(St); });
  document.addEventListener('click', function (E) {
    var B = E.target.closest('[data-drive]');
    if (!B || !D) return;
    var Act = B.getAttribute('data-drive');
    if (Act === 'connect') D.connect(UserEmail).catch(Quiet);
    if (Act === 'reconnect') D.reconnect().catch(Quiet);
    if (Act === 'sync') D.sync();
    if (Act === 'reload') location.reload();
    if (Act === 'clear' && confirm('Remove all VEYA work from this browser?\n\nFiles in Google Drive are not touched. This can’t be undone.')) {
      D.ClearLocal().then(function () { return D.connect(UserEmail, null, { quiet: true }); }).catch(Quiet);
    }
  });

  var Kind = '', Other = false;
  function GoGoogle() {
    $('ConsentGo').disabled = true;
    try { sessionStorage.setItem(AUTO_DRIVE, Kind || 'yes'); } catch (E) {}
    A.login({ connection: 'google-oauth2', other: Other, returnTo: HERE + (Kind ? '?new=' + Kind : '') });
  }
  function RenderRemembered() {
    var L = A.remembered && A.remembered();
    $('GoogleLabel').textContent = L ? 'Continue as ' + L.email : 'Continue with Google';
    $('OtherAccount').hidden = !L;
  }
  function OpenConsent(K) {
    Kind = K === 'company' || K === 'personal' ? K : '';
    Array.prototype.forEach.call(document.querySelectorAll('#StepConsent [data-for]'), function (El) {
      var For = El.getAttribute('data-for');
      El.hidden = For === 'company' ? Kind !== 'company' : Kind === 'company';
    });
    $('ConsentGo').disabled = false;
    $('StepChoose').hidden = true;
    $('StepConsent').hidden = false;
    $('View').scrollTop = 0;
    $('ConsentTitle').focus({ preventScroll: true });
  }
  function CloseConsent() {
    $('StepConsent').hidden = true;
    $('StepChoose').hidden = false;
  }
  $('ConsentGo').addEventListener('click', GoGoogle);
  $('ConsentBack').addEventListener('click', CloseConsent);

  document.addEventListener('click', function (E) {
    var B = E.target.closest('[data-auth]');
    if (!B) return;
    var Act = B.getAttribute('data-auth');
    if (Act === 'google') { Other = false; OpenConsent(B.getAttribute('data-kind')); }
    if (Act === 'other') { Other = true; OpenConsent(''); }
    if (Act === 'login') { B.disabled = true; A.login({ connection: 'google-oauth2', returnTo: HERE }); }
    if (Act === 'logout') {
      if (D) D.disconnect();
      A.logout();
    }
  });
  window.addEventListener('pageshow', function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-auth]'), function (B) { B.disabled = false; });
    $('ConsentGo').disabled = false;
  });

  A.ready.then(function (St) {
    var Err = A.TakeError() || (St.status === 'error' ? St.error : null);
    if (Err) return RenderError(Err);
    if (St.status === 'in') return RenderProfile(St.user);
    RenderRemembered();
    Show('Out');
  });
})();
