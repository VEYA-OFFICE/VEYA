(function () {
  'use strict';

  var V = window.Veya || {},
    S = V.settings,
    F = V.finder,
    T = V.theme;
  function CurrentTool() {
    var Here = decodeURIComponent(location.pathname);
    var Id = new URLSearchParams(location.search).get('id');
    var Base = null;
    for (var I = 0; I < (window.TOOLS || []).length; I++) {
      var T = TOOLS[I],
        Path = T.url.split('?')[0];
      if (Here.slice(-Path.length) !== Path) continue;
      if (T.custom && Id && T.id === 'checklist-' + Id) return T;
      if (!T.custom && !Base) Base = T;
    }
    return Base;
  }
  function StarButton(Tool) {
    var B = document.createElement('button');
    B.type = 'button';
    B.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/></svg>';
    function Paint() {
      var On = S.IsPinned(Tool.id);
      B.className = 'TopbarIcon' + (On ? ' IsOn' : '');
      B.setAttribute('aria-pressed', String(On));
      B.title = On ? 'Remove from favourites' : 'Add to favourites';
      B.setAttribute('aria-label', B.title);
    }
    Paint();
    B.addEventListener('click', function () {
      S.TogglePin(Tool.id);
      Paint();
    });
    return B;
  }
  function Init() {
    var Tool = CurrentTool();
    if (Tool && S) S.PushRecent(Tool.id);
    var Bar = document.querySelector('.Topbar') || document.getElementById('Topbar');
    if (!Bar) return;
    var Right = Bar.querySelector('.TopbarRight');
    if (!Right) {
      Right = document.createElement('div');
      Right.className = 'TopbarRight';
      Bar.appendChild(Right);
    }
    if (F) Right.appendChild(F.button());
    if (Tool && S) Right.appendChild(StarButton(Tool));
    if (T) Right.appendChild(T.button());
    var Crumbs = Bar.querySelector('.TopbarBreadcrumb');
    if (!Crumbs) return;
    var Pages = Crumbs.querySelectorAll('.TopbarBcPage');
    var Last = Pages[Pages.length - 1];
    if (Last && !document.querySelector('h1')) {
      Last.setAttribute('role', 'heading');
      Last.setAttribute('aria-level', '1');
    }
    if (Tool) {
      var Icon = document.createElement('span');
      Icon.className = 'TopbarToolIcon';
      Icon.style.setProperty('--tone', 'var(--tag-' + F.tone(Tool) + ')');
      Icon.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + Tool.icon + '</svg>';
      Crumbs.insertBefore(Icon, Crumbs.firstChild);
      if (Tool.short && !Tool.custom) {
        var About = document.createElement('p');
        About.className = 'TopbarAbout';
        About.textContent = Tool.short;
        About.title = Tool.desc;
        Crumbs.parentNode.appendChild(About);
      }
    }
  }
  try {
    Init();
  } catch (E) {}
  try {
    var TypedTimer = null;
    var SaveSoon = function (E) {
      var T = E && E.target;
      if (!T || !/^(INPUT|TEXTAREA|SELECT)$/.test(T.tagName) || T.closest('.Finder, [data-no-autosave]')) return;
      if (typeof window.SaveForm !== 'function') return;
      clearTimeout(TypedTimer);
      TypedTimer = setTimeout(function () {
        try { window.SaveForm(true); } catch (X) {}
      }, 1200);
    };
    document.addEventListener('input', SaveSoon, true);
    document.addEventListener('change', SaveSoon, true);
  } catch (E) {}
  try {
    var MW = window.Veya && window.Veya.store && window.Veya.store.MadeWith;
    if (MW && !document.querySelector('body > .VeyaMadeWith')) {
      var St = document.createElement('style');
      St.textContent = '.VeyaMadeWith{display:none}@media print{' + MW.css.replace('}', ';display:block!important;visibility:visible!important}') + '.VeyaMadeWith a{visibility:visible!important}' + '}';
      document.head.appendChild(St);
      document.body.insertAdjacentHTML('beforeend', MW.html);
    }
  } catch (E) {}
  try {
    var Me = document.currentScript && document.currentScript.src;
    if (Me && !(window.Veya && window.Veya.drive) && !document.querySelector('script[src$="drive.js"]')) {
      var D = document.createElement('script');
      D.src = Me.replace(/tool-chrome\.js(\?.*)?$/, 'drive.js');
      document.head.appendChild(D);
    }
    if (Me && !(window.Veya && window.Veya.pdfFile) && !document.querySelector('script[src$="pdf-file.js"]')) {
      var P = document.createElement('script');
      P.src = Me.replace(/tool-chrome\.js(\?.*)?$/, 'pdf-file.js');
      document.head.appendChild(P);
    }
  } catch (E) {}
})();
