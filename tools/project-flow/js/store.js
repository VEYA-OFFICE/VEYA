(function (Root) {
  'use strict';

  var PM = Root.PM = Root.PM || {};
  var U = PM.util,
    D = PM.data;
  var KEY = 'state',
    LegacyCopy = 'state_v1';
  var FileTool = 'project-flow';
  var ActivityCap = 3000;
  var Backend = null;
  var Files = null;
  var State = D.EmptyState();
  var Listeners = [];
  var SaveTimer = null;
  var LastSaveOk = true;
  var Dirty = false;
  var ENTITY = {
    tasks: 'task',
    maintenance: 'maintenance job',
    claims: 'claim',
    events: 'event',
    bookings: 'booking',
    staff: 'staff member',
    companies: 'company',
    properties: 'property',
    notes: 'note',
    templates: 'template'
  };
  var DateFields = {
    tasks: ['due'],
    maintenance: ['scheduledDate', 'scheduledEnd'],
    events: ['start', 'end', 'startTime'],
    bookings: ['checkIn', 'checkOut'],
    claims: ['deadline', 'finalInputDate']
  };
  var DONE = {
    tasks: ['status', 'completed'],
    maintenance: ['status', 'completed'],
    claims: ['status', 'resolved']
  };
  function TitleOf(Coll, R) {
    if (!R) return '';
    if (Coll === 'bookings') return (R.guestName || 'Guest') + ' · ' + U.FmtDate(R.checkIn);
    if (Coll === 'notes') return R.title || (R.body || '').split('\n')[0].slice(0, 60) || 'Note';
    return R.title || R.name || '';
  }
  var DeviceKey = 'device';
  var LastShared = null;
  function Workspace() {
    try {
      return Root.Veya.store.workspace.active() || 'personal';
    } catch (E) {
      return 'personal';
    }
  }
  function DevKey() {
    return DeviceKey + ':' + Workspace();
  }
  function ReadDevice() {
    try {
      var D0 = JSON.parse(Backend.GetText(DevKey(), '') || 'null');
      return D0 && typeof D0 === 'object' ? D0 : null;
    } catch (E) {
      return null;
    }
  }
  function WithDevice(P, Dev) {
    if (!P || typeof P !== 'object') return P;
    P = Object.assign({}, P);
    if (Dev) {
      P.ui = Dev.ui;
      P.snoozed = Dev.snoozed;
      P.settings = Object.assign({}, P.settings, {
        currentStaffId: typeof Dev.currentStaffId === 'string' ? Dev.currentStaffId : ''
      });
    } else if (Workspace() !== 'personal') {
      delete P.ui;
      delete P.snoozed;
      P.settings = Object.assign({}, P.settings, {
        currentStaffId: ''
      });
    }
    return P;
  }
  function SharedPart(St) {
    var C = D.compact(St);
    delete C.ui;
    delete C.snoozed;
    if (C.settings) {
      C.settings = Object.assign({}, C.settings);
      delete C.settings.currentStaffId;
    }
    return C;
  }
  function DevicePart(St) {
    return {
      currentStaffId: St.settings.currentStaffId || '',
      ui: St.ui,
      snoozed: St.snoozed
    };
  }
  function MatchMe() {
    var Email = '';
    try {
      Email = String(Root.Veya.store.sync.meta().owner || '').trim().toLowerCase();
    } catch (E) {}
    if (!Email) return '';
    var P = State.staff.filter(function (X) {
      return X.active && X.email && X.email.trim().toLowerCase() === Email;
    })[0];
    return P ? P.id : '';
  }
  function Init(Be, FileApi) {
    Backend = Be;
    Files = FileApi || null;
    var Raw = Backend.GetText(KEY, '');
    LastShared = Raw || null;
    var Dev = ReadDevice();
    var Parsed = null;
    try {
      Parsed = Raw ? JSON.parse(Raw) : null;
    } catch (E) {
      Parsed = null;
    }
    if (Parsed && !D.IsLegacy(Parsed)) Parsed = WithDevice(Parsed, Dev);
    var Result = {
      migrated: false,
      pendingFiles: [],
      fresh: !Parsed
    };
    if (Parsed && D.IsLegacy(Parsed)) {
      if (!Backend.GetText(LegacyCopy, '')) Backend.SetText(LegacyCopy, Raw);
      var Mig = D.MigrateLegacy(Parsed);
      State = D.normalize(Mig.state);
      Result.migrated = true;
      Result.pendingFiles = Mig.pendingFiles;
      WriteNow();
    } else {
      State = D.normalize(Parsed);
    }
    (Backend.keys ? Backend.keys() : []).forEach(function (K) {
      if (K.indexOf('drive_') === 0) Backend.remove(K);
    });
    if (!State.settings.currentStaffId) {
      var Mine = MatchMe();
      if (Mine) {
        State.settings.currentStaffId = Mine;
        Result.matchedMe = Mine;
      }
    }
    if (!Dev) Backend.SetText(DevKey(), JSON.stringify(DevicePart(State)));
    return Result;
  }
  function Get() {
    return State;
  }
  function Reload() {
    if (!Backend || Dirty) return false;
    var Raw = Backend.GetText(KEY, '');
    if (!Raw || Raw === LastShared) return false;
    var Parsed = null;
    try {
      Parsed = JSON.parse(Raw);
    } catch (E) {
      return false;
    }
    if (!Parsed || D.IsLegacy(Parsed)) return false;
    State = D.normalize(WithDevice(Parsed, DevicePart(State)));
    LastShared = Raw;
    Listeners.forEach(function (Fn) {
      try {
        Fn('reload');
      } catch (E) {}
    });
    return true;
  }
  function Replace(NewState) {
    State = D.normalize(NewState);
    Changed('replace');
    WriteNow();
  }
  function OnChange(Fn) {
    Listeners.push(Fn);
  }
  function Changed(What) {
    Dirty = true;
    Listeners.forEach(function (Fn) {
      try {
        Fn(What);
      } catch (E) {
        if (Root.console) console.error(E);
      }
    });
    ScheduleSave();
  }
  function ScheduleSave() {
    clearTimeout(SaveTimer);
    SaveTimer = setTimeout(WriteNow, 350);
  }
  function WriteNow() {
    clearTimeout(SaveTimer);
    if (!Backend) return false;
    if (State.activity.length > ActivityCap) State.activity = State.activity.slice(-ActivityCap);
    var Shared = JSON.stringify(SharedPart(State));
    LastSaveOk = true;
    if (Shared !== LastShared) {
      LastSaveOk = Backend.SetText(KEY, Shared) !== false;
      if (LastSaveOk) LastShared = Shared;
    }
    if (Backend.SetText(DevKey(), JSON.stringify(DevicePart(State))) === false) LastSaveOk = false;
    if (LastSaveOk) Dirty = false;
    Listeners.forEach(function (Fn) {
      try {
        Fn('saved');
      } catch (E) {}
    });
    return LastSaveOk;
  }
  function Status() {
    return {
      dirty: Dirty,
      ok: LastSaveOk
    };
  }
  function Me() {
    return State.settings.currentStaffId || '';
  }
  function Log(Action, Coll, Id, Label, Detail) {
    State.activity.push(D.norm.activity({
      action: Action,
      entity: Coll,
      entityId: Id,
      label: Label,
      detail: Detail,
      by: Me()
    }));
  }
  function List(Coll) {
    return State[Coll] || [];
  }
  function Find(Coll, Id) {
    var L = List(Coll);
    for (var I = 0; I < L.length; I++) if (L[I].id === Id) return L[I];
    return null;
  }
  function Add(Coll, Rec, Opts) {
    Opts = Opts || {};
    var N = D.norm[D.COLLECTIONS[Coll]](Object.assign({
      createdBy: Me()
    }, Rec));
    State[Coll].push(N);
    if (!Opts.silent) Log(Opts.action || 'created', Coll, N.id, TitleOf(Coll, N), Opts.detail || '');
    Changed(Coll);
    return N;
  }
  function DescribeChange(Coll, Before, After) {
    var Done = DONE[Coll];
    if (Done && Before[Done[0]] !== After[Done[0]] && After[Done[0]] === Done[1]) return {
      action: 'completed',
      detail: ''
    };
    if (Before.status !== After.status && After.status) {
      var Vocab = {
        tasks: 'taskStatus',
        maintenance: 'maintStatus',
        claims: 'claimStatus'
      }[Coll];
      if (Vocab) return {
        action: 'status',
        detail: D.label(Vocab, Before.status) + ' → ' + D.label(Vocab, After.status)
      };
    }
    var Dates = DateFields[Coll] || [];
    for (var I = 0; I < Dates.length; I++) {
      var F = Dates[I];
      if ((Before[F] || '') !== (After[F] || '') && Before[F]) {
        return {
          action: 'rescheduled',
          detail: (U.FmtDate(Before[F]) || Before[F]) + ' → ' + (U.FmtDate(After[F]) || After[F] || 'no date')
        };
      }
    }
    return {
      action: 'edited',
      detail: ''
    };
  }
  function Update(Coll, Id, Patch, Opts) {
    Opts = Opts || {};
    var L = List(Coll);
    for (var I = 0; I < L.length; I++) {
      if (L[I].id !== Id) continue;
      var Before = L[I];
      var Merged = Object.assign({}, Before, Patch, {
        updated: U.NowISO()
      });
      var After = D.norm[D.COLLECTIONS[Coll]](Merged);
      L[I] = After;
      if (!Opts.silent) {
        var C = Opts.action ? {
          action: Opts.action,
          detail: Opts.detail || ''
        } : DescribeChange(Coll, Before, After);
        Log(C.action, Coll, Id, TitleOf(Coll, After), Opts.detail || C.detail);
      }
      Changed(Coll);
      return After;
    }
    return null;
  }
  function Touch(Fn) {
    Fn(State);
    Changed('meta');
  }
  function Remove(Coll, Id, Opts) {
    Opts = Opts || {};
    var L = List(Coll),
      Rec = Find(Coll, Id);
    if (!Rec) return false;
    State[Coll] = L.filter(function (X) {
      return X.id !== Id;
    });
    ['tasks', 'maintenance', 'claims', 'events'].forEach(function (C) {
      State[C].forEach(function (R) {
        if (R.links && R.links[Coll] && R.links[Coll].indexOf(Id) !== -1) R.links[Coll] = R.links[Coll].filter(function (X) {
          return X !== Id;
        });
      });
    });
    if (Files && Rec.attachments) Rec.attachments.forEach(function (A) {
      if (A.path) Files.remove(A.path);
    });
    if (!Opts.silent) Log('deleted', Coll, Id, TitleOf(Coll, Rec), '');
    Changed(Coll);
    return true;
  }
  function Link(CollA, IdA, CollB, IdB) {
    var A = Find(CollA, IdA),
      B = Find(CollB, IdB);
    if (!A || !B) return;
    if (A.links && A.links[CollB] && A.links[CollB].indexOf(IdB) === -1) A.links[CollB].push(IdB);
    if (B.links && B.links[CollA] && B.links[CollA].indexOf(IdA) === -1) B.links[CollA].push(IdA);
    Log('linked', CollA, IdA, TitleOf(CollA, A), 'to ' + (ENTITY[CollB] || CollB) + ' "' + TitleOf(CollB, B) + '"');
    Changed(CollA);
  }
  function Unlink(CollA, IdA, CollB, IdB) {
    var A = Find(CollA, IdA),
      B = Find(CollB, IdB);
    if (A && A.links && A.links[CollB]) A.links[CollB] = A.links[CollB].filter(function (X) {
      return X !== IdB;
    });
    if (B && B.links && B.links[CollA]) B.links[CollA] = B.links[CollA].filter(function (X) {
      return X !== IdA;
    });
    Changed(CollA);
  }
  function AddEntry(Coll, Id, Field, Text, Kind) {
    var R = Find(Coll, Id);
    if (!R || !Text) return null;
    var E = {
      id: U.uid('h'),
      at: U.NowISO(),
      by: Me(),
      kind: Kind || 'note',
      text: Text
    };
    R[Field] = (R[Field] || []).concat([E]);
    R.updated = U.NowISO();
    Log(Field === 'comments' ? 'commented' : 'noted', Coll, Id, TitleOf(Coll, R), Text.length > 80 ? Text.slice(0, 80) + '…' : Text);
    Changed(Coll);
    return E;
  }
  function FilesOk() {
    return !!(Files && Files.available && Files.available());
  }
  function Attach(Coll, Id, File, Kind) {
    var R = Find(Coll, Id);
    if (!R) return Promise.resolve(null);
    if (!FilesOk()) return Promise.reject(new Error('This browser cannot store files.'));
    return Files.put(File, {
      tool: FileTool,
      recordId: Id,
      name: File.name
    }).then(function (Res) {
      if (!Res) throw new Error('The file could not be saved. The browser may be out of space.');
      var A = D.NormAttachment({
        path: Res.path,
        name: File.name,
        type: Res.type || File.type,
        bytes: Res.bytes || File.size,
        kind: Kind || GuessKind(File),
        addedBy: Me()
      });
      R = Find(Coll, Id);
      R.attachments = (R.attachments || []).concat([A]);
      R.updated = U.NowISO();
      Log('attached', Coll, Id, TitleOf(Coll, R), A.name);
      Changed(Coll);
      return A;
    });
  }
  function GuessKind(File) {
    var N = (File.name || '').toLowerCase();
    if (/invoice/.test(N)) return 'invoice';
    if (/receipt/.test(N)) return 'receipt';
    if (/^image\//.test(File.type || '')) return 'photo';
    return 'other';
  }
  function Detach(Coll, Id, AttId) {
    var R = Find(Coll, Id);
    if (!R) return;
    var A = (R.attachments || []).filter(function (X) {
      return X.id === AttId;
    })[0];
    if (!A) return;
    R.attachments = R.attachments.filter(function (X) {
      return X.id !== AttId;
    });
    if (A.path && Files) Files.remove(A.path);
    Log('removed attachment', Coll, Id, TitleOf(Coll, R), A.name);
    Changed(Coll);
  }
  function SetAttachmentKind(Coll, Id, AttId, Kind) {
    var R = Find(Coll, Id);
    if (!R) return;
    R.attachments.forEach(function (A) {
      if (A.id === AttId) A.kind = D.valid('attachmentKind', Kind, 'other');
    });
    Changed(Coll);
  }
  function MoveLegacyFiles(Pending) {
    if (!Pending || !Pending.length || !FilesOk()) return Promise.resolve(0);
    var Moved = 0;
    return Pending.reduce(function (P, F) {
      return P.then(function () {
        var Blob = DataUrlToBlob(F.dataUrl, F.type);
        if (!Blob) return;
        return Files.put(Blob, {
          tool: FileTool,
          recordId: F.id,
          name: F.name
        }).then(function (Res) {
          var R = Find(F.entity, F.id);
          if (!Res || !R) return;
          R.attachments.forEach(function (A) {
            if (A.id === F.attId) {
              A.path = Res.path;
              A.bytes = Res.bytes;
              A.type = Res.type;
              A.missing = false;
              A.note = '';
            }
          });
          Moved++;
        });
      });
    }, Promise.resolve()).then(function () {
      if (Moved) {
        Changed('files');
        WriteNow();
      }
      return Moved;
    });
  }
  function DataUrlToBlob(Url, Type) {
    try {
      var M = String(Url).match(/^data:([^;,]*)(;base64)?,(.*)$/);
      if (!M) return null;
      var Bin = M[2] ? atob(M[3]) : decodeURIComponent(M[3]);
      var Bytes = new Uint8Array(Bin.length);
      for (var I = 0; I < Bin.length; I++) Bytes[I] = Bin.charCodeAt(I);
      return new Blob([Bytes], {
        type: Type || M[1] || 'application/octet-stream'
      });
    } catch (E) {
      return null;
    }
  }
  function ExportBackup() {
    var Out = {
      kind: 'veya-project-manager',
      version: D.VERSION,
      exportedAt: U.NowISO(),
      state: U.clone(D.compact(State)),
      files: []
    };
    if (!FilesOk()) return Promise.resolve(Out);
    return Files.list({
      tool: FileTool
    }).then(function (Metas) {
      return Metas.reduce(function (P, M) {
        return P.then(function () {
          return Files.dataUrl(M.path).then(function (D) {
            if (D) Out.files.push({
              path: M.path,
              id: M.id,
              recordId: M.recordId,
              name: M.name,
              type: M.type,
              b64: D.split(',')[1]
            });
          });
        });
      }, Promise.resolve());
    }).then(function () {
      return Out;
    });
  }
  function ImportBackup(Obj) {
    if (!Obj || typeof Obj !== 'object') return Promise.reject(new Error('This is not a Project Manager backup.'));
    var Incoming = Obj.kind === 'veya-project-manager' ? Obj.state : Obj;
    var Mig = D.IsLegacy(Incoming) ? D.MigrateLegacy(Incoming) : null;
    var Next = Mig ? Mig.state : Incoming;
    if (!Next || typeof Next !== 'object' || !Array.isArray(Next.tasks)) return Promise.reject(new Error('This is not a Project Manager backup.'));
    var Put = Promise.resolve();
    if (FilesOk() && Array.isArray(Obj.files) && Obj.files.length) {
      Put = Files.importAll(Obj.files.map(function (F) {
        return Object.assign({
          tool: FileTool
        }, F);
      }), {
        replace: false
      });
    }
    return Put.then(function () {
      Replace(Next);
      if (Mig) return MoveLegacyFiles(Mig.pendingFiles);
    });
  }
  PM.store = {
    Init: Init,
    get: Get,
    reload: Reload,
    replace: Replace,
    OnChange: OnChange,
    save: WriteNow,
    status: Status,
    Me: Me,
    list: List,
    find: Find,
    add: Add,
    update: Update,
    remove: Remove,
    touch: Touch,
    log: Log,
    link: Link,
    Unlink: Unlink,
    AddEntry: AddEntry,
    TitleOf: TitleOf,
    ENTITY: ENTITY,
    Attach: Attach,
    detach: Detach,
    SetAttachmentKind: SetAttachmentKind,
    FilesOk: FilesOk,
    MoveLegacyFiles: MoveLegacyFiles,
    ExportBackup: ExportBackup,
    ImportBackup: ImportBackup,
    LegacyText: function () {
      return Backend ? Backend.GetText(LegacyCopy, '') : '';
    },
    StateBytes: function () {
      return JSON.stringify(D.compact(State)).length;
    },
    FileUrl: function (Path) {
      return Files ? Files.url(Path) : Promise.resolve(null);
    },
    FileData: function (Path) {
      return Files ? Files.dataUrl(Path) : Promise.resolve(null);
    },
    FileUsage: function () {
      if (!FilesOk()) return Promise.resolve({
        count: 0,
        bytes: 0
      });
      return Files.usage().then(function (U) {
        return U.byTool && U.byTool[FileTool] || {
          count: 0,
          bytes: 0
        };
      });
    }
  };
  Object.defineProperty(PM, 'S', {
    get: function () {
      return State;
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
