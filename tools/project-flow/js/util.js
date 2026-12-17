(function (Root) {
  'use strict';

  var PM = Root.PM = Root.PM || {};
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MonthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DaysShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function Pad(N) {
    return String(N).padStart(2, '0');
  }
  function ToISO(D) {
    return D.getFullYear() + '-' + Pad(D.getMonth() + 1) + '-' + Pad(D.getDate());
  }
  function IsISODate(S) {
    return typeof S === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(S);
  }
  function Parse(S) {
    if (!IsISODate(S)) return null;
    var P = S.split('-');
    return new Date(+P[0], +P[1] - 1, +P[2]);
  }
  var FixedToday = null,
    FixedTime = '09:00';
  function Today() {
    return FixedToday || ToISO(new Date());
  }
  function SetToday(S, Hhmm) {
    FixedToday = S || null;
    FixedTime = Hhmm || '09:00';
  }
  function Now() {
    if (!FixedToday) return new Date();
    var P = FixedToday.split('-'),
      T = FixedTime.split(':');
    return new Date(+P[0], +P[1] - 1, +P[2], +T[0], +T[1]);
  }
  function AddDays(S, N) {
    var D = Parse(S);
    if (!D) return '';
    D.setDate(D.getDate() + N);
    return ToISO(D);
  }
  function AddMonths(S, N) {
    var D = Parse(S);
    if (!D) return '';
    var Day = D.getDate();
    D.setDate(1);
    D.setMonth(D.getMonth() + N);
    var Last = new Date(D.getFullYear(), D.getMonth() + 1, 0).getDate();
    D.setDate(Math.min(Day, Last));
    return ToISO(D);
  }
  function DiffDays(A, B) {
    var Da = Parse(A),
      Db = Parse(B);
    if (!Da || !Db) return NaN;
    return Math.round((Db - Da) / 86400000);
  }
  function Weekday(S) {
    var D = Parse(S);
    return D ? D.getDay() : 0;
  }
  function StartOfWeek(S) {
    var W = Weekday(S);
    return AddDays(S, -((W + 6) % 7));
  }
  function MonthStart(Y, M) {
    return Y + '-' + Pad(M + 1) + '-01';
  }
  function InRange(D, Start, End) {
    return D >= Start && D <= (End || Start);
  }
  function RangesOverlap(A1, A2, B1, B2) {
    return A1 <= (B2 || B1) && B1 <= (A2 || A1);
  }
  function FmtDate(S, Opts) {
    var D = Parse(S);
    if (!D) return '';
    Opts = Opts || {};
    var Out = (Opts.weekday ? DaysShort[D.getDay()] + ' ' : '') + D.getDate() + ' ' + MonthsShort[D.getMonth()];
    if (Opts.year || D.getFullYear() !== Parse(Today()).getFullYear()) Out += ' ' + D.getFullYear();
    return Out;
  }
  function RelDay(S) {
    var N = DiffDays(Today(), S);
    if (isNaN(N)) return '';
    if (N === 0) return 'today';
    if (N === 1) return 'tomorrow';
    if (N === -1) return 'yesterday';
    if (N > 1) return 'in ' + N + ' days';
    return -N + ' days ago';
  }
  function FmtTime(T) {
    if (!T || !/^\d{1,2}:\d{2}/.test(T)) return '';
    var P = T.split(':'),
      H = +P[0],
      M = P[1];
    var Ap = H >= 12 ? 'pm' : 'am';
    H = H % 12 || 12;
    return H + (M === '00' ? '' : ':' + M) + Ap;
  }
  function FmtDateTime(Iso) {
    if (!Iso) return '';
    var D = new Date(Iso);
    if (isNaN(D)) return '';
    return FmtDate(ToISO(D)) + ', ' + FmtTime(Pad(D.getHours()) + ':' + Pad(D.getMinutes()));
  }
  function Minutes(T) {
    if (!T || !/^\d{1,2}:\d{2}/.test(T)) return null;
    var P = T.split(':');
    return +P[0] * 60 + +P[1];
  }
  function Money(N) {
    if (N == null || N === '' || !isFinite(N)) return '—';
    var V = Number(N);
    var S = Math.abs(V).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return (V < 0 ? '-$' : '$') + S;
  }
  function Num(V) {
    if (V === '' || V == null) return null;
    var N = Number(V);
    return isFinite(N) ? N : null;
  }
  function Esc(S) {
    return String(S == null ? '' : S).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  var IdCounter = 0;
  function Uid(Prefix) {
    IdCounter = (IdCounter + 1) % 1296;
    return (Prefix ? Prefix + '_' : '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + IdCounter.toString(36);
  }
  function NowISO() {
    return new Date().toISOString();
  }
  function Clone(O) {
    return O == null ? O : JSON.parse(JSON.stringify(O));
  }
  function Bytes(N) {
    if (!N) return '0 KB';
    if (N < 1024 * 1024) return Math.max(1, Math.round(N / 1024)) + ' KB';
    return (N / 1024 / 1024).toFixed(1) + ' MB';
  }
  function Plural(N, One, Many) {
    return N + ' ' + (N === 1 ? One : Many || One + 's');
  }
  function ByKey(List, Key) {
    var M = {};
    (List || []).forEach(function (X) {
      M[X[Key || 'id']] = X;
    });
    return M;
  }
  function Debounce(Fn, Ms) {
    var T;
    return function () {
      var Args = arguments,
        Self = this;
      clearTimeout(T);
      T = setTimeout(function () {
        Fn.apply(Self, Args);
      }, Ms);
    };
  }
  function CsvCell(V) {
    var S = String(V == null ? '' : V);
    return /[",\n]/.test(S) ? '"' + S.replace(/"/g, '""') + '"' : S;
  }
  function ToCSV(Rows) {
    return Rows.map(function (R) {
      return R.map(CsvCell).join(',');
    }).join('\n');
  }
  function ParseCSV(Text) {
    var Rows = [],
      Row = [],
      Cell = '',
      Q = false;
    Text = String(Text || '').replace(/^﻿/, '');
    for (var I = 0; I < Text.length; I++) {
      var C = Text[I];
      if (Q) {
        if (C === '"') {
          if (Text[I + 1] === '"') {
            Cell += '"';
            I++;
          } else Q = false;
        } else Cell += C;
      } else if (C === '"') Q = true;else if (C === ',') {
        Row.push(Cell);
        Cell = '';
      } else if (C === '\n' || C === '\r') {
        if (C === '\r' && Text[I + 1] === '\n') I++;
        Row.push(Cell);
        Rows.push(Row);
        Row = [];
        Cell = '';
      } else Cell += C;
    }
    if (Cell !== '' || Row.length) {
      Row.push(Cell);
      Rows.push(Row);
    }
    return Rows.filter(function (R) {
      return R.some(function (C) {
        return String(C).trim() !== '';
      });
    });
  }
  function LooseDate(S) {
    S = String(S || '').trim();
    if (!S) return '';
    if (IsISODate(S.slice(0, 10))) return S.slice(0, 10);
    var M = S.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
    if (M) {
      var Y = +M[3];
      if (Y < 100) Y += 2000;
      return Y + '-' + Pad(+M[1]) + '-' + Pad(+M[2]);
    }
    var D = new Date(S);
    return isNaN(D) ? '' : ToISO(D);
  }
  PM.util = {
    MONTHS: MONTHS,
    MonthsShort: MonthsShort,
    DaysShort: DaysShort,
    pad: Pad,
    ToISO: ToISO,
    IsISODate: IsISODate,
    parse: Parse,
    today: Today,
    SetToday: SetToday,
    now: Now,
    addDays: AddDays,
    addMonths: AddMonths,
    diffDays: DiffDays,
    weekday: Weekday,
    StartOfWeek: StartOfWeek,
    MonthStart: MonthStart,
    InRange: InRange,
    RangesOverlap: RangesOverlap,
    FmtDate: FmtDate,
    RelDay: RelDay,
    FmtTime: FmtTime,
    FmtDateTime: FmtDateTime,
    Minutes: Minutes,
    money: Money,
    num: Num,
    Esc: Esc,
    uid: Uid,
    NowISO: NowISO,
    clone: Clone,
    bytes: Bytes,
    Plural: Plural,
    ByKey: ByKey,
    Debounce: Debounce,
    ToCSV: ToCSV,
    ParseCSV: ParseCSV,
    LooseDate: LooseDate
  };
})(typeof window !== 'undefined' ? window : globalThis);
