(function () {
  'use strict';
  var PICS = ['invoices', 'turnover', 'compliance', 'projects', 'statements', 'checklist', 'shopping', 'unitguide'];
  var DIR = 'assets/home/backdrop/';
  var DRIFT = 0.014;
  var RATIO = 740 / 1120;
  function Theme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  function Src(Name, Th) {
    return DIR + Name + '-' + Th + '.webp';
  }
  function Mount(Host, Hero) {
    if (!Host || !Hero) return;
    var Still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var Plane = document.createElement('div');
    Plane.className = 'StartArtPlane';
    Host.appendChild(Plane);
    var Rows = [];
    var Kick = 0;
    var Go = 1;
    var Paused = false,
      Seen = true,
      Raf = 0,
      Last = 0;
    var Drag = null,
      ShownTheme = Theme();
    function SetHtml(Start) {
      var Html = '';
      for (var I = 0; I < PICS.length; I++) {
        var N = PICS[(Start + I) % PICS.length];
        Html += '<div class="StartArtCard"><img src="' + Src(N, ShownTheme) + '" data-pic="' + N + '" alt="" width="840" height="555" decoding="async" draggable="false"></div>';
      }
      return '<div class="StartArtSet">' + Html + '</div>';
    }
    var Probe = document.createElement('div');
    Probe.className = 'StartArtCard StartArtProbe';
    Host.appendChild(Probe);
    function RowsNeeded() {
      var Card = Probe.offsetWidth || 300;
      var RowH = Card * RATIO + 22;
      var Tall = Host.offsetHeight * 1.3;
      return Math.max(2, Math.min(7, Math.ceil(Tall / RowH)));
    }
    function Build() {
      var N = RowsNeeded();
      if (N === Rows.length) return;
      var Html = '';
      for (var R = 0; R < N; R++) {
        Html += '<div class="StartArtRow"><div class="StartArtTrack">' + SetHtml(R * 3) + SetHtml(R * 3) + '</div></div>';
      }
      Plane.innerHTML = Html;
      Rows = Array.prototype.map.call(Plane.querySelectorAll('.StartArtRow'), function (El, I) {
        var Track = El.firstChild;
        return {
          el: El,
          track: Track,
          set: Track.firstChild,
          drift: (I % 2 ? 1 : -1) * DRIFT * (1 + I * 0.14),
          x: -(I * 0.37 % 1) * 1000,
          w: 0
        };
      });
      Measure();
      Place();
    }
    function Measure() {
      Rows.forEach(function (R) {
        R.w = R.set.offsetWidth || 1;
      });
    }
    function Place() {
      Rows.forEach(function (R) {
        R.x = (R.x % R.w - R.w) % R.w;
        R.track.style.transform = 'translate3d(' + R.x.toFixed(1) + 'px,0,0)';
      });
    }
    function Stopped() {
      return Paused || !Seen || document.hidden || Hero.classList.contains('IsSearching');
    }
    function Frame(Now) {
      var Dt = Last ? Math.min(Now - Last, 50) : 16;
      Last = Now;
      if (!Drag) {
        Go += ((Stopped() ? 0 : 1) - Go) * Math.min(1, Dt * 0.004);
        Kick += (0 - Kick) * Math.min(1, Dt * 0.003);
        Rows.forEach(function (R) {
          R.x += (R.drift * Go + Kick) * Dt;
        });
      }
      Place();
      var Idle = !Drag && Go < 0.002 && Math.abs(Kick) < 0.0005 && Stopped();
      Raf = Idle ? 0 : requestAnimationFrame(Frame);
    }
    function Wake() {
      if (!Raf && !Still) {
        Last = 0;
        Raf = requestAnimationFrame(Frame);
      }
    }
    var NotEmpty = 'a, button, input, label, select, textarea, kbd, h1, p, .rail, .start__jobs';
    Hero.addEventListener('pointerdown', function (E) {
      if (Still || E.button) return;
      if (E.target.closest(VeyaSel(NotEmpty))) return;
      Drag = {
        id: E.pointerId,
        from: E.clientX,
        lastX: E.clientX,
        lastT: performance.now(),
        x0: Rows.map(function (R) {
          return R.x;
        })
      };
      Kick = 0;
      Hero.classList.add('IsDraggingArt');
      Wake();
    });
    window.addEventListener('pointermove', function (E) {
      if (!Drag || E.pointerId !== Drag.id) return;
      var Dx = E.clientX - Drag.from;
      var Now = performance.now(),
        Dt = Now - Drag.lastT;
      if (Dt > 4) {
        Kick = Kick * 0.4 + (E.clientX - Drag.lastX) / Dt * 0.6;
        Drag.lastX = E.clientX;
        Drag.lastT = Now;
      }
      Rows.forEach(function (R, I) {
        R.x = Drag.x0[I] + Dx;
      });
    });
    function Drop(E) {
      if (!Drag || E.pointerId !== Drag.id) return;
      Drag = null;
      Kick = Math.max(-2.5, Math.min(2.5, Kick));
      Hero.classList.remove('IsDraggingArt');
      Wake();
    }
    window.addEventListener('pointerup', Drop);
    window.addEventListener('pointercancel', Drop);
    document.addEventListener('veya:motion', function (E) {
      Paused = !!(E.detail && E.detail.paused);
      Wake();
    });
    document.addEventListener('visibilitychange', Wake);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (Es) {
        Seen = Es[Es.length - 1].isIntersecting;
        Wake();
      }).observe(Host);
    }
    var WasSearching = false;
    new MutationObserver(function () {
      var S = Hero.classList.contains('IsSearching');
      if (S === WasSearching) return;
      WasSearching = S;
      if (!S) {
        Build();
        Measure();
        Place();
      }
      Wake();
    }).observe(Hero, {
      attributes: true,
      attributeFilter: ['class']
    });
    new MutationObserver(function () {
      var Th = Theme();
      if (Th === ShownTheme) return;
      ShownTheme = Th;
      Plane.querySelectorAll('img[data-pic]').forEach(function (Img) {
        Img.src = Src(Img.getAttribute('data-pic'), Th);
      });
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });
    var SizeTimer = 0;
    function Resized() {
      clearTimeout(SizeTimer);
      SizeTimer = setTimeout(function () {
        Build();
        Measure();
        Place();
      }, 120);
    }
    if ('ResizeObserver' in window) new ResizeObserver(Resized).observe(Host);else window.addEventListener('resize', Resized);
    window.addEventListener('load', function () {
      Measure();
      Place();
    });
    Build();
    if (Still) Host.classList.add('IsStill');
    Wake();
  }
  window.Veya = window.Veya || {};
  window.Veya.backdrop = {
    Mount: Mount
  };
})();
