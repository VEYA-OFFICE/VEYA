(function () {
  'use strict';

  var TOOLS = window.TOOLS || [],
    GROUPS = window.ToolGroups || {};
  var ROOT = /\/tools\/[^/]+\/[^/]*$/.test(location.pathname) ? '../../' : '';
  function Href(Path) {
    return ROOT + Path;
  }
  function Tone(Tool) {
    return (GROUPS[Tool.group] || {}).tone || 'slate';
  }
  function Esc(S) {
    return String(S == null ? '' : S).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function Has(Text, Word) {
    var T = String(Text || '').toLowerCase(),
      I = T.indexOf(Word);
    if (I === -1) return 0;
    if (I === 0) return 3;
    return /[^a-z0-9]/.test(T.charAt(I - 1)) ? 2 : 1;
  }
  var STOP_WORDS = ['a', 'an', 'the', 'of', 'to', 'for', 'my', 'me', 'i', 'in', 'on', 'and', 'or', 'out', 'with', 'from', 'need', 'want', 'do', 'get', 'make', 'some', 'please'];
  var WORD_BONUS = 50;
  function Forms(W) {
    var Out = [W];
    if (W.length > 3 && /es$/.test(W)) Out.push(W.slice(0, -2));
    if (W.length > 3 && /s$/.test(W)) Out.push(W.slice(0, -1));
    return Out;
  }
  function HasAny(Text, W) {
    return Math.max.apply(null, Forms(W).map(function (F) {
      return Has(Text, F);
    }));
  }
  function WordScore(W, Tool, View) {
    return Math.max.apply(null, Forms(W).map(function (F) {
      var Name = View ? Math.max(Has(View.name, F), Has(Tool.name, F) * 0.6) : Has(Tool.name, F);
      return Math.max(Name * 20, Has(Tool.keywords, F) * 8, Has(Tool.category, F) * 6, Has((GROUPS[Tool.group] || {}).label, F) * 5, Has(Tool.short, F) >= 2 ? 6 : 0, Has(Tool.desc, F) >= 2 ? 3 : 0);
    }));
  }
  function Score(Words, Tool, View) {
    var Total = 0,
      Matched = 0;
    for (var I = 0; I < Words.length; I++) {
      var Best = WordScore(Words[I], Tool, View);
      if (!Best) continue;
      Total += Best;
      Matched++;
    }
    if (!Matched) return 0;
    return Matched * WORD_BONUS + Total * Matched / Words.length;
  }
  function QueryWords(Query) {
    var All = String(Query || '').toLowerCase().split(/[\s,;?!]+/).filter(Boolean);
    var Meaningful = All.filter(function (W) {
      return STOP_WORDS.indexOf(W) === -1;
    });
    return Meaningful.length ? Meaningful : All;
  }
  function Search(Query) {
    var Words = QueryWords(Query);
    if (!Words.length) return [];
    var Hits = [];
    TOOLS.forEach(function (Tool) {
      if (Tool.status !== 'live') return;
      var S = Score(Words, Tool);
      if (S) Hits.push({
        tool: Tool,
        score: S
      });
      (Tool.views || []).forEach(function (V) {
        if (!Words.some(function (W) {
          return HasAny(V.name, W) >= 2;
        })) return;
        var Vs = Score(Words, Tool, V);
        if (Vs) Hits.push({
          tool: Tool,
          view: V,
          score: Vs - 1
        });
      });
    });
    return Hits.sort(function (A, B) {
      return B.score - A.score;
    });
  }
  var Root,
    Input,
    List,
    Items = [],
    Active = 0,
    ReturnTo = null;
  function Build() {
    Root = document.createElement('div');
    Root.className = 'Finder';
    Root.hidden = true;
    Root.innerHTML = '<div class="FinderBox" role="dialog" aria-modal="true" aria-label="Find a tool"><div class="FinderBar"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.2-4.2"/></svg><input type="search" placeholder="Find a tool" autocomplete="off" spellcheck="false" role="combobox" aria-label="Find a tool" aria-expanded="true" aria-controls="FinderList" aria-autocomplete="list"><button type="button" aria-label="Close">esc</button></div><div class="FinderList" id="FinderList" role="listbox" aria-label="Tools"></div></div>';
    document.body.appendChild(Root);
    Input = Root.querySelector('input');
    List = Root.querySelector('.FinderList');
    Input.addEventListener('input', Render);
    Root.querySelector('button').addEventListener('click', Close);
    Root.addEventListener('mousedown', function (E) {
      if (E.target === Root) Close();
    });
    List.addEventListener('mousemove', function (E) {
      var El = E.target.closest('.FinderItem');
      if (El) SetActive(Items.indexOf(El), false);
    });
    Root.addEventListener('keydown', function (E) {
      if (E.key === 'Escape') {
        E.preventDefault();
        E.stopPropagation();
        Close();
      } else if (E.key === 'ArrowDown') {
        E.preventDefault();
        SetActive(Active + 1, true);
      } else if (E.key === 'ArrowUp') {
        E.preventDefault();
        SetActive(Active - 1, true);
      } else if (E.key === 'Enter' && E.target === Input) {
        E.preventDefault();
        if (Items[Active]) Items[Active].click();
      } else if (E.key === 'Tab') {
        E.preventDefault();
        (document.activeElement === Input ? Root.querySelector('button') : Input).focus();
      }
    });
  }
  function Row(Tool, View, I) {
    var Url = Href(Tool.url) + (View ? '#' + View.hash : '');
    var Group = (GROUPS[Tool.group] || {}).label || '';
    return '<a class="FinderItem" role="option" id="' + ('FinderOpt' + VeyaName(I)) + '" tabindex="-1" href="' + Esc(Url) + '" style="--tone:var(--tone-' + Tone(Tool) + ')"><span class="FinderIcon"><svg viewBox="0 0 24 24" aria-hidden="true">' + Tool.icon + '</svg></span><span class="FinderText"><span class="FinderName">' + Esc(View ? View.name : Tool.name) + '</span><span class="FinderSub">' + Esc(View ? 'In ' + Tool.name : Tool.short || Tool.desc) + '</span></span><span class="FinderGroup">' + Esc(Group) + '</span></a>';
  }
  function Render() {
    var Q = Input.value.trim(),
      Html = '',
      N = 0;
    if (Q) {
      var Hits = Search(Q).slice(0, 9);
      Html = Hits.map(function (H) {
        return Row(H.tool, H.view, N++);
      }).join('') || '<div class="FinderEmpty"><strong>No tool matches “' + Esc(Q) + '”</strong>Try what you want to do, like “clean”, “bill” or “wifi”.</div>';
    } else {
      var ById = {};
      TOOLS.forEach(function (T) {
        ById[T.id] = T;
      });
      var St = window.Veya && Veya.settings ? Veya.settings.get() : {
        pins: [],
        recents: []
      };
      var Live = function (Id) {
        return ById[Id] && ById[Id].status === 'live';
      };
      var Recents = St.recents.filter(Live).slice(0, 4);
      var Rest = TOOLS.filter(function (T) {
        return T.status === 'live' && Recents.indexOf(T.id) === -1;
      });
      if (Recents.length) {
        Html += '<div class="FinderLabel" role="presentation">Recent</div>' + Recents.map(function (Id) {
          return Row(ById[Id], null, N++);
        }).join('') + '<div class="FinderLabel" role="presentation">All tools</div>';
      }
      Html += Rest.map(function (T) {
        return Row(T, null, N++);
      }).join('');
    }
    List.innerHTML = Html;
    Items = Array.prototype.slice.call(List.querySelectorAll('.FinderItem'));
    List.scrollTop = 0;
    SetActive(0, false);
  }
  function SetActive(I, Scroll) {
    if (!Items.length) {
      Input.removeAttribute('aria-activedescendant');
      return;
    }
    Active = (I + Items.length) % Items.length;
    Items.forEach(function (El, K) {
      El.setAttribute('aria-selected', K === Active ? 'true' : 'false');
    });
    Input.setAttribute('aria-activedescendant', VeyaName(Items[Active].id));
    if (Scroll) Items[Active].scrollIntoView({
      block: 'nearest'
    });
  }
  function Open() {
    if (!Root) Build();
    if (!Root.hidden) return;
    ReturnTo = document.activeElement;
    Root.hidden = false;
    Input.value = '';
    Render();
    Input.focus();
  }
  function Close() {
    if (!Root || Root.hidden) return;
    Root.hidden = true;
    if (ReturnTo && ReturnTo.focus) ReturnTo.focus();
  }
  function Typing() {
    var El = document.activeElement;
    return !!El && (/^(input|textarea|select)$/i.test(El.tagName) || El.isContentEditable);
  }
  document.addEventListener('keydown', function (E) {
    if ((E.metaKey || E.ctrlKey) && !E.shiftKey && !E.altKey && (E.key === 'k' || E.key === 'K')) {
      E.preventDefault();
      Open();
    } else if (E.key === '/' && !E.metaKey && !E.ctrlKey && !E.altKey && !Typing() && !E.defaultPrevented) {
      E.preventDefault();
      Open();
    }
  });
  function Button() {
    var B = document.createElement('button');
    B.type = 'button';
    B.className = 'TopbarFind';
    B.setAttribute('aria-label', 'Find a tool');
    B.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.2-4.2"/></svg>' + '<span>Find a tool</span><kbd aria-hidden="true">/</kbd>';
    B.addEventListener('click', Open);
    return B;
  }
  window.Veya = window.Veya || {};
  window.Veya.finder = {
    open: Open,
    close: Close,
    search: Search,
    button: Button,
    tone: Tone,
    href: Href
  };
})();
