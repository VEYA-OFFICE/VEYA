(function () {
  'use strict';
  var SCALE = 2;
  var QUALITY = 0.9;
  var PX_PER_PT = 4 / 3;
  var SIZES = { letter: [816, 1056], legal: [816, 1344], tabloid: [1056, 1632], a3: [1122.5, 1587.4], a4: [793.7, 1122.5], a5: [559.4, 793.7] };
  var DEFAULT_SIZE = 'letter';
  var DEFAULT_MARGIN = 0.4 * 96;

  function ToPx(V) {
    var M = /^(-?[\d.]+)(px|in|mm|cm|pt|pc|q)?$/i.exec(String(V || '').trim());
    if (!M) return null;
    var N = parseFloat(M[1]),
      U = (M[2] || 'px').toLowerCase();
    return U === 'in' ? N * 96 : U === 'mm' ? N * 96 / 25.4 : U === 'cm' ? N * 96 / 2.54 : U === 'q' ? N * 96 / 101.6 : U === 'pt' ? N * PX_PER_PT : U === 'pc' ? N * 16 : N;
  }
  function Rules(Sheet) {
    try {
      return Array.prototype.slice.call(Sheet.cssRules || []);
    } catch (E) {
      return [];
    }
  }
  function Walk(List, Fn) {
    List.forEach(function (R) {
      Fn(R);
      if (R.cssRules && !(R.type === 6)) Walk(Rules(R), Fn);
    });
  }
  function PrintMode(Doc) {
    Array.prototype.forEach.call(Doc.querySelectorAll('style[media], link[rel~="stylesheet"][media]'), function (El) {
      var M = (El.getAttribute('media') || '').toLowerCase();
      if (/\bprint\b/.test(M)) El.setAttribute('media', 'all');
      else if (/\bscreen\b/.test(M)) El.setAttribute('media', 'not all');
    });
    Array.prototype.forEach.call(Doc.styleSheets, function (S) {
      Walk(Rules(S), function (R) {
        if (!R.media || R.type !== 4) return;
        var M = R.media.mediaText.toLowerCase();
        if (/^\s*(only\s+)?print\b/.test(M)) R.media.mediaText = M.replace(/^\s*(only\s+)?print\b(\s+and\b)?/, '').trim() || 'all';
        else if (/^\s*(only\s+)?screen\b/.test(M) || /^\s*not\s+print\b/.test(M)) R.media.mediaText = 'not all';
      });
    });
  }
  function Paper(Doc) {
    var Size = SIZES[DEFAULT_SIZE].slice(),
      Margin = null,
      Mark = false;
    Array.prototype.forEach.call(Doc.styleSheets, function (S) {
      Walk(Rules(S), function (R) {
        if (R.type !== 6) return;
        var St = R.style;
        var Sz = String(St.getPropertyValue('size') || '').toLowerCase().trim();
        if (Sz) {
          var Parts = Sz.split(/\s+/),
            Named = Parts.filter(function (P) { return SIZES[P]; })[0],
            Lens = Parts.map(ToPx).filter(function (N) { return N !== null; });
          if (Named) Size = SIZES[Named].slice();
          else if (Lens.length) Size = [Lens[0], Lens[1] || Lens[0]];
          if (Parts.indexOf('landscape') !== -1 && Size[0] < Size[1]) Size = [Size[1], Size[0]];
        }
        var M = ['top', 'right', 'bottom', 'left'].map(function (Side) { return ToPx(St.getPropertyValue('margin-' + Side)); });
        if (M.some(function (N) { return N !== null; })) Margin = M.map(function (N) { return N === null ? DEFAULT_MARGIN : N; });
        if (/@bottom-center[^}]*veya\.ca/i.test(R.cssText || '')) Mark = true;
      });
    });
    return { w: Size[0], h: Size[1], m: Margin || [DEFAULT_MARGIN, DEFAULT_MARGIN, DEFAULT_MARGIN, DEFAULT_MARGIN], mark: Mark };
  }
  function Load(Html, W, H) {
    return new Promise(function (Resolve, Reject) {
      var F = document.createElement('iframe');
      F.setAttribute('aria-hidden', 'true');
      F.tabIndex = -1;
      F.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + Math.round(W) + 'px;height:' + Math.round(H) + 'px;border:0;visibility:hidden;pointer-events:none';
      var Done = false;
      F.onload = function () {
        if (Done) return;
        Done = true;
        Resolve(F);
      };
      setTimeout(function () {
        if (!Done) {
          Done = true;
          F.remove();
          Reject({ code: 'timeout' });
        }
      }, 20000);
      F.srcdoc = Html;
      document.body.appendChild(F);
    });
  }
  function Settle(Doc) {
    var Imgs = Array.prototype.filter.call(Doc.images, function (I) { return !I.complete; });
    return Promise.all([Doc.fonts ? Doc.fonts.ready : null].concat(Imgs.map(function (I) {
      return new Promise(function (R) {
        I.addEventListener('load', R);
        I.addEventListener('error', R);
      });
    }))).then(function () {
      return new Promise(function (R) { setTimeout(R, 60); });
    });
  }
  function Fetched(Url, Cache) {
    if (!Url || /^data:/i.test(Url)) return Promise.resolve(Url);
    if (!Cache[Url]) {
      Cache[Url] = fetch(Url).then(function (R) {
        if (!R.ok) throw 0;
        return R.blob();
      }).then(function (B) {
        return new Promise(function (Resolve) {
          var Fr = new FileReader();
          Fr.onload = function () { Resolve(String(Fr.result)); };
          Fr.onerror = function () { Resolve(''); };
          Fr.readAsDataURL(B);
        });
      }).then(null, function () { return ''; });
    }
    return Cache[Url];
  }
  function InlineCss(Doc, Cache) {
    var All = [];
    (function Add(List) {
      Array.prototype.forEach.call(List, function (S) {
        Rules(S).forEach(function (R) { if (R.type === 3 && R.styleSheet) Add([R.styleSheet]); });
        All.push(S);
      });
    })(Doc.styleSheets);
    var Parts = All.map(function (S) {
      if (S.disabled) return Promise.resolve('');
      var Base = S.href || Doc.baseURI;
      var Text = Rules(S).filter(function (R) { return R.type !== 6 && R.type !== 3; }).map(function (R) { return R.cssText; }).join('\n');
      var Media = S.media && S.media.mediaText ? S.media.mediaText.trim() : '';
      if (Media && Media !== 'all') Text = '@media ' + Media + '{\n' + Text + '\n}';
      var Urls = [];
      Text.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, function (M, Q, U) {
        if (!/^data:/i.test(U)) Urls.push(U);
        return M;
      });
      return Promise.all(Urls.map(function (U) {
        var Abs;
        try { Abs = new URL(U, Base).href; } catch (E) { Abs = ''; }
        return Fetched(Abs, Cache).then(function (D) { return [U, D]; });
      })).then(function (Pairs) {
        var Map = {};
        Pairs.forEach(function (P) { Map[P[0]] = P[1]; });
        return Text.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, function (M, Q, U) {
          return Map[U] ? 'url("' + Map[U] + '")' : Map[U] === '' ? 'none' : M;
        });
      });
    });
    return Promise.all(Parts).then(function (L) { return L.join('\n'); });
  }
  function PageUnits(Css, P) {
    return String(Css).replace(/(-?\d*\.?\d+)(d|s|l)?(vh|vw|vmin|vmax)\b/g, function (M, N, Kind, U) {
      var Base = U === 'vh' ? P.h : U === 'vw' ? P.w : U === 'vmin' ? Math.min(P.w, P.h) : Math.max(P.w, P.h);
      return (Math.round(parseFloat(N) * Base) / 100) + 'px';
    });
  }
  function Lay(Doc, P) {
    var Win = Doc.defaultView;
    var Cw = P.w - P.m[1] - P.m[3],
      Ch = P.h - P.m[0] - P.m[2],
      Gap = Math.ceil(P.m[1] + P.m[3] + 48),
      Step = Cw + Gap;
    var Body = Doc.body,
      Html = Doc.documentElement;
    Array.prototype.forEach.call(Body.querySelectorAll('*'), function (El) {
      var Cs = Win.getComputedStyle(El);
      if (/^(page|always|left|right|recto|verso)$/.test(Cs.breakBefore)) El.style.setProperty('break-before', 'column', 'important');
      if (/^(page|always|left|right|recto|verso)$/.test(Cs.breakAfter)) El.style.setProperty('break-after', 'column', 'important');
    });
    Html.style.setProperty('background', '#fff', 'important');
    Html.style.setProperty('margin', '0', 'important');
    Html.style.setProperty('padding', '0', 'important');
    Html.style.setProperty('overflow', 'visible', 'important');
    Html.style.setProperty('--veya-pg', '0');
    var B = {
      'box-sizing': 'border-box', width: Cw + 'px', height: Ch + 'px', 'min-height': '0', 'max-height': 'none',
      margin: P.m[0] + 'px 0 0 ' + P.m[3] + 'px', padding: '0', overflow: 'visible', position: 'relative',
      columns: 'auto ' + Cw + 'px', 'column-gap': Gap + 'px', 'column-fill': 'auto',
      translate: 'calc(var(--veya-pg) * -' + Step + 'px) 0', background: 'transparent'
    };
    Object.keys(B).forEach(function (K) { Body.style.setProperty(K, B[K], 'important'); });
    var Fixed = [];
    Array.prototype.forEach.call(Body.querySelectorAll('*'), function (El) {
      if (Fixed.some(function (F) { return F.contains(El); })) return;
      var Cs = Win.getComputedStyle(El);
      if (Cs.position === 'fixed' && Cs.display !== 'none') Fixed.push(El);
    });
    Fixed.forEach(function (El) { El.style.setProperty('translate', 'calc(var(--veya-pg) * ' + Step + 'px) 0', 'important'); });
    if (P.mark && !Body.querySelector('.VeyaPdfMark')) {
      var Mk = Doc.createElement('div');
      Mk.className = 'VeyaPdfMark';
      Mk.innerHTML = '<a href="https://veya.ca">veya.ca</a>';
      Mk.style.cssText = 'position:fixed;left:0;right:0;bottom:' + -(P.m[2] / 2 + 4) + 'px;text-align:center;font:500 6.5pt/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;letter-spacing:.06em;color:rgba(20,32,58,.3);translate:calc(var(--veya-pg) * ' + Step + 'px) 0';
      Mk.firstChild.style.cssText = 'color:inherit;text-decoration:none';
      Body.appendChild(Mk);
      Fixed.push(Mk);
    }
    var Last = 0,
      Origin = Body.getBoundingClientRect();
    Array.prototype.forEach.call(Body.querySelectorAll('*'), function (El) {
      if (Fixed.some(function (F) { return F.contains(El); })) return;
      var R = El.getBoundingClientRect();
      if (R.width <= 0 || R.height <= 0) return;
      var Col = Math.floor((R.right - Origin.left - 1) / Step);
      if (Col > Last) Last = Col;
    });
    var Pages = Math.min(Last + 1, 200);
    var Links = [];
    Array.prototype.forEach.call(Body.querySelectorAll('a[href]'), function (A) {
      var Href = A.href;
      if (!/^(https?:|mailto:|tel:)/i.test(Href)) return;
      var InFixed = Fixed.some(function (F) { return F.contains(A); });
      Array.prototype.forEach.call(A.getClientRects(), function (R) {
        if (R.width <= 0 || R.height <= 0) return;
        var X = R.left - Origin.left,
          Y = R.top - Origin.top;
        var Pg = InFixed ? -1 : Math.floor(X / Step);
        Links.push({ page: Pg, x: X - (Pg > 0 ? Pg * Step : 0) + P.m[3], y: Y + P.m[0], w: R.width, h: R.height, url: Href });
      });
    });
    return { pages: Math.max(1, Pages), links: Links };
  }
  function Serialize(Doc, Css, Cache) {
    var Clone = Doc.documentElement.cloneNode(true);
    var Live = Doc.documentElement.querySelectorAll('input, textarea, select, canvas'),
      Copies = Clone.querySelectorAll('input, textarea, select, canvas');
    Array.prototype.forEach.call(Live, function (El, I) {
      var C = Copies[I];
      if (!C) return;
      if (El.tagName === 'TEXTAREA') C.textContent = El.value;
      else if (El.tagName === 'SELECT') Array.prototype.forEach.call(C.options, function (O, J) { if (El.options[J] && El.options[J].selected) O.setAttribute('selected', ''); else O.removeAttribute('selected'); });
      else if (El.tagName === 'CANVAS') {
        var Img = Doc.createElement('img');
        try { Img.src = El.toDataURL('image/png'); } catch (E) {}
        Img.style.cssText = El.style.cssText;
        Img.width = El.width;
        Img.height = El.height;
        Img.className = El.className;
        C.parentNode.replaceChild(Img, C);
      } else if (El.type === 'checkbox' || El.type === 'radio') {
        if (El.checked) C.setAttribute('checked', '');
        else C.removeAttribute('checked');
      } else C.setAttribute('value', El.value);
    });
    Array.prototype.forEach.call(Clone.querySelectorAll('script, link, style, base, iframe, noscript, meta'), function (El) { El.remove(); });
    var Head = Clone.querySelector('head') || Clone.insertBefore(Doc.createElement('head'), Clone.firstChild);
    var St = Doc.createElement('style');
    St.textContent = Css;
    Head.appendChild(St);
    var Imgs = Array.prototype.slice.call(Clone.querySelectorAll('img'));
    return Promise.all(Imgs.map(function (I) {
      var Src = I.getAttribute('src') || '';
      I.removeAttribute('srcset');
      I.removeAttribute('loading');
      if (!Src || /^data:/i.test(Src)) return null;
      var Abs;
      try { Abs = new URL(Src, Doc.baseURI).href; } catch (E) { Abs = ''; }
      return Fetched(Abs, Cache).then(function (D) {
        if (D) I.setAttribute('src', D);
        else I.removeAttribute('src');
      });
    })).then(function () {
      return new XMLSerializer().serializeToString(Clone).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '');
    });
  }
  function Draw(Xhtml, P, Page) {
    var W = Math.round(P.w * SCALE),
      H = Math.round(P.h * SCALE);
    var Page_ = Xhtml.replace(/--veya-pg:\s*0(?=[;"])/, '--veya-pg: ' + Page);
    var Svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + P.w + ' ' + P.h + '"><foreignObject x="0" y="0" width="' + P.w + '" height="' + P.h + '">' + Page_ + '</foreignObject></svg>';
    var Img = new Image();
    Img.decoding = 'sync';
    var Src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(Svg);
    return new Promise(function (Resolve, Reject) {
      Img.onload = function () { Resolve(); };
      Img.onerror = function () { Reject({ code: 'draw' }); };
      Img.src = Src;
    }).then(function () {
      var C = document.createElement('canvas');
      C.width = W;
      C.height = H;
      var X = C.getContext('2d');
      X.fillStyle = '#fff';
      X.fillRect(0, 0, W, H);
      X.drawImage(Img, 0, 0, W, H);
      return new Promise(function (Resolve, Reject) {
        try {
          C.toBlob(function (B) {
            if (B) Resolve(B);
            else Reject({ code: 'unsupported' });
          }, 'image/jpeg', QUALITY);
        } catch (E) {
          Reject({ code: 'unsupported' });
        }
      });
    }).then(function (B) {
      return B.arrayBuffer();
    }).then(function (Buf) {
      return { jpeg: new Uint8Array(Buf), iw: W, ih: H };
    });
  }

  function PdfString(S) {
    S = String(S || '');
    if (/^[\x20-\x7e]*$/.test(S)) return '(' + S.replace(/[\\()]/g, '\\$&') + ')';
    var Hex = 'FEFF';
    for (var I = 0; I < S.length; I++) Hex += ('000' + S.charCodeAt(I).toString(16).toUpperCase()).slice(-4);
    return '<' + Hex + '>';
  }
  function Num(N) { return String(Math.round(N * 100) / 100); }
  function Write(Pages, P, Opts) {
    var Enc = new TextEncoder();
    var Chunks = [],
      Offsets = [],
      Size = 0;
    function Put(X) {
      var B = typeof X === 'string' ? Enc.encode(X) : X;
      Chunks.push(B);
      Size += B.length;
    }
    var Wpt = P.w / PX_PER_PT,
      Hpt = P.h / PX_PER_PT;
    var Next = 3,
      Plan = Pages.map(function (Pg) {
        var O = { page: Next++, content: Next++, image: Next++, annots: [] };
        Pg.links.forEach(function () { O.annots.push(Next++); });
        return O;
      });
    var Info = Next++;
    function Obj(N, Body) {
      Offsets[N] = Size;
      Put(N + ' 0 obj\n');
      if (Array.isArray(Body)) Body.forEach(Put);
      else Put(Body);
      Put('\nendobj\n');
    }
    Put('%PDF-1.4\n');
    Put(new Uint8Array([37, 226, 227, 207, 211, 10]));
    Obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    Obj(2, '<< /Type /Pages /Count ' + Pages.length + ' /Kids [' + Plan.map(function (O) { return O.page + ' 0 R'; }).join(' ') + '] >>');
    Pages.forEach(function (Pg, I) {
      var O = Plan[I];
      Obj(O.page, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + Num(Wpt) + ' ' + Num(Hpt) + '] /Resources << /XObject << /Im0 ' + O.image + ' 0 R >> >> /Contents ' + O.content + ' 0 R' + (O.annots.length ? ' /Annots [' + O.annots.map(function (N) { return N + ' 0 R'; }).join(' ') + ']' : '') + ' >>');
      var Cs = 'q ' + Num(Wpt) + ' 0 0 ' + Num(Hpt) + ' 0 0 cm /Im0 Do Q';
      Obj(O.content, '<< /Length ' + Cs.length + ' >>\nstream\n' + Cs + '\nendstream');
      Obj(O.image, ['<< /Type /XObject /Subtype /Image /Width ' + Pg.iw + ' /Height ' + Pg.ih + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + Pg.jpeg.length + ' >>\nstream\n', Pg.jpeg, '\nendstream']);
      Pg.links.forEach(function (L, J) {
        var X1 = L.x / PX_PER_PT,
          Y2 = Hpt - L.y / PX_PER_PT,
          X2 = (L.x + L.w) / PX_PER_PT,
          Y1 = Hpt - (L.y + L.h) / PX_PER_PT;
        Obj(O.annots[J], '<< /Type /Annot /Subtype /Link /Rect [' + [X1, Y1, X2, Y2].map(Num).join(' ') + '] /Border [0 0 0] /A << /S /URI /URI ' + PdfString(L.url) + ' >> >>');
      });
    });
    Obj(Info, '<< /Title ' + PdfString(Opts.title || 'Document') + ' /CreationDate ' + PdfString('D:' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14) + 'Z') + ' >>');
    var Xref = Size;
    Put('xref\n0 ' + (Info + 1) + '\n0000000000 65535 f \n');
    for (var N = 1; N <= Info; N++) Put(('0000000000' + Offsets[N]).slice(-10) + ' 00000 n \n');
    Put('trailer\n<< /Size ' + (Info + 1) + ' /Root 1 0 R /Info ' + Info + ' 0 R >>\nstartxref\n' + Xref + '\n%%EOF\n');
    return new Blob(Chunks, { type: 'application/pdf' });
  }

  function Make(Html, Opts) {
    Opts = Opts || {};
    var Frame = null,
      Cache = {};
    return Load(Html, 816, 1056).then(function (F) {
      Frame = F;
      var Doc = F.contentDocument;
      return Settle(Doc).then(function () {
        PrintMode(Doc);
        var P = Paper(Doc);
        F.style.width = Math.round(P.w) + 'px';
        F.style.height = Math.round(P.h) + 'px';
        return Settle(Doc).then(function () {
          var L = Lay(Doc, P);
          return Settle(Doc).then(function () {
            L = Lay(Doc, P);
            return InlineCss(Doc, Cache).then(function (Css) {
              return Serialize(Doc, PageUnits(Css, P), Cache);
            }).then(function (X) {
              var Out = [],
                Chain = Promise.resolve();
              Chain = Chain.then(function () { return Draw(X, P, 0); });
              for (var I = 0; I < L.pages; I++) {
                (function (I) {
                  Chain = Chain.then(function () { return Draw(X, P, I); }).then(function (Pg) {
                    Pg.links = L.links.filter(function (K) { return K.page === I || K.page === -1; });
                    Out.push(Pg);
                  });
                })(I);
              }
              return Chain.then(function () { return Write(Out, P, Opts); });
            });
          });
        });
      });
    }).then(function (Blob_) {
      if (Frame) Frame.remove();
      return Blob_;
    }, function (E) {
      if (Frame) Frame.remove();
      throw E && E.code ? E : { code: 'make', error: E };
    });
  }
  function Snapshot() {
    var Clone = document.documentElement.cloneNode(true);
    var Live = document.documentElement.querySelectorAll('input, textarea, select'),
      Copies = Clone.querySelectorAll('input, textarea, select');
    Array.prototype.forEach.call(Live, function (El, I) {
      var C = Copies[I];
      if (!C) return;
      if (El.tagName === 'TEXTAREA') C.textContent = El.value;
      else if (El.tagName === 'SELECT') Array.prototype.forEach.call(C.options, function (O, J) { if (El.options[J] && El.options[J].selected) O.setAttribute('selected', ''); });
      else if (El.type === 'checkbox' || El.type === 'radio') { if (El.checked) C.setAttribute('checked', ''); else C.removeAttribute('checked'); }
      else C.setAttribute('value', El.value);
    });
    Array.prototype.forEach.call(Clone.querySelectorAll('script, iframe, .Vp, .Toast'), function (El) { El.remove(); });
    Array.prototype.forEach.call(Clone.querySelectorAll('canvas'), function (El) { El.remove(); });
    var Head = Clone.querySelector('head');
    if (Head) {
      var B = document.createElement('base');
      B.href = document.baseURI;
      Head.insertBefore(B, Head.firstChild);
      Array.prototype.forEach.call(document.styleSheets, function (S) {
        var Owner = S.ownerNode;
        if (!Owner || Owner.tagName !== 'STYLE' || Owner.textContent) return;
        var St = document.createElement('style');
        St.textContent = Rules(S).map(function (R) { return R.cssText; }).join('\n');
        Head.appendChild(St);
      });
    }
    return '<!DOCTYPE html>' + Clone.outerHTML;
  }
  function FileName(Name) {
    var N = String(Name || 'Document').replace(/[\\/:*?"<>|]+/g, '').trim() || 'Document';
    return /\.pdf$/i.test(N) ? N : N + '.pdf';
  }
  function Save(Html, Name, Opts) {
    var D = window.Veya && window.Veya.drive;
    if (!D || !D.SavePdf) return Promise.reject({ code: 'nodrive' });
    var St = D.state ? D.state() : {};
    if (!St.connected) return Promise.reject({ code: 'nodrive' });
    var File = FileName(Name);
    return Make(Html, { title: File.replace(/\.pdf$/i, '') }).then(function (B) {
      return D.SavePdf(B, File, Opts);
    });
  }
  function Why(E) {
    var C = E && E.code;
    if (C === 'nodrive') return 'Connect Google Drive on the Account page to save PDFs there.';
    if (C === 'auth') return 'Google Drive needs you to sign in again (Account page).';
    if (C === 'offline') return 'You seem to be offline. The PDF wasn’t saved to Drive.';
    if (C === 'unsupported') return 'This browser can’t make the PDF copy. Chrome, Edge or Firefox can.';
    if (E && E.reason === 'storageQuotaExceeded') return 'Your Google Drive is full.';
    if (E && E.status === 403) return 'Google Drive refused the file (no permission to save there).';
    return 'The PDF couldn’t be saved to Drive. Try again in a moment.';
  }
  window.Veya = window.Veya || {};
  window.Veya.pdfFile = { make: Make, snapshot: Snapshot, save: Save, why: Why, FileName: FileName };
})();
