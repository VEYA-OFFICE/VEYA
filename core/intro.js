(function () {
  'use strict';
  var SEEN = 'veyaIntroSeen';
  var PRESETS = ['#4f8ef7', '#22c07a', '#8b5cf6', '#ec4899', '#f0b429', '#0ea5e9', '#ef4444', '#14c894'];
  var ROOT = (function () {
    var S = document.currentScript && document.currentScript.src;
    try { return S ? new URL('../', S).href : ''; } catch (E) { return ''; }
  })();
  var I = {
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    brand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h16M6 16l2-9 4 4 4-7 2 12"/></svg>',
    colour: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.9-.6-1.3-.6-2.1 0-.9.7-1.5 1.6-1.5H17a4 4 0 0 0 4-4c0-4.4-4-8.8-9-8.8z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/></svg>',
    members: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a6.5 6.5 0 0 1 3.5 6"/></svg>',
    teams: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21V8l9-5 9 5v13"/><path d="M9 21v-6h6v6M3 21h18"/></svg>',
    project: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    upload: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>',
    code: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
  };
  var STEPS = [
    { key: 'brand', icon: I.brand, label: 'Your brand', key1: true },
    { key: 'colour', icon: I.colour, label: 'Colours' },
    { key: 'members', icon: I.members, label: 'Members' },
    { key: 'teams', icon: I.teams, label: 'Teams' },
    { key: 'project', icon: I.project, label: 'Project Manager' }
  ];
  var ROLES = {
    admin: { name: 'Admin', can: ['Sets the company’s name, logo and colour', 'Invites managers and staff', 'Decides what everyone can do'] },
    manager: { name: 'Manager', can: ['Adds and runs properties and buildings', 'Invites and manages staff', 'Approves costs and checks finished work'] },
    staff: { name: 'Staff', can: ['Works on the properties they’re given', 'Sees their own jobs in My Work', 'Logs costs and photos from their phone'] }
  };
  var TEAM = [['AR', 'Alex Rivera', 'admin'], ['SM', 'Sam Morgan', 'manager'], ['JT', 'Jordan Tran', 'staff'], ['PK', 'Priya Kaur', 'staff']];
  var TASKS = ['Book the deep clean for Unit 101', 'Order new linens', 'Fix the balcony door lock', 'Photograph the refreshed living room'];

  function Esc(S) {
    return String(S == null ? '' : S).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function Settings() { return window.Veya && window.Veya.settings; }
  function Brand() {
    var S = Settings();
    var G = S ? S.get() : {};
    return { name: G.companyName || '', logo: G.logo || '', accent: G.accent || '', can: S ? S.CanBrand() : true, company: G.company || null };
  }
  function Seen() {
    try { return !!localStorage.getItem(SEEN); } catch (E) { return true; }
  }
  function MarkSeen() {
    try { localStorage.setItem(SEEN, new Date().toISOString()); } catch (E) {}
  }

  var Root = null, At = 0, LastFocus = null, Role = 'manager', Space = 'company', Done = {};

  function Panel(K) {
    var B = Brand();
    if (K === 'brand') {
      var Mark = B.logo ? '<img src="' + Esc(B.logo) + '" alt="">' : B.name ? '<b>' + Esc(B.name) + '</b>' : '<span class="InVeya"><img src="' + ROOT + 'assets/veya-logo.svg" alt=""><b>VEYA</b></span>';
      return '<div class="InCopy"><p class="InKicker">The key step</p><h2 class="InTitle" id="InTitle">Put your brand on everything</h2><p class="InText">Your logo and company name replace VEYA’s on every invoice, statement, report and guest guide you print or save. Only a small, faint “veya.ca” stays at the foot of the page.</p>' +
        (B.can ? '<label class="InField"><span>Company name</span><input class="Input" id="InName" type="text" maxlength="60" placeholder="e.g. Harbourview Stays" value="' + Esc(B.name) + '"></label><div class="InRow"><label class="Btn BtnGhost BtnSm" for="InLogo">' + I.upload + '<span>' + (B.logo ? 'Change logo' : 'Upload your logo') + '</span></label><input id="InLogo" type="file" accept="image/*" hidden>' + (B.logo ? '<button type="button" class="Btn BtnGhost BtnSm" id="InLogoOff">Remove logo</button>' : '') + '</div><p class="InHint">Saved as you type. Change it any time in Branding &amp; setup.</p>'
          : '<p class="InNote">Your company’s admin sets the brand. It’s already on everything you print.</p>') +
        '</div><div class="InStage"><div class="InDoc" aria-label="A preview of a printed invoice"><div class="InDocHead"><div class="InDocMark">' + Mark + '</div><div class="InDocKind">Invoice<small>2026-0042</small></div></div><div class="InDocTo"><i></i><i></i><i></i></div><div class="InDocLines"><span><i></i><i></i></span><span><i></i><i></i></span><span><i></i><i></i></span></div><div class="InDocTotal"><span>Amount due</span><b>$2,069.40</b></div><div class="InDocFoot"><span>' + Esc(B.name || 'VEYA') + '</span><em>veya.ca</em><span>2026-0042</span></div></div></div>';
    }
    if (K === 'colour') {
      var Cur = (B.accent || '').toLowerCase();
      return '<div class="InCopy"><h2 class="InTitle" id="InTitle">Pick your colour</h2><p class="InText">One accent colour runs through VEYA: buttons, highlights, and the totals and headings on your documents. Tap one and watch the whole app change behind this window.</p>' +
        (B.can ? '<div class="InSwatches" role="radiogroup" aria-label="Accent colour">' + PRESETS.map(function (H) {
          return '<button type="button" class="InSw" role="radio" aria-checked="' + (Cur === H) + '" data-hex="' + H + '" style="--sw:' + H + '" aria-label="Colour ' + H + '"></button>';
        }).join('') + '<button type="button" class="InSw InSwOff" role="radio" aria-checked="' + !Cur + '" data-hex="" aria-label="VEYA blue (default)">' + I.close + '</button></div><p class="InHint">Want an exact shade? Branding &amp; setup has a colour picker.</p>'
          : '<p class="InNote">Your company’s admin picks the colour for everyone.</p>') +
        '</div><div class="InStage"><div class="InUi"><div class="InUiBar"><i></i><i></i><i></i></div><div class="InUiBody"><div class="InUiSide"><b></b><i></i><i class="On"></i><i></i><i></i></div><div class="InUiMain"><div class="InUiTitle"></div><div class="InUiCards"><span><em></em><i></i><i></i></span><span><em></em><i></i><i></i></span></div><div class="InUiBtns"><b>Save</b><i>Cancel</i></div></div></div></div></div>';
    }
    if (K === 'members') {
      var R = ROLES[Role];
      return '<div class="InCopy"><h2 class="InTitle" id="InTitle">Bring in your people</h2><p class="InText">Invite your team with their Google email. Each person gets a role, and the role decides what they can change. Tap a role to see what it can do.</p><div class="InSeg" role="tablist" aria-label="Roles">' + ['admin', 'manager', 'staff'].map(function (K2) {
        return '<button type="button" role="tab" aria-selected="' + (Role === K2) + '" data-role="' + K2 + '">' + ROLES[K2].name + '</button>';
      }).join('') + '</div><ul class="InCan">' + R.can.map(function (C) { return '<li>' + I.check + '<span>' + Esc(C) + '</span></li>'; }).join('') + '</ul><p class="InHint">Managers never manage other managers. Only the admin does.</p></div><div class="InStage"><ul class="InTeam" aria-label="An example team">' + TEAM.map(function (P) {
        return '<li class="' + (P[2] === Role ? 'IsOn' : '') + '"><span class="InAv">' + P[0] + '</span><span class="InWho"><b>' + Esc(P[1]) + '</b><small>' + ROLES[P[2]].name + '</small></span></li>';
      }).join('') + '</ul></div>';
    }
    if (K === 'teams') {
      var Co = Space === 'company';
      return '<div class="InCopy"><h2 class="InTitle" id="InTitle">Work as a team</h2><p class="InText">Turn your account into a company and everyone works from the same units, jobs and costs. It’s all kept in your own Google Drive, shared only with the people you invite. Your personal space stays yours.</p><div class="InSeg" role="tablist" aria-label="Workspace"><button type="button" role="tab" aria-selected="' + !Co + '" data-space="personal">Personal</button><button type="button" role="tab" aria-selected="' + Co + '" data-space="company">Company</button></div><p class="InHint">Switch between them any time on the Account page.</p></div><div class="InStage"><div class="InSpace">' +
        [['Branding on documents', Co ? 'The company’s' : 'Yours'], ['Units and buildings', Co ? 'Shared with the team' : 'Just you'], ['Work orders and costs', Co ? 'Shared, approved by managers' : 'Just you'], ['Saved in', Co ? 'The admin’s Google Drive' : 'Your Google Drive'], ['Who can see it', Co ? 'People you invite' : 'Only you']].map(function (Row) {
          return '<div class="InSpaceRow"><span>' + Esc(Row[0]) + '</span><b>' + Esc(Row[1]) + '</b></div>';
        }).join('') + '</div></div>';
    }
    var N = TASKS.filter(function (T, J) { return Done[J]; }).length;
    return '<div class="InCopy"><h2 class="InTitle" id="InTitle">Run bigger jobs in Project Manager</h2><p class="InText">Renovations, refreshes and anything that takes more than a day: tasks, notes, logs and tags in one board. Try it: tick these off.</p><div class="InProg" aria-hidden="true"><i style="width:' + Math.round(N / TASKS.length * 100) + '%"></i></div><p class="InHint" aria-live="polite">' + (N === TASKS.length ? 'All done. That’s the idea.' : N + ' of ' + TASKS.length + ' done') + '</p></div><div class="InStage"><div class="InBoard"><p class="InBoardHead">Unit 101 refresh</p><ul>' + TASKS.map(function (T, J) {
      return '<li><button type="button" class="InTask' + (Done[J] ? ' IsDone' : '') + '" aria-pressed="' + !!Done[J] + '" data-task="' + J + '"><span class="InTick">' + I.check + '</span><span>' + Esc(T) + '</span></button></li>';
    }).join('') + '</ul></div></div>';
  }
  function Action(K) {
    if (K === 'members' || K === 'teams') return '<a class="Btn BtnGhost" href="' + ROOT + 'company.html">' + (K === 'members' ? 'Invite people' : 'Set up your company') + '</a>';
    if (K === 'project') return '<a class="Btn BtnGhost" href="' + ROOT + 'tools/project-flow/index.html">Open Project Manager</a>';
    return '';
  }
  function Paint(Focus) {
    var K = STEPS[At].key;
    Root.querySelectorAll('.InStep').forEach(function (B, J) {
      B.setAttribute('aria-selected', String(J === At));
      B.tabIndex = J === At ? 0 : -1;
      B.classList.toggle('IsPast', J < At);
    });
    var Pane = Root.querySelector('.InPane');
    Pane.className = 'InPane InPane' + K.charAt(0).toUpperCase() + K.slice(1);
    Pane.setAttribute('aria-labelledby', 'InStep' + At);
    Pane.innerHTML = Panel(K);
    Root.querySelector('.InMore').innerHTML = Action(K);
    Root.querySelector('.InBack').hidden = At === 0;
    var Next = Root.querySelector('.InNext');
    Next.innerHTML = At === STEPS.length - 1 ? 'Start using VEYA' : 'Next' + I.arrow;
    Root.querySelector('.InCount').textContent = 'Step ' + (At + 1) + ' of ' + STEPS.length;
    Wire(K);
    if (Focus) {
      var F = Root.querySelector(Focus);
      if (F) F.focus({ preventScroll: true });
    }
  }
  function Go(N, Focus) {
    At = Math.max(0, Math.min(STEPS.length - 1, N));
    Paint(Focus);
  }
  function Wire(K) {
    var S = Settings();
    if (K === 'brand' && S) {
      var Name = Root.querySelector('#InName');
      if (Name) Name.addEventListener('input', function () {
        S.set({ companyName: Name.value.trim() });
        var Mark = Root.querySelector('.InDocMark'), Foot = Root.querySelector('.InDocFoot span');
        var B = Brand();
        if (!B.logo) Mark.innerHTML = B.name ? '<b>' + Esc(B.name) + '</b>' : '<span class="InVeya"><img src="' + ROOT + 'assets/veya-logo.svg" alt=""><b>VEYA</b></span>';
        if (Foot) Foot.textContent = B.name || 'VEYA';
      });
      var Logo = Root.querySelector('#InLogo');
      if (Logo) Logo.addEventListener('change', function () {
        var F = Logo.files && Logo.files[0];
        if (!F) return;
        Logo.value = '';
        S.ReadLogo(F).then(function (Src) {
          S.set({ logo: Src });
          Paint('#InName');
        }, function (Err) {
          Root.querySelector('.InHint').textContent = (Err && Err.message) || 'That logo couldn’t be used.';
        });
      });
      var Off = Root.querySelector('#InLogoOff');
      if (Off) Off.addEventListener('click', function () {
        S.set({ logo: '' });
        Paint('#InName');
      });
    }
    if (K === 'colour') Root.querySelectorAll('.InSw').forEach(function (B) {
      B.addEventListener('click', function () {
        if (S) S.set({ accent: B.getAttribute('data-hex') || null });
        Root.querySelectorAll('.InSw').forEach(function (X) { X.setAttribute('aria-checked', String(X === B)); });
      });
    });
    Root.querySelectorAll('[data-role]').forEach(function (B) {
      B.addEventListener('click', function () {
        Role = B.getAttribute('data-role');
        Paint('[data-role="' + Role + '"]');
      });
    });
    Root.querySelectorAll('[data-space]').forEach(function (B) {
      B.addEventListener('click', function () {
        Space = B.getAttribute('data-space');
        Paint('[data-space="' + Space + '"]');
      });
    });
    Root.querySelectorAll('[data-task]').forEach(function (B) {
      B.addEventListener('click', function () {
        var J = +B.getAttribute('data-task');
        Done[J] = !Done[J];
        Paint('[data-task="' + J + '"]');
      });
    });
  }
  function OnKey(E) {
    if (!Root) return;
    if (E.key === 'Escape') {
      E.preventDefault();
      Close();
      return;
    }
    if (E.key === 'Tab') {
      var F = Array.prototype.filter.call(Root.querySelectorAll('button:not([disabled]):not([tabindex="-1"]), a[href], input:not([type="file"]), label[for], [tabindex="0"]'), function (X) { return X.offsetParent !== null; });
      if (!F.length) return;
      if (E.shiftKey && document.activeElement === F[0]) {
        E.preventDefault();
        F[F.length - 1].focus();
      } else if (!E.shiftKey && document.activeElement === F[F.length - 1]) {
        E.preventDefault();
        F[0].focus();
      }
    }
    var Step = E.target.closest && E.target.closest('.InStep');
    if (Step && /^Arrow(Up|Down|Left|Right)$/.test(E.key)) {
      E.preventDefault();
      var N = (At + (/Up|Left/.test(E.key) ? -1 : 1) + STEPS.length) % STEPS.length;
      Go(N, '#InStep' + N);
    }
  }
  function Open(Start) {
    if (Root) return;
    LastFocus = document.activeElement;
    At = Start || 0;
    Root = document.createElement('div');
    Root.className = 'Intro';
    Root.innerHTML = '<div class="InBox" role="dialog" aria-modal="true" aria-labelledby="InHead"><button type="button" class="InClose" aria-label="Close the introduction" title="Close">' + I.close + '</button><aside class="InRail"><div class="InHello"><img src="' + ROOT + 'assets/veya-logo.svg" alt="" width="34" height="34"><div><p class="InHelloK">Welcome to VEYA</p><h2 class="InHelloT" id="InHead">A quick look around</h2></div></div><div class="InSteps" role="tablist" aria-label="Introduction steps" aria-orientation="vertical">' + STEPS.map(function (S, J) {
      return '<button type="button" class="InStep" role="tab" id="InStep' + J + '" aria-selected="false" tabindex="-1">' + '<span class="InStepIcon">' + S.icon + '</span><span class="InStepText">' + Esc(S.label) + (S.key1 ? '<em>Key</em>' : '') + '</span></button>';
    }).join('') + '</div><a class="InOpen" href="https://github.com/VEYA-OFFICE" target="_blank" rel="noopener">' + I.code + '<span><b>VEYA is open source</b><small>Read the code on GitHub</small></span></a></aside><section class="InMain"><div class="InPane" role="tabpanel"></div><footer class="InFoot"><span class="InCount"></span><span class="InMore"></span><span class="InNav"><button type="button" class="Btn BtnGhost InBack">Back</button><button type="button" class="Btn InNext"></button></span></footer></section></div>';
    document.body.appendChild(Root);
    document.documentElement.classList.add('InOpen');
    requestAnimationFrame(function () { if (Root) Root.classList.add('IsOpen'); });
    Root.querySelector('.InClose').addEventListener('click', Close);
    Root.addEventListener('mousedown', function (E) { if (E.target === Root) Close(); });
    Root.querySelectorAll('.InStep').forEach(function (B, J) {
      B.addEventListener('click', function () { Go(J); });
    });
    Root.querySelector('.InBack').addEventListener('click', function () { Go(At - 1); });
    Root.querySelector('.InNext').addEventListener('click', function () {
      if (At === STEPS.length - 1) Close();
      else Go(At + 1);
    });
    document.addEventListener('keydown', OnKey, true);
    MarkSeen();
    Paint('#InStep' + At);
  }
  function Close() {
    if (!Root) return;
    var R = Root;
    Root = null;
    document.removeEventListener('keydown', OnKey, true);
    document.documentElement.classList.remove('InOpen');
    R.classList.remove('IsOpen');
    setTimeout(function () { R.remove(); }, 200);
    if (LastFocus && LastFocus.focus) LastFocus.focus({ preventScroll: true });
  }
  window.Veya = window.Veya || {};
  window.Veya.intro = { open: Open, close: Close, seen: Seen };

  function Auto() {
    var Tour = document.getElementById('TourBtnSide');
    if (Tour) Tour.addEventListener('click', function () { Open(0); });
    var Forced = /[?&]tour\b/.test(location.search);
    if (!Forced && Seen()) return;
    if (/[?&](code|state|error)=/.test(location.search) || /access_token=/.test(location.hash)) return;
    setTimeout(function () {
      if (document.querySelector('.ModalOverlay.IsOpen, .Vp, .Intro')) return;
      Open(0);
    }, 700);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', Auto);
  else Auto();
})();
