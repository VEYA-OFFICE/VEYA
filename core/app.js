(function () {
  'use strict';

  var V = window.Veya || {};
  var S = V.settings || null;
  var F = V.finder;
  function $(Id) {
    return document.getElementById(VeyaName(Id));
  }
  var Sidebar = $('sidebar'),
    Backdrop = $('backdrop'),
    MenuBtn = $('menu-btn');
  var Search = $('tool-search'),
    View = $('view');
  var JOBS = [['inspection', 'Inspect a unit'], ['turnover', "See today's turnovers"], ['message-templates', 'Reply to a guest'], ['invoices', 'Send an invoice']];
  var FEATURED = {
    lead: 'unit-profiles',
    title: 'Add your units once',
    text: 'Unit Profiles keeps access codes, Wi-Fi, parking and owners for every unit. Guest replies, invoices and turnovers can then fill those details in for you.'
  };
  var ABOUT = {
    field: 'Walk a unit, note what’s wrong and sign it off.',
    admin: 'Everything a stay needs, from door codes to damage claims.',
    finance: 'Bill clients, pay owners and claim back costs.',
    standalone: 'Print business cards and keep longer jobs on track.'
  };
  function SceneFor(Gk) {
    return 'assets/home/' + (ABOUT[Gk] ? Gk : 'field') + '.svg';
  }
  var Mobile = false;
  var Filter = 'all';
  var PendingPop = null;
  var GroupsOrdered = Object.keys(ToolGroups).sort(function (A, B) {
    return ToolGroups[A].order - ToolGroups[B].order;
  });
  var LIVE = TOOLS.filter(function (T) {
    return T.status === 'live';
  });
  function ById(Id) {
    for (var I = 0; I < TOOLS.length; I++) if (TOOLS[I].id === Id) return TOOLS[I];
    return null;
  }
  function LiveById(Id) {
    var T = ById(Id);
    return T && T.status === 'live' ? T : null;
  }
  function InGroup(Gk) {
    return TOOLS.filter(function (T) {
      return T.group === Gk;
    });
  }
  function Esc(S) {
    return String(S == null ? '' : S).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function Svg(Inner) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + Inner + '</svg>';
  }
  function ToneStyle(Tool) {
    var T = F.tone(Tool);
    return '--tone:var(--tone-' + T + ');--tag:var(--tag-' + T + ')';
  }
  function Summary(Tool) {
    return Tool.short || Tool.desc;
  }
  var STAR = '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/>';
  var CHEVRON = Svg('<polyline points="9 18 15 12 9 6"/>');
  function Init() {
    RenderSidebarNav();
    RenderStart();
    RenderRail();
    RenderStage();
    RenderFilters();
    RenderPersonal();
    RenderTools();
    WireChrome();
    WireSearch();
    RenderGuide();
    if (S) S.OnChange(function () {
      RenderStart();
      RenderPersonal();
      RenderSidebarNav();
      RenderTools();
      RenderResults();
      RenderGuide();
    });
  }
  function StarHtml(Tool) {
    var On = S ? S.IsPinned(Tool.id) : false;
    return '<button type="button" class="' + ('Star' + (On ? ' IsOn' : '') + (On && PendingPop === Tool.id ? ' IsNew' : '')) + '" data-star="' + Esc(Tool.id) + '" aria-pressed="' + On + '" aria-label="' + (On ? 'Remove ' : 'Add ') + Esc(Tool.name) + (On ? ' from favourites' : ' to favourites') + '">' + Svg(STAR) + '</button>';
  }
  document.addEventListener('click', function (E) {
    var B = E.target.closest('[data-star]');
    if (!B || !S) return;
    var Id = B.getAttribute('data-star');
    var Home = B.closest('#ResultsGrid, #ToolGrid, #QuickAccess');
    PendingPop = S.IsPinned(Id) ? null : Id;
    S.TogglePin(Id);
    PendingPop = null;
    var Next = Home && Home.querySelector('[data-star="' + Id + '"]');
    if (Next) Next.focus({
      preventScroll: true
    });
  });
  var FEATURED = 'project-flow', MY_WORK = 'my-work';
  var NavOpenKey = 'navOpen';
  function NavOpenState() {
    try {
      var V = Veya.store.Ns('app').get(NavOpenKey, {});
      return V && typeof V === 'object' ? V : {};
    } catch (E) {
      return {};
    }
  }
  function SetNavOpen(Id, Open) {
    var S = NavOpenState();
    if (Open) S[Id] = 1;else delete S[Id];
    try {
      Veya.store.Ns('app').set(NavOpenKey, S);
    } catch (E) {}
  }
  function NavItem(Tool) {
    return '<a class="NavItem" href="' + Esc(Tool.url) + '" style="' + ToneStyle(Tool) + '" title="' + Esc(Tool.name) + '"><span class="NavItemIcon">' + Svg(Tool.icon) + '</span><span class="NavItemLabel">' + Esc(Tool.name) + '</span></a>';
  }
  function NavTool(Tool, Open) {
    if (!(Tool.views && Tool.views.length)) return '<li>' + NavItem(Tool) + '</li>';
    var IsOpen = !!Open[Tool.id];
    return '<li class="' + ('NavParent' + (IsOpen ? ' IsOpen' : '')) + '"><div class="NavRow">' + NavItem(Tool) + '<button type="button" class="NavTwisty" data-twisty="' + Esc(Tool.id) + '" aria-expanded="' + IsOpen + '" aria-controls="' + ('Navsub' + VeyaName(Esc(Tool.id))) + '" aria-label="' + Esc(Tool.name) + ' views">' + CHEVRON + '</button></div><ul class="NavSub" id="' + ('Navsub' + VeyaName(Esc(Tool.id))) + '"' + (IsOpen ? '' : ' hidden') + '>' + Tool.views.map(function (V) {
      return '<li><a class="NavSubItem" href="' + Esc(Tool.url + '#' + V.hash) + '">' + Esc(V.name) + '</a></li>';
    }).join('') + '</ul></li>';
  }
  function NavSection(Label, Tone, Items) {
    return '<div class="SidebarSection"><span class="SidebarSectionLabel">' + (Tone ? '<i style="--tone:var(--tone-' + Tone + ')"></i>' : '') + Esc(Label) + '</span><ul class="SidebarNav">' + Items + '</ul></div>';
  }
  function RenderSidebarNav() {
    var Open = NavOpenState();
    var Pins = S ? S.get().pins.map(LiveById).filter(Boolean) : [];
    var Html = '<div class="SidebarSection"><ul class="SidebarNav"><li><a class="NavItem IsActive" href="index.html" aria-current="page" title="Home"><span class="NavItemIcon">' + Svg('<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>') + '</span><span class="NavItemLabel">Home</span></a></li></ul></div>';
    var Pm = LiveById(FEATURED);
    if (Pm) Html += '<div class="SidebarSection"><ul class="SidebarNav"><li><a class="NavItem NavFeature" href="' + Esc(Pm.url) + '" title="' + Esc(Pm.name) + '"><span class="NavItemIcon">' + Svg(Pm.icon) + '</span><span class="NavItemLabel">' + Esc(Pm.name) + '</span></a></li></ul></div>';
    var Mw = LiveById(MY_WORK);
    if (Mw) Html += NavSection('Today', '', NavTool(Mw, Open));
    if (Pins.length) Html += NavSection('Favourites', '', Pins.map(function (T) {
      return '<li>' + NavItem(T) + '</li>';
    }).join(''));
    GroupsOrdered.forEach(function (Gk) {
      var List = InGroup(Gk).filter(function (T) {
        return T.status === 'live' && T.id !== FEATURED && T.id !== MY_WORK;
      });
      if (List.length) Html += NavSection(ToolGroups[Gk].label, ToolGroups[Gk].tone, List.map(function (T) {
        return NavTool(T, Open);
      }).join(''));
    });
    $('sidebar-nav').innerHTML = Html;
  }
  $('sidebar-nav').addEventListener('click', function (E) {
    var B = E.target.closest('[data-twisty]');
    if (!B) return;
    var Li = B.closest('.NavParent'),
      Sub = Li.querySelector('.NavSub'),
      NowOpen = Sub.hidden;
    Sub.hidden = !NowOpen;
    Li.classList.toggle('IsOpen', NowOpen);
    B.setAttribute('aria-expanded', String(NowOpen));
    SetNavOpen(B.getAttribute('data-twisty'), NowOpen);
  });
  function RenderStart() {
    var Company = S ? S.get().companyName || '' : '';
    $('hero-sub').textContent = 'Everything ' + (Company ? Company + ' needs' : 'you need') + ' to run short-term rentals, from the first inspection to the owner’s statement.';
    $('jobs').innerHTML = JOBS.map(function (J) {
      var T = LiveById(J[0]);
      return T ? '<a class="Job" href="' + Esc(T.url) + '">' + Svg(T.icon) + Esc(J[1]) + '</a>' : '';
    }).join('');
  }
  function RenderRail() {
    var Piles = GroupsOrdered.map(function (Gk) {
      return LIVE.filter(function (T) {
        return T.group === Gk && !T.custom;
      });
    }).filter(function (P) {
      return P.length;
    });
    var Total = Piles.reduce(function (N, P) {
      return N + P.length;
    }, 0);
    var Dealt = Piles.map(function () {
      return 0;
    });
    var Order = [];
    while (Order.length < Total) {
      var Pick = 0,
        Worst = Infinity;
      Piles.forEach(function (P, I) {
        if (Dealt[I] >= P.length) return;
        var Share = (Dealt[I] + 0.5) / P.length;
        if (Share < Worst) {
          Worst = Share;
          Pick = I;
        }
      });
      Order.push(Piles[Pick][Dealt[Pick]++]);
    }
    V.rail.Mount($('rail'), Order, function (Tool, Copy) {
      return '<a class="Pass" style="' + ToneStyle(Tool) + '" href="' + Esc(Tool.url) + '" draggable="false"' + (Copy ? ' tabindex="-1"' : '') + '>' + Svg(Tool.icon) + '<span class="PassName">' + Esc(Tool.name) + '</span><span class="PassText">' + Esc(Summary(Tool)) + '</span></a>';
    });
    if (V.backdrop) V.backdrop.Mount($('hero-art'), $('hero'));
  }
  function RenderPersonal() {
    var Host = $('quick-access');
    if (!S) {
      Host.innerHTML = '';
      return;
    }
    var St = S.get();
    var Pins = St.pins.map(LiveById).filter(Boolean);
    var Recents = St.recents.map(LiveById).filter(Boolean).slice(0, 5);
    $('yours').hidden = !Pins.length && !Recents.length;
    if ($('yours').hidden) {
      Host.innerHTML = '';
      return;
    }
    function List(Tools) {
      return '<ul class="ShelfList">' + Tools.map(function (T) {
        return '<li class="ShelfRow" style="' + ToneStyle(T) + '"><a href="' + Esc(T.url) + '"><span class="Chip">' + Svg(T.icon) + '</span><span>' + Esc(T.name) + '</span></a>' + StarHtml(T) + '</li>';
      }).join('') + '</ul>';
    }
    Host.innerHTML = '<div class="Shelves">' + (Recents.length ? '<section class="Shelf"><h2 class="H2">Pick up where you left off</h2>' + List(Recents) + '</section>' : '') + '<section class="Shelf"><h2 class="H2">Favourites</h2>' + (Pins.length ? List(Pins) : '<p class="ShelfEmpty">Star a tool and it stays here, and at the top of the menu.</p>') + '</section></div>';
  }
  function RenderStage() {
    var Stage = $('stage'),
      Lead = LiveById(FEATURED.lead);
    var Groups = GroupsOrdered.filter(function (Gk) {
      return InGroup(Gk).some(function (T) {
        return T.status === 'live' && !T.custom;
      });
    });
    function Picture(Gk) {
      if (!ABOUT[Gk]) return '';
      return '<div class="ShotWindow">' + ['light', 'dark'].map(function (Th) {
        return '<img class="' + ('Only' + VeyaName(Th)) + '" src="assets/home/' + Gk + '-' + Th + '.webp" alt="" width="1120" height="740" loading="lazy">';
      }).join('') + '</div>';
    }
    Stage.innerHTML = '<div class="StageArt" aria-hidden="true"><div class="Shot" data-shot=""><img class="ShotScene" src="' + SceneFor('field') + '" alt=""></div>' + Groups.map(function (Gk) {
      return '<div class="Shot" data-shot="' + Gk + '"><img class="ShotScene" src="' + SceneFor(Gk) + '" alt="">' + Picture(Gk) + '</div>';
    }).join('') + '</div>' + (Lead ? '<div class="StageIntro"><h3>' + Esc(FEATURED.title) + '</h3><p>' + Esc(FEATURED.text) + '</p><div class="StageGo"><a class="Btn" href="' + Esc(Lead.url) + '">Open ' + Esc(Lead.name) + '</a>' + (Lead.views || []).filter(function (V) {
      return V.hash !== 'directory';
    }).map(function (V) {
      return '<a class="StageView" href="' + Esc(Lead.url + '#' + V.hash) + '">' + Esc(V.name) + '</a>';
    }).join('') + '</div></div>' : '') + '<div class="StagePills">' + Groups.map(function (Gk) {
      return '<details class="Pill" name="browse" data-group="' + Gk + '"><summary><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8.5v7M8.5 12h7"/></svg><span>' + Esc(ToolGroups[Gk].label) + '</span></summary><div class="PillBody">' + (ABOUT[Gk] ? '<p>' + ABOUT[Gk] + '</p>' : '') + '<ul>' + InGroup(Gk).filter(function (T) {
        return T.status === 'live' && !T.custom;
      }).map(function (T) {
        return '<li><a href="' + Esc(T.url) + '">' + Svg(T.icon) + '<span>' + Esc(T.name) + '</span></a></li>';
      }).join('') + '</ul></div></details>';
    }).join('') + '</div><div class="StageStep"><button type="button" data-step="-1" aria-label="Previous category">' + Svg('<path d="m6 15 6-6 6 6"/>') + '</button><button type="button" data-step="1" aria-label="Next category">' + Svg('<path d="m6 9 6 6 6-6"/>') + '</button></div><button type="button" class="StageClose" data-step="0" aria-label="Close category">' + Svg('<path d="M6 6l12 12M18 6 6 18"/>') + '</button>';
    var Pills = Array.prototype.slice.call(Stage.querySelectorAll('details'));
    function Current() {
      return Pills.filter(function (D) {
        return D.open;
      })[0];
    }
    function Close() {
      var D = Current();
      if (D) {
        D.open = false;
        D.querySelector('summary').focus({
          preventScroll: true
        });
      }
    }
    Stage.addEventListener('toggle', function (E) {
      if (E.target.open) Pills.forEach(function (D) {
        if (D !== E.target) D.open = false;
      });
      var D = Current();
      Stage.dataset.open = D ? D.dataset.group : '';
    }, true);
    Stage.addEventListener('click', function (E) {
      var B = E.target.closest('[data-step]');
      if (!B) return;
      var Step = +B.getAttribute('data-step');
      if (!Step) return Close();
      Pills[(Pills.indexOf(Current()) + Step + Pills.length) % Pills.length].open = true;
    });
    Stage.addEventListener('keydown', function (E) {
      if (E.key === 'Escape') Close();
    });
  }
  var GuideWatch = null;
  function RenderGuide() {
    var Guide = $('guide');
    if (GuideWatch) GuideWatch.disconnect();
    Guide.hidden = !!Search.value.trim() || !('IntersectionObserver' in window);
    if (Guide.hidden) return;
    var Panels = Array.prototype.filter.call(document.querySelectorAll('[data-panel]'), function (P) {
      return !P.hidden;
    });
    if (Guide.children.length !== Panels.length) {
      Guide.innerHTML = Panels.map(function (P, I) {
        var Name = Esc(P.getAttribute('data-panel'));
        return '<button type="button" class="GuideItem" title="' + Name + '" aria-label="' + Name + '"><span>0' + (I + 1) + '</span></button>';
      }).join('');
    }
    var Items = Guide.children;
    Array.prototype.forEach.call(Items, function (B, I) {
      B.onclick = function () {
        var Calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
        Panels[I].scrollIntoView({
          behavior: Calm ? 'auto' : 'smooth',
          block: 'start'
        });
      };
    });
    GuideWatch = new IntersectionObserver(function (Entries) {
      Entries.forEach(function (En) {
        var B = Items[Panels.indexOf(En.target)];
        if (!B) return;
        if (En.isIntersecting) B.setAttribute('aria-current', 'true');else B.removeAttribute('aria-current');
      });
    }, {
      root: View,
      rootMargin: '-50% 0px -50% 0px'
    });
    Panels.forEach(function (P) {
      GuideWatch.observe(P);
    });
  }
  function CardHtml(Tool, Sub) {
    var Name = Sub ? Sub.name : Tool.name;
    var Href = Tool.url + (Sub ? '#' + Sub.hash : '');
    var Text = Sub ? 'In ' + Tool.name : Summary(Tool);
    var Live = Tool.status === 'live';
    return '<article class="Card" style="' + ToneStyle(Tool) + '"><span class="Chip">' + Svg(Tool.icon) + '</span><div class="CardBody"><h4 class="CardName">' + (Live ? '<a href="' + Esc(Href) + '" title="' + Esc(Tool.desc) + '">' + Esc(Name) + '</a>' : Esc(Name)) + '</h4><p class="CardText">' + Esc(Live ? Text : Tool.note || Text) + '</p>' + (Tool.external ? '<p class="CardMeta" title="Can connect to Google Drive">Uses Google Drive</p>' : '') + '</div>' + (Sub ? '' : StarHtml(Tool)) + '</article>';
  }
  function RenderFilters() {
    var Html = [['all', 'All', TOOLS.length, '']].concat(GroupsOrdered.map(function (Gk) {
      return [Gk, ToolGroups[Gk].label, InGroup(Gk).length, ToolGroups[Gk].tone];
    })).filter(function (F) {
      return F[2];
    }).map(function (F) {
      return '<button type="button" class="Filter" data-filter="' + F[0] + '" aria-pressed="' + (F[0] === Filter) + '">' + (F[3] ? '<i style="--tone:var(--tone-' + F[3] + ')"></i>' : '') + Esc(F[1]) + '<span>' + F[2] + '</span></button>';
    }).join('');
    $('filters').innerHTML = Html;
  }
  $('filters').addEventListener('click', function (E) {
    var B = E.target.closest('[data-filter]');
    if (!B) return;
    Filter = B.getAttribute('data-filter');
    Array.prototype.forEach.call(this.children, function (C) {
      C.setAttribute('aria-pressed', String(C === B));
    });
    RenderTools();
  });
  function RenderTools() {
    $('tool-grid').innerHTML = GroupsOrdered.filter(function (Gk) {
      return (Filter === 'all' || Filter === Gk) && InGroup(Gk).length;
    }).map(function (Gk) {
      return '<section class="Group">' + (Filter === 'all' ? '<h3 class="GroupTitle">' + Esc(ToolGroups[Gk].label) + '</h3>' : '') + '<div class="Grid">' + InGroup(Gk).map(function (T) {
        return CardHtml(T);
      }).join('') + '</div></section>';
    }).join('');
  }
  function RenderResults() {
    var Q = Search.value.trim(),
      On = !!Q;
    $('results').hidden = !On;
    $('home').hidden = On;
    $('rail').hidden = On;
    $('hero').classList.toggle('IsSearching', On);
    if (GuideWatch) RenderGuide();
    if (!On) return;
    var Hits = F.search(Q);
    $('results-title').textContent = Hits.length === 1 ? '1 result' : Hits.length + ' results';
    $('results-title').hidden = !Hits.length;
    $('results-grid').innerHTML = Hits.map(function (H) {
      return CardHtml(H.tool, H.view);
    }).join('');
    $('dash-empty').hidden = Hits.length !== 0;
  }
  function ClearSearch() {
    Search.value = '';
    RenderResults();
    Search.focus();
  }
  function WireSearch() {
    Search.addEventListener('input', RenderResults);
    Search.addEventListener('keydown', function (E) {
      if (E.key === 'Escape') {
        if (Search.value) {
          E.preventDefault();
          ClearSearch();
        } else Search.blur();
      }
      if (E.key === 'Enter') {
        var A = $('results-grid').querySelector('a');
        if (Search.value.trim() && A) A.click();
      }
      if (E.key === 'ArrowDown') {
        var F = $('results-grid').querySelector('a');
        if (Search.value.trim() && F) {
          E.preventDefault();
          F.focus();
        }
      }
    });
    document.addEventListener('keydown', function (E) {
      if (E.key !== '/' || E.metaKey || E.ctrlKey || E.altKey || !BoxVisible()) return;
      if (/^(input|textarea|select)$/i.test((document.activeElement || {}).tagName || '')) return;
      if (document.querySelector('.ModalOverlay, .Finder:not([hidden])')) return;
      E.preventDefault();
      E.stopImmediatePropagation();
      Search.focus();
      Search.select();
    }, true);
    $('clear-search').addEventListener('click', ClearSearch);
    if (Search.value) RenderResults();
  }
  function BoxVisible() {
    var R = Search.getBoundingClientRect(),
      Top = View.getBoundingClientRect().top;
    return R.bottom > Top;
  }
  function WireChrome() {
    var Actions = $('topbar-actions');
    var Find = F.button();
    Actions.insertBefore(Find, Actions.firstChild);
    if (V.theme) Actions.insertBefore(V.theme.button(), $('settings-btn'));
    function SyncFind() {
      Find.classList.toggle('IsTucked', BoxVisible());
    }
    View.addEventListener('scroll', SyncFind, {
      passive: true
    });
    SyncFind();
    [$('settings-btn'), $('settings-btn-side')].forEach(function (B) {
      if (B && S) B.addEventListener('click', function () {
        if (Mobile) CloseSidebar();
        S.OpenModal();
      });
    });
    MenuBtn.addEventListener('click', ToggleSidebar);
    Backdrop.addEventListener('click', CloseSidebar);
    document.addEventListener('keydown', function (E) {
      if (E.key === 'Escape' && Sidebar.classList.contains('IsOpen')) {
        CloseSidebar();
        MenuBtn.focus();
      }
    });
    CheckMobile();
    window.addEventListener('resize', CheckMobile);
  }
  function ToggleSidebar() {
    if (Mobile) {
      var Open = Sidebar.classList.toggle('IsOpen');
      Backdrop.classList.toggle('IsOpen', Open);
      MenuBtn.setAttribute('aria-expanded', String(Open));
    } else {
      var Shut = Sidebar.classList.toggle('IsCollapsed');
      MenuBtn.setAttribute('aria-expanded', String(!Shut));
    }
  }
  function CloseSidebar() {
    Sidebar.classList.remove('IsOpen');
    Backdrop.classList.remove('IsOpen');
    if (Mobile) MenuBtn.setAttribute('aria-expanded', 'false');
  }
  function CheckMobile() {
    var Was = Mobile;
    Mobile = window.innerWidth <= 768;
    if (!Mobile) {
      Sidebar.classList.remove('IsOpen');
      Backdrop.classList.remove('IsOpen');
    }
    if (Was !== Mobile || !MenuBtn.dataset.ready) {
      MenuBtn.dataset.ready = '1';
      MenuBtn.setAttribute('aria-expanded', String(!Mobile && !Sidebar.classList.contains('IsCollapsed')));
    }
  }
  Init();
})();
