(function () {
  'use strict';

  var V = window.Veya;
  if (!V || !V.store || !V.data || !V.people) throw new Error('ops.js requires veya-store.js, veya-data.js and people.js first.');
  var Store = V.store, Data = V.data, Dates = V.dates, Money = V.money, Rec = V.rec, People = V.people, Ids = V.ids;
  var WO = Store.Ns('work-orders'), CO = Store.Ns('costs');

  function Read(Ns, Key) { return Rec.items(Ns.get(Key, { v: 1, items: [] })).slice(); }
  function Write(Ns, Key, Items) { return Ns.set(Key, { v: 1, items: Items }); }
  function Clone(X) { return JSON.parse(JSON.stringify(X)); }
  function By() {
    var S = People.stamp();
    return S.name || S.email || 'Me';
  }
  function Log(Row, Text) {
    Row.history = Array.isArray(Row.history) ? Row.history : [];
    Row.history.push({ at: Date.now(), by: By(), text: Text });
  }

  function Shrink(File) {
    if (!File || !/^image\//.test(File.type) || /svg/.test(File.type)) return Promise.resolve(File);
    return new Promise(function (Resolve) {
      var Url = URL.createObjectURL(File);
      var Img = new Image();
      Img.onload = function () {
        var Max = 1600, W = Img.naturalWidth, H = Img.naturalHeight;
        if (W > Max || H > Max) {
          var K = Max / Math.max(W, H);
          W = Math.round(W * K);
          H = Math.round(H * K);
        }
        var C = document.createElement('canvas');
        C.width = W;
        C.height = H;
        C.getContext('2d').drawImage(Img, 0, 0, W, H);
        URL.revokeObjectURL(Url);
        C.toBlob(function (B) { Resolve(B || File); }, 'image/jpeg', 0.8);
      };
      Img.onerror = function () { URL.revokeObjectURL(Url); Resolve(File); };
      Img.src = Url;
    });
  }
  function Keep(File, Tool, RecordId) {
    if (!Store.files.available()) return Promise.reject({ message: 'This browser can’t store files (private browsing blocks it).' });
    return Shrink(File).then(function (Blob) {
      return Store.files.put(Blob, { tool: Tool, recordId: RecordId, name: File.name || 'photo.jpg' });
    }).then(function (Res) {
      if (!Res) throw { message: 'That file couldn’t be stored on this device.' };
      return Res;
    });
  }
  function PictureUrl(Path) {
    return Path ? Store.files.url(Path) : Promise.resolve(null);
  }

  var STATUS = [
    ['open', 'Open'],
    ['in-progress', 'In progress'],
    ['done', 'Done'],
    ['checked', 'Checked'],
    ['cancelled', 'Cancelled']
  ];
  var PRIORITY = [
    ['critical', 'Critical'],
    ['high', 'High'],
    ['medium', 'Medium'],
    ['low', 'Low']
  ];
  var CATEGORY = [
    ['plumbing', 'Plumbing'],
    ['electrical', 'Electrical'],
    ['appliance', 'Appliance'],
    ['hvac', 'Heating & cooling'],
    ['furnishing', 'Furniture & fixtures'],
    ['cleaning', 'Cleaning'],
    ['pest', 'Pest control'],
    ['safety', 'Safety (detectors, extinguishers)'],
    ['exterior', 'Exterior & grounds'],
    ['general', 'General repair']
  ];
  function Pick(List, Key, Fallback) {
    for (var I = 0; I < List.length; I++) if (List[I][0] === Key) return List[I][1];
    return Fallback;
  }
  function IsOpen(J) { return J && J.status !== 'done' && J.status !== 'checked' && J.status !== 'cancelled'; }
  function IsOverdue(J) { return IsOpen(J) && Dates.isValid(J.due) && Dates.isBefore(J.due, Dates.today()); }
  function JobState(J) {
    if (J.status === 'open') return J.assignee ? { key: 'assigned', label: 'Assigned' } : { key: 'open', label: 'Unassigned' };
    return { key: J.status, label: Pick(STATUS, J.status, 'Open') };
  }
  function PriorityRank(P) { return { critical: 0, high: 1, medium: 2, low: 3 }[P] !== undefined ? { critical: 0, high: 1, medium: 2, low: 3 }[P] : 4; }
  function DaysOpen(J) {
    var Start = J.reportedAt || J.createdAt;
    if (!Start) return 0;
    return Math.max(0, Math.floor((Date.now() - Start) / 86400000));
  }
  function HasAfter(J) {
    return (J.photos || []).some(function (P) { return P.kind === 'after'; });
  }
  function NextNumber(Jobs) {
    var Max = 0;
    Jobs.forEach(function (J) {
      var N = parseInt(String(J.number || '').replace(/\D/g, ''), 10);
      if (isFinite(N) && N > Max) Max = N;
    });
    return 'WO-' + String(Max + 1).padStart(4, '0');
  }
  function NewJob(Fields) {
    var Now = Date.now(), Me = People.stamp();
    var J = {
      id: Ids.Make('job'),
      number: '',
      title: '',
      unitId: null,
      buildingId: null,
      unitLabel: '',
      location: '',
      category: 'general',
      priority: 'medium',
      status: 'open',
      assignee: '',
      assigneeLabel: '',
      due: '',
      description: '',
      source: 'manual',
      sourceRef: '',
      reportedBy: Me,
      reportedAt: Now,
      photos: [],
      filePaths: [],
      costCents: 0,
      ownerOk: '',
      doneAt: null,
      doneBy: '',
      checkedAt: null,
      checkedBy: '',
      history: [],
      createdAt: Now,
      updatedAt: Now
    };
    Object.keys(Fields || {}).forEach(function (K) { J[K] = Fields[K]; });
    return J;
  }
  function StampUnit(J, UnitId, Label) {
    var U = UnitId ? Data.unit(UnitId) : null;
    var Kept = UnitId && UnitId === J.unitId ? J.unitLabel : '';
    J.unitId = UnitId || null;
    J.buildingId = U ? U.buildingId || null : null;
    J.unitLabel = U ? Data.unitLabel(U) : Label || Kept || '';
    return J;
  }
  function StampAssignee(J, Value) {
    J.assignee = Value || '';
    J.assigneeLabel = Value ? People.label(Value) : '';
    return J;
  }
  var Jobs = {
    all: function () { return Read(WO, 'jobs'); },
    get: function (Id) { return Jobs.all().filter(function (J) { return J.id === Id; })[0] || null; },
    add: function (J) {
      var List = Jobs.all();
      if (List.some(function (X) { return X.id === J.id; })) return null;
      if (!J.number) J.number = NextNumber(List);
      if (J.assignee && !J.assigneeLabel) J.assigneeLabel = People.label(J.assignee);
      Log(J, (J.source === 'schedule' ? 'Created from recurring upkeep' : J.source === 'deficiency' ? 'Sent from a deficiency report' : J.source === 'damage-report' ? 'Sent from a damage report' : 'Reported') + (J.assignee ? ', assigned to ' + J.assigneeLabel : ''));
      List.push(J);
      if (!Write(WO, 'jobs', List)) throw { message: 'Couldn’t save: this device’s storage is full.' };
      return J;
    },
    update: function (Id, Fn) {
      var List = Jobs.all();
      var J = List.filter(function (X) { return X.id === Id; })[0];
      if (!J) return { error: 'That job no longer exists. Someone may have deleted it.' };
      var Before = Clone(J);
      var Err = Fn(J);
      if (typeof Err === 'string') return { error: Err };
      if (JSON.stringify(Before) === JSON.stringify(J)) return { job: J };
      J.updatedAt = Date.now();
      J.filePaths = (J.photos || []).map(function (P) { return P.path; });
      if (!Write(WO, 'jobs', List)) return { error: 'Couldn’t save: this device’s storage is full.' };
      return { job: J };
    },
    remove: function (Id) {
      var List = Jobs.all(), J = List.filter(function (X) { return X.id === Id; })[0];
      if (!J) return;
      Write(WO, 'jobs', List.filter(function (X) { return X.id !== Id; }));
      (J.photos || []).forEach(function (P) { Store.files.remove(P.path); });
    },
    setStatus: function (Id, Status, Note) {
      return Jobs.update(Id, function (J) {
        if (J.status === Status) return;
        if (Status === 'done' && !HasAfter(J)) return 'Add an after-photo first. A job is only done once it shows the finished work.';
        if (Status === 'checked') {
          if (!People.canManage()) return 'Only a manager or the admin can check finished work.';
          if (J.status !== 'done') return 'Only finished jobs can be checked.';
        }
        if (Status === 'open' && (J.status === 'done' || J.status === 'checked') && !People.canManage()) return 'Only a manager or the admin can reopen finished work.';
        var From = J.status;
        J.status = Status;
        if (Status === 'done') { J.doneAt = Date.now(); J.doneBy = By(); }
        if (Status === 'checked') { J.checkedAt = Date.now(); J.checkedBy = By(); }
        if (Status === 'open' || Status === 'in-progress') { J.checkedAt = null; J.checkedBy = ''; if (From === 'done' || From === 'checked') { J.doneAt = null; J.doneBy = ''; } }
        Log(J, (Status === 'open' && (From === 'done' || From === 'checked') ? 'Reopened' : Pick(STATUS, Status, Status)) + (Note ? ': ' + Note : ''));
      });
    },
    assign: function (Id, Value) {
      return Jobs.update(Id, function (J) {
        if (J.assignee === (Value || '')) return;
        StampAssignee(J, Value);
        Log(J, Value ? 'Assigned to ' + J.assigneeLabel : 'Unassigned');
      });
    },
    addPhoto: function (Id, File, Kind) {
      return Keep(File, 'work-orders', Id).then(function (Res) {
        var Out = Jobs.update(Id, function (J) {
          J.photos = Array.isArray(J.photos) ? J.photos : [];
          J.photos.push({ path: Res.path, kind: Kind === 'after' ? 'after' : 'before', at: Date.now(), by: By(), name: Res.name || '' });
          Log(J, (Kind === 'after' ? 'After' : 'Before') + '-photo added');
        });
        if (Out.error) {
          Store.files.remove(Res.path);
          throw { message: Out.error };
        }
        return Out.job;
      });
    },
    removePhoto: function (Id, Path) {
      var Out = Jobs.update(Id, function (J) {
        J.photos = (J.photos || []).filter(function (P) { return P.path !== Path; });
        if ((J.status === 'done' || J.status === 'checked') && !HasAfter(J)) return 'This finished job needs at least one after-photo. Reopen it first.';
      });
      if (!Out.error) Store.files.remove(Path);
      return Out;
    },
    note: function (Id, Text) {
      return Jobs.update(Id, function (J) { Log(J, 'Note: ' + Text); });
    },
    runSchedules: function () {
      var Scheds = Schedules.all();
      if (!Scheds.length) return 0;
      var Today = Dates.today(), Made = 0, Changed = false;
      Scheds.forEach(function (S) {
        if (!S.active || !Dates.isValid(S.start)) return;
        var Every = parseInt(S.everyMonths, 10);
        if (!(Every > 0)) return;
        var Lead = Math.max(0, parseInt(S.leadDays, 10) || 0);
        S.next = S.next && typeof S.next === 'object' ? S.next : {};
        Schedules.unitsOf(S).forEach(function (U) {
          var Due = Dates.isValid(S.next[U.id]) ? S.next[U.id] : S.start;
          var Guard = 0;
          while (Guard++ < 600 && !Dates.isAfter(Dates.addDays(Dates.addMonths(Due, Every), -Lead), Today)) Due = Dates.addMonths(Due, Every);
          if (Dates.isAfter(Dates.addDays(Due, -Lead), Today)) {
            if (S.next[U.id] !== Due) { S.next[U.id] = Due; Changed = true; }
            return;
          }
          var Id = 'wo-up-' + S.id + '-' + U.id + '-' + Due;
          var J = NewJob({
            id: Id,
            title: S.title || 'Recurring upkeep',
            category: S.category || 'general',
            priority: S.priority || 'medium',
            due: Due,
            description: S.checklist || '',
            source: 'schedule',
            sourceRef: S.id
          });
          StampUnit(J, U.id);
          if (S.assignee) StampAssignee(J, S.assignee);
          if (Jobs.add(J)) Made++;
          S.next[U.id] = Dates.addMonths(Due, Every);
          Changed = true;
        });
      });
      if (Changed) Schedules.save(Scheds);
      return Made;
    },
    STATUS: STATUS,
    PRIORITY: PRIORITY,
    CATEGORY: CATEGORY,
    statusLabel: function (S) { return Pick(STATUS, S, 'Open'); },
    priorityLabel: function (P) { return Pick(PRIORITY, P, 'Medium'); },
    categoryLabel: function (C) { return Pick(CATEGORY, C, 'General repair'); },
    state: JobState,
    isOpen: IsOpen,
    isOverdue: IsOverdue,
    daysOpen: DaysOpen,
    hasAfter: HasAfter,
    rank: PriorityRank,
    make: NewJob,
    log: Log,
    stampUnit: StampUnit,
    stampAssignee: StampAssignee
  };

  var Schedules = {
    all: function () { return Read(WO, 'schedules'); },
    save: function (List) { return Write(WO, 'schedules', List); },
    make: function () {
      var Now = Date.now();
      return {
        id: Ids.Make('schedule'),
        title: '',
        category: 'safety',
        priority: 'medium',
        everyMonths: 6,
        leadDays: 7,
        start: Dates.today(),
        allUnits: true,
        unitIds: [],
        assignee: '',
        assigneeLabel: '',
        checklist: '',
        next: {},
        active: true,
        createdAt: Now,
        updatedAt: Now
      };
    },
    unitsOf: function (S) {
      if (S.allUnits) return Data.units();
      return (S.unitIds || []).map(function (Id) { return Data.unit(Id); }).filter(Boolean);
    },
    nextDue: function (S) {
      var Best = '';
      Schedules.unitsOf(S).forEach(function (U) {
        var D = Dates.isValid(S.next && S.next[U.id]) ? S.next[U.id] : S.start;
        if (Dates.isValid(D) && (!Best || Dates.isBefore(D, Best))) Best = D;
      });
      return Best;
    },
    starters: function () {
      return [
        ['Test smoke and CO detectors', 'safety', 6, 'Press test on every detector. Replace batteries that chirp or are over a year old. Note any detector older than 10 years.'],
        ['Replace HVAC filter', 'hvac', 3, 'Note the filter size on the unit profile. Photograph the new filter in place.'],
        ['Check fire extinguisher', 'safety', 12, 'Gauge in the green, pin and seal intact, tag dated. Replace or recharge if not.'],
        ['Flush water heater', 'plumbing', 12, 'Drain a few litres until clear. Check the pressure-relief valve and look for leaks.'],
        ['Deep clean: behind appliances, vents, baseboards', 'cleaning', 6, 'Pull out the fridge and stove, clean behind and under, vacuum vents and dryer duct.'],
        ['Pest control check', 'pest', 3, 'Look under sinks, behind appliances and in closets for droppings or traps.']
      ].map(function (R) {
        var S = Schedules.make();
        S.title = R[0];
        S.category = R[1];
        S.everyMonths = R[2];
        S.checklist = R[3];
        S.active = false;
        return S;
      });
    }
  };

  var COST_CATEGORY = [
    ['supplies', 'Supplies & consumables'],
    ['repairs', 'Repairs & maintenance'],
    ['cleaning', 'Cleaning & laundry'],
    ['furnishing', 'Furniture & equipment'],
    ['utilities', 'Utilities & internet'],
    ['fees', 'Fees, permits & licences'],
    ['travel', 'Travel & mileage'],
    ['other', 'Other']
  ];
  var COST_KIND = [
    ['receipt', 'Receipt'],
    ['bill', 'Contractor bill']
  ];
  function NewCost(Fields) {
    var Now = Date.now();
    var C = {
      id: Ids.Make('cost'),
      kind: 'receipt',
      date: Dates.today(),
      payee: '',
      payeeContactId: null,
      description: '',
      category: 'supplies',
      unitId: null,
      buildingId: null,
      unitLabel: '',
      jobId: null,
      jobLabel: '',
      totalCents: 0,
      taxCents: 0,
      paidBy: 'company',
      billNo: '',
      dueDate: '',
      chargeOwner: false,
      filePath: null,
      fileName: '',
      submittedBy: People.stamp(),
      submittedAt: Now,
      notes: '',
      createdAt: Now,
      updatedAt: Now
    };
    Object.keys(Fields || {}).forEach(function (K) { C[K] = Fields[K]; });
    return C;
  }
  function ApprovalMap() {
    var Map = {};
    Read(CO, 'approvals').forEach(function (A) { if (A && A.id) Map[A.id] = A; });
    return Map;
  }
  function NeedsPaying(C) { return C.kind === 'bill' || C.paidBy === 'staff'; }
  function CostState(C, Map) {
    var A = (Map || ApprovalMap())[C.id];
    if (A && A.decision === 'rejected') return { key: 'rejected', label: 'Turned down', approval: A };
    if (A && A.decision === 'approved') {
      if (!NeedsPaying(C)) return { key: 'paid', label: 'Approved', approval: A };
      if (A.paidOn) return { key: 'paid', label: 'Paid', approval: A };
      return { key: 'approved', label: 'To pay', approval: A };
    }
    return { key: 'waiting', label: 'Waiting for approval', approval: null };
  }
  function StampPayee(C, ContactId, Text) {
    var K = ContactId ? Data.contact(ContactId) : null;
    C.payeeContactId = K ? K.id : null;
    C.payee = K ? K.name || K.company || '' : Text || '';
    return C;
  }
  var Costs = {
    all: function () { return Read(CO, 'items'); },
    get: function (Id) { return Costs.all().filter(function (C) { return C.id === Id; })[0] || null; },
    approvals: ApprovalMap,
    add: function (C) {
      var List = Costs.all();
      List.push(C);
      if (!Write(CO, 'items', List)) throw { message: 'Couldn’t save: this device’s storage is full.' };
      return C;
    },
    update: function (Id, Fn) {
      var List = Costs.all();
      var C = List.filter(function (X) { return X.id === Id; })[0];
      if (!C) return { error: 'That cost no longer exists.' };
      var Err = Fn(C);
      if (typeof Err === 'string') return { error: Err };
      C.updatedAt = Date.now();
      if (!Write(CO, 'items', List)) return { error: 'Couldn’t save: this device’s storage is full.' };
      return { cost: C };
    },
    remove: function (Id) {
      var List = Costs.all(), C = List.filter(function (X) { return X.id === Id; })[0];
      if (!C) return;
      Write(CO, 'items', List.filter(function (X) { return X.id !== Id; }));
      if (C.filePath) Store.files.remove(C.filePath);
      var Ap = Read(CO, 'approvals');
      if (People.canManage() && Ap.some(function (A) { return A.id === Id; })) Write(CO, 'approvals', Ap.filter(function (A) { return A.id !== Id; }));
    },
    attach: function (Id, File) {
      return Keep(File, 'costs', Id).then(function (Res) {
        var Old = null;
        var Out = Costs.update(Id, function (C) {
          Old = C.filePath;
          C.filePath = Res.path;
          C.fileName = File.name || 'receipt';
        });
        if (Out.error) { Store.files.remove(Res.path); throw { message: Out.error }; }
        if (Old) Store.files.remove(Old);
        return Out.cost;
      });
    },
    decide: function (Id, Decision, Note) {
      if (!People.canManage()) return { error: 'Only a manager or the admin can approve costs.' };
      var List = Read(CO, 'approvals');
      var A = List.filter(function (X) { return X.id === Id; })[0];
      if (!A) { A = { id: Id }; List.push(A); }
      A.decision = Decision === 'rejected' ? 'rejected' : 'approved';
      A.by = By();
      A.at = Date.now();
      A.note = Note || '';
      if (A.decision === 'rejected') { A.paidOn = ''; A.paidMethod = ''; A.paidRef = ''; }
      if (!Write(CO, 'approvals', List)) return { error: 'Couldn’t save: this device’s storage is full.' };
      return { approval: A };
    },
    undecide: function (Id) {
      if (!People.canManage()) return { error: 'Only a manager or the admin can change approvals.' };
      Write(CO, 'approvals', Read(CO, 'approvals').filter(function (X) { return X.id !== Id; }));
      return {};
    },
    pay: function (Id, Info) {
      if (!People.canManage()) return { error: 'Only a manager or the admin can record payments.' };
      var List = Read(CO, 'approvals');
      var A = List.filter(function (X) { return X.id === Id; })[0];
      if (!A || A.decision !== 'approved') return { error: 'Approve it before recording a payment.' };
      A.paidOn = Info && Dates.isValid(Info.date) ? Info.date : Dates.today();
      A.paidMethod = (Info && Info.method) || '';
      A.paidRef = (Info && Info.ref) || '';
      A.paidBy = By();
      A.paidAt = Date.now();
      if (!Write(CO, 'approvals', List)) return { error: 'Couldn’t save: this device’s storage is full.' };
      return { approval: A };
    },
    unpay: function (Id) {
      if (!People.canManage()) return { error: 'Only a manager or the admin can change payments.' };
      var List = Read(CO, 'approvals');
      var A = List.filter(function (X) { return X.id === Id; })[0];
      if (A) { A.paidOn = ''; A.paidMethod = ''; A.paidRef = ''; A.paidBy = ''; A.paidAt = null; }
      Write(CO, 'approvals', List);
      return {};
    },
    mine: function (C) {
      var Me = People.me().email;
      var S = C.submittedBy || {};
      return Me ? Lower(S.email) === Me : !S.email;
    },
    state: CostState,
    needsPaying: NeedsPaying,
    make: NewCost,
    stampPayee: StampPayee,
    stampUnit: StampUnit,
    CATEGORY: COST_CATEGORY,
    KIND: COST_KIND,
    categoryLabel: function (K) { return Pick(COST_CATEGORY, K, 'Other'); },
    kindLabel: function (K) { return Pick(COST_KIND, K, 'Receipt'); }
  };
  function Lower(S) { return String(S || '').trim().toLowerCase(); }

  V.ops = {
    jobs: Jobs,
    schedules: Schedules,
    costs: Costs,
    PictureUrl: PictureUrl,
    shrink: Shrink,
    money: Money
  };
})();
