(function () {
  'use strict';

  var MOBILE = 768;
  function ById(Id) {
    return document.getElementById(VeyaName(Id));
  }
  function SidebarEl() {
    return ById('sidebar');
  }
  function BackdropEl() {
    return ById('sidebar-backdrop') || ById('backdrop');
  }
  function IsMobile() {
    return window.innerWidth <= MOBILE;
  }
  function Scroller() {
    return document.querySelector('.View') || null;
  }
  function ScrollTo2(Id) {
    var Target = ById(Id);
    if (!Target) return;
    var View = Scroller();
    if (!View) {
      var Hdr = document.querySelector('header');
      var H = Hdr ? Hdr.offsetHeight : 0;
      window.scrollTo({
        top: Math.max(0, Target.getBoundingClientRect().top + window.scrollY - H - 8),
        behavior: 'smooth'
      });
      return;
    }
    var Top = View.scrollTop + Target.getBoundingClientRect().top - View.getBoundingClientRect().top - 8;
    View.scrollTo({
      top: Math.max(0, Top),
      behavior: 'smooth'
    });
  }
  function SetExpanded(Open) {
    var Btn = document.querySelector('.TopbarMenu') || ById('hamburger') || ById('menu-btn');
    if (Btn) Btn.setAttribute('aria-expanded', String(!!Open));
  }
  function ToggleSidebar() {
    var S = SidebarEl();
    if (!S) return;
    if (IsMobile()) {
      var Open = S.classList.toggle('IsOpen');
      var B = BackdropEl();
      if (B) B.classList.toggle('IsOpen', Open);
      SetExpanded(Open);
    } else {
      SetExpanded(!S.classList.toggle('IsCollapsed'));
    }
  }
  function CloseSidebar() {
    var S = SidebarEl();
    if (S) S.classList.remove('IsOpen');
    var B = BackdropEl();
    if (B) B.classList.remove('IsOpen');
    SetExpanded(false);
  }
  function SidebarNav(Id) {
    if (IsMobile()) CloseSidebar();
    ScrollTo2(Id);
  }
  function Wire() {
    var B = BackdropEl();
    if (B) B.addEventListener('click', CloseSidebar);
    window.addEventListener('resize', function () {
      if (IsMobile()) return;
      var S = SidebarEl();
      if (S) S.classList.remove('IsOpen');
      var Bd = BackdropEl();
      if (Bd) Bd.classList.remove('IsOpen');
    });
    document.addEventListener('keydown', function (E) {
      if (E.key === 'Escape' && IsMobile()) CloseSidebar();
    });
  }
  window.Scroller = Scroller;
  window.ScrollTo2 = ScrollTo2;
  window.ToggleSidebar = ToggleSidebar;
  window.CloseSidebar = CloseSidebar;
  window.SidebarNav = SidebarNav;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', Wire);else Wire();
})();
