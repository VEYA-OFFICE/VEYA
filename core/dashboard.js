(function () {
  'use strict';
  var ToolLabel = {
    'theme-inspection': 'Inspection',
    'theme-deficiency': 'Deficiency',
    'theme-photography': 'Photography',
    'theme-onboarding': 'Onboarding',
    'theme-ready': 'Ready to List',
    'theme-shopping': 'Shopping List',
    'theme-welcome': 'Welcome Guide'
  };
  var A = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  function S(P) {
    return '<svg ' + A + '>' + P + '</svg>';
  }
  var GLYPH = {
    clipboard: S('<rect x="8" y="3" width="8" height="4" rx="1"/><path d="M9 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3"/>'),
    image: S('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>'),
    camera: S('<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>'),
    wifi: S('<path d="M5 13a10 10 0 0 1 14 0"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M2 8.8a15 15 0 0 1 20 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>'),
    key: S('<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 8.3-8.3"/><path d="m16 6 3 3"/><path d="m18 4 3 3"/>'),
    shield: S('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>'),
    plug: S('<path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/><path d="M12 17v5"/>'),
    settings: S('<line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="2"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="9" cy="18" r="2"/>'),
    monitor: S('<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>'),
    check: S('<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>'),
    pen: S('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
    bulb: S('<path d="M9 18h6"/><path d="M10 22h4"/><path d="M15.1 14c.2-1 .6-1.7 1.4-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.8.8 1.2 1.5 1.4 2.5"/>'),
    utensils: S('<path d="M3 2v7a2 2 0 0 0 2 2 2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>'),
    sofa: S('<path d="M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3"/><path d="M2 11a2 2 0 0 1 2 2v3h16v-3a2 2 0 1 1 4 0v3a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2"/><path d="M4 18v2"/><path d="M20 18v2"/>'),
    droplet: S('<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>'),
    bed: S('<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>'),
    box: S('<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>'),
    alert: S('<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>'),
    notes: S('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
    file: S('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>'),
    tag: S('<path d="M12 2H2v10l9.3 9.3a2.4 2.4 0 0 0 3.4 0l7.3-7.3a2.4 2.4 0 0 0 0-3.4z"/><line x1="7" y1="7" x2="7.01" y2="7"/>'),
    sparkle: S('<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/>'),
    grid: S('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>')
  };
  var ById = {
    'SDetails': 'clipboard',
    'SInfo': 'clipboard',
    'SProject': 'clipboard',
    'SPhotos': 'image',
    'SPhotoday': 'camera',
    'SWifi': 'wifi',
    'SAccess': 'key',
    'SSafety': 'shield',
    'SCompliance': 'shield',
    'SAppliances': 'plug',
    'SSystems': 'settings',
    'SElectronics': 'monitor',
    'SCore': 'check',
    'SSignoff': 'pen',
    'SEssentials': 'box',
    'SSupplies': 'box',
    'SItems': 'box',
    'SOther': 'box',
    'SLights': 'bulb',
    'SKitchen': 'utensils',
    'SLiving': 'sofa',
    'SBathfull': 'droplet',
    'SBathrooms': 'droplet',
    'SMasterbath': 'droplet',
    'SBedmaster': 'bed',
    'SMaster': 'bed',
    'SBedguest1': 'bed',
    'SBedrooms': 'bed',
    'SIssues': 'alert',
    'SDeflog': 'alert',
    'SDef': 'alert',
    'SNotes': 'notes',
    'SDocs': 'file',
    'SListing': 'tag',
    'SGeneral': 'sparkle'
  };
  function Guess(Txt) {
    Txt = (Txt || '').toLowerCase();
    if (/photo|image|gallery/.test(Txt)) return 'image';
    if (/kitchen|dining/.test(Txt)) return 'utensils';
    if (/bath/.test(Txt)) return 'droplet';
    if (/bed|master/.test(Txt)) return 'bed';
    if (/living|lounge/.test(Txt)) return 'sofa';
    if (/note|comment/.test(Txt)) return 'notes';
    if (/sign|approv/.test(Txt)) return 'pen';
    if (/access|entry|key|lock|wifi/.test(Txt)) return 'key';
    if (/doc|file/.test(Txt)) return 'file';
    if (/safe|compli|fire/.test(Txt)) return 'shield';
    if (/issue|defic/.test(Txt)) return 'alert';
    if (/light|bulb/.test(Txt)) return 'bulb';
    if (/system|setting|appliance/.test(Txt)) return 'settings';
    if (/list|platform/.test(Txt)) return 'tag';
    if (/general|clean/.test(Txt)) return 'sparkle';
    return 'grid';
  }
  function Init() {
    try {
      var Side = document.getElementById('Sidebar');
      if (!Side) return;
      var Logo = '../../assets/veya-logo.svg';
      try {
        var Sc = document.querySelector('script[src*="dashboard.js"]');
        if (Sc) Logo = Sc.getAttribute('src').replace(/core\/dashboard\.js.*$/, 'assets/veya-logo.svg');
      } catch (E) {}
      var Label = '';
      for (var Cls in ToolLabel) {
        if (document.body.classList.contains(VeyaName(Cls))) {
          Label = ToolLabel[Cls];
          break;
        }
      }
      var Modern = !!Side.querySelector('.SidebarBrand');
      if (!Modern && !document.getElementById('VeyaBrand')) {
        var Brand = document.createElement('div');
        Brand.id = 'VeyaBrand';
        Brand.innerHTML = '<img src="' + Logo + '" alt="VEYA"><div><div class="VeyaBrandName">VEYA</div>' + (Label ? '<div class="VeyaBrandSub">' + Label + '</div>' : '') + '</div>';
        Side.insertBefore(Brand, Side.firstChild);
      }
      var BrandEl = document.getElementById('VeyaBrand');
      var Toggle = document.getElementById('VeyaThemeToggle');
      if (BrandEl && Toggle && Toggle.parentNode !== BrandEl) BrandEl.appendChild(Toggle);
      var ACTIVE = Modern ? 'is-active' : 'nav-active';
      var Btns = Side.querySelectorAll('.NavBtn[onclick], .NavItem[onclick]');
      var SpyMap = [];
      Array.prototype.forEach.call(Btns, function (B) {
        var M = (B.getAttribute('onclick') || '').match(/'([^']+)'/);
        var Id = M ? M[1] : '';
        if (!Modern) {
          var Name = ById[VeyaName(Id)] || Guess(B.textContent);
          if (GLYPH[Name] && !B.querySelector('svg')) {
            B.insertAdjacentHTML('afterbegin', GLYPH[Name]);
          }
        }
        var El = Id ? document.getElementById(VeyaName(Id)) : null;
        if (El) SpyMap.push({
          btn: B,
          el: El
        });
      });
      var Scroller = Side.closest('.Shell') ? document.querySelector('.View') || document.querySelector('.Main') || window : window;
      var Ticking = false;
      function Spy() {
        Ticking = false;
        var Hdr = document.querySelector('.Topbar') || document.querySelector('header');
        var Line = (Hdr ? Hdr.getBoundingClientRect().bottom : 0) + 70;
        var Cur = SpyMap.length ? SpyMap[0] : null;
        for (var I = 0; I < SpyMap.length; I++) {
          if (SpyMap[I].el.getBoundingClientRect().top <= Line) Cur = SpyMap[I];
        }
        for (var J = 0; J < SpyMap.length; J++) {
          SpyMap[J].btn.classList.toggle(VeyaName(ACTIVE), SpyMap[J] === Cur);
        }
      }
      function OnScroll() {
        if (!Ticking) {
          Ticking = true;
          window.requestAnimationFrame(Spy);
        }
      }
      Scroller.addEventListener('scroll', OnScroll, {
        passive: true
      });
      window.addEventListener('resize', OnScroll);
      setTimeout(Spy, 350);
      function DecorateSections() {
        Array.prototype.forEach.call(document.querySelectorAll('.Section'), function (Sec) {
          var H2 = Sec.querySelector('h2');
          if (!H2 || H2.querySelector('.SecIco')) return;
          var Name = ById[Sec.id] || Guess(H2.textContent);
          if (!GLYPH[Name]) return;
          var Ico = document.createElement('span');
          Ico.className = 'SecIco';
          Ico.innerHTML = GLYPH[Name];
          H2.insertBefore(Ico, H2.firstChild);
          H2.classList.add('HasIco');
        });
      }
      DecorateSections();
      var DecoPending = false;
      try {
        new MutationObserver(function () {
          if (DecoPending) return;
          DecoPending = true;
          window.requestAnimationFrame(function () {
            DecoPending = false;
            DecorateSections();
          });
        }).observe(document.body, {
          childList: true,
          subtree: true
        });
      } catch (E) {}
    } catch (E) {}
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', Init);
  } else {
    Init();
  }
})();
