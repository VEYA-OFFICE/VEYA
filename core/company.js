(function () {
  'use strict';

  var A = window.Veya && window.Veya.auth;
  if (!A) return;
  var D = window.Veya.drive, T = window.Veya.team;
  var HERE = new URL('company.html', location.href).pathname;
  var Q = new URLSearchParams(location.search);
  var JOIN = Q.has('join') ? Q.get('join') : null;
  var JOIN_IDS = JOIN ? JOIN.split('.').filter(function (X) { return /^[\w-]{10,}$/.test(X); }).slice(0, 3) : [];
  var NOTE_KEY = 'veya:company:note';
  var W = window.Veya.store && window.Veya.store.workspace;
  var User = null, Meta = null, Mode = 'convert', Saving = false;
  var LastInvite = null, TeamBusy = false;

  function $(Id) { return document.getElementById(Id); }
  function Show(Name) {
    ['Loading', 'Out', 'Relogin', 'Error', 'Join', 'Form', 'Company'].forEach(function (V) { $('View' + V).hidden = V !== Name; });
    $('View').scrollTop = 0;
  }
  function Mine() { return (Meta && Meta.veya) || {}; }
  function Copy(O) {
    var Out = {};
    for (var K in O) if (Object.prototype.hasOwnProperty.call(O, K)) Out[K] = O[K];
    return Out;
  }
  function Company() { return Mine().account === 'company' ? Mine().company || null : null; }
  function Membership() { return Mine().account === 'member' ? Mine().company || null : null; }
  function Current() { return Company() || Membership(); }
  function Here() { return location.pathname + location.search; }
  function Lower(E) { return String(E || '').trim().toLowerCase(); }

  function Fail(E) {
    if (E && E.code === 'relogin') return Show('Relogin');
    if (E && E.code === 'signed-out') return Show('Out');
    $('ErrorText').textContent = (E && E.message) || 'Something went wrong. Please try again.';
    Show('Error');
  }
  function Load() {
    Show('Loading');
    A.metadata(true).then(function (M) {
      Meta = M;
      if (Reconciled('')) return;
      if (JOIN !== null) return JoinFlow();
      var Note = '';
      try {
        Note = sessionStorage.getItem(NOTE_KEY) || '';
        sessionStorage.removeItem(NOTE_KEY);
      } catch (E) {}
      if (Current()) RenderCompany(Note);
      else OpenForm('convert');
    }, Fail);
  }
  function Reconciled(Note, Path) {
    if (!W || !W.reconcile(Mine())) return false;
    try { if (Note) sessionStorage.setItem(NOTE_KEY, Note); } catch (E) {}
    Show('Loading');
    var To = Path || HERE;
    if (To.split('#')[0] === location.pathname + location.search) {
      history.replaceState(null, '', To);
      location.reload();
    } else {
      location.replace(To);
    }
    return true;
  }
  function SaveVeya(Next) {
    return A.SaveMetadata({ veya: Next }).then(function (M) {
      Meta = M;
      return M;
    });
  }

  var FIELDS = ['name', 'email', 'phone', 'address', 'website'];
  function Input(F) { return $('Co' + F.charAt(0).toUpperCase() + F.slice(1)); }
  function OpenForm(M) {
    Mode = M;
    var C = Company() || {};
    FIELDS.forEach(function (F) { Input(F).value = C[F] || ''; });
    if (Mode === 'convert' && !C.email) Input('email').value = (User && User.email) || '';
    $('ConvertIntro').hidden = Mode !== 'convert';
    $('EditTitle').hidden = Mode === 'convert';
    $('CancelBtn').hidden = Mode === 'convert';
    $('SaveBtn').textContent = Mode === 'convert' ? 'Create company profile' : 'Save changes';
    $('SaveError').hidden = true;
    $('CoNameError').hidden = true;
    $('CoEmailError').hidden = true;
    Show('Form');
  }
  function Clean(F) { return Input(F).value.replace(/\s+/g, ' ').trim(); }
  function IsEmail(V) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(V); }
  function Validate() {
    var Ok = true;
    var Name = Clean('name'), Email = Clean('email');
    $('CoNameError').hidden = !!Name;
    if (!Name) Ok = false;
    var BadEmail = !!Email && !IsEmail(Email);
    $('CoEmailError').hidden = !BadEmail;
    if (BadEmail) Ok = false;
    Input('name').setAttribute('aria-invalid', String(!Name));
    Input('email').setAttribute('aria-invalid', String(BadEmail));
    if (!Ok) (Name ? Input('email') : Input('name')).focus();
    return Ok;
  }
  function Website(V) {
    if (!V) return '';
    return /^https?:\/\//i.test(V) ? V : 'https://' + V;
  }
  function NewId() {
    return 'co_' + Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(8)), function (X) {
      return ('0' + X.toString(16)).slice(-2);
    }).join('');
  }
  function Submit(E) {
    E.preventDefault();
    if (Saving || !Validate()) return;
    var Was = Company() || {};
    var Now = new Date().toISOString();
    var C = {
      id: Was.id || NewId(),
      name: Clean('name'),
      email: Clean('email'),
      phone: Clean('phone'),
      address: Clean('address'),
      website: Website(Clean('website')),
      createdAt: Was.createdAt || Now,
      updatedAt: Now
    };
    if (Was.drive) C.drive = Was.drive;
    var Next = Copy(Mine());
    Next.account = 'company';
    Next.role = 'admin';
    Next.company = C;

    Saving = true;
    $('SaveBtn').disabled = true;
    $('SaveBtn').textContent = 'Saving…';
    $('SaveError').hidden = true;
    var WasConvert = Mode === 'convert';
    SaveVeya(Next).then(function () {
      if (C.drive && T && D && D.token()) T.publish(C).then(null, function () {});
      RenderCompany(WasConvert ? 'Company profile created. You’re its admin.' : 'Changes saved.');
    }, function (Err) {
      if (Err && Err.code === 'relogin') return Show('Relogin');
      $('SaveErrorText').textContent = (Err && Err.message) || 'Couldn’t save. Please try again.';
      $('SaveError').hidden = false;
    }).then(function () {
      Saving = false;
      $('SaveBtn').disabled = false;
      $('SaveBtn').textContent = Mode === 'convert' ? 'Create company profile' : 'Save changes';
    });
  }

  function Step(N, Done) { $('JoinStep' + N).classList.toggle('IsDone', !!Done); }
  function JoinError(Text) {
    $('JoinErrorText').textContent = Text || '';
    $('JoinError').hidden = !Text;
  }
  function JoinBusy(Label) {
    $('JoinGo').disabled = !!Label;
    if (Label) $('JoinGo').textContent = Label;
  }
  function DropJoinParam() { history.replaceState(null, '', HERE + location.hash); }
  function JoinFlow() {
    JoinError('');
    var In = !!User;
    var Mem = Membership();
    if (In && Mem && Mem.drive && (!JOIN_IDS.length || Mem.drive.files.company === JOIN_IDS[0])) {
      DropJoinParam();
      return RenderCompany('');
    }
    var Linked = In && !!D && D.state().connected;
    var Ready = Linked && !!D.token();
    var Go = $('JoinGo');
    var Blocked = In && !Linked && !!D && D.state().blocked;
    Step(1, Linked);
    Step(2, false);
    $('SecureText').textContent = 'Sign-in is handled by Auth0 and Google. VEYA never sees your password.';
    Go.disabled = false;
    Go.dataset.step = !In ? 'signin' : !Linked ? (Blocked ? 'drive' : 'wait') : !Ready ? 'reconnect' : 'pick';
    Go.textContent = { signin: 'Continue with Google', drive: 'Allow Google Drive', wait: 'Connecting Google Drive…', reconnect: 'Reconnect Google Drive', pick: 'Select the company files' }[Go.dataset.step];
    Go.disabled = Go.dataset.step === 'wait';
    Show('Join');

    if (In && Company()) {
      Go.disabled = true;
      return JoinError('This account runs ' + Company().name + ' as its admin. To join another company, sign in with a different Google account.');
    }
    if (In && Mem) {
      Go.disabled = true;
      return JoinError('You’re already part of ' + Mem.name + '. Leave it from the Company page first.');
    }
    if (!D || !T) {
      Go.disabled = true;
      return JoinError('Joining needs Google Drive, which didn’t load. Reload the page to try again.');
    }
  }
  function JoinGo() {
    var Kind = $('JoinGo').dataset.step;
    JoinError('');
    if (Kind === 'wait') return;
    if (Kind === 'signin') {
      JoinBusy('Opening Google…');
      return A.login({ connection: 'google-oauth2', other: true, returnTo: Here() });
    }
    if (Kind === 'drive') {
      JoinBusy('Opening Google…');
      return D.connect(User.email, Here());
    }
    if (Kind === 'reconnect') {
      JoinBusy('Opening Google…');
      return D.reconnect();
    }
    var Who = { email: User.email, name: A.DisplayName(User) };
    JoinBusy('Joining…');
    var Direct = JOIN_IDS.length === 3
      ? T.join(JOIN_IDS, Who).then(null, function (E) {
          if (E && E.code === 'pick-all') return null;
          throw E;
        })
      : Promise.resolve(null);
    Direct.then(function (R) {
      if (R) return R;
      JoinBusy('Opening Google’s file picker…');
      return T.pick(JOIN_IDS).then(function (Ids) {
        if (!Ids) return null;
        JoinBusy('Joining…');
        return T.join(Ids, Who);
      });
    }).then(function (R) {
      if (!R) return null;
      return (function () {
        var Next = Copy(Mine());
        Next.account = 'member';
        Next.role = R.role;
        Next.company = Copy(R.company);
        Next.company.drive = R.drive;
        Next.company.joinedAt = R.joinedAt;
        return SaveVeya(Next).then(function () {
          DropJoinParam();
          var Note = 'You’ve joined ' + R.company.name + ' as ' + (R.role === 'manager' ? 'a manager' : 'staff') + '. VEYA now works in the company’s shared files; your personal work is under Account → Workspace.';
          if (!Reconciled(Note)) RenderCompany(Note);
        });
      })();
    }).then(function () {
      if (!$('ViewJoin').hidden) JoinFlow();
    }, function (E) {
      if (E && E.code === 'relogin') return Show('Relogin');
      JoinFlow();
      JoinError(T.explain(E, User.email));
    });
  }

  function Initials(Name) {
    var W = String(Name || '?').split(/\s+/).filter(Boolean);
    return ((W[0] || '?').charAt(0) + (W.length > 1 ? W[1].charAt(0) : '')).toUpperCase();
  }
  function Value(Id, Text) {
    $(Id).textContent = Text || '—';
    $(Id).classList.toggle('ProfileMuted', !Text);
  }
  function Day(Iso) {
    return Iso ? new Date(Iso).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : '';
  }
  function RoleBadge(Role) {
    var R = Role === 'admin' || Role === 'manager' ? Role : 'staff';
    return '<span class="Badge BadgeRole BadgeRole' + R.charAt(0).toUpperCase() + R.slice(1) + '">' + A.esc(A.RoleLabel(R)) + '</span>';
  }
  function RenderCompany(Note, Fresh) {
    var C = Fresh || Current();
    var Admin = !!Company();
    $('CoMark').textContent = Initials(C.name);
    $('CoTitle').textContent = C.name;
    $('CoRole').outerHTML = RoleBadge(Admin ? 'admin' : Mine().role).replace('<span ', '<span id="CoRole" ');
    Value('ShowEmail', C.email);
    Value('ShowPhone', C.phone);
    Value('ShowAddress', C.address);
    if (C.website && /^https?:\/\//i.test(C.website)) {
      $('ShowWebsite').innerHTML = '<a class="ProfileLink" href="' + A.esc(C.website) + '" target="_blank" rel="noopener">' + A.esc(C.website.replace(/^https?:\/\//i, '')) + '</a>';
      $('ShowWebsite').classList.remove('ProfileMuted');
    } else {
      Value('ShowWebsite', '');
    }
    $('ShowCreated').closest('.ProfileRow').querySelector('dt').textContent = Admin ? 'Company since' : 'You joined';
    Value('ShowCreated', Day(Admin ? C.createdAt : C.joinedAt));
    $('EditBtn').hidden = !Admin;
    $('SecureText').textContent = Admin
      ? 'Company details are stored in your VEYA account with Auth0.'
      : 'Company details come from the company’s shared files in Google Drive.';
    if (Fresh) return;
    $('SavedNote').hidden = !Note;
    $('SavedText').textContent = Note || '';
    Show('Company');
    RenderTeam();
  }

  function TBtn(Label, Act, Cls, Extra) {
    return '<button type="button" class="Btn BtnSm ' + (Cls || '') + '" data-team="' + Act + '"' + (Extra || '') + '>' + Label + '</button>';
  }
  function TeamText(Text) { $('TeamText').textContent = Text; }
  function TeamError(Text) {
    $('TeamErrorText').textContent = Text || '';
    $('TeamError').hidden = !Text;
  }
  function Me() { return { email: User.email, name: A.DisplayName(User) }; }
  var TeamWaiting = false;
  if (D) D.OnChange(function (St) {
    if (!$('ViewJoin').hidden && $('JoinGo').dataset.step === 'wait' && (St.connected || St.blocked)) JoinFlow();
    if (TeamWaiting && (St.connected || St.blocked)) RenderTeam();
  });
  function RenderTeam() {
    var C = Current();
    if (!C) return;
    var Admin = !!Company();
    TeamError('');
    $('TeamInvite').hidden = true;
    $('TeamActions').innerHTML = '';
    $('TeamList').innerHTML = '';
    if (!D || !T) return TeamText('The team lives in Google Drive, which didn’t load. Reload the page to try again.');
    var St = D.state();
    TeamWaiting = !St.connected && !St.blocked;
    if (TeamWaiting) return TeamText('Connecting Google Drive…');
    if (!St.connected) {
      TeamText(Admin
        ? 'Google didn’t give VEYA permission to use Drive. Allow it to invite managers and staff: the team’s shared files live in your Drive.'
        : 'Google didn’t give VEYA permission to use Drive. Allow it to open ' + C.name + '’s shared files.');
      $('TeamActions').innerHTML = TBtn('Allow Google Drive', 'connect');
      return;
    }
    if (!D.token()) {
      TeamText('Reconnect Google Drive to see the team.');
      $('TeamActions').innerHTML = TBtn('Reconnect Drive', 'reconnect');
      return;
    }
    $('TeamInvite').hidden = !Admin;
    if (Admin && !C.drive) return SetUp(C);
    TeamText('Loading the team…');
    T.roster(C.drive).then(Paint, TeamFail);
  }
  function SetUp(C) {
    TeamText('Setting up ' + C.name + '’s shared files in your Google Drive…');
    T.ensure(C, Me()).then(function (Drv) {
      var Next = Copy(Mine());
      Next.company = Copy(C);
      Next.company.drive = Drv;
      return SaveVeya(Next);
    }).then(function () {
      if (!Reconciled('Your company’s shared files are ready. VEYA now works in ' + C.name + '; your personal work is under Account → Workspace.', HERE + '#team')) RenderTeam();
    }, function (E) {
      if (E && E.code === 'relogin') return Show('Relogin');
      TeamFail(E);
    });
  }
  function Row(Who, Role, Detail, Actions) {
    var Name = Who.name || Who.email;
    return '<li class="TeamRow">' +
      '<span class="Avatar AvatarSm TeamAvatar" aria-hidden="true">' + A.esc(Initials(Name)) + '</span>' +
      '<div class="TeamWho"><b>' + A.esc(Name) + '</b><span>' + A.esc(Detail) + '</span></div>' +
      RoleBadge(Role) + (Actions || '') + '</li>';
  }
  function Paint(R) {
    if (window.Veya.people) window.Veya.people.remember(R);
    var Admin = !!Company();
    var Mine_ = Lower(User.email);
    if (!Admin) {
      var Me_ = R.members.filter(function (M) { return Lower(M.email) === Mine_; })[0];
      if (!Me_) return Gone();
      if (Me_.role !== Mine().role) Meta.veya.role = Me_.role;
      RenderCompany('', { name: R.company.name, email: R.company.email, phone: R.company.phone, address: R.company.address, website: R.company.website, joinedAt: Membership().joinedAt });
    }
    var N = R.members.length;
    TeamText(Admin
      ? (N ? N + (N === 1 ? ' person' : ' people') + ' on the team. Google Drive sharing decides what each person can change.' : 'Invite your managers and staff. Google emails each of them a link to join.')
      : 'Run by ' + (R.admin.name || R.admin.email) + '. Your access comes from the company’s shared files in their Google Drive.');
    var Html = Row({ email: R.admin.email, name: R.admin.name }, 'admin', R.admin.email + (Lower(R.admin.email) === Mine_ ? ' · you' : ''));
    R.members.forEach(function (M) {
      var Detail = M.email + (Lower(M.email) === Mine_ ? ' · you' : '') + ' · ' + (M.joinedAt ? 'Joined ' + Day(M.joinedAt) : 'Invited ' + Day(M.invitedAt) + ', not joined yet');
      Html += Row(M, M.role, Detail, Admin ? TBtn('Remove', 'remove', 'BtnDanger', ' data-email="' + A.esc(M.email) + '" aria-label="Remove ' + A.esc(M.name || M.email) + '"') : '');
    });
    $('TeamList').innerHTML = Html;
    if (!Admin) $('TeamActions').innerHTML = TBtn('Leave company', 'leave', 'BtnDanger');
  }
  function Gone() {
    TeamText('You’re no longer on ' + Membership().name + '’s team. The admin may have removed you.');
    $('TeamActions').innerHTML = TBtn('Leave company', 'leave', 'BtnDanger');
  }
  function TeamFail(E) {
    if (E && E.code === 'auth') {
      TeamText('Reconnect Google Drive to see the team.');
      $('TeamActions').innerHTML = TBtn('Reconnect Drive', 'reconnect');
      return;
    }
    if (!Company() && E && (E.code === 'missing' || E.status === 403)) return Gone();
    TeamText('Couldn’t load the team.');
    TeamError(T.explain(E));
    $('TeamActions').innerHTML = TBtn('Try again', 'retry');
  }
  function InviteSubmit(E) {
    E.preventDefault();
    if (TeamBusy) return;
    var Email = Lower($('InviteEmail').value);
    var Bad = !IsEmail(Email);
    $('InviteEmailError').hidden = !Bad;
    $('InviteEmail').setAttribute('aria-invalid', String(Bad));
    if (Bad) return $('InviteEmail').focus();
    var C = Company();
    TeamBusy = true;
    TeamError('');
    $('TeamDone').hidden = true;
    $('InviteBtn').disabled = true;
    $('InviteBtn').textContent = C.drive ? 'Sending…' : 'Setting up the team’s files…';
    T.invite(C, Me(), { email: Email, name: $('InviteName').value, role: $('InviteRole').value }).then(function (R) {
      LastInvite = R;
      if (C.drive && C.drive.folderId === R.drive.folderId) return R;
      var Next = Copy(Mine());
      Next.company = Copy(C);
      Next.company.drive = R.drive;
      return SaveVeya(Next).then(function () { return R; });
    }).then(function () {
      $('TeamInvite').reset();
      $('TeamDoneText').textContent = 'Invite sent to ' + Email + '. Google has emailed them a link to join. You can also send it yourself:';
      $('TeamDone').hidden = false;
      RenderTeam();
    }, function (Err) {
      if (Err && Err.code === 'relogin') return Show('Relogin');
      TeamError(T.explain(Err, Email));
    }).then(function () {
      TeamBusy = false;
      $('InviteBtn').disabled = false;
      $('InviteBtn').textContent = 'Send invite';
    });
  }
  function Copied(B, Text) {
    var Was = B.textContent;
    function Done() {
      B.textContent = 'Copied';
      setTimeout(function () { B.textContent = Was; }, 1600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(Text).then(Done, function () { window.prompt('Copy this:', Text); });
    else window.prompt('Copy this:', Text);
  }
  function TeamAct(B) {
    var Act = B.getAttribute('data-team');
    var C = Current();
    if (Act === 'connect') return D.connect(User.email, HERE + '#team');
    if (Act === 'reconnect') return D.reconnect();
    if (Act === 'retry') return RenderTeam();
    if (Act === 'copy-link' && LastInvite) return Copied(B, LastInvite.link);
    if (Act === 'copy-message' && LastInvite) return Copied(B, LastInvite.message);
    if (Act === 'remove') {
      var Email = B.getAttribute('data-email');
      if (!window.confirm('Remove ' + Email + ' from ' + C.name + '?\n\nThey lose access to the company’s files in Google Drive straight away.')) return;
      B.disabled = true;
      B.textContent = 'Removing…';
      return T.remove(C, Email).then(function () {
        $('TeamDone').hidden = true;
        RenderTeam();
      }, function (Err) {
        B.disabled = false;
        B.textContent = 'Remove';
        TeamError(T.explain(Err));
      });
    }
    if (Act === 'leave') {
      if (!window.confirm('Leave ' + C.name + '?\n\nThis removes the company from your VEYA account. The admin still sees you on their list until they remove you.')) return;
      B.disabled = true;
      var Next = Copy(Mine());
      Next.account = 'personal';
      delete Next.role;
      delete Next.company;
      return SaveVeya(Next).then(function () {
        if (!Reconciled('You left ' + C.name + '. You’re back in your personal workspace.')) OpenForm('convert');
      }, function (Err) {
        B.disabled = false;
        if (Err && Err.code === 'relogin') return Show('Relogin');
        TeamError((Err && Err.message) || 'Couldn’t leave. Please try again.');
      });
    }
  }

  $('CoForm').addEventListener('submit', Submit);
  $('TeamInvite').addEventListener('submit', InviteSubmit);
  $('JoinGo').addEventListener('click', JoinGo);
  document.addEventListener('click', function (E) {
    var T_ = E.target.closest('[data-team]');
    if (T_) return TeamAct(T_);
    var B = E.target.closest('[data-act]');
    if (!B) return;
    var Act = B.getAttribute('data-act');
    if (Act === 'reauth') { B.disabled = true; A.reauth(Here()); }
    if (Act === 'retry') Load();
    if (Act === 'edit') OpenForm('edit');
    if (Act === 'cancel') RenderCompany('');
  });
  window.addEventListener('pageshow', function () {
    var B = document.querySelector('[data-act="reauth"]');
    if (B) B.disabled = false;
  });

  A.ready.then(function (St) {
    if (St.status !== 'in') return JOIN !== null ? JoinFlow() : Show('Out');
    User = St.user;
    Load();
  });
})();
