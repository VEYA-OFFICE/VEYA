(function () {
  'use strict';

  if (!window.Veya || !window.Veya.store) {
    throw new Error('veya-data.js requires core/veya-store.js to be loaded first.');
  }
  var Store = window.Veya.store;
  var PREFIX = {
    unit: 'u',
    building: 'b',
    contact: 'ct',
    compliance: 'cmp',
    receipt: 'rcpt',
    invoice: 'inv',
    asset: 'ast',
    utility: 'utl',
    meter: 'mtr',
    statement: 'stmt',
    job: 'wo',
    schedule: 'ups',
    damage: 'dmg',
    cost: 'cost'
  };
  var Ids = {
    PREFIX: PREFIX,
    Make: function (KindOrPrefix) {
      var P = PREFIX[KindOrPrefix] || String(KindOrPrefix || 'x');
      return P + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
    },
    KindOf: function (Id) {
      var S = String(Id || ''),
        Best = null;
      Object.keys(PREFIX).forEach(function (K) {
        var P = PREFIX[K];
        if (S.indexOf(P) === 0 && (!Best || P.length > PREFIX[Best].length)) Best = K;
      });
      return Best;
    }
  };
  function Currency() {
    var S = Store.AppSettings();
    var C = S && S.currency;
    return typeof C === 'string' && C.length === 3 ? C.toUpperCase() : 'CAD';
  }
  var Money = {
    currency: Currency,
    parse: function (Input) {
      if (Input === null || Input === undefined || Input === '') return 0;
      if (typeof Input === 'number') return Money.FromFloat(Input);
      var S = String(Input).trim();
      var Neg = /^\(.*\)$/.test(S) || /^[^0-9]*[-−]/.test(S);
      S = S.replace(/[^0-9.]/g, '');
      if (!S) return 0;
      var Parts = S.split('.');
      var Whole = Parts.shift() || '0';
      var Frac = Parts.length ? Parts.join('') : '';
      Frac = (Frac + '00').slice(0, 2);
      var Cents = (parseInt(Whole, 10) || 0) * 100 + (parseInt(Frac, 10) || 0);
      return Neg ? -Cents : Cents;
    },
    FromFloat: function (N) {
      var X = parseFloat(N);
      return isFinite(X) ? Math.round(X * 100) : 0;
    },
    ToFloat: function (Cents) {
      return Money.Int(Cents) / 100;
    },
    Int: function (Cents) {
      var X = typeof Cents === 'number' ? Cents : parseInt(Cents, 10);
      return isFinite(X) ? Math.round(X) : 0;
    },
    plain: function (Cents) {
      var C = Money.Int(Cents),
        Neg = C < 0;
      C = Math.abs(C);
      var W = Math.floor(C / 100),
        F = C % 100;
      return (Neg ? '-' : '') + W.toLocaleString('en-US') + '.' + (F < 10 ? '0' + F : F);
    },
    format: function (Cents, Opts) {
      Opts = Opts || {};
      var C = Money.Int(Cents),
        Neg = C < 0;
      var Sym = Opts.symbol === undefined ? '$' : Opts.symbol;
      var Body = Sym + Money.plain(Math.abs(C));
      var Out = Neg ? '−' + Body : Body;
      return Opts.code ? Out + ' ' + Currency() : Out;
    },
    short: function (Cents) {
      var C = Money.Int(Cents),
        Neg = C < 0,
        D = Math.abs(C) / 100;
      var S = D >= 1e6 ? Math.round(D / 1e5) / 10 + 'M' : D >= 1e4 ? Math.round(D / 100) / 10 + 'K' : Math.round(D).toLocaleString('en-US');
      return (Neg ? '−$' : '$') + S;
    },
    sum: function (List, Field) {
      var T = 0;
      (List || []).forEach(function (R) {
        T += Money.Int(Field ? R && R[Field] : R);
      });
      return T;
    },
    split: function (Cents, Weights) {
      var Total = Money.Int(Cents);
      var Ws = (Weights || []).map(function (W) {
        var X = parseFloat(W);
        return isFinite(X) && X > 0 ? X : 0;
      });
      var Wsum = Ws.reduce(function (A, B) {
        return A + B;
      }, 0);
      if (!Ws.length) return [];
      if (Wsum <= 0) {
        Ws = Ws.map(function () {
          return 1;
        });
        Wsum = Ws.length;
      }
      var Out = Ws.map(function (W) {
        return Math.floor(Total * W / Wsum);
      });
      var Rem = Total - Out.reduce(function (A, B) {
        return A + B;
      }, 0);
      for (var I = 0; Rem !== 0 && I < Out.length; I++) {
        var Step = Rem > 0 ? 1 : -1;
        Out[I] += Step;
        Rem -= Step;
      }
      return Out;
    }
  };
  var MonthAbbr = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DaysIn = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  function Pad2(N) {
    return N < 10 ? '0' + N : String(N);
  }
  function IsLeap(Y) {
    return Y % 4 === 0 && Y % 100 !== 0 || Y % 400 === 0;
  }
  function DaysInMonth(Y, M) {
    return M === 2 ? IsLeap(Y) ? 29 : 28 : DaysIn[M - 1];
  }
  var Dates = {
    isValid: function (S) {
      if (typeof S !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(S)) return false;
      var P = Dates.parts(S);
      return P.m >= 1 && P.m <= 12 && P.d >= 1 && P.d <= DaysInMonth(P.y, P.m);
    },
    parts: function (S) {
      var M = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(S || ''));
      return M ? {
        y: +M[1],
        m: +M[2],
        d: +M[3]
      } : {
        y: 0,
        m: 0,
        d: 0
      };
    },
    of: function (Y, M, D) {
      return Y + '-' + Pad2(M) + '-' + Pad2(D);
    },
    today: function () {
      var N = new Date();
      return Dates.of(N.getFullYear(), N.getMonth() + 1, N.getDate());
    },
    monthKey: function (S) {
      return String(S || '').slice(0, 7);
    },
    thisMonth: function () {
      return Dates.monthKey(Dates.today());
    },
    year: function (S) {
      return Dates.parts(S).y;
    },
    compare: function (A, B) {
      A = String(A || '');
      B = String(B || '');
      return A < B ? -1 : A > B ? 1 : 0;
    },
    isBefore: function (A, B) {
      return Dates.compare(A, B) < 0;
    },
    isAfter: function (A, B) {
      return Dates.compare(A, B) > 0;
    },
    min: function (A, B) {
      return Dates.compare(A, B) <= 0 ? A : B;
    },
    max: function (A, B) {
      return Dates.compare(A, B) >= 0 ? A : B;
    },
    toLocalNoon: function (S) {
      var P = Dates.parts(S);
      return P.y ? new Date(P.y, P.m - 1, P.d, 12, 0, 0, 0) : null;
    },
    addDays: function (S, N) {
      var Dt = Dates.toLocalNoon(S);
      if (!Dt) return '';
      Dt.setDate(Dt.getDate() + (parseInt(N, 10) || 0));
      return Dates.of(Dt.getFullYear(), Dt.getMonth() + 1, Dt.getDate());
    },
    addMonths: function (S, N) {
      var P = Dates.parts(S);
      if (!P.y) return '';
      var Total = P.y * 12 + (P.m - 1) + (parseInt(N, 10) || 0);
      var Y = Math.floor(Total / 12),
        M = Total % 12 + 1;
      return Dates.of(Y, M, Math.min(P.d, DaysInMonth(Y, M)));
    },
    diffDays: function (From, To) {
      var A = Dates.toLocalNoon(From),
        B = Dates.toLocalNoon(To);
      if (!A || !B) return null;
      return Math.round((B - A) / 86400000);
    },
    daysUntil: function (S) {
      return Dates.diffDays(Dates.today(), S);
    },
    format: function (S, Opts) {
      var P = Dates.parts(S);
      if (!P.y) return '';
      var Mo = MonthAbbr[P.m - 1] || '';
      if (Opts && Opts.short) return Mo + ' ' + P.d;
      return Mo + ' ' + P.d + ', ' + P.y;
    },
    formatMonth: function (Key) {
      var M = /^(\d{4})-(\d{2})$/.exec(String(Key || ''));
      return M ? (MonthAbbr[+M[2] - 1] || '') + ' ' + M[1] : '';
    },
    fromInput: function (V) {
      return Dates.isValid(V) ? V : '';
    }
  };
  var Tax = {
    RateScale: 10000,
    BpFromPct: function (Pct) {
      var X = parseFloat(Pct);
      return isFinite(X) ? Math.round(X * 100) : 0;
    },
    PctFromBp: function (Bp) {
      var X = parseInt(Bp, 10);
      return isFinite(X) ? X / 100 : 0;
    },
    FormatRate: function (Bp) {
      var P = Tax.PctFromBp(Bp);
      return Math.round(P * 1000) / 1000 + '%';
    },
    amount: function (SubtotalCents, RateBp) {
      var Sub = Money.Int(SubtotalCents),
        Bp = parseInt(RateBp, 10) || 0;
      return Math.round(Sub * Bp / Tax.RateScale);
    },
    build: function (SubtotalCents, Rates) {
      var Sub = Money.Int(SubtotalCents);
      var Taxes = (Rates || []).map(function (R) {
        var Bp = parseInt(R && R.rateBp, 10) || 0;
        return {
          code: String(R && R.code || ''),
          rateBp: Bp,
          amountCents: Tax.amount(Sub, Bp)
        };
      });
      return {
        subtotalCents: Sub,
        taxes: Taxes,
        totalCents: Sub + Money.sum(Taxes, 'amountCents')
      };
    },
    total: function (Env) {
      if (!Env) return 0;
      return Money.Int(Env.subtotalCents) + Money.sum(Env.taxes, 'amountCents');
    },
    TaxOf: function (Env) {
      return Env ? Money.sum(Env.taxes, 'amountCents') : 0;
    },
    empty: function () {
      return {
        subtotalCents: 0,
        taxes: [],
        totalCents: 0
      };
    }
  };
  var Rec = {
    envelope: function (Kind, Extra) {
      var Now = Date.now();
      var Base = {
        id: Ids.Make(Kind),
        createdAt: Now,
        updatedAt: Now,
        unitId: null,
        buildingId: null,
        unitLabel: '',
        notes: ''
      };
      if (Extra) Object.keys(Extra).forEach(function (K) {
        Base[K] = Extra[K];
      });
      return Base;
    },
    attachUnit: function (Row, UnitId) {
      var U = UnitId ? Data.unit(UnitId) : null;
      Row.unitId = U ? U.id : UnitId || null;
      Row.buildingId = U ? U.buildingId || null : null;
      if (U) Row.unitLabel = Data.unitLabel(U);
      return Row;
    },
    touch: function (Row) {
      if (Row) Row.updatedAt = Date.now();
      return Row;
    },
    root: function (Items) {
      return {
        v: 1,
        items: Items || []
      };
    },
    items: function (Root) {
      if (Array.isArray(Root)) return Root;
      return Root && Array.isArray(Root.items) ? Root.items : [];
    }
  };
  var LINKS = [{
    tool: 'turnover',
    key: 'cards',
    path: '[].unitId',
    entity: 'unit',
    label: 'Turnover cards'
  }, {
    tool: 'damage-report',
    key: 'reports',
    path: '[].unitId',
    entity: 'unit',
    label: 'Damage reports'
  }, {
    tool: 'compliance',
    key: 'items',
    path: '[].refId',
    entity: 'unit',
    label: 'Compliance items',
    when: {
      field: 'scope',
      equals: 'unit'
    }
  }, {
    tool: 'compliance',
    key: 'items',
    path: '[].refId',
    entity: 'building',
    label: 'Compliance items',
    when: {
      field: 'scope',
      equals: 'building'
    }
  }, {
    tool: 'receipts',
    key: 'items',
    path: '[].unitId',
    entity: 'unit',
    label: 'Receipts'
  }, {
    tool: 'receipts',
    key: 'items',
    path: '[].buildingId',
    entity: 'building',
    label: 'Receipts'
  }, {
    tool: 'assets',
    key: 'items',
    path: '[].unitId',
    entity: 'unit',
    label: 'Assets'
  }, {
    tool: 'assets',
    key: 'items',
    path: '[].buildingId',
    entity: 'building',
    label: 'Assets'
  }, {
    tool: 'utilities',
    key: 'bills',
    path: '[].unitId',
    entity: 'unit',
    label: 'Utility bills'
  }, {
    tool: 'utilities',
    key: 'bills',
    path: '[].buildingId',
    entity: 'building',
    label: 'Utility bills'
  }, {
    tool: 'utilities',
    key: 'meters',
    path: '[].buildingId',
    entity: 'building',
    label: 'Meters'
  }, {
    tool: 'utilities',
    key: 'meters',
    path: '[].shares[].unitId',
    entity: 'unit',
    label: 'Meter shares'
  }, {
    tool: 'invoices',
    key: 'docs',
    path: '[].unitId',
    entity: 'unit',
    label: 'Invoices'
  }, {
    tool: 'invoices',
    key: 'docs',
    path: '[].buildingId',
    entity: 'building',
    label: 'Invoices'
  }, {
    tool: 'invoices',
    key: 'docs',
    path: '[].contactId',
    entity: 'contact',
    label: 'Invoices'
  }, {
    tool: 'statements',
    key: 'docs',
    path: '[].unitId',
    entity: 'unit',
    label: 'Statements'
  }, {
    tool: 'statements',
    key: 'docs',
    path: '[].buildingId',
    entity: 'building',
    label: 'Statements'
  }, {
    tool: 'statements',
    key: 'docs',
    path: '[].contactId',
    entity: 'contact',
    label: 'Statements'
  }, {
    tool: 'work-orders',
    key: 'jobs',
    path: '[].unitId',
    entity: 'unit',
    label: 'Work orders'
  }, {
    tool: 'work-orders',
    key: 'jobs',
    path: '[].buildingId',
    entity: 'building',
    label: 'Work orders'
  }, {
    tool: 'costs',
    key: 'items',
    path: '[].unitId',
    entity: 'unit',
    label: 'Costs'
  }, {
    tool: 'costs',
    key: 'items',
    path: '[].buildingId',
    entity: 'building',
    label: 'Costs'
  }, {
    tool: 'costs',
    key: 'items',
    path: '[].payeeContactId',
    entity: 'contact',
    label: 'Costs',
    detach: true
  }, {
    tool: 'unit-profiles',
    key: 'units',
    path: '[].buildingId',
    entity: 'building',
    label: 'Units',
    detach: true
  }];
  var UP = 'unit-profiles';
  function UpStore() {
    return Store.Ns(UP);
  }
  function Walk(RootVal, Path, RowAcc) {
    var Out = [];
    var Segs = String(Path || '').split('[]');
    function Step(Node, Si, Row) {
      if (Node === null || Node === undefined) return;
      var Seg = Segs[Si];
      var IsLast = Si === Segs.length - 1;
      if (IsLast) {
        var Keys = Seg.split('.').filter(Boolean);
        var Holder = Node;
        for (var I = 0; I < Keys.length - 1; I++) {
          Holder = Holder ? Holder[Keys[I]] : null;
          if (!Holder) return;
        }
        var K = Keys[Keys.length - 1];
        if (!K) return;
        Out.push({
          row: Row || Node,
          container: Holder,
          key: K,
          value: Holder[K]
        });
        return;
      }
      var Cur = Node;
      Seg.split('.').filter(Boolean).forEach(function (K) {
        Cur = Cur ? Cur[K] : null;
      });
      if (!Array.isArray(Cur)) return;
      Cur.forEach(function (Child, Idx) {
        Step(Child, Si + 1, Si === 0 ? Child : Row || Child);
        void Idx;
      });
    }
    Step(RootVal, 0, RowAcc || null);
    return Out;
  }
  function ReadLink(Link) {
    return Store.Ns(Link.tool).get(Link.key, null);
  }
  function RootFor(Link, RootVal) {
    if (RootVal === null || RootVal === undefined) return null;
    if (String(Link.path).indexOf('[]') !== 0) return RootVal;
    if (Array.isArray(RootVal)) return RootVal;
    return Array.isArray(RootVal.items) ? RootVal.items : null;
  }
  function RowMatchesWhen(Row, Link) {
    if (!Link.when) return true;
    if (!Row || typeof Row !== 'object') return false;
    return String(Row[Link.when.field]) === String(Link.when.equals);
  }
  var Data = {
    LINKS: LINKS,
    units: function () {
      return Rec.items(UpStore().get('units', []));
    },
    buildings: function () {
      return Rec.items(UpStore().get('buildings', {
        v: 1,
        items: []
      }));
    },
    contacts: function () {
      return Rec.items(UpStore().get('contacts', {
        v: 1,
        items: []
      }));
    },
    unit: function (Id) {
      if (!Id) return null;
      return Data.units().filter(function (U) {
        return U.id === Id;
      })[0] || null;
    },
    building: function (Id) {
      if (!Id) return null;
      return Data.buildings().filter(function (B) {
        return B.id === Id;
      })[0] || null;
    },
    contact: function (Id) {
      if (!Id) return null;
      return Data.contacts().filter(function (C) {
        return C.id === Id;
      })[0] || null;
    },
    unitLabel: function (UnitOrId) {
      var U = UnitOrId && typeof UnitOrId === 'object' ? UnitOrId : Data.unit(UnitOrId);
      if (!U) return '';
      var Bits = [];
      if (U.unitNo) Bits.push(String(U.unitNo));
      if (U.name && Bits.indexOf(String(U.name)) === -1) Bits.push(String(U.name));
      var Label = Bits.join(' · ') || 'Untitled unit';
      var B = U.buildingId ? Data.building(U.buildingId) : null;
      return B && B.name ? Label + ' — ' + B.name : Label;
    },
    resolveUnit: function (IdOrRow) {
      var Id = IdOrRow && typeof IdOrRow === 'object' ? IdOrRow.unitId : IdOrRow;
      var U = Data.unit(Id);
      if (U) return U;
      var Fallback = IdOrRow && typeof IdOrRow === 'object' && IdOrRow.unitLabel || '';
      return {
        missing: true,
        id: Id || null,
        label: Fallback || 'Deleted unit',
        name: Fallback || 'Deleted unit'
      };
    },
    unitsInBuilding: function (BuildingId) {
      return Data.units().filter(function (U) {
        return (U.buildingId || null) === (BuildingId || null);
      });
    },
    unitsGrouped: function () {
      var Groups = Data.buildings().slice().sort(function (A, B) {
        return String(A.name || '').localeCompare(String(B.name || ''));
      }).map(function (B) {
        return {
          id: B.id,
          label: B.name || 'Untitled building',
          units: Data.unitsInBuilding(B.id)
        };
      }).filter(function (G) {
        return G.units.length;
      });
      var Loose = Data.unitsInBuilding(null);
      if (Loose.length) Groups.push({
        id: null,
        label: 'Standalone',
        units: Loose
      });
      return Groups;
    },
    linksTo: function (Entity, Id) {
      if (!Id) return [];
      var ByLabel = {};
      LINKS.forEach(function (Link) {
        if (Link.entity !== Entity) return;
        var Node = RootFor(Link, ReadLink(Link));
        if (!Node) return;
        var Hits = Walk(Node, Link.path, null).filter(function (H) {
          return String(H.value) === String(Id) && RowMatchesWhen(H.row, Link);
        });
        if (!Hits.length) return;
        var K = Link.tool + '|' + Link.label;
        if (!ByLabel[K]) {
          ByLabel[K] = {
            tool: Link.tool,
            key: Link.key,
            label: Link.label,
            count: 0,
            detach: !!Link.detach
          };
        }
        ByLabel[K].count += Hits.length;
      });
      return Object.keys(ByLabel).map(function (K) {
        return ByLabel[K];
      }).sort(function (A, B) {
        return B.count - A.count;
      });
    },
    referenceCount: function (Entity, Id) {
      return Data.linksTo(Entity, Id).reduce(function (T, R) {
        return T + R.count;
      }, 0);
    },
    orphan: function (Entity, Id) {
      if (!Id) return 0;
      var Touched = 0;
      var Writes = {};
      LINKS.forEach(function (Link) {
        if (Link.entity !== Entity) return;
        var RootVal = ReadLink(Link);
        var Node = RootFor(Link, RootVal);
        if (!Node) return;
        var Hits = Walk(Node, Link.path, null).filter(function (H) {
          return String(H.value) === String(Id) && RowMatchesWhen(H.row, Link);
        });
        if (!Hits.length) return;
        Hits.forEach(function (H) {
          H.container[H.key] = null;
          if (H.row && typeof H.row === 'object') H.row.updatedAt = Date.now();
          Touched++;
        });
        Writes[Link.tool + '|' + Link.key] = {
          tool: Link.tool,
          key: Link.key,
          value: RootVal
        };
      });
      var Ok = true;
      Object.keys(Writes).forEach(function (K) {
        var W = Writes[K];
        if (!Store.Ns(W.tool).set(W.key, W.value)) Ok = false;
      });
      return Ok ? Touched : -Touched;
    },
    purge: function (Entity, Id) {
      if (!Id) return Promise.resolve(0);
      var Removed = 0,
        FilePaths = [],
        Writes = {};
      LINKS.forEach(function (Link) {
        if (Link.entity !== Entity) return;
        if (Link.detach) return;
        var RootVal = ReadLink(Link);
        if (RootVal === null || RootVal === undefined) return;
        var IsArrayPath = String(Link.path).indexOf('[]') === 0;
        if (!IsArrayPath) {
          var Hits = Walk(RootVal, Link.path, null).filter(function (H) {
            return String(H.value) === String(Id) && RowMatchesWhen(H.row, Link);
          });
          if (Hits.length) {
            Writes[Link.tool + '|' + Link.key] = {
              tool: Link.tool,
              key: Link.key,
              value: undefined
            };
            Removed++;
          }
          return;
        }
        var Arr = Array.isArray(RootVal) ? RootVal : Array.isArray(RootVal.items) ? RootVal.items : null;
        if (!Arr) return;
        var Field = String(Link.path).replace(/^\[\]\./, '');
        if (Field.indexOf('[]') !== -1) return;
        var Keep = Arr.filter(function (Row) {
          var Match = Row && String(Row[Field]) === String(Id) && RowMatchesWhen(Row, Link);
          if (Match) {
            Removed++;
            if (Row.filePath) FilePaths.push(Row.filePath);
            if (Array.isArray(Row.filePaths)) FilePaths = FilePaths.concat(Row.filePaths);
          }
          return !Match;
        });
        if (Keep.length !== Arr.length) {
          if (Array.isArray(RootVal)) Writes[Link.tool + '|' + Link.key] = {
            tool: Link.tool,
            key: Link.key,
            value: Keep
          };else {
            RootVal.items = Keep;
            Writes[Link.tool + '|' + Link.key] = {
              tool: Link.tool,
              key: Link.key,
              value: RootVal
            };
          }
        }
      });
      Object.keys(Writes).forEach(function (K) {
        var W = Writes[K];
        if (W.value === undefined) Store.Ns(W.tool).remove(W.key);else Store.Ns(W.tool).set(W.key, W.value);
      });
      Data.orphan(Entity, Id);
      var FileWork = Store.files && FilePaths.length ? Promise.all(FilePaths.map(function (P) {
        return Store.files.remove(P);
      })) : Promise.resolve();
      return FileWork.then(function () {
        return Removed;
      });
    },
    rollup: function (UnitId) {
      var Out = {
        unitId: UnitId || null,
        ytdSpendCents: 0,
        spendCents: 0,
        receiptCount: 0,
        utilAvgCents: 0,
        utilMonths: 0,
        utilLast: null,
        reserveCents: 0,
        assetCount: 0,
        assetValueCents: 0,
        invoicedCents: 0,
        outstandingCents: 0,
        nextComplianceDate: null,
        nextComplianceTitle: '',
        lapsedCount: 0,
        openJobs: 0,
        overdueJobs: 0
      };
      if (!UnitId) return Out;
      var Yr = String(Dates.year(Dates.today()));
      Rec.items(Store.Ns('receipts').get('items', null)).forEach(function (R) {
        if (!R || R.unitId !== UnitId) return;
        var Amt = Money.Int(R.totalCents);
        Out.spendCents += Amt;
        Out.receiptCount++;
        if (String(R.date || '').slice(0, 4) === Yr) Out.ytdSpendCents += Amt;
      });
      var Rejected = {};
      Rec.items(Store.Ns('costs').get('approvals', null)).forEach(function (A) {
        if (A && A.decision === 'rejected') Rejected[A.id] = 1;
      });
      Rec.items(Store.Ns('costs').get('items', null)).forEach(function (C) {
        if (!C || C.unitId !== UnitId || Rejected[C.id]) return;
        var Amt = Money.Int(C.totalCents);
        Out.spendCents += Amt;
        Out.receiptCount++;
        if (String(C.date || '').slice(0, 4) === Yr) Out.ytdSpendCents += Amt;
      });
      var TodayJ = Dates.today();
      Rec.items(Store.Ns('work-orders').get('jobs', null)).forEach(function (J) {
        if (!J || J.unitId !== UnitId) return;
        if (J.status === 'done' || J.status === 'checked' || J.status === 'cancelled') return;
        Out.openJobs++;
        if (Dates.isValid(J.due) && Dates.isBefore(J.due, TodayJ)) Out.overdueJobs++;
      });
      var ByMonth = {};
      Rec.items(Store.Ns('utilities').get('bills', null)).forEach(function (B) {
        if (!B || B.unitId !== UnitId) return;
        var K = B.period || Dates.monthKey(B.date);
        if (!K) return;
        ByMonth[K] = (ByMonth[K] || 0) + Money.Int(B.totalCents);
        if (!Out.utilLast || K > Out.utilLast) Out.utilLast = K;
      });
      var Months = Object.keys(ByMonth);
      Out.utilMonths = Months.length;
      if (Months.length) {
        Out.utilAvgCents = Math.round(Money.sum(Months.map(function (K) {
          return ByMonth[K];
        })) / Months.length);
      }
      Rec.items(Store.Ns('assets').get('items', null)).forEach(function (A) {
        if (!A || A.unitId !== UnitId) return;
        Out.assetCount++;
        var Cost = Money.Int(A.costCents);
        Out.assetValueCents += Cost;
        var Life = parseFloat(A.expectedLifeYears);
        if (isFinite(Life) && Life > 0 && Cost > 0) Out.reserveCents += Math.round(Cost / Life / 12);
      });
      Rec.items(Store.Ns('invoices').get('docs', null)).forEach(function (D) {
        if (!D || D.unitId !== UnitId || D.kind !== 'invoice') return;
        if (D.status !== 'sent' && D.status !== 'paid') return;
        var Amt = Money.Int(D.totalCents);
        Out.invoicedCents += Amt;
        if (D.status === 'sent') Out.outstandingCents += Math.max(0, Amt - Money.Int(D.paidCents));
      });
      var Today = Dates.today();
      Rec.items(Store.Ns('compliance').get('items', null)).forEach(function (C) {
        if (!C || C.scope !== 'unit' || C.refId !== UnitId) return;
        if (!Dates.isValid(C.expires)) return;
        if (Dates.isBefore(C.expires, Today)) {
          Out.lapsedCount++;
          return;
        }
        if (!Out.nextComplianceDate || Dates.isBefore(C.expires, Out.nextComplianceDate)) {
          Out.nextComplianceDate = C.expires;
          Out.nextComplianceTitle = String(C.title || C.kind || '');
        }
      });
      return Out;
    },
    rollupBuilding: function (BuildingId) {
      var Kids = Data.unitsInBuilding(BuildingId);
      var Agg = {
        buildingId: BuildingId,
        unitCount: Kids.length,
        ytdSpendCents: 0,
        spendCents: 0,
        utilAvgCents: 0,
        reserveCents: 0,
        outstandingCents: 0,
        lapsedCount: 0
      };
      Kids.forEach(function (U) {
        var R = Data.rollup(U.id);
        Agg.ytdSpendCents += R.ytdSpendCents;
        Agg.spendCents += R.spendCents;
        Agg.utilAvgCents += R.utilAvgCents;
        Agg.reserveCents += R.reserveCents;
        Agg.outstandingCents += R.outstandingCents;
        Agg.lapsedCount += R.lapsedCount;
      });
      return Agg;
    },
    orphans: function () {
      var Found = [];
      var Present = {
        unit: {},
        building: {},
        contact: {}
      };
      Data.units().forEach(function (U) {
        Present.unit[U.id] = 1;
      });
      Data.buildings().forEach(function (B) {
        Present.building[B.id] = 1;
      });
      Data.contacts().forEach(function (C) {
        Present.contact[C.id] = 1;
      });
      LINKS.forEach(function (Link) {
        var Node = RootFor(Link, ReadLink(Link));
        if (!Node) return;
        Walk(Node, Link.path, null).forEach(function (H) {
          if (H.value === null || H.value === undefined || H.value === '') return;
          if (!RowMatchesWhen(H.row, Link)) return;
          var Table = Present[Link.entity];
          if (Table && !Table[H.value]) {
            Found.push({
              tool: Link.tool,
              key: Link.key,
              label: Link.label,
              entity: Link.entity,
              missingId: H.value,
              unitLabel: H.row && H.row.unitLabel || ''
            });
          }
        });
      });
      return Found;
    }
  };
  window.Veya.money = Money;
  window.Veya.dates = Dates;
  window.Veya.tax = Tax;
  window.Veya.ids = Ids;
  window.Veya.rec = Rec;
  window.Veya.data = Data;
})();
