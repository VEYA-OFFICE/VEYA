(function () {
  'use strict';

  var DRIFT = -0.022;
  var PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14M15 5v14"/></svg>';
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  function Mount(Host, Tools, CardHtml) {
    if (Tools.length < 2) {
      Host.hidden = true;
      return;
    }
    var Still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var Pass = function (Copy) {
      return '<ul class="RailSet"' + (Copy ? ' aria-hidden="true"' : '') + '>' + Tools.map(function (T) {
        return '<li>' + CardHtml(T, Copy) + '</li>';
      }).join('') + '</ul>';
    };
    Host.innerHTML = '<div class="RailWindow"><div class="RailTrack">' + Pass(false) + (Still ? '' : Pass(true)) + '</div></div>' + (Still ? '' : '<button type="button" class="RailPause"></button>');
    if (Still) {
      Host.classList.add('IsStill');
      return;
    }
    var Win = Host.querySelector('.RailWindow');
    var Track = Host.querySelector('.RailTrack');
    var First = Host.querySelector('.RailSet');
    var Btn = Host.querySelector('.RailPause');
    var X = 0,
      V = DRIFT,
      Last = 0,
      Raf = 0;
    var Paused = false,
      Hover = false,
      Focus = false,
      Seen = true;
    var Drag = null,
      Moved = false;
    function LoopWidth() {
      return First.offsetWidth || 1;
    }
    function Frame(Now) {
      var Dt = Last ? Math.min(Now - Last, 50) : 16;
      Last = Now;
      if (!Drag) {
        var Target = Paused || Hover || Focus ? 0 : DRIFT;
        V += (Target - V) * Math.min(1, Dt * 0.004);
        X += V * Dt;
      } else {
        V *= 0.92;
      }
      var W = LoopWidth();
      X = (X % W - W) % W;
      Track.style.transform = 'translate3d(' + X.toFixed(2) + 'px,0,0)';
      var Idle = !Drag && Math.abs(V) < 0.0005 && (Paused || Hover || Focus);
      Raf = Seen && !Idle ? requestAnimationFrame(Frame) : 0;
    }
    function Wake() {
      if (!Raf && Seen) {
        Last = 0;
        Raf = requestAnimationFrame(Frame);
      }
    }
    Host.addEventListener('mouseenter', function () {
      Hover = true;
      Wake();
    });
    Host.addEventListener('mouseleave', function () {
      Hover = false;
      Wake();
    });
    First.addEventListener('focusin', function (E) {
      if (!E.target.matches(':focus-visible')) return;
      Focus = true;
      V = 0;
      Win.scrollLeft = 0;
      var Li = E.target.closest('li');
      X = -Math.max(0, Li.offsetLeft - 60);
      Wake();
    });
    First.addEventListener('focusout', function () {
      Focus = false;
      Wake();
    });
    Win.addEventListener('pointerdown', function (E) {
      if (E.button) return;
      Drag = {
        id: E.pointerId,
        from: E.clientX,
        x0: X,
        lastX: E.clientX,
        lastT: performance.now()
      };
      Moved = false;
      Wake();
    });
    window.addEventListener('pointermove', function (E) {
      if (!Drag || E.pointerId !== Drag.id) return;
      var Dx = E.clientX - Drag.from;
      if (Math.abs(Dx) > 6 && !Moved) {
        Moved = true;
        Host.classList.add('IsDragging');
      }
      var Now = performance.now(),
        Dt = Now - Drag.lastT;
      if (Dt > 4) {
        V = V * 0.4 + (E.clientX - Drag.lastX) / Dt * 0.6;
        Drag.lastX = E.clientX;
        Drag.lastT = Now;
      }
      X = Drag.x0 + Dx;
    });
    function Drop(E) {
      if (!Drag || E.pointerId !== Drag.id) return;
      Drag = null;
      V = Math.max(-2.5, Math.min(2.5, V));
      Host.classList.remove('IsDragging');
    }
    window.addEventListener('pointerup', Drop);
    window.addEventListener('pointercancel', Drop);
    Win.addEventListener('click', function (E) {
      if (Moved) {
        E.preventDefault();
        E.stopPropagation();
        Moved = false;
      }
    }, true);
    Win.addEventListener('dragstart', function (E) {
      E.preventDefault();
    });
    Win.addEventListener('wheel', function (E) {
      var Dx = E.deltaX;
      if (E.shiftKey && !Dx) Dx = E.deltaY;
      if (!Dx || (!E.shiftKey && Math.abs(Dx) <= Math.abs(E.deltaY))) return;
      E.preventDefault();
      var Unit = E.deltaMode === 1 ? 16 : E.deltaMode === 2 ? Win.clientWidth : 1;
      X -= Dx * Unit;
      V = 0;
      Wake();
    }, { passive: false });
    function Paint() {
      Btn.innerHTML = Paused ? PLAY : PAUSE;
      Btn.setAttribute('aria-label', Paused ? 'Start the moving pictures' : 'Pause the moving pictures');
      Btn.title = Paused ? 'Start' : 'Pause';
    }
    Btn.addEventListener('click', function () {
      Paused = !Paused;
      Paint();
      Wake();
      document.dispatchEvent(new CustomEvent('veya:motion', {
        detail: {
          paused: Paused
        }
      }));
    });
    Paint();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (Es) {
        Seen = Es[Es.length - 1].isIntersecting;
        Wake();
      }).observe(Host);
    }
    Wake();
  }
  window.Veya = window.Veya || {};
  window.Veya.rail = {
    Mount: Mount
  };
})();
