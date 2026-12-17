(function (Root) {
  'use strict';

  var PM = Root.PM = Root.PM || {};
  var U = PM.util,
    D = PM.data,
    Esc = U.Esc;
  PM.views = PM.views || {};
  PM.Editors = PM.Editors || {};
  PM.Actions = PM.Actions || {};
  PM.ChangeActions = PM.ChangeActions || {};
  PM.Widgets = PM.Widgets || {};
  var ICONS = {
    today: '<path d="M3 10h18M8 3v4M16 3v4"/><rect x="3" y="5" width="18" height="16" rx="2"/><path d="m9 15 2 2 4-4"/>',
    tasks: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
    claim: '<path d="M12 3 4 6v6c0 5 3.4 8.3 8 9 4.6-.7 8-4 8-9V6z"/><path d="M9 12h6M12 9v6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    guest: '<path d="M3 20v-8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8M3 16h18M7 10V7a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
    note: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    clip: '<path d="m21.4 11-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    print: '<path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><path d="M7 14h10v7H7z"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/>',
    template: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    building: '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M16 9h2a2 2 0 0 1 2 2v10M8 7h4M8 11h4M8 15h4M2 21h20"/>',
    money: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    snooze: '<path d="M4 4h6l-6 7h6M14 10h6l-6 7h6"/>',
    key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.8-9.8M17 6l3 3M15 8l2 2"/>'
  };
  function Icon(Name, Cls) {
    return '<svg class="' + ('Ic' + (Cls ? ' ' + VeyaName(Cls) : '')) + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[Name] || '') + '</svg>';
  }
  function Initials(Name) {
    var P = String(Name || '?').trim().split(/\s+/);
    return ((P[0] || '?')[0] + (P.length > 1 ? P[P.length - 1][0] : '')).toUpperCase();
  }
  function Avatar(StaffId, Size) {
    var P = PM.model.staff(StaffId);
    if (!P) return '';
    return '<span class="' + ('Av' + (Size ? ' Av' + VeyaName(Size) : '')) + '" style="--av:' + Esc(P.color || '#64718a') + '" title="' + Esc(P.name) + '">' + Esc(Initials(P.name)) + '</span>';
  }
  function Avatars(Ids, Max) {
    Ids = (Ids || []).filter(Boolean);
    if (!Ids.length) return '';
    Max = Max || 3;
    return '<span class="Avs">' + Ids.slice(0, Max).map(function (Id) {
      return Avatar(Id);
    }).join('') + (Ids.length > Max ? '<span class="Av AvMore">+' + (Ids.length - Max) + '</span>' : '') + '</span>';
  }
  function Pill(Vocab, Id, Extra) {
    return '<span class="Pill ' + VeyaName('pill--' + Esc(Vocab) + '-' + Esc(Id || 'none') + (Extra ? ' ' + Extra : '')) + '">' + Esc(D.label(Vocab, Id)) + '</span>';
  }
  var TIER = {
    notice: {
      icon: 'calendar',
      name: 'Coming up'
    },
    soon: {
      icon: 'clock',
      name: 'Due soon'
    },
    now: {
      icon: 'alert',
      name: 'Very urgent'
    },
    past: {
      icon: 'alert',
      name: 'Overdue'
    }
  };
  function TierBadge(U, Text, Title) {
    if (!U) return '';
    var T = TIER[U.tier];
    return '<span class="Dl ' + ('Dl' + VeyaName(U.tier || 'ok')) + '"' + (Title ? ' title="' + Esc(Title) + '"' : '') + '>' + (T ? Icon(T.icon) + '<span class="SrOnly">' + T.name + ': </span>' : '') + Esc(Text || PM.model.UrgencyText(U)) + '</span>';
  }
  function DueBadge(D, Open, Time) {
    if (!D) return '';
    var Uu = PM.model.urgency(D, Time),
      N = Uu.days;
    var Tier = Open ? Uu.tier : '';
    var Txt = Tier === 'now' ? PM.model.UrgencyText(Uu) : N === 0 ? 'Today' : N === 1 ? 'Tomorrow' : N === -1 ? 'Yesterday' : Tier === 'notice' ? 'In ' + N + ' days' : U.FmtDate(D);
    if (Time && Tier !== 'now' && N >= -1 && N <= 1) Txt += ' ' + U.FmtTime(Time);
    return '<span class="' + ('Due' + (Tier ? ' Due' + VeyaName(Tier) : '')) + '" title="' + Esc((Tier ? TIER[Tier].name + ' · ' : '') + U.FmtDate(D, {
      weekday: true,
      year: true
    }) + (Time ? ' ' + U.FmtTime(Time) : '')) + '">' + Icon(Tier ? TIER[Tier].icon : 'clock') + Esc(Txt) + '</span>';
  }
  function Empty(Text, ActionHtml) {
    return '<div class="Empty"><p>' + Text + '</p>' + (ActionHtml || '') + '</div>';
  }
  function Btn(Label, Act, Opts) {
    Opts = Opts || {};
    var Attrs = '';
    Object.keys(Opts.data || {}).forEach(function (K) {
      Attrs += ' data-' + K + '="' + Esc(Opts.data[K]) + '"';
    });
    return '<button type="button" class="Btn ' + VeyaName(Opts.cls || 'btn--ghost') + '" data-act="' + Esc(Act) + '"' + Attrs + (Opts.title ? ' title="' + Esc(Opts.title) + '"' : '') + '>' + (Opts.icon ? Icon(Opts.icon) : '') + (Label ? '<span>' + Esc(Label) + '</span>' : '') + '</button>';
  }
  function Field(LabelText, Control, Opts) {
    Opts = Opts || {};
    return '<label class="' + ('Fld' + (Opts.wide ? ' FldWide' : '') + (Opts.cls ? ' ' + VeyaName(Opts.cls) : '')) + '"><span class="FldL">' + Esc(LabelText) + (Opts.hint ? ' <em>' + Esc(Opts.hint) + '</em>' : '') + '</span>' + Control + '</label>';
  }
  function Input(Name, Value, Opts) {
    Opts = Opts || {};
    return '<input class="In" name="' + Esc(Name) + '" type="' + (Opts.type || 'text') + '" value="' + Esc(Value == null ? '' : Value) + '"' + (Opts.placeholder ? ' placeholder="' + Esc(Opts.placeholder) + '"' : '') + (Opts.step ? ' step="' + Opts.step + '"' : '') + (Opts.min != null ? ' min="' + Opts.min + '"' : '') + (Opts.required ? ' required' : '') + (Opts.num ? ' data-num="1"' : '') + (Opts.attrs || '') + '>';
  }
  function Textarea(Name, Value, Opts) {
    Opts = Opts || {};
    return '<textarea class="In" name="' + Esc(Name) + '" rows="' + (Opts.rows || 3) + '"' + (Opts.placeholder ? ' placeholder="' + Esc(Opts.placeholder) + '"' : '') + '>' + Esc(Value || '') + '</textarea>';
  }
  function Options(List, Value, EmptyLabel) {
    return (EmptyLabel != null ? '<option value="">' + Esc(EmptyLabel) + '</option>' : '') + List.map(function (O) {
      return '<option value="' + Esc(O.id) + '"' + (String(O.id) === String(Value) ? ' selected' : '') + '>' + Esc(O.label) + '</option>';
    }).join('');
  }
  function Select(Name, List, Value, EmptyLabel, Attrs) {
    return '<select class="In" name="' + Esc(Name) + '"' + (Attrs || '') + '>' + Options(List, Value, EmptyLabel) + '</select>';
  }
  function VocabSelect(Name, Vocab, Value, EmptyLabel) {
    return Select(Name, D.V[Vocab], Value, EmptyLabel);
  }
  function Check(Name, On, LabelText) {
    return '<label class="Chk"><input type="checkbox" name="' + Esc(Name) + '"' + (On ? ' checked' : '') + '><span>' + Esc(LabelText) + '</span></label>';
  }
  function PlaceOptions(Value, EmptyLabel, WithGroups) {
    var List = PM.model.places();
    var Html = EmptyLabel != null ? '<option value="">' + Esc(EmptyLabel) + '</option>' : '';
    if (WithGroups) {
      var Gs = PM.model.Groups();
      if (Gs.length) Html += '<optgroup label="Whole building">' + Gs.map(function (G) {
        return '<option value="' + Esc(G.id) + '"' + (G.id === Value ? ' selected' : '') + '>' + Esc(G.name) + ' (all units)</option>';
      }).join('') + '</optgroup>';
    }
    var ByGroup = {},
      Order = [];
    List.forEach(function (P) {
      var G = P.group || (P.source === 'local' ? 'Other properties' : 'Standalone units');
      if (!ByGroup[G]) {
        ByGroup[G] = [];
        Order.push(G);
      }
      ByGroup[G].push(P);
    });
    Order.forEach(function (G) {
      Html += '<optgroup label="' + Esc(G) + '">' + ByGroup[G].map(function (P) {
        return '<option value="' + Esc(P.id) + '"' + (P.id === Value ? ' selected' : '') + '>' + Esc(P.name) + '</option>';
      }).join('') + '</optgroup>';
    });
    if (Value && !PM.model.place(Value) && !(WithGroups && /^(upb|grp):/.test(Value))) Html += '<option value="' + Esc(Value) + '" selected>Removed property</option>';
    return Html;
  }
  function PlaceSelect(Name, Value, EmptyLabel) {
    return '<select class="In" name="' + Esc(Name) + '">' + PlaceOptions(Value, EmptyLabel == null ? 'No property' : EmptyLabel) + '</select>';
  }
  function StaffOptions(Value, EmptyLabel, IncludeInactive) {
    var List = PM.store.get().staff.filter(function (P) {
      return IncludeInactive || P.active || P.id === Value;
    });
    return Options(List.map(function (P) {
      return {
        id: P.id,
        label: P.name + (P.active ? '' : ' (former)')
      };
    }), Value, EmptyLabel);
  }
  function StaffSelect(Name, Value, EmptyLabel) {
    return '<select class="In" name="' + Esc(Name) + '">' + StaffOptions(Value, EmptyLabel == null ? 'Nobody' : EmptyLabel) + '</select>';
  }
  function CompanySelect(Name, Value, EmptyLabel) {
    var List = PM.store.get().companies.filter(function (C) {
      return C.active || C.id === Value;
    }).slice().sort(function (A, B) {
      return B.favourite - A.favourite || A.name.localeCompare(B.name);
    });
    return '<select class="In" name="' + Esc(Name) + '">' + Options(List.map(function (C) {
      return {
        id: C.id,
        label: (C.favourite ? '★ ' : '') + C.name + (C.trade ? ' — ' + C.trade : '')
      };
    }), Value, EmptyLabel == null ? 'No company' : EmptyLabel) + '</select>';
  }
  function StaffChips(Name, Ids) {
    Ids = Ids || [];
    var List = PM.store.get().staff.filter(function (P) {
      return P.active || Ids.indexOf(P.id) !== -1;
    });
    if (!List.length) return '<div class="Muted Small">No staff yet. Add people under Directory.</div>';
    return '<div class="Chips" data-multi="' + Esc(Name) + '">' + List.map(function (P) {
      var On = Ids.indexOf(P.id) !== -1;
      return '<button type="button" class="' + ('Chip' + (On ? ' IsOn' : '')) + '" data-val="' + Esc(P.id) + '" aria-pressed="' + On + '" style="--av:' + Esc(P.color) + '">' + Avatar(P.id, 'sm') + Esc(P.name) + '</button>';
    }).join('') + '</div>';
  }
  function RecurrenceFields(R, Prefix) {
    Prefix = Prefix || 'rec';
    R = R || {
      freq: 'none',
      interval: 1,
      until: ''
    };
    return '<div class="Rec">' + Select(Prefix + '_freq', D.V.recurrence, R.freq) + '<span class="RecEvery">every ' + Input(Prefix + '_interval', R.interval || 1, {
      type: 'number',
      min: 1,
      num: true
    }) + '</span><span class="RecUntil">until ' + Input(Prefix + '_until', R.until, {
      type: 'date'
    }) + '</span></div>';
  }
  function ReadForm(El) {
    var Out = {};
    El.querySelectorAll('[name]').forEach(function (C) {
      if (C.closest('[data-noread]')) return;
      var N = C.name;
      if (C.type === 'checkbox') Out[N] = C.checked;else if (C.type === 'radio') {
        if (C.checked) Out[N] = C.value;
      } else if (C.dataset.num) Out[N] = U.num(C.value);else Out[N] = C.value.trim ? C.value.trim() : C.value;
    });
    El.querySelectorAll('[data-multi]').forEach(function (Box) {
      Out[Box.dataset.multi] = Array.prototype.map.call(Box.querySelectorAll('.Chip.IsOn'), function (B) {
        return B.dataset.val;
      });
    });
    ['rec', 'evrec'].forEach(function (P) {
      if (P + '_freq' in Out) {
        Out.recurrence = {
          freq: Out[P + '_freq'],
          interval: Out[P + '_interval'] || 1,
          until: Out[P + '_until'] || ''
        };
        delete Out[P + '_freq'];
        delete Out[P + '_interval'];
        delete Out[P + '_until'];
      }
    });
    return Out;
  }
  var DrawerEl,
    DrawerOnClose = null,
    DrawerStack = [];
  function Drawer(Opts) {
    DrawerEl = DrawerEl || document.getElementById('Drawer');
    var WasOpen = DrawerEl.classList.contains('IsOpen');
    if (WasOpen && Opts.push && DrawerEl._opts) DrawerStack.push(DrawerEl._opts);else if (!Opts.push) DrawerStack = [];
    DrawerEl._opts = Opts;
    DrawerOnClose = Opts.OnClose || null;
    DrawerEl.innerHTML = '<div class="' + ('DrawerPanel' + (Opts.wide ? ' DrawerPanelWide' : '')) + '" role="dialog" aria-modal="true" aria-labelledby="DrawerTitle"><header class="DrawerHead">' + (DrawerStack.length ? '<button class="Iconbtn" data-act="drawer-back" title="Back">' + Icon('left') + '</button>' : '') + '<div class="DrawerTitles"><div class="DrawerKicker">' + Esc(Opts.kicker || '') + '</div><h2 id="DrawerTitle">' + Esc(Opts.title || '') + '</h2></div><div class="DrawerTools">' + (Opts.tools || '') + '</div><button class="Iconbtn" data-act="drawer-close" title="Close (Esc)">' + Icon('x') + '</button></header><div class="DrawerBody">' + (Opts.body || '') + '</div>' + (Opts.foot ? '<footer class="DrawerFoot">' + Opts.foot + '</footer>' : '') + '</div>';
    DrawerEl.classList.add('IsOpen');
    document.body.classList.add('HasDrawer');
    if (Opts.Mount) Opts.Mount(DrawerEl.querySelector('.DrawerPanel'));
    var First = DrawerEl.querySelector(VeyaSel(Opts.focus || '.drawer__body input:not([type=hidden]):not([type=checkbox]), .drawer__body textarea'));
    if (First && !WasOpen) setTimeout(function () {
      try {
        First.focus();
      } catch (E) {}
    }, 60);
    return DrawerEl.querySelector('.DrawerPanel');
  }
  function CloseDrawer(Force) {
    if (!DrawerEl || !DrawerEl.classList.contains('IsOpen')) return;
    if (!Force && DrawerEl.querySelector('form[data-dirty="1"]') && !Root.confirm('Close without saving your changes?')) return;
    DrawerEl.classList.remove('IsOpen');
    document.body.classList.remove('HasDrawer');
    DrawerEl.innerHTML = '';
    DrawerEl._opts = null;
    DrawerStack = [];
    var Cb = DrawerOnClose;
    DrawerOnClose = null;
    if (Cb) Cb();
  }
  function DrawerBack() {
    var Prev = DrawerStack.pop();
    if (!Prev) return CloseDrawer();
    Prev.push = false;
    var Stack = DrawerStack.slice();
    if (Prev.reopen) Prev.reopen();else Drawer(Prev);
    DrawerStack = Stack;
  }
  function DrawerOpen() {
    return !!(DrawerEl && DrawerEl.classList.contains('IsOpen'));
  }
  function Modal(Opts) {
    var Host = document.getElementById('Modal');
    Host.innerHTML = '<div class="' + ('ModalBox' + (Opts.wide ? ' ModalBoxWide' : '')) + '" role="dialog" aria-modal="true" aria-labelledby="ModalTitle"><header class="ModalHead"><h2 id="ModalTitle">' + Esc(Opts.title || '') + '</h2><button class="Iconbtn" data-act="modal-close" title="Close">' + Icon('x') + '</button></header><div class="ModalBody">' + (Opts.body || '') + '</div>' + (Opts.foot ? '<footer class="ModalFoot">' + Opts.foot + '</footer>' : '') + '</div>';
    Host.classList.add('IsOpen');
    Host._onClose = Opts.OnClose || null;
    var Box = Host.querySelector('.ModalBox');
    if (Opts.Mount) Opts.Mount(Box);
    var F = Box.querySelector('input:not([type=hidden]):not([type=checkbox]):not([type=file]), textarea, select');
    if (F) setTimeout(function () {
      try {
        F.focus();
      } catch (E) {}
    }, 40);
    return Box;
  }
  function CloseModal() {
    var Host = document.getElementById('Modal');
    if (!Host.classList.contains('IsOpen')) return false;
    Host.classList.remove('IsOpen');
    Host.innerHTML = '';
    var Cb = Host._onClose;
    Host._onClose = null;
    if (Cb) Cb();
    return true;
  }
  function ConfirmBox(Text, Opts) {
    Opts = Opts || {};
    return new Promise(function (Resolve) {
      var Done = false;
      Modal({
        title: Opts.title || 'Are you sure?',
        body: '<p class="ConfirmText">' + Text + '</p>',
        foot: '<button class="Btn BtnGhost" data-act="modal-close">Cancel</button><button class="Btn ' + (Opts.danger ? 'BtnDanger' : 'BtnPrimary') + '" id="ConfirmYes">' + Esc(Opts.ok || 'OK') + '</button>',
        Mount: function (Box) {
          Box.querySelector('#ConfirmYes').addEventListener('click', function () {
            Done = true;
            CloseModal();
            Resolve(true);
          });
          setTimeout(function () {
            Box.querySelector('#ConfirmYes').focus();
          }, 50);
        },
        OnClose: function () {
          if (!Done) Resolve(false);
        }
      });
    });
  }
  function PromptBox(Title, LabelText, Value) {
    return new Promise(function (Resolve) {
      var Done = false;
      Modal({
        title: Title,
        body: Field(LabelText, Input('promptVal', Value || '')),
        foot: '<button class="Btn BtnGhost" data-act="modal-close">Cancel</button><button class="Btn BtnPrimary" id="PromptOk">OK</button>',
        Mount: function (Box) {
          var Inp = Box.querySelector('[name=promptVal]');
          function Ok() {
            Done = true;
            var V = Inp.value.trim();
            CloseModal();
            Resolve(V);
          }
          Box.querySelector('#PromptOk').addEventListener('click', Ok);
          Inp.addEventListener('keydown', function (E) {
            if (E.key === 'Enter') {
              E.preventDefault();
              Ok();
            }
          });
        },
        OnClose: function () {
          if (!Done) Resolve(null);
        }
      });
    });
  }
  var PopEl = null;
  function Popover(Anchor, Html, Opts) {
    ClosePopover();
    Opts = Opts || {};
    PopEl = document.createElement('div');
    PopEl.className = 'Pop' + (Opts.cls ? ' ' + VeyaName(Opts.cls) : '');
    PopEl.innerHTML = Html;
    document.body.appendChild(PopEl);
    var R = Anchor.getBoundingClientRect(),
      W = PopEl.offsetWidth,
      H = PopEl.offsetHeight;
    var Left = Opts.alignRight ? R.right - W : R.left;
    Left = Math.max(8, Math.min(Left, innerWidth - W - 8));
    var Top = R.bottom + 6;
    if (Top + H > innerHeight - 8) Top = Math.max(8, R.top - H - 6);
    PopEl.style.left = Left + 'px';
    PopEl.style.top = Top + 'px';
    PopEl._anchor = Anchor;
    if (Opts.Mount) Opts.Mount(PopEl);
    return PopEl;
  }
  function ClosePopover() {
    if (PopEl) {
      PopEl.remove();
      PopEl = null;
    }
  }
  function PopoverOpen() {
    return PopEl;
  }
  function Toast(Text, Opts) {
    Opts = Opts || {};
    var Host = document.getElementById('Toasts');
    var T = document.createElement('div');
    T.className = 'Toast' + (Opts.level ? ' Toast' + VeyaName(Opts.level) : '');
    T.setAttribute('role', Opts.level === 'urgent' ? 'alert' : 'status');
    T.innerHTML = '<div class="ToastText">' + (Opts.html ? Text : Esc(Text)) + '</div>' + (Opts.action ? '<button class="ToastAct">' + Esc(Opts.action.label) + '</button>' : '') + '<button class="ToastX" aria-label="Dismiss">' + Icon('x') + '</button>';
    Host.appendChild(T);
    function Close() {
      T.classList.add('IsOut');
      setTimeout(function () {
        T.remove();
      }, 200);
    }
    T.querySelector('.ToastX').addEventListener('click', Close);
    if (Opts.action) T.querySelector('.ToastAct').addEventListener('click', function () {
      Opts.action.run();
      Close();
    });
    setTimeout(Close, Opts.ms || (Opts.action ? 7000 : 3600));
  }
  function FilterBar(View, Spec) {
    var F = Filters(View);
    var Parts = [];
    if (Spec.text) Parts.push('<label class="FbSearch">' + Icon('search') + '<input class="In InSm" data-filter="q" id="' + ('FbQ' + VeyaName(View)) + '" value="' + Esc(F.q || '') + '" placeholder="' + Esc(Spec.text) + '"></label>');
    if (Spec.property) Parts.push('<select class="In InSm" data-filter="property" aria-label="Property">' + PlaceOptions(F.property || '', 'All properties', true) + '</select>');
    if (Spec.staff) Parts.push('<select class="In InSm" data-filter="staff" aria-label="Staff member">' + StaffOptions(F.staff || '', 'All staff') + '<option value="__none"' + (F.staff === '__none' ? ' selected' : '') + '>Not assigned</option></select>');
    if (Spec.status) {
      var List = typeof Spec.status === 'string' ? D.V[Spec.status] : Spec.status;
      Parts.push('<select class="In InSm" data-filter="status" aria-label="Status"><option value="">Any status</option><option value="__open"' + (F.status === '__open' ? ' selected' : '') + '>Still open</option>' + Options(List, F.status) + '</select>');
    }
    if (Spec.dates) {
      Parts.push('<span class="FbDates"><input class="In InSm" type="date" data-filter="from" value="' + Esc(F.from || '') + '" aria-label="From date" title="From"><span>to</span><input class="In InSm" type="date" data-filter="to" value="' + Esc(F.to || '') + '" aria-label="To date" title="To"></span>');
    }
    if (Spec.extra) Parts.push(Spec.extra);
    var Active = ['property', 'staff', 'status', 'from', 'to', 'q'].some(function (K) {
      return F[K];
    });
    if (Active) Parts.push('<button type="button" class="Btn BtnGhost BtnSm" data-act="filter-clear" data-view="' + Esc(View) + '">' + Icon('x') + '<span>Clear</span></button>');
    return '<div class="Fb" data-view="' + Esc(View) + '">' + Icon('filter', 'fb__ic') + Parts.join('') + '</div>';
  }
  function Filters(View) {
    var Ui = PM.store.get().ui;
    if (!Ui.filters[View]) Ui.filters[View] = {};
    return Ui.filters[View];
  }
  function TextMatch(Q, Parts) {
    Q = String(Q || '').trim().toLowerCase();
    if (!Q) return true;
    var T = Parts.join(' ').toLowerCase();
    return Q.split(/\s+/).every(function (W) {
      return T.indexOf(W) !== -1;
    });
  }
  function Attachments(Coll, Rec) {
    var List = Rec.attachments || [];
    var CanStore = PM.store.FilesOk();
    var Html = '<div class="Att" data-coll="' + Esc(Coll) + '" data-id="' + Esc(Rec.id) + '">';
    if (!List.length) Html += '<p class="Muted Small">No files yet.</p>';
    Html += '<ul class="AttList">' + List.map(function (A) {
      var Img = /^image\//.test(A.type) && A.path;
      return '<li class="' + ('AttItem' + (A.missing ? ' IsMissing' : '')) + '" data-att="' + Esc(A.id) + '">' + (Img ? '<span class="AttThumb" data-thumb="' + Esc(A.path) + '"></span>' : '<span class="AttIcon">' + Icon(A.missing ? 'alert' : 'clip') + '</span>') + '<span class="AttMeta"><button type="button" class="AttName" data-act="att-open" data-path="' + Esc(A.path) + '"' + (A.missing ? ' disabled' : '') + '>' + Esc(A.name) + '</button><span class="AttSub">' + (A.missing ? Esc(A.note || 'File not available') : Esc(U.bytes(A.bytes)) + ' · ' + Esc(U.FmtDateTime(A.addedAt)) + (A.addedBy ? ' · ' + Esc(PM.model.StaffName(A.addedBy)) : '')) + '</span></span><select class="In InXs" data-act-change="att-kind" aria-label="File type">' + Options(D.V.attachmentKind, A.kind) + '</select><button type="button" class="Iconbtn IconbtnSm" data-act="att-remove" title="Remove file">' + Icon('trash') + '</button></li>';
    }).join('') + '</ul>';
    if (CanStore) {
      Html += '<label class="AttDrop" data-drop>' + Icon('upload') + '<span>Add photos, receipts or invoices <em>(or drop them here)</em></span><input type="file" multiple data-act-change="att-add" accept="image/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.heic"></label>';
    } else {
      Html += '<p class="Muted Small">This browser cannot store files, so attachments are turned off.</p>';
    }
    return Html + '</div>';
  }
  function HydrateThumbs(Scope) {
    (Scope || document).querySelectorAll('[data-thumb]').forEach(function (El) {
      if (El._done) return;
      El._done = true;
      PM.store.FileUrl(El.dataset.thumb).then(function (Url) {
        if (Url) El.style.backgroundImage = 'url("' + Url + '")';
      });
    });
  }
  function Timeline(Coll, Rec, Field, Opts) {
    Opts = Opts || {};
    var List = (Rec[Field] || []).slice().reverse();
    var Html = '<div class="Tl" data-coll="' + Esc(Coll) + '" data-id="' + Esc(Rec.id) + '" data-field="' + Esc(Field) + '"><div class="TlNew"><textarea class="In" rows="2" aria-label="' + Esc(Opts.placeholder || 'Add a note…') + '" placeholder="' + Esc(Opts.placeholder || 'Add a note…') + '" data-noread></textarea><div class="TlNewRow">' + (Opts.kinds ? '<select class="In InSm" data-noread data-tl-kind aria-label="Kind of entry">' + Opts.kinds.map(function (K) {
      return '<option value="' + K[0] + '">' + Esc(K[1]) + '</option>';
    }).join('') + '</select>' : '') + '<button type="button" class="Btn BtnPrimary BtnSm" data-act="tl-add">' + Esc(Opts.button || 'Add') + '</button></div></div>';
    if (!List.length) Html += '<p class="Muted Small">' + Esc(Opts.emptyText || 'Nothing yet.') + '</p>';
    Html += '<ol class="TlList">' + List.map(function (H) {
      return '<li class="TlItem ' + ('TlItem' + VeyaName(Esc(H.kind))) + '">' + (H.by ? Avatar(H.by, 'sm') : '<span class="Av AvSm AvSys">' + Icon(H.kind === 'contact' ? 'phone' : 'activity') + '</span>') + '<div class="TlBody"><div class="TlMeta"><b>' + Esc(H.by ? PM.model.StaffName(H.by) : H.kind === 'system' ? 'Project Manager' : 'Someone') + '</b>' + (H.kind === 'contact' ? ' <span class="Tag">Contact with Airbnb</span>' : H.kind === 'status' ? ' <span class="Tag">Status</span>' : '') + ' <time>' + Esc(U.FmtDateTime(H.at)) + '</time></div><div class="TlText">' + Esc(H.text).replace(/\n/g, '<br>') + '</div></div></li>';
    }).join('') + '</ol></div>';
    return Html;
  }
  var LINKABLE = {
    tasks: 'Task',
    maintenance: 'Maintenance',
    claims: 'Claim',
    events: 'Event',
    bookings: 'Booking'
  };
  function Links(Coll, Rec, Kinds) {
    Kinds = Kinds || Object.keys(LINKABLE).filter(function (K) {
      return K !== Coll;
    });
    var Items = [];
    Kinds.forEach(function (K) {
      (Rec.links[K] || []).forEach(function (Id) {
        var R = PM.store.find(K, Id);
        Items.push({
          coll: K,
          id: Id,
          title: R ? PM.store.TitleOf(K, R) : 'Removed item',
          gone: !R
        });
      });
    });
    var Html = '<div class="Lk" data-coll="' + Esc(Coll) + '" data-id="' + Esc(Rec.id) + '">';
    Html += Items.length ? '<ul class="LkList">' + Items.map(function (I) {
      return '<li><span class="Tag">' + Esc(LINKABLE[I.coll]) + '</span><button type="button" class="LkOpen" data-act="open" data-coll="' + Esc(I.coll) + '" data-id="' + Esc(I.id) + '"' + (I.gone ? ' disabled' : '') + '>' + Esc(I.title) + '</button><button type="button" class="Iconbtn IconbtnSm" data-act="lk-remove" data-lcoll="' + Esc(I.coll) + '" data-lid="' + Esc(I.id) + '" title="Remove link">' + Icon('x') + '</button></li>';
    }).join('') + '</ul>' : '<p class="Muted Small">Not linked to anything yet.</p>';
    Html += '<div class="LkAdd"><select class="In InSm" data-noread data-lk-coll aria-label="Kind of item to link">' + Kinds.map(function (K) {
      return '<option value="' + K + '">' + LINKABLE[K] + '</option>';
    }).join('') + '</select><input class="In InSm" data-noread data-lk-q aria-label="Item to link" placeholder="Find by name…" list="' + ('LkDl' + VeyaName(Esc(Rec.id))) + '"><datalist id="' + ('LkDl' + VeyaName(Esc(Rec.id))) + '"></datalist><button type="button" class="Btn BtnGhost BtnSm" data-act="lk-add">' + Icon('link') + '<span>Link</span></button></div></div>';
    return Html;
  }
  function LinkCandidates(Coll, Q) {
    Q = String(Q || '').toLowerCase();
    return PM.store.list(Coll).filter(function (R) {
      return !R.archived;
    }).map(function (R) {
      return {
        id: R.id,
        title: PM.store.TitleOf(Coll, R)
      };
    }).filter(function (X) {
      return !Q || X.title.toLowerCase().indexOf(Q) !== -1;
    }).slice(0, 40);
  }
  function RecordActivity(Id) {
    var Acts = PM.store.get().activity.filter(function (A) {
      return A.entityId === Id;
    }).slice(-30).reverse();
    if (!Acts.length) return '<p class="Muted Small">No changes logged yet.</p>';
    return '<ol class="MiniLog">' + Acts.map(function (A) {
      return '<li><time>' + Esc(U.FmtDateTime(A.at)) + '</time> <b>' + Esc(A.by ? PM.model.StaffName(A.by) : 'Someone') + '</b> ' + Esc(A.action) + (A.detail ? ' <span class="Muted">' + Esc(A.detail) + '</span>' : '') + '</li>';
    }).join('') + '</ol>';
  }
  function Section(Title, Body, Opts) {
    Opts = Opts || {};
    return '<section class="' + ('Dsec' + (Opts.cls ? ' ' + VeyaName(Opts.cls) : '')) + '"' + (Opts.id ? ' id="' + VeyaName(Opts.id) + '"' : '') + '><h3 class="DsecH">' + (Opts.icon ? Icon(Opts.icon) : '') + Esc(Title) + (Opts.count != null ? ' <span class="Count">' + Opts.count + '</span>' : '') + (Opts.tools || '') + '</h3>' + Body + '</section>';
  }
  function Download(Name, Text, Type) {
    var BlobData = Text instanceof Blob ? Text : new Blob([Text], {
      type: Type || 'text/plain'
    });
    var A = document.createElement('a');
    A.href = URL.createObjectURL(BlobData);
    A.download = Name;
    document.body.appendChild(A);
    A.click();
    setTimeout(function () {
      URL.revokeObjectURL(A.href);
      A.remove();
    }, 500);
  }
  function PickFile(Accept) {
    return new Promise(function (Resolve) {
      var I = document.createElement('input');
      I.type = 'file';
      I.accept = Accept || '';
      I.addEventListener('change', function () {
        Resolve(I.files && I.files[0] || null);
      });
      I.click();
    });
  }
  function ReadText(File) {
    return new Promise(function (Resolve, Reject) {
      var R = new FileReader();
      R.onload = function () {
        Resolve(String(R.result || ''));
      };
      R.onerror = function () {
        Reject(new Error('Could not read the file.'));
      };
      R.readAsText(File);
    });
  }
  PM.ui = {
    icon: Icon,
    ICONS: ICONS,
    Initials: Initials,
    Avatar: Avatar,
    Avatars: Avatars,
    pill: Pill,
    DueBadge: DueBadge,
    TierBadge: TierBadge,
    empty: Empty,
    btn: Btn,
    field: Field,
    input: Input,
    textarea: Textarea,
    options: Options,
    select: Select,
    VocabSelect: VocabSelect,
    check: Check,
    PlaceOptions: PlaceOptions,
    PlaceSelect: PlaceSelect,
    StaffOptions: StaffOptions,
    StaffSelect: StaffSelect,
    CompanySelect: CompanySelect,
    StaffChips: StaffChips,
    RecurrenceFields: RecurrenceFields,
    ReadForm: ReadForm,
    drawer: Drawer,
    CloseDrawer: CloseDrawer,
    DrawerBack: DrawerBack,
    DrawerOpen: DrawerOpen,
    modal: Modal,
    CloseModal: CloseModal,
    confirm: ConfirmBox,
    prompt: PromptBox,
    popover: Popover,
    ClosePopover: ClosePopover,
    PopoverOpen: PopoverOpen,
    toast: Toast,
    FilterBar: FilterBar,
    filters: Filters,
    TextMatch: TextMatch,
    attachments: Attachments,
    HydrateThumbs: HydrateThumbs,
    timeline: Timeline,
    links: Links,
    LinkCandidates: LinkCandidates,
    LINKABLE: LINKABLE,
    RecordActivity: RecordActivity,
    section: Section,
    download: Download,
    pickFile: PickFile,
    ReadText: ReadText
  };
})(window);
