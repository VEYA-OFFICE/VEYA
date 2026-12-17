(function () {
  'use strict';

  if (!window.Veya || !window.Veya.data) {
    throw new Error('veya-ui.js requires core/veya-store.js and core/veya-data.js first.');
  }
  var V = window.Veya,
    Data = V.data,
    Money = V.money,
    Dates = V.dates;
  var CSS = ['.VuField{display:flex;flex-direction:column;gap:0.34em}', '.VuLabel{font-size:0.8rem;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:var(--c-muted)}', '.VuInput,.VuSelect{font-family:inherit;font-size:0.97rem;font-weight:500;padding:0.62em 0.78em;', 'border:1px solid var(--c-border);border-radius:0.46em;background:var(--c-card);color:var(--c-text);width:100%}', '.VuInput:focus,.VuSelect:focus{outline:none;border-color:var(--c-accent);box-shadow:0 0 0 0.19em var(--c-accent-ring)}', '.VuInput[aria-invalid=true]{border-color:var(--c-danger)}', '.VuHint{font-size:0.82rem;color:var(--c-muted);margin:0.1em 0 0}', '.VuHint a{color:var(--c-accent);text-decoration:underline}', '.VuMoney{display:flex;align-items:stretch;border:1px solid var(--c-border);border-radius:0.46em;background:var(--c-card);overflow:hidden}', '.VuMoney:focus-within{border-color:var(--c-accent);box-shadow:0 0 0 0.19em var(--c-accent-ring)}', '.VuMoneySym{display:flex;align-items:center;padding:0 0.6em;font-size:0.95rem;font-weight:600;color:var(--c-muted);', 'background:var(--c-panel);border-right:1px solid var(--c-border)}', '.VuMoneyIn{flex:1;min-width:0;font-family:inherit;font-size:0.97rem;font-weight:600;padding:0.62em 0.78em;', 'border:0;background:none;color:var(--c-text);text-align:right;font-variant-numeric:tabular-nums}', '.VuMoneyIn:focus{outline:none}', '.VuHint{font-size:0.78rem;color:var(--c-faint);line-height:1.45}', '.vu-row{display:flex;gap:0.5em;align-items:flex-end}', '.vu-row>*{min-width:0}', '.VuBadge{display:inline-flex;align-items:center;gap:0.4em;font-size:0.78rem;font-weight:700;', 'padding:0.22em 0.56em;border-radius:0.42em;border:1px solid currentColor;white-space:nowrap;line-height:1.35}', '.VuBadge i{width:0.46em;height:0.46em;border-radius:50%;background:currentColor;flex:none}', '.vu-badge--ok{color:var(--c-success-text)}', '.vu-badge--soon{color:var(--c-warning-text)}', '.vu-badge--due{color:var(--c-warning-text)}', '.vu-badge--lapsed{color:var(--c-danger-text)}', '.VuBadgeNone{color:var(--c-faint)}', '.VuMissing{color:var(--c-danger);font-weight:600}'].join('');
  function InjectCss() {
    if (document.getElementById('VeyaUiCss')) return;
    var S = document.createElement('style');
    S.id = 'VeyaUiCss';
    S.textContent = CSS;
    (document.head || document.documentElement).appendChild(S);
  }
  function Esc(S) {
    return String(S == null ? '' : S).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function El(Host) {
    return typeof Host === 'string' ? document.querySelector(VeyaSel(Host)) : Host;
  }
  function Fire(Fn, V, Extra) {
    if (typeof Fn === 'function') Fn(V, Extra);
  }
  function ExpiryState(DateStr, Opts) {
    Opts = Opts || {};
    var Warn = Opts.warnDays === undefined ? 60 : parseInt(Opts.warnDays, 10) || 0;
    if (!Dates.isValid(DateStr)) return {
      state: 'none',
      days: null,
      label: 'No date'
    };
    var Days = Dates.daysUntil(DateStr);
    if (Days < 0) return {
      state: 'lapsed',
      days: Days,
      label: 'Expired ' + Math.abs(Days) + 'd ago'
    };
    if (Days === 0) return {
      state: 'due',
      days: 0,
      label: 'Expires today'
    };
    if (Days <= Warn) return {
      state: 'soon',
      days: Days,
      label: Days + 'd left'
    };
    return {
      state: 'ok',
      days: Days,
      label: Dates.format(DateStr)
    };
  }
  function ExpiryBadge(DateStr, Opts) {
    var S = ExpiryState(DateStr, Opts);
    var Title = Dates.isValid(DateStr) ? ' title="Expires ' + Esc(Dates.format(DateStr)) + '"' : '';
    return '<span class="VuBadge ' + ('VuBadge' + VeyaName(S.state)) + '"' + Title + '><i></i>' + Esc(S.label) + '</span>';
  }
  function UnitPicker(Host, Opts) {
    InjectCss();
    var Node = El(Host);
    if (!Node) return null;
    Opts = Opts || {};
    var Value = Opts.value || '';
    var AllowCustom = !!Opts.allowCustom;
    var Grouped = Opts.groupByBuilding !== false;
    var Custom = Opts.customValue || '';
    var Id = 'vu' + Math.random().toString(36).slice(2, 8);
    function Options() {
      var Html = '<option value="">' + Esc(Opts.placeholder || '— Select a unit —') + '</option>';
      var Seen = false;
      if (Grouped) {
        Data.unitsGrouped().forEach(function (G) {
          Html += '<optgroup label="' + Esc(G.label) + '">';
          G.units.forEach(function (U) {
            Seen = true;
            var Lbl = U.unitNo ? U.unitNo + ' · ' + (U.name || '') : U.name || 'Untitled';
            Html += '<option value="' + Esc(U.id) + '"' + (U.id === Value ? ' selected' : '') + '>' + Esc(Lbl) + '</option>';
          });
          Html += '</optgroup>';
        });
      } else {
        Data.units().forEach(function (U) {
          Seen = true;
          Html += '<option value="' + Esc(U.id) + '"' + (U.id === Value ? ' selected' : '') + '>' + Esc(U.name || 'Untitled') + '</option>';
        });
      }
      if (Value && !Data.unit(Value)) {
        Html += '<option value="' + Esc(Value) + '" selected>' + Esc((Opts.missingLabel || 'Deleted unit') + (Opts.unitLabel ? ' (' + Opts.unitLabel + ')' : '')) + '</option>';
      }
      if (AllowCustom) {
        Html += '<option value="__custom"' + (Value === '__custom' ? ' selected' : '') + '>Other — type a unit name…</option>';
      }
      if (!Seen && !AllowCustom) {
        Html = '<option value="">No units yet — add one in Unit Profiles</option>';
      }
      return Html;
    }
    function Render() {
      Node.innerHTML = '<div class="VuField">' + (Opts.label ? '<label class="VuLabel" for="' + VeyaName(Id) + '">' + Esc(Opts.label) + '</label>' : '') + '<select class="VuSelect" id="' + VeyaName(Id) + '">' + Options() + '</select>' + (AllowCustom ? '<input type="text" class="VuInput" id="' + VeyaName(Id + 'c') + '" placeholder="Unit name" value="' + Esc(Custom) + '"' + (Value === '__custom' ? '' : ' hidden') + '>' : '') + (AllowCustom && !Data.units().length ? '<p class="VuHint">No saved units yet. <a href="../unit-profiles/unit-profiles.html">Add one in Unit Profiles</a> to pick it here next time.</p>' : '') + '</div>';
      var Sel = Node.querySelector('select');
      var Cin = Node.querySelector('input');
      Sel.addEventListener('change', function () {
        Value = Sel.value;
        if (Cin) Cin.hidden = Value !== '__custom';
        if (Value === '__custom' && Cin) Cin.focus();
        Fire(Opts.OnChange, Api.value(), Api);
      });
      if (Cin) {
        Cin.addEventListener('input', function () {
          Custom = Cin.value;
          Fire(Opts.OnChange, Api.value(), Api);
        });
      }
    }
    var Api = {
      value: function () {
        if (Value === '__custom') {
          return {
            unitId: null,
            buildingId: null,
            unitLabel: Custom || '',
            custom: true
          };
        }
        var U = Data.unit(Value);
        if (!U) {
          return {
            unitId: Value || null,
            buildingId: null,
            unitLabel: Opts.unitLabel || '',
            custom: false
          };
        }
        return {
          unitId: U.id,
          buildingId: U.buildingId || null,
          unitLabel: Data.unitLabel(U),
          custom: false
        };
      },
      unitId: function () {
        return Value === '__custom' ? null : Value || null;
      },
      set: function (V, CustomText) {
        Value = V || '';
        if (CustomText !== undefined) Custom = CustomText;
        Render();
        return Api;
      },
      refresh: Render,
      node: Node
    };
    Render();
    return Api;
  }
  function SimplePicker(Host, Opts, ListFn, LabelFn, NoneText) {
    InjectCss();
    var Node = El(Host);
    if (!Node) return null;
    Opts = Opts || {};
    var Value = Opts.value || '';
    var Id = 'vu' + Math.random().toString(36).slice(2, 8);
    function Render() {
      var List = ListFn();
      var Html = '<option value="">' + Esc(Opts.placeholder || '— None —') + '</option>';
      List.forEach(function (R) {
        Html += '<option value="' + Esc(R.id) + '"' + (R.id === Value ? ' selected' : '') + '>' + Esc(LabelFn(R)) + '</option>';
      });
      if (Value && !List.filter(function (R) {
        return R.id === Value;
      }).length) {
        Html += '<option value="' + Esc(Value) + '" selected>' + Esc(Opts.missingLabel || 'Deleted record') + '</option>';
      }
      Node.innerHTML = '<div class="VuField">' + (Opts.label ? '<label class="VuLabel" for="' + VeyaName(Id) + '">' + Esc(Opts.label) + '</label>' : '') + '<select class="VuSelect" id="' + VeyaName(Id) + '">' + Html + '</select>' + (List.length ? '' : '<span class="VuHint">' + Esc(NoneText) + '</span>') + '</div>';
      Node.querySelector('select').addEventListener('change', function (E) {
        Value = E.target.value;
        Fire(Opts.OnChange, Value || null, Api);
      });
    }
    var Api = {
      value: function () {
        return Value || null;
      },
      set: function (V) {
        Value = V || '';
        Render();
        return Api;
      },
      refresh: Render,
      node: Node
    };
    Render();
    return Api;
  }
  function BuildingPicker(Host, Opts) {
    return SimplePicker(Host, Opts, function () {
      return Data.buildings();
    }, function (B) {
      return B.name || 'Untitled building';
    }, 'No buildings yet — add one in Unit Profiles.');
  }
  function ContactPicker(Host, Opts) {
    return SimplePicker(Host, Opts, function () {
      return Data.contacts();
    }, function (C) {
      return (C.name || 'Unnamed') + (C.company ? ' · ' + C.company : '');
    }, 'No saved contacts yet — add one in Unit Profiles, or type the details in below.');
  }
  function MoneyInput(Host, Opts) {
    InjectCss();
    var Node = El(Host);
    if (!Node) return null;
    Opts = Opts || {};
    var Cents = Money.Int(Opts.valueCents || 0);
    var Id = 'vu' + Math.random().toString(36).slice(2, 8);
    Node.innerHTML = '<div class="VuField">' + (Opts.label ? '<label class="VuLabel" for="' + VeyaName(Id) + '">' + Esc(Opts.label) + '</label>' : '') + '<div class="VuMoney"><span class="VuMoneySym">' + Esc(Opts.symbol || '$') + '</span><input type="text" inputmode="decimal" class="VuMoneyIn" id="' + VeyaName(Id) + '" value="' + (Cents || Opts.showZero ? Esc(Money.plain(Cents)) : '') + '" placeholder="' + Esc(Opts.placeholder || '0.00') + '" aria-label="' + Esc(Opts.label || 'Amount') + '"></div>' + (Opts.hint ? '<span class="VuHint">' + Esc(Opts.hint) + '</span>' : '') + '</div>';
    var Input = Node.querySelector('input');
    Input.addEventListener('input', function () {
      Cents = Money.parse(Input.value);
      Fire(Opts.OnChange, Cents, Api);
    });
    Input.addEventListener('blur', function () {
      Cents = Money.parse(Input.value);
      Input.value = Cents || Opts.showZero ? Money.plain(Cents) : '';
      Fire(Opts.OnChange, Cents, Api);
    });
    var Api = {
      Cents: function () {
        return Cents;
      },
      set: function (C) {
        Cents = Money.Int(C);
        Input.value = Cents || Opts.showZero ? Money.plain(Cents) : '';
        return Api;
      },
      focus: function () {
        Input.focus();
        Input.select();
        return Api;
      },
      input: Input,
      node: Node
    };
    return Api;
  }
  function DateInput(Host, Opts) {
    InjectCss();
    var Node = El(Host);
    if (!Node) return null;
    Opts = Opts || {};
    var Value = Dates.isValid(Opts.value) ? Opts.value : '';
    var Id = 'vu' + Math.random().toString(36).slice(2, 8);
    Node.innerHTML = '<div class="VuField">' + (Opts.label ? '<label class="VuLabel" for="' + VeyaName(Id) + '">' + Esc(Opts.label) + '</label>' : '') + '<input type="date" class="VuInput" id="' + VeyaName(Id) + '" value="' + Esc(Value) + '"' + (Opts.min ? ' min="' + Esc(Opts.min) + '"' : '') + (Opts.max ? ' max="' + Esc(Opts.max) + '"' : '') + '>' + (Opts.hint ? '<span class="VuHint">' + Esc(Opts.hint) + '</span>' : '') + '</div>';
    var Input = Node.querySelector('input');
    Input.addEventListener('change', function () {
      Value = Dates.fromInput(Input.value);
      Input.setAttribute('aria-invalid', Input.value && !Value ? 'true' : 'false');
      Fire(Opts.OnChange, Value, Api);
    });
    var Api = {
      value: function () {
        return Value;
      },
      set: function (V) {
        Value = Dates.isValid(V) ? V : '';
        Input.value = Value;
        return Api;
      },
      today: function () {
        return Api.set(Dates.today());
      },
      input: Input,
      node: Node
    };
    return Api;
  }
  function UnitCell(Row) {
    var R = Data.resolveUnit(Row);
    if (R.missing) {
      return '<span class="VuMissing" title="This unit was deleted. The record kept its label.">' + Esc(R.label) + ' (deleted)</span>';
    }
    return Esc(Data.unitLabel(R));
  }
  window.Veya.ui = {
    UnitPicker: UnitPicker,
    BuildingPicker: BuildingPicker,
    ContactPicker: ContactPicker,
    MoneyInput: MoneyInput,
    DateInput: DateInput,
    ExpiryBadge: ExpiryBadge,
    ExpiryState: ExpiryState,
    UnitCell: UnitCell,
    Esc: Esc,
    InjectCss: InjectCss
  };
})();
