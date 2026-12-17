(function () {
  'use strict';

  var Store = window.Veya && window.Veya.store;
  var Root = document.documentElement;
  function Saved() {
    try {
      return Store ? Store.scope('').GetText('veyaTheme', '') : '';
    } catch (E) {
      return '';
    }
  }
  function DevicePref() {
    try {
      return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch (E) {
      return 'light';
    }
  }
  function Get() {
    return Root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  function Apply(T) {
    Root.setAttribute('data-theme', T === 'dark' ? 'dark' : 'light');
  }
  Apply(Saved() || DevicePref());
  (function () {
    try {
      var Hex = Store ? Store.AppSettings().accent : null;
      if (!Hex) return;
      var H = String(Hex).replace('#', '');
      if (H.length === 3) H = H.split('').map(function (C) {
        return C + C;
      }).join('');
      var N = parseInt(H, 16),
        R = N >> 16 & 255,
        G = N >> 8 & 255,
        B = N & 255;
      var D = function (X) {
        return Math.round(X * 0.88);
      };
      Root.style.setProperty('--c-accent', Hex);
      Root.style.setProperty('--c-accent-d', 'rgb(' + D(R) + ',' + D(G) + ',' + D(B) + ')');
      Root.style.setProperty('--c-accent-soft', 'rgba(' + R + ',' + G + ',' + B + ',0.13)');
      Root.style.setProperty('--c-accent-ring', 'rgba(' + R + ',' + G + ',' + B + ',0.30)');
      Root.style.setProperty('--c-on-accent', (R * 299 + G * 587 + B * 114) / 1000 > 150 ? '#14203a' : '#ffffff');
      Root.setAttribute('data-accent', '');
    } catch (E) {}
  })();
  var SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  function Button() {
    var B = document.createElement('button');
    B.type = 'button';
    B.className = 'TopbarIcon';
    function Paint() {
      var Dark = Get() === 'dark';
      B.innerHTML = Dark ? SUN : MOON;
      B.title = Dark ? 'Switch to light' : 'Switch to dark';
      B.setAttribute('aria-label', B.title);
    }
    Paint();
    B.addEventListener('click', function () {
      Toggle();
      Paint();
    });
    return B;
  }
  function Toggle() {
    var Next = Get() === 'dark' ? 'light' : 'dark';
    Apply(Next);
    if (Store) Store.prefs.setTheme(Next);
    return Next;
  }
  window.Veya = window.Veya || {};
  window.Veya.theme = {
    get: Get,
    toggle: Toggle,
    button: Button
  };
})();
