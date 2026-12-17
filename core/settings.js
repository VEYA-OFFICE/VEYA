(function () {
  'use strict';

  var KEY = 'veya:app:settings';
  var DefaultAccent = '#4f8ef7';
  var DEFAULTS = {
    companyName: '',
    logo: '',
    accent: null,
    docPrefix: 'VEYA',
    plan: 'free',
    pins: [],
    recents: []
  };
  function Plan() {
    return Get().plan === 'pro' ? 'pro' : 'free';
  }
  function IsPro() {
    return Plan() === 'pro';
  }
  function SetPlan(P) {
    return Set({
      plan: P === 'pro' ? 'pro' : 'free'
    });
  }
  var Listeners = [];
  var AppStore = window.Veya.store.Ns('app');
  var PERSONAL = { pins: 1, recents: 1 };
  function RawGet() {
    var S = AppStore.get('settings', {});
    return S && typeof S === 'object' ? S : {};
  }
  function RawSet(Obj) {
    return AppStore.set('settings', Obj);
  }
  function Prefs() {
    var P = AppStore.get('prefs', null);
    if (!P || typeof P !== 'object') {
      var Old = RawGet();
      P = { pins: Old.pins, recents: Old.recents };
    }
    return { pins: Array.isArray(P.pins) ? P.pins : [], recents: Array.isArray(P.recents) ? P.recents : [] };
  }
  function Company() {
    var W = window.Veya.store.workspace;
    return W && W.info ? W.info() : null;
  }
  function CanBrand() {
    var C = Company();
    return !C || C.role === 'admin';
  }
  function Get() {
    var V = RawGet();
    var Out = {};
    for (var K in DEFAULTS) Out[K] = V[K] === undefined || V[K] === null && K !== 'accent' ? DEFAULTS[K] : V[K];
    Out.accent = V.accent === undefined ? DEFAULTS.accent : V.accent;
    var A = window.Veya.store.AppSettings();
    Out.logo = A.logo || '';
    Out.companyName = A.companyName || '';
    Out.company = A.company || null;
    var P = Prefs();
    Out.pins = P.pins;
    Out.recents = P.recents;
    return Out;
  }
  function Set(Patch) {
    var Own = null, Brand = null;
    for (var K in Patch) {
      if (PERSONAL[K]) (Own = Own || {})[K] = Patch[K];
      else (Brand = Brand || {})[K] = Patch[K];
    }
    if (Own) {
      var P = Prefs();
      for (var J in Own) P[J] = Own[J];
      AppStore.set('prefs', P);
    }
    if (Brand && CanBrand()) {
      var Raw = RawGet();
      delete Raw.pins;
      delete Raw.recents;
      for (var B in Brand) Raw[B] = Brand[B];
      RawSet(Raw);
    }
    var Cur = Get();
    ApplyAccent(Cur.accent);
    Notify(Cur);
    return Cur;
  }
  function Reset() {
    var Cur = Get();
    return Set({
      companyName: '',
      logo: '',
      accent: null,
      docPrefix: 'VEYA'
    });
  }
  var LOGO_BOX = { w: 1000, h: 400 };
  var LOGO_GOAL = 150000;
  function LoadImage(Src) {
    return new Promise(function (Resolve, Reject) {
      var Img = new Image();
      Img.onload = function () { Resolve(Img); };
      Img.onerror = function () { Reject(new Error('That file isn’t a picture VEYA can read.')); };
      Img.src = Src;
    });
  }
  function ShrinkLogo(Src) {
    Src = String(Src || '');
    if (!/^data:image\//i.test(Src)) return Promise.reject(new Error('That file isn’t a picture.'));
    if (/^data:image\/svg\+xml/i.test(Src) && Src.length <= LOGO_GOAL) return Promise.resolve(Src);
    return LoadImage(Src).then(function (Img) {
      var W = Img.naturalWidth, H = Img.naturalHeight;
      if (!W || !H) return Src;
      var Fit = Math.min(1, LOGO_BOX.w / W, LOGO_BOX.h / H);
      if (Fit === 1 && Src.length <= LOGO_GOAL && !/^data:image\/svg/i.test(Src)) return Src;
      var Out = '';
      for (var Try = 0; Try < 6; Try++) {
        var C = document.createElement('canvas');
        C.width = Math.max(1, Math.round(W * Fit));
        C.height = Math.max(1, Math.round(H * Fit));
        C.getContext('2d').drawImage(Img, 0, 0, C.width, C.height);
        Out = C.toDataURL('image/png');
        if (Out.length <= LOGO_GOAL) break;
        var Webp = C.toDataURL('image/webp', 0.9);
        if (/^data:image\/webp/.test(Webp) && Webp.length <= LOGO_GOAL) { Out = Webp; break; }
        Fit *= 0.75;
      }
      return Out;
    });
  }
  function ReadLogo(File) {
    return new Promise(function (Resolve, Reject) {
      if (!File || !/^image\//.test(File.type || '')) return Reject(new Error('Please choose a picture (PNG, SVG, JPG).'));
      if (File.size > 10 * 1024 * 1024) return Reject(new Error('Please choose an image under 10 MB.'));
      var R = new FileReader();
      R.onload = function () { Resolve(String(R.result || '')); };
      R.onerror = function () { Reject(new Error('That file couldn’t be read.')); };
      R.readAsDataURL(File);
    }).then(ShrinkLogo);
  }
  function ShrinkSaved() {
    var L = RawGet().logo;
    if (!CanBrand() || typeof L !== 'string' || L.length <= LOGO_GOAL * 1.5 || !/^data:image\//.test(L)) return;
    ShrinkLogo(L).then(function (Small) {
      if (Small && Small !== L && RawGet().logo === L) Set({ logo: Small });
    }, function () {});
  }
  function OnChange(Fn) {
    if (typeof Fn === 'function') Listeners.push(Fn);
  }
  function Notify(V) {
    Listeners.forEach(function (Fn) {
      try {
        Fn(V);
      } catch (E) {}
    });
  }
  function HexToRgb(Hex) {
    Hex = String(Hex || '').replace('#', '');
    if (Hex.length === 3) Hex = Hex.split('').map(function (C) {
      return C + C;
    }).join('');
    var N = parseInt(Hex, 16);
    return {
      r: N >> 16 & 255,
      g: N >> 8 & 255,
      b: N & 255
    };
  }
  function Clamp(X) {
    return Math.max(0, Math.min(255, Math.round(X)));
  }
  function Darken(Hex, Amt) {
    var C = HexToRgb(Hex);
    return 'rgb(' + Clamp(C.r * (1 - Amt)) + ',' + Clamp(C.g * (1 - Amt)) + ',' + Clamp(C.b * (1 - Amt)) + ')';
  }
  function Rgba(Hex, A) {
    var C = HexToRgb(Hex);
    return 'rgba(' + C.r + ',' + C.g + ',' + C.b + ',' + A + ')';
  }
  function ApplyAccent(Hex) {
    var Root = document.documentElement;
    if (!Hex) {
      ['--c-accent', '--c-accent-d', '--c-accent-soft', '--c-accent-ring', '--c-on-accent'].forEach(function (P) {
        Root.style.removeProperty(P);
      });
      Root.removeAttribute('data-accent');
      return;
    }
    Root.style.setProperty('--c-accent', Hex);
    Root.style.setProperty('--c-accent-d', Darken(Hex, 0.12));
    Root.style.setProperty('--c-accent-soft', Rgba(Hex, 0.13));
    Root.style.setProperty('--c-accent-ring', Rgba(Hex, 0.30));
    var C = HexToRgb(Hex);
    Root.style.setProperty('--c-on-accent', (C.r * 299 + C.g * 587 + C.b * 114) / 1000 > 150 ? '#14203a' : '#ffffff');
    Root.setAttribute('data-accent', '');
  }
  function IsPinned(Id) {
    return Get().pins.indexOf(Id) !== -1;
  }
  function TogglePin(Id) {
    var Pins = Get().pins.slice();
    var I = Pins.indexOf(Id);
    if (I === -1) Pins.push(Id);else Pins.splice(I, 1);
    return Set({
      pins: Pins
    });
  }
  function PushRecent(Id) {
    var R = Get().recents.filter(function (X) {
      return X !== Id;
    });
    R.unshift(Id);
    return Set({
      recents: R.slice(0, 6)
    });
  }
  function OpenModal() {
    if (document.getElementById('VeyaSettings')) {
      CloseModal();
      return;
    }
    var S = Get();
    var Overlay = document.createElement('div');
    Overlay.className = 'ModalOverlay';
    Overlay.id = 'VeyaSettings';
    Overlay.innerHTML = '<div class="Modal" role="dialog" aria-modal="true" aria-labelledby="VeyaSettingsTitle"><div class="ModalHead"><div><h2 class="ModalTitle" id="VeyaSettingsTitle">Branding &amp; setup</h2><p class="ModalSub">Your logo and company name replace VEYA’s on everything you print.</p></div><button class="ModalClose" id="VsClose" aria-label="Close settings"><svg viewBox="0 0 24 24" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div><div class="ModalBody"><div class="Field"><label class="FieldLabel" for="VsCompany">Company name</label><p class="FieldHint">Shown on the landing and as the brand on your documents.</p><input class="Input" id="VsCompany" type="text" maxlength="60" placeholder="Your company name" value="' + EscAttr(S.companyName) + '"></div><div class="Field"><span class="FieldLabel">Company logo</span><p class="FieldHint">Replaces the VEYA logo on your documents. PNG or SVG works best.</p><div class="LogoRow"><div class="LogoPreview" id="VsLogoPreview">' + (S.logo ? '<img src="' + S.logo + '" alt="Company logo">' : '<span>No logo</span>') + '</div><div class="LogoActions"><label class="Btn BtnGhost" for="VsLogoInput">Upload</label><input id="VsLogoInput" type="file" accept="image/*" hidden><button class="Btn BtnDanger" id="VsLogoRemove"' + (S.logo ? '' : ' hidden') + '>Remove</button></div></div></div><div class="Field"><span class="FieldLabel">Accent color</span><p class="FieldHint">Applied across the platform, every tool, and exports.</p><div class="Swatches" id="VsSwatches"></div><div class="AccentCustom"><input type="color" id="VsAccentPicker" value="' + (S.accent || DefaultAccent) + '" aria-label="Custom accent color"><button class="Btn BtnGhost BtnSm" id="VsAccentReset">Reset to default</button></div></div><div class="Field"><label class="FieldLabel" for="VsPrefix">Document naming</label><p class="FieldHint">The start of every saved document’s file name.</p><input class="Input" id="VsPrefix" type="text" maxlength="24" placeholder="VEYA" value="' + EscAttr(S.docPrefix) + '"><p class="FieldPreview">Example: <span id="VsPrefixEg"></span></p></div><div class="Field"><span class="FieldLabel">Plan</span><p class="FieldHint">A local flag for now, not a licence check.</p><div class="AccentCustom"><button class="Btn ' + (S.plan === 'pro' ? 'BtnGhost' : 'BtnPrimary') + '" id="VsPlanFree">Free</button><button class="Btn ' + (S.plan === 'pro' ? 'BtnPrimary' : 'BtnGhost') + '" id="VsPlanPro">Pro</button></div></div><p class="FieldHint">Your logo and company name replace VEYA’s on documents. Every document keeps a small, faint “veya.ca” link above its footer.</p></div><div class="ModalFoot"><button class="Btn BtnGhost" id="VsResetall">Reset branding</button><button class="Btn BtnPrimary" id="VsDone">Done</button></div></div>';
    document.body.appendChild(Overlay);
    requestAnimationFrame(function () {
      Overlay.classList.add('IsOpen');
    });
    var Co = Company();
    if (Co) {
      Overlay.querySelector('.ModalSub').textContent = CanBrand()
        ? 'Branding for ' + Co.name + '. Everyone on your team sees it on their documents.'
        : 'Branding for ' + Co.name + ', set by the company admin.';
    }
    if (!CanBrand()) {
      Overlay.querySelector('.ModalBody').insertAdjacentHTML('afterbegin', '<div class="BrandLock"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg><span>Only ' + EscAttr(Co.name) + '’s admin can change the company’s branding. You can see it here.</span></div>');
      Array.prototype.forEach.call(Overlay.querySelectorAll('.ModalBody input, .ModalBody button'), function (El) { El.disabled = true; });
      Array.prototype.forEach.call(Overlay.querySelectorAll('.ModalBody label.Btn, #VsLogoRemove, #VsResetall'), function (El) { El.hidden = true; });
    }
    var PRESETS = ['#4f8ef7', '#22c07a', '#8b5cf6', '#ec4899', '#f0b429', '#0ea5e9', '#ef4444', '#14c894'];
    var SwWrap = Overlay.querySelector('#VsSwatches');
    PRESETS.forEach(function (Hex) {
      var B = document.createElement('button');
      B.className = 'Swatch' + (S.accent && S.accent.toLowerCase() === Hex ? ' IsActive' : '');
      B.type = 'button';
      B.style.setProperty('--sw', Hex);
      B.setAttribute('aria-label', 'Accent ' + Hex);
      B.addEventListener('click', function () {
        ChooseAccent(Hex);
      });
      SwWrap.appendChild(B);
    });
    function ChooseAccent(Hex) {
      Set({
        accent: Hex
      });
      Array.prototype.forEach.call(SwWrap.children, function (C) {
        C.classList.toggle('IsActive', C.style.getPropertyValue('--sw').trim() === Hex);
      });
      var Picker = Overlay.querySelector('#VsAccentPicker');
      if (Picker) Picker.value = Hex;
    }
    var PrefixEg = Overlay.querySelector('#VsPrefixEg');
    function PaintPrefixEg() {
      var P = (Overlay.querySelector('#VsPrefix').value || 'VEYA').trim() || 'VEYA';
      PrefixEg.textContent = P + '-Inspection-Report.pdf';
    }
    PaintPrefixEg();
    Overlay.querySelector('#VsCompany').addEventListener('input', function (E) {
      Set({
        companyName: E.target.value.trim()
      });
    });
    Overlay.querySelector('#VsPrefix').addEventListener('input', function (E) {
      Set({
        docPrefix: E.target.value.trim() || 'VEYA'
      });
      PaintPrefixEg();
    });
    Overlay.querySelector('#VsAccentPicker').addEventListener('input', function (E) {
      ChooseAccent(E.target.value);
    });
    Overlay.querySelector('#VsAccentReset').addEventListener('click', function () {
      Set({
        accent: null
      });
      Array.prototype.forEach.call(SwWrap.children, function (C) {
        C.classList.remove('IsActive');
      });
    });
    var PlanFree = Overlay.querySelector('#VsPlanFree');
    var PlanPro = Overlay.querySelector('#VsPlanPro');
    function PaintPlan(P) {
      PlanFree.className = 'Btn ' + (P === 'pro' ? 'BtnGhost' : 'BtnPrimary');
      PlanPro.className = 'Btn ' + (P === 'pro' ? 'BtnPrimary' : 'BtnGhost');
    }
    PlanFree.addEventListener('click', function () {
      SetPlan('free');
      PaintPlan('free');
    });
    PlanPro.addEventListener('click', function () {
      SetPlan('pro');
      PaintPlan('pro');
    });
    Overlay.querySelector('#VsLogoInput').addEventListener('change', function (E) {
      var File = E.target.files && E.target.files[0];
      if (!File) return;
      E.target.value = '';
      ReadLogo(File).then(function (Logo) {
        Set({
          logo: Logo
        });
        var Prev = Overlay.querySelector('#VsLogoPreview');
        Prev.innerHTML = '<img src="' + EscAttr(Logo) + '" alt="Company logo">';
        Overlay.querySelector('#VsLogoRemove').hidden = false;
      }, function (Err) {
        alert(Err && Err.message || 'That logo couldn’t be used.');
      });
    });
    Overlay.querySelector('#VsLogoRemove').addEventListener('click', function () {
      Set({
        logo: ''
      });
      Overlay.querySelector('#VsLogoPreview').innerHTML = '<span>No logo</span>';
      this.hidden = true;
    });
    Overlay.querySelector('#VsResetall').addEventListener('click', function () {
      Reset();
      CloseModal();
      OpenModal();
    });
    Overlay.querySelector('#VsClose').addEventListener('click', CloseModal);
    Overlay.querySelector('#VsDone').addEventListener('click', CloseModal);
    Overlay.addEventListener('mousedown', function (E) {
      if (E.target === Overlay) CloseModal();
    });
    document.addEventListener('keydown', EscClose);
  }
  function EscClose(E) {
    if (E.key === 'Escape') CloseModal();
  }
  function CloseModal() {
    var O = document.getElementById('VeyaSettings');
    if (!O) return;
    document.removeEventListener('keydown', EscClose);
    O.classList.remove('IsOpen');
    setTimeout(function () {
      if (O.parentNode) O.parentNode.removeChild(O);
    }, 200);
  }
  function EscAttr(S) {
    return String(S == null ? '' : S).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }
  try {
    ApplyAccent(Get().accent);
    ShrinkSaved();
  } catch (E) {}
  window.Veya = window.Veya || {};
  window.Veya.settings = {
    KEY: KEY,
    DefaultAccent: DefaultAccent,
    get: Get,
    set: Set,
    reset: Reset,
    OnChange: OnChange,
    ApplyAccent: ApplyAccent,
    plan: Plan,
    IsPro: IsPro,
    SetPlan: SetPlan,
    CanBrand: CanBrand,
    ReadLogo: ReadLogo,
    IsPinned: IsPinned,
    TogglePin: TogglePin,
    PushRecent: PushRecent,
    OpenModal: OpenModal,
    CloseModal: CloseModal
  };
})();
