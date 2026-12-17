(function () {
  'use strict';

  var SERIF = "Georgia,'Iowan Old Style','Times New Roman',serif";
  var SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
  var ROOT = (function () {
    var S = document.currentScript && document.currentScript.src;
    try {
      return S ? new URL('../', S).href : new URL('../../', document.baseURI).href;
    } catch (E) {
      return '../../';
    }
  })();
  var FONTS = {
    'Inter': ['assets/fonts/documents/inter.woff2', '100 900'],
    'Lora': ['assets/fonts/documents/lora.woff2', '400 700'],
    'Figtree': ['assets/fonts/documents/figtree.woff2', '300 900'],
    'Playfair Display': ['assets/fonts/documents/playfair-display.woff2', '400 900'],
    'Montserrat': ['assets/fonts/documents/montserrat.woff2', '100 900'],
    'Mona Sans': ['assets/fonts/mona-sans.woff2', '200 900', '75% 125%']
  };
  var STYLES = {
    classic: {
      name: 'Classic',
      note: 'The original look.',
      head: SERIF,
      body: SANS,
      fonts: [],
      ink: '#1b1b1b',
      text: '#2c2c2c',
      muted: '#6f6a60',
      faint: '#9a9488',
      rule: '#d8d2c4',
      ruleSoft: '#ece7da',
      panel: '#faf8f3',
      panel2: '#efeadf',
      accent: '',
      swatch: '#8a8270'
    },
    harbour: {
      name: 'Harbour',
      note: 'Inter throughout, deep navy, cool grey panels.',
      head: "'Inter'," + SANS,
      body: "'Inter'," + SANS,
      fonts: ['Inter'],
      ink: '#13243f',
      text: '#27313f',
      muted: '#566174',
      faint: '#8a94a5',
      rule: '#cfd7e3',
      ruleSoft: '#e6ebf2',
      panel: '#f6f8fb',
      panel2: '#e9eef5',
      accent: '#1f4e8c'
    },
    ledger: {
      name: 'Ledger',
      note: 'Lora headings, Inter text, forest green.',
      head: "'Lora'," + SERIF,
      body: "'Inter'," + SANS,
      fonts: ['Lora', 'Inter'],
      ink: '#17322a',
      text: '#2a2f2c',
      muted: '#58645d',
      faint: '#8c978f',
      rule: '#cbd8cf',
      ruleSoft: '#e4ebe6',
      panel: '#f6f9f7',
      panel2: '#e6eee8',
      accent: '#1e6b4f'
    },
    studio: {
      name: 'Studio',
      note: 'Figtree throughout, terracotta on sand.',
      head: "'Figtree'," + SANS,
      body: "'Figtree'," + SANS,
      fonts: ['Figtree'],
      ink: '#2b1d17',
      text: '#34302c',
      muted: '#6b5f57',
      faint: '#9b8f87',
      rule: '#e0d2c7',
      ruleSoft: '#efe5dd',
      panel: '#fcf8f5',
      panel2: '#f4e9e0',
      accent: '#a2462b'
    },
    gallery: {
      name: 'Gallery',
      note: 'Playfair Display headings, Figtree text, deep plum.',
      head: "'Playfair Display'," + SERIF,
      body: "'Figtree'," + SANS,
      fonts: ['Playfair Display', 'Figtree'],
      ink: '#2a1620',
      text: '#312a2e',
      muted: '#695c63',
      faint: '#9a8e94',
      rule: '#e1d2d9',
      ruleSoft: '#efe5ea',
      panel: '#fcf8fa',
      panel2: '#f3e8ee',
      accent: '#842a4a'
    },
    signal: {
      name: 'Signal',
      note: 'Montserrat headings, Inter text, bright cobalt.',
      head: "'Montserrat'," + SANS,
      body: "'Inter'," + SANS,
      fonts: ['Montserrat', 'Inter'],
      ink: '#111827',
      text: '#273042',
      muted: '#576072',
      faint: '#8a91a0',
      rule: '#d3d9e4',
      ruleSoft: '#e8ecf3',
      panel: '#f7f9fc',
      panel2: '#e9effb',
      accent: '#2450c8'
    },
    mono: {
      name: 'Mono',
      note: 'Black and grey only. Best for black-and-white printers.',
      head: "'Mona Sans'," + SANS,
      body: "'Mona Sans'," + SANS,
      fonts: ['Mona Sans'],
      ink: '#000000',
      text: '#1a1a1a',
      muted: '#505050',
      faint: '#858585',
      rule: '#c9c9c9',
      ruleSoft: '#e3e3e3',
      panel: '#f7f7f7',
      panel2: '#ebebeb',
      accent: '#000000'
    }
  };
  var ORDER = ['classic', 'harbour', 'ledger', 'studio', 'gallery', 'signal', 'mono'];
  var REPORTS = ORDER.map(function (K) {
    var S = STYLES[K];
    S.key = K;
    return S;
  });
  function FontFaces(Names) {
    return (Names || []).map(function (F) {
      var D = FONTS[F];
      if (!D) return '';
      return '@font-face{font-family:\'' + F + '\';font-style:normal;font-display:block;font-weight:' + D[1] + (D[2] ? ';font-stretch:' + D[2] : '') + ';src:url("' + ROOT + D[0] + '") format("woff2")}';
    }).join('');
  }
  function StyleCss(Key, KeepOwn) {
    var S = STYLES[Key] || STYLES.classic;
    if (KeepOwn && Key === 'classic') return '';
    var A = S.accent;
    return FontFaces(S.fonts) + ':root{--p-head:' + S.head + ';--p-body:' + S.body + ';--p-ink:' + S.ink + ';--p-text:' + S.text + ';--p-muted:' + S.muted + ';--p-faint:' + S.faint + ';--p-rule:' + S.rule + ';--p-rule-soft:' + S.ruleSoft + ';--p-panel:' + S.panel + ';--p-panel-2:' + S.panel2 + ';--p-accent:' + (A || 'var(--veya-accent,' + S.ink + ')') + ';--p-a-line:' + (A || 'var(--veya-accent,' + S.rule + ')') + ';--p-a-rule:' + (A || 'var(--veya-accent,' + S.ink + ')') + ';--p-a-num:' + (A || 'var(--veya-accent,#8a8270)') + '}' + (A ? '.SecHdr{border-bottom-color:' + A + '}.NoteBlk{border-left-color:' + A + '}.Dtbl th{border-bottom-color:' + A + '}' : '');
  }
  function ToolKey() {
    var M = String(location.pathname).match(/tools\/([^\/]+)\//);
    return M ? M[1] : 'app';
  }
  function Remembered(List) {
    var K = null;
    try {
      K = (window.Veya.store.Ns('app').get('reportStyles', {}) || {})[ToolKey()];
    } catch (E) {}
    return List.some(function (S) {
      return S.key === K;
    }) ? K : List[0].key;
  }
  function Remember(Key) {
    try {
      var St = window.Veya.store.Ns('app'),
        All = St.get('reportStyles', {}) || {};
      All[ToolKey()] = Key;
      St.set('reportStyles', All);
    } catch (E) {}
  }
  function DocName(Base) {
    var Pre = 'VEYA';
    try {
      var S = window.Veya.store.AppSettings();
      if (S && typeof S.docPrefix === 'string' && S.docPrefix.trim()) Pre = S.docPrefix.trim();
    } catch (E) {}
    return Pre + '-' + String(Base || 'Document').replace(/[\\/:*?"<>|]+/g, '').trim().replace(/\s+/g, '-');
  }
  function ToolName() {
    var Id = ToolKey();
    try {
      for (var I = 0; I < TOOLS.length; I++) if (TOOLS[I].id === Id) return TOOLS[I].name;
    } catch (E) {}
    return document.title.split(/[—|·]/)[0].trim() || 'Printout';
  }
  function Esc(S) {
    return String(S == null ? '' : S).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function FromHtml(Html) {
    return function (Key) {
      var Tag = '<style id="VeyaStyle">' + StyleCss(Key) + '</style>';
      return /<\/head>/i.test(Html) ? Html.replace(/<\/head>/i, Tag + '</head>') : Tag + Html;
    };
  }
  function FromElement(El, ExtraCss) {
    if (typeof El === 'string') El = document.querySelector(VeyaSel(El));
    return function (Key) {
      var Links = Array.prototype.map.call(document.querySelectorAll('link[rel="stylesheet"]'), function (L) {
        return '<link rel="stylesheet" href="' + Esc(L.href) + '">';
      }).join('');
      var Inline = Array.prototype.map.call(document.querySelectorAll('head style'), function (S) {
        return S.id === 'VeyaPrintUi' ? '' : '<style>' + S.textContent + '</style>';
      }).join('');
      var Accent = document.documentElement.style.cssText ? '<style>:root{' + document.documentElement.style.cssText + '}</style>' : '';
      var Id = El && El.id ? '#' + El.id : '';
      return '<!DOCTYPE html><html lang="en" data-theme="light"><head><meta charset="UTF-8"><base href="' + Esc(document.baseURI) + '">' + Links + Inline + Accent + '<style>html,body{background:#fff!important;margin:0;padding:0}' + (Id ? Id + '{display:block!important}' : '') + (ExtraCss || '') + '</style><style id="VeyaStyle">' + StyleCss(Key, true) + '</style></head><body class="IsPaper">' + (El ? El.outerHTML : '') + '</body></html>';
    };
  }
  var IconX = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  var IconDrive = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 3h7l6 10.5-3.5 6h-12L2.5 13.5z"/><path d="M8.5 3 12 9.5M15.5 3 9 14.5h12.5M6 19.5l6-10"/></svg>';
  var IconPrint = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><path d="M7 14h10v7H7z"/></svg>';
  function LoadUi() {
    if (document.getElementById('VeyaPrintCss')) return;
    var L = document.createElement('link');
    L.id = 'VeyaPrintCss';
    L.rel = 'stylesheet';
    L.href = ROOT + 'ui/print.css';
    document.head.appendChild(L);
    var All = Object.keys(FONTS);
    var St = document.createElement('style');
    St.id = 'VeyaPrintUi';
    St.textContent = FontFaces(All);
    document.head.appendChild(St);
  }
  function Swatches(S) {
    var List = S.swatches || [S.ink, S.accent || S.swatch || S.muted, S.muted, S.rule, S.panel2];
    return List.map(function (C) {
      return '<i style="background:' + Esc(C) + '"></i>';
    }).join('');
  }
  var PdfLoading = null;
  function PdfReady() {
    if (window.Veya.pdfFile) return Promise.resolve(window.Veya.pdfFile);
    if (!PdfLoading) {
      PdfLoading = new Promise(function (Resolve, Reject) {
        var S = document.createElement('script');
        S.src = ROOT + 'core/pdf-file.js';
        S.onload = function () { Resolve(window.Veya.pdfFile); };
        S.onerror = function () {
          PdfLoading = null;
          Reject({ code: 'load' });
        };
        document.head.appendChild(S);
      });
    }
    return PdfLoading;
  }
  function DriveOn() {
    var D = window.Veya.drive;
    try {
      return !!(D && D.state && D.state().connected);
    } catch (E) {
      return false;
    }
  }
  function Why(E) {
    return window.Veya.pdfFile ? window.Veya.pdfFile.why(E) : 'The PDF couldn’t be saved to Drive.';
  }
  function SaveToDrive(Html, Name) {
    return PdfReady().then(function (P) {
      return P.save(Html, Name);
    });
  }
  function Notify(Text, Link, Bad) {
    LoadUi();
    var Old = document.querySelector('.VpToast');
    if (Old) Old.remove();
    var T = document.createElement('div');
    T.className = 'VpToast' + (Bad ? ' IsBad' : '');
    T.setAttribute('role', 'status');
    T.innerHTML = '<span>' + Esc(Text) + '</span>' + (Link ? '<a href="' + Esc(Link) + '" target="_blank" rel="noopener">Open</a>' : '') + '<button type="button" aria-label="Dismiss">' + IconX + '</button>';
    T.querySelector('button').addEventListener('click', function () { T.remove(); });
    document.body.appendChild(T);
    setTimeout(function () { if (T.parentNode) T.remove(); }, Bad ? 12000 : 8000);
  }
  var BusyNow = false;
  function Busy(On) { BusyNow = On; }
  var Snap = null;
  window.addEventListener('beforeprint', function () {
    Snap = null;
    if (BusyNow || !DriveOn() || !window.Veya.pdfFile) return;
    try {
      Snap = { html: window.Veya.pdfFile.snapshot(), name: window.Veya.print.nextName || DocName(ToolName() + '-' + new Date().toISOString().slice(0, 10)) };
    } catch (E) {}
    window.Veya.print.nextName = '';
  });
  window.addEventListener('afterprint', function () {
    var S = Snap;
    Snap = null;
    if (!S) return;
    setTimeout(function () {
      SaveToDrive(S.html, S.name).then(function (R) {
        Notify('A PDF copy is saved in Google Drive.', R.link);
      }, function (E) {
        Notify(Why(E), null, true);
      });
    }, 50);
  });
  var OpenNow = null;
  function Open(Opts) {
    if (OpenNow) OpenNow.close();
    LoadUi();
    var Styles = Opts.styles && Opts.styles.length ? Opts.styles : REPORTS;
    var Current = Remembered(Styles);
    var Paper = Opts.paper || {};
    var LastFocus = document.activeElement;
    var Root = document.createElement('div');
    Root.className = 'Vp';
    Root.innerHTML = '<div class="VpDialog" role="dialog" aria-modal="true" aria-labelledby="VpTitle"><header class="VpHead"><div><h2 class="VpTitle" id="VpTitle">Print or save as PDF</h2><p class="VpSub">' + Esc(Opts.label || ToolName()) + ': pick a style. The preview is exactly what prints.</p></div><button type="button" class="VpX" data-vp="close" aria-label="Close">' + IconX + '</button></header><div class="VpBody"><div class="VpStyles" role="radiogroup" aria-label="Style">' + Styles.map(function (S, I) {
      return '<button type="button" class="VpStyle" role="radio" data-key="' + Esc(S.key) + '" aria-checked="false" tabindex="-1"><span class="VpAa" style="font-family:' + Esc(S.head || SANS) + ';color:' + Esc(S.ink || '#1b1b1b') + '">Aa</span><span class="VpMeta"><span class="VpName"><b>' + (I < 9 ? '0' + (I + 1) : I + 1) + '</b>' + Esc(S.name) + '</span><span class="VpNote">' + Esc(S.note || '') + '</span><span class="VpSw">' + Swatches(S) + '</span></span></button>';
    }).join('') + '</div><div class="VpStage"><iframe class="VpFrame" title="Preview of the printout"></iframe><div class="VpBusy" aria-hidden="true"></div></div></div><footer class="VpFoot"><p class="VpTip">In the print dialog, choose <b>Save as PDF</b> to keep a file, and turn off <b>Headers and footers</b>.</p><div class="VpActions"><button type="button" class="VpBtn" data-vp="close">Cancel</button><button type="button" class="VpBtn" data-vp="drive" title="Make a PDF of this and keep it in your Google Drive">' + IconDrive + '<span>Save PDF to Drive</span></button><button type="button" class="VpBtn VpBtnGo" data-vp="print">' + IconPrint + '<span>Print or save PDF</span></button></div></footer></div>';
    document.body.appendChild(Root);
    document.documentElement.classList.add('VpOpen');
    var Frame = Root.querySelector('.VpFrame');
    var Stage = Root.querySelector('.VpStage');
    var Buttons = Array.prototype.slice.call(Root.querySelectorAll('.VpStyle'));
    function PreviewCss() {
      var W = Stage.clientWidth || 700;
      var PageW = Paper.width === 'letter' ? 816 : 794;
      var Zoom = Math.min(0.9, (W - 64) / PageW);
      return '<style media="screen">html{zoom:' + Zoom.toFixed(3) + ';background:#dfe3ea!important;min-height:100%}body{box-sizing:border-box;width:' + PageW + 'px;min-height:1123px;margin:24px auto 40px!important;padding:' + (Paper.margin || '16mm 15mm') + '!important;background:#fff!important;box-shadow:0 1px 3px rgba(20,38,77,.12),0 18px 40px -18px rgba(20,38,77,.35)}.Cover{min-height:900px!important}.PdfFooter{position:static!important;margin:28px 0 0}</style>';
    }
    var Token = 0;
    function Show(Key) {
      Current = Key;
      Buttons.forEach(function (B) {
        var On = B.getAttribute('data-key') === Key;
        B.setAttribute('aria-checked', String(On));
        B.tabIndex = On ? 0 : -1;
      });
      var Y = 0;
      try {
        Y = Frame.contentWindow.scrollY / Math.max(1, Frame.contentDocument.documentElement.scrollHeight);
      } catch (E) {}
      var Mine = ++Token;
      Stage.classList.add('IsBusy');
      var Html = Opts.build(Key);
      if (window.Veya.store && window.Veya.store.AddMadeWith) Html = window.Veya.store.AddMadeWith(Html);
      Html = /<\/head>/i.test(Html) ? Html.replace(/<\/head>/i, PreviewCss() + '</head>') : PreviewCss() + Html;
      Frame.onload = function () {
        if (Mine !== Token) return;
        try {
          var D = Frame.contentDocument;
          D.title = Opts.title || 'VEYA';
          D.addEventListener('keydown', function (E) {
            if (E.key === 'Escape') {
              E.preventDefault();
              Close();
            }
          });
          var Done = function () {
            if (Mine !== Token) return;
            try {
              Frame.contentWindow.scrollTo(0, Y * D.documentElement.scrollHeight);
            } catch (E) {}
            Stage.classList.remove('IsBusy');
          };
          (D.fonts && D.fonts.ready ? D.fonts.ready : Promise.resolve()).then(Done, Done);
        } catch (E) {
          Stage.classList.remove('IsBusy');
        }
      };
      Frame.srcdoc = Html;
    }
    function Ready() {
      var D = Frame.contentDocument;
      var Imgs = Array.prototype.filter.call(D.images, function (I) {
        return !I.complete;
      });
      return Promise.all([D.fonts ? D.fonts.ready : null].concat(Imgs.map(function (I) {
        return new Promise(function (R) {
          I.addEventListener('load', R);
          I.addEventListener('error', R);
        });
      }))).then(function () {
        return new Promise(function (R) {
          setTimeout(R, 120);
        });
      });
    }
    var Tip = Root.querySelector('.VpTip'),
      TipWas = Tip.innerHTML;
    function Status(Text, Link, Bad) {
      Tip.innerHTML = Esc(Text) + (Link ? ' <a href="' + Esc(Link.href) + '" target="_blank" rel="noopener">' + Esc(Link.text) + '</a>' : '');
      Tip.classList.toggle('IsBad', !!Bad);
      Tip.classList.toggle('IsOn', true);
    }
    function DocHtml() {
      var Html = Opts.build(Current);
      return window.Veya.store && window.Veya.store.AddMadeWith ? window.Veya.store.AddMadeWith(Html) : Html;
    }
    var Saving = false;
    function ToDrive(Quiet) {
      if (Saving) return;
      if (!DriveOn()) {
        if (!Quiet) Status('Connect Google Drive to save PDFs there.', { href: ROOT + 'account.html', text: 'Account page' }, true);
        return;
      }
      Saving = true;
      var Btn = Root.querySelector('[data-vp="drive"]');
      if (Btn) Btn.disabled = true;
      Status(Quiet ? 'Saving a copy to Google Drive…' : 'Making the PDF and saving it to Google Drive…');
      SaveToDrive(DocHtml(), Opts.title || DocName(ToolName())).then(function (R) {
        Status('Saved to Google Drive.', { href: R.link, text: 'Open it' });
        if (!document.body.contains(Root)) Notify('PDF saved to Google Drive.', R.link);
      }, function (E) {
        Status(Why(E), null, true);
        if (!document.body.contains(Root)) Notify(Why(E), null, true);
      }).then(function () {
        Saving = false;
        if (Btn) Btn.disabled = false;
      });
    }
    function Print() {
      Remember(Current);
      ToDrive(true);
      Busy(true);
      var Before = document.title;
      Ready().then(function () {
        document.title = Opts.title || Before;
        try {
          Frame.contentDocument.title = Opts.title || Before;
        } catch (E) {}
        var Restore = function () {
          document.title = Before;
          window.removeEventListener('afterprint', Restore);
        };
        window.addEventListener('afterprint', Restore);
        try {
          Frame.contentWindow.focus();
          Frame.contentWindow.print();
        } catch (E) {
          window.print();
        }
        setTimeout(Restore, 1500);
        setTimeout(function () { Busy(false); }, 1500);
        var Go = Root.querySelector('[data-vp="print"]');
        if (Go) Go.focus({
          preventScroll: true
        });
      });
    }
    function Close() {
      OpenNow = null;
      Root.remove();
      document.documentElement.classList.remove('VpOpen');
      document.removeEventListener('keydown', OnKey, true);
      window.removeEventListener('resize', OnResize);
      if (LastFocus && LastFocus.focus) LastFocus.focus({
        preventScroll: true
      });
    }
    function OnKey(E) {
      if (E.key === 'Escape') {
        E.preventDefault();
        E.stopPropagation();
        Close();
        return;
      }
      if (E.key === 'Tab') {
        var F = Array.prototype.filter.call(Root.querySelectorAll('button:not([tabindex="-1"]), iframe'), function (X) {
          return X.offsetParent;
        });
        var First = F[0],
          Last = F[F.length - 1];
        if (E.shiftKey && document.activeElement === First) {
          E.preventDefault();
          Last.focus();
        } else if (!E.shiftKey && document.activeElement === Last) {
          E.preventDefault();
          First.focus();
        }
      }
      var B = E.target.closest && E.target.closest('.VpStyle');
      if (B && /^Arrow(Up|Down|Left|Right)$/.test(E.key)) {
        E.preventDefault();
        var I = Buttons.indexOf(B) + (/Up|Left/.test(E.key) ? -1 : 1);
        var Next = Buttons[(I + Buttons.length) % Buttons.length];
        Next.focus();
        Show(Next.getAttribute('data-key'));
      }
    }
    var ResizeT = 0;
    function OnResize() {
      clearTimeout(ResizeT);
      ResizeT = setTimeout(function () {
        Show(Current);
      }, 200);
    }
    Root.addEventListener('click', function (E) {
      if (E.target === Root) return Close();
      var B = E.target.closest('[data-vp], .VpStyle');
      if (!B) return;
      if (B.classList.contains('VpStyle')) return Show(B.getAttribute('data-key'));
      if (B.getAttribute('data-vp') === 'close') return Close();
      if (B.getAttribute('data-vp') === 'print') return Print();
      if (B.getAttribute('data-vp') === 'drive') return ToDrive(false);
    });
    document.addEventListener('keydown', OnKey, true);
    window.addEventListener('resize', OnResize);
    Show(Current);
    var Sel = Root.querySelector('.VpStyle[aria-checked="true"]');
    (Sel || Root.querySelector('[data-vp="print"]')).focus({
      preventScroll: true
    });
    OpenNow = {
      close: Close
    };
    return OpenNow;
  }
  var MIN_FIT = 0.85;
  function FitSheet(Sheet, Opts) {
    if (!Sheet) return 1;
    Opts = Opts || {};
    Sheet.classList.remove('IsFit');
    Sheet.style.removeProperty('--veya-fit');
    var Was = Sheet.style.minHeight;
    Sheet.style.minHeight = '0';
    var Top = Infinity,
      Bottom = -Infinity;
    Array.prototype.forEach.call(Sheet.children, function (C) {
      if (Opts.skip && C.matches(Opts.skip)) return;
      var Cs = getComputedStyle(C);
      if (Cs.display === 'none' || Cs.position === 'absolute' || Cs.position === 'fixed') return;
      var R = C.getBoundingClientRect();
      Top = Math.min(Top, R.top - (parseFloat(Cs.marginTop) || 0));
      Bottom = Math.max(Bottom, R.bottom + (parseFloat(Cs.marginBottom) || 0));
    });
    Sheet.style.minHeight = Was;
    if (!(Bottom > Top)) return 1;
    var Page = (Opts.page || 11) * 96,
      Pads = ((Opts.top || 0) + (Opts.bottom || 0)) * 96;
    var Content = Bottom - Top;
    if (Content + Pads <= Page) return 1;
    var Fit = Math.floor((Page - Pads) / Content * 0.985 * 1000) / 1000;
    if (Fit < MIN_FIT) return 1;
    Sheet.classList.add('IsFit');
    Sheet.style.setProperty('--veya-fit', String(Fit));
    return Fit;
  }
  window.Veya = window.Veya || {};
  window.Veya.print = {
    FitSheet: FitSheet,
    SaveToDrive: SaveToDrive,
    DriveOn: DriveOn,
    notify: Notify,
    why: Why,
    nextName: '',
    open: Open,
    FromHtml: FromHtml,
    FromElement: FromElement,
    DocName: DocName,
    styles: STYLES,
    order: ORDER,
    reports: REPORTS,
    StyleCss: StyleCss,
    FontFaces: FontFaces,
    root: ROOT
  };
})();
