var VeyaNameOverrides = {"modal-foot":"ModalFooter"};
function VeyaName(Value) {
  if (Value == null) return '';
  return String(Value).split(/(\s+)/).map(function (Part) {
    if (!Part || /^\s+$/.test(Part)) return Part;
    if (Object.prototype.hasOwnProperty.call(VeyaNameOverrides, Part)) return VeyaNameOverrides[Part];
    return Part.split(/[-_]+/).filter(Boolean).map(function (Word) { return Word.charAt(0).toUpperCase() + Word.slice(1); }).join('');
  }).join('');
}
function VeyaSel(Selector) {
  if (Selector == null) return Selector;
  var Text = String(Selector), Out = '', Depth = 0, Quote = '', I = 0;
  while (I < Text.length) {
    var Ch = Text.charAt(I);
    if (Quote) { Out += Ch; if (Ch === '\\') { Out += Text.charAt(I + 1); I += 2; continue; } if (Ch === Quote) Quote = ''; I++; continue; }
    if (Ch === '"' || Ch === "'") { Quote = Ch; Out += Ch; I++; continue; }
    if (Ch === '[') { Depth++; Out += Ch; I++; continue; }
    if (Ch === ']') { Depth--; Out += Ch; I++; continue; }
    if (!Depth && (Ch === '.' || Ch === '#') && /[A-Za-z_-]/.test(Text.charAt(I + 1))) {
      var J = I + 1;
      while (J < Text.length && /[\w-]/.test(Text.charAt(J))) J++;
      Out += Ch + VeyaName(Text.slice(I + 1, J));
      I = J;
      continue;
    }
    Out += Ch;
    I++;
  }
  return Out;
}
(function () {
  'use strict';
  var KEYS = {
    'veya:app:settings': 'data',
    'veya:app:navOpen': 'data',
    'veya:app:prefs': 'data',
    'veya:company:details': 'data',
    'veyaTheme': 'device',
    'veya:unit-profiles:units': 'data',
    'veya:unit-profiles:buildings': 'data',
    'veya:unit-profiles:contacts': 'data',
    'veya:unit-profiles:active': 'data',
    'veya:unit-profiles:activeBuilding': 'data',
    'veya:unit-profiles:activeContact': 'data',
    'veya:unit-profiles:view': 'data',
    'veya:turnover:cards': 'data',
    'veya:message-templates:templates': 'data',
    'veya:message-templates:ctx': 'data',
    'veya:checklist-builder:doc': 'data',
    'veya:checklist-builder:dropdownPresets': 'data',
    'veya:checklist-builder:library': 'data',
    'veya:business-card:data': 'data',
    'veya:damage-report:draft': 'data',
    'veya:damage-report:reports': 'data',
    'veya:rate-calculator:inputs': 'data',
    'veya:inspection:data': 'data',
    'veya:deficiency:data': 'data',
    'veya:photography:data': 'data',
    'veya:onboarding:data': 'data',
    'veya:ready-to-list:data': 'data',
    'veya:shopping-list:data': 'data',
    'veya:reimbursement:draft': 'data',
    'veya:sop-builder:data': 'data',
    'veya:unit-guide:v2': 'data',
    'veya:unit-guide:units': 'data',
    'veya:unit-guide:lockPresets': 'data',
    'veya:unit-guide:garbagePresets': 'data',
    'veya:welcome-guide:units': 'data',
    'veya:compliance:items': 'data',
    'veya:compliance:view': 'data',
    'veya:receipts:items': 'data',
    'veya:receipts:categories': 'data',
    'veya:invoices:docs': 'data',
    'veya:invoices:counter': 'data',
    'veya:invoices:prefs': 'data',
    'veya:invoices:view': 'data',
    'veya:assets:items': 'data',
    'veya:utilities:meters': 'data',
    'veya:utilities:bills': 'data',
    'veya:vault:prefs': 'data',
    'veya:work-orders:jobs': 'data',
    'veya:work-orders:schedules': 'data',
    'veya:work-orders:view': 'data',
    'veya:costs:items': 'data',
    'veya:costs:approvals': 'data',
    'veya:costs:view': 'data',
    'veya:my-work:view': 'data',
    'veya:team:roster': 'device',
    'veya:sync:meta': 'device',
    'veya:workspace': 'device',
    'pf_state': 'data',
    'pf_drive_client_id': 'data',
    'pf_drive_file_id': 'data',
    'pf_drive_folder_id': 'data',
    'pf_drive_invoices_folder_id': 'data',
    'pf_drive_last_path': 'data',
    'pf_drive_token': 'device',
    'pf_drive_token_exp': 'device',
    'pf_drive_token_scope': 'device'
  };
  var WriteError = null;
  var WriteFailListeners = [];
  function ReportWriteFail(K, V) {
    WriteError = {
      key: K,
      bytes: V == null ? 0 : String(V).length,
      at: Date.now()
    };
    for (var I = 0; I < WriteFailListeners.length; I++) {
      try {
        WriteFailListeners[I](WriteError);
      } catch (E) {}
    }
    try {
      if (window.console && console.warn) {
        console.warn('[Veya.store] write failed for "' + K + '" (' + WriteError.bytes + ' chars). Device storage is full or blocked — this value was NOT saved.');
      }
    } catch (E) {}
    return false;
  }
  var SYNC_META = 'veya:sync:meta';
  var SYNC_SKIP = { 'veya:app:navOpen': 1 };
  var DirtyListeners = [];
  function Syncable(K) {
    K = String(K || '');
    if (SYNC_SKIP[K] || /^pf_drive_/.test(K)) return false;
    if (Object.prototype.hasOwnProperty.call(KEYS, K)) return KEYS[K] === 'data';
    return /^veya:/.test(K) && !/^veya:(sync|auth|drive):/.test(K);
  }
  var WS_KEY = 'veya:workspace';
  function WsRead() {
    try {
      var W = JSON.parse(window.localStorage.getItem(WS_KEY) || '{}');
      W = W && typeof W === 'object' ? W : {};
      W.companies = W.companies && typeof W.companies === 'object' ? W.companies : {};
      return W;
    } catch (E) {
      return { companies: {} };
    }
  }
  function WsWrite(W) {
    try {
      window.localStorage.setItem(WS_KEY, JSON.stringify(W));
    } catch (E) {}
  }
  var WsNow = WsRead();
  var CO = WsNow.active && WsNow.companies[WsNow.active] ? WsNow.active : '';
  var CO_PREFIX = CO ? 'veya@' + CO + '/' : '';
  function Phys(K) {
    return CO_PREFIX && Syncable(K) ? CO_PREFIX + K : K;
  }
  function RawMeta(Key) {
    try {
      var M = JSON.parse(window.localStorage.getItem(Key) || '{}');
      return M && typeof M === 'object' ? M : {};
    } catch (E) {
      return {};
    }
  }
  var SHARED_META = ['connected', 'owner', 'folderId'];
  function SyncMeta() {
    var M = RawMeta(CO ? SYNC_META + '@' + CO : SYNC_META);
    if (CO) {
      var P = RawMeta(SYNC_META);
      M.connected = P.connected;
      M.owner = P.owner;
    }
    return M;
  }
  function SetSyncMeta(M) {
    try {
      if (!CO) return window.localStorage.setItem(SYNC_META, JSON.stringify(M));
      var Own = {};
      for (var K in M) if (Object.prototype.hasOwnProperty.call(M, K) && SHARED_META.indexOf(K) === -1) Own[K] = M[K];
      window.localStorage.setItem(SYNC_META + '@' + CO, JSON.stringify(Own));
      var P = RawMeta(SYNC_META);
      if (P.connected !== M.connected || P.owner !== M.owner) {
        P.connected = M.connected;
        P.owner = M.owner;
        window.localStorage.setItem(SYNC_META, JSON.stringify(P));
      }
    } catch (E) {}
  }
  var Workspace = {
    active: function () { return CO || 'personal'; },
    info: function () { return CO ? JSON.parse(JSON.stringify(WsNow.companies[CO])) : null; },
    list: function () { return JSON.parse(JSON.stringify(WsRead().companies)); },
    use: function (Id) {
      var W = WsRead();
      W.active = Id && W.companies[Id] ? Id : '';
      WsWrite(W);
    },
    reconcile: function (V) {
      V = V || {};
      var W = WsRead();
      var Was = W.active && W.companies[W.active] ? W.active : '';
      var C = (V.account === 'company' || V.account === 'member') && V.company && V.company.id ? V.company : null;
      var Ready = C && C.drive && C.drive.files && C.drive.files.work;
      Object.keys(W.companies).forEach(function (Id) {
        if (!C || Id !== C.id) delete W.companies[Id];
      });
      if (Ready) {
        var IsNew = !W.companies[C.id];
        W.companies[C.id] = {
          id: C.id,
          name: C.name || 'Company',
          role: V.account === 'company' ? 'admin' : V.role === 'manager' ? 'manager' : 'staff',
          folderId: C.drive.folderId || '',
          files: C.drive.files
        };
        if (IsNew) W.active = C.id;
      } else if (C && W.companies[C.id]) {
        delete W.companies[C.id];
      }
      if (W.active && !W.companies[W.active]) W.active = '';
      WsWrite(W);
      return (W.active || '') !== Was;
    }
  };
  function MarkDirty(K) {
    if (!Syncable(K)) return;
    var M = SyncMeta();
    M.dirty = M.dirty || {};
    M.dirty[K] = Math.max(Date.now(), (M.dirty[K] || 0) + 1);
    SetSyncMeta(M);
    for (var I = 0; I < DirtyListeners.length; I++) {
      try {
        DirtyListeners[I](K);
      } catch (E) {}
    }
  }
  var Driver = {
    read: function (K) {
      try {
        return window.localStorage.getItem(Phys(K));
      } catch (E) {
        return null;
      }
    },
    write: function (K, V, Silent) {
      try {
        window.localStorage.setItem(Phys(K), V);
        if (!Silent) MarkDirty(K);
        return true;
      } catch (E) {
        return ReportWriteFail(K, V);
      }
    },
    remove: function (K, Silent) {
      try {
        window.localStorage.removeItem(Phys(K));
        if (!Silent) MarkDirty(K);
      } catch (E) {}
    },
    list: function () {
      var Out = [];
      try {
        var Ls = window.localStorage;
        for (var I = 0; I < Ls.length; I++) {
          var K = Ls.key(I);
          if (!K) continue;
          if (CO_PREFIX && K.indexOf(CO_PREFIX) === 0) Out.push(K.slice(CO_PREFIX.length));
          else if (K.indexOf('veya@') !== 0 && !(CO_PREFIX && Syncable(K))) Out.push(K);
        }
      } catch (E) {}
      return Out;
    },
    available: function () {
      try {
        var T = '__veya_probe__';
        window.localStorage.setItem(T, '1');
        window.localStorage.removeItem(T);
        return true;
      } catch (E) {
        return false;
      }
    }
  };
  function Encode(Val) {
    return typeof Val === 'string' ? Val : JSON.stringify(Val);
  }
  function Decode(Raw, Fallback) {
    if (Raw === null || Raw === undefined) return Fallback;
    try {
      return JSON.parse(Raw);
    } catch (E) {
      return Raw;
    }
  }
  function Scope(Prefix) {
    Prefix = String(Prefix || '');
    return {
      prefix: Prefix,
      key: function (K) {
        return Prefix + K;
      },
      has: function (K) {
        return Driver.read(Prefix + K) !== null;
      },
      get: function (K, Fallback) {
        return Decode(Driver.read(Prefix + K), Fallback);
      },
      set: function (K, Val) {
        if (Val === undefined) {
          Driver.remove(Prefix + K);
          return true;
        }
        return Driver.write(Prefix + K, Encode(Val));
      },
      GetText: function (K, Fallback) {
        var Raw = Driver.read(Prefix + K);
        return Raw === null ? Fallback === undefined ? null : Fallback : Raw;
      },
      SetText: function (K, Str) {
        return Driver.write(Prefix + K, String(Str));
      },
      remove: function (K) {
        Driver.remove(Prefix + K);
      },
      keys: function () {
        if (!Prefix) return Driver.list();
        return Driver.list().filter(function (K) {
          return K.indexOf(Prefix) === 0;
        }).map(function (K) {
          return K.slice(Prefix.length);
        });
      },
      clear: function () {
        var Self = this;
        Self.keys().forEach(function (K) {
          Driver.remove(Prefix + K);
        });
      }
    };
  }
  function Ns(ToolId) {
    return Scope('veya:' + String(ToolId || 'app') + ':');
  }
  var App = Ns('app');
  function AppSettings() {
    var S = App.get('settings', {});
    S = S && typeof S === 'object' ? JSON.parse(JSON.stringify(S)) : {};
    delete S.pins;
    delete S.recents;
    if (typeof S.logo !== 'string' || !/^(data:image\/|https?:)/i.test(S.logo) || /^data:image\/svg\+xml;veya=/i.test(S.logo)) S.logo = '';
    if (CO) {
      var Co = Ns('company').get('details', null);
      if (Co && typeof Co === 'object') S.company = Co;
      if (!String(S.companyName || '').trim()) S.companyName = (Co && Co.name) || (WsNow.companies[CO] || {}).name || '';
    }
    return S;
  }
  function EscB(S) {
    return String(S == null ? '' : S).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function Brand() {
    var S = AppSettings();
    var Name = String(S.companyName || '').trim();
    var Logo = typeof S.logo === 'string' ? S.logo : '';
    var Own = !!(Name || Logo);
    return { own: Own, name: Own ? Name : 'VEYA', logo: Own ? Logo : '' };
  }
  function BrandImg(DefaultSrc, Attrs) {
    var B = Brand();
    if (!B.own) return '<img src="' + EscB(DefaultSrc) + '" alt="VEYA"' + (Attrs || '') + '>';
    return B.logo ? '<img src="' + EscB(B.logo) + '" alt="' + EscB(B.name) + '"' + (Attrs || '') + '>' : '';
  }
  function BrandName() {
    return EscB(Brand().name);
  }
  var MADE_WITH = {
    css: '.VeyaMadeWith{position:fixed;left:0;right:0;bottom:9.5mm;z-index:2147483647;text-align:center;' +
      'font:500 6.5pt/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;letter-spacing:.06em;' +
      'color:rgba(20,32,58,.3);user-select:none;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '.VeyaMadeWith a{color:inherit;text-decoration:underline;text-decoration-thickness:.5px;text-underline-offset:1.5px}',
    html: '<div class="VeyaMadeWith"><a href="https://veya.ca" target="_blank" rel="noopener">veya.ca</a></div>'
  };
  function AddMadeWith(Html) {
    if (/class="VeyaMadeWith"/.test(Html) || /data-veya-mark=/.test(Html)) return Html;
    var Tag = '<style>' + MADE_WITH.css + '@media screen{body{position:relative}.VeyaMadeWith{position:absolute}}</style>' + MADE_WITH.html;
    return /<\/body>/i.test(Html) ? Html.replace(/<\/body>(?![\s\S]*<\/body>)/i, Tag + '</body>') : Html + Tag;
  }
  var FilesDb = 'veya-files',
    FilesStore = 'files',
    FilesDbVersion = 1;
  var PathPrefix = 'veya-file://';
  var DbPromise = null;
  var UrlCache = {};
  function IdbAvailable() {
    try {
      return !!window.indexedDB;
    } catch (E) {
      return false;
    }
  }
  function OpenDb() {
    if (DbPromise) return DbPromise;
    DbPromise = new Promise(function (Resolve) {
      if (!IdbAvailable()) {
        Resolve(null);
        return;
      }
      var Req;
      try {
        Req = window.indexedDB.open(FilesDb, FilesDbVersion);
      } catch (E) {
        Resolve(null);
        return;
      }
      Req.onupgradeneeded = function () {
        var Db = Req.result;
        if (!Db.objectStoreNames.contains(FilesStore)) {
          var Os = Db.createObjectStore(FilesStore, {
            keyPath: 'id'
          });
          Os.createIndex('tool', 'tool', {
            unique: false
          });
          Os.createIndex('ref', ['tool', 'recordId'], {
            unique: false
          });
        }
      };
      Req.onsuccess = function () {
        Resolve(Req.result);
      };
      Req.onerror = function () {
        Resolve(null);
      };
      Req.onblocked = function () {
        Resolve(null);
      };
    });
    return DbPromise;
  }
  function Tx(Mode, Fn) {
    return OpenDb().then(function (Db) {
      if (!Db) return null;
      return new Promise(function (Resolve) {
        var T,
          Os,
          Settled = false;
        function Done(V) {
          if (!Settled) {
            Settled = true;
            Resolve(V);
          }
        }
        try {
          T = Db.transaction(FilesStore, Mode);
          Os = T.objectStore(FilesStore);
        } catch (E) {
          Done(null);
          return;
        }
        var Out;
        T.oncomplete = function () {
          Done(Out === undefined ? null : Out);
        };
        T.onerror = function () {
          Done(null);
        };
        T.onabort = function () {
          Done(null);
        };
        try {
          Fn(Os, function (V) {
            Out = V;
          });
        } catch (E) {
          Done(null);
        }
      });
    });
  }
  function FileId(Path) {
    var S = String(Path || '');
    return S.indexOf(PathPrefix) === 0 ? S.slice(PathPrefix.length) : S;
  }
  function NewFileId() {
    return 'f' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
  }
  function StripMeta(Rec) {
    if (!Rec) return null;
    return {
      path: PathPrefix + Rec.id,
      id: Rec.id,
      tool: Rec.tool,
      recordId: Rec.recordId,
      name: Rec.name,
      type: Rec.type,
      bytes: Rec.bytes,
      createdAt: Rec.createdAt
    };
  }
  function BlobToB64(Blob) {
    return new Promise(function (Resolve) {
      try {
        var R = new FileReader();
        R.onload = function () {
          var S = String(R.result || '');
          var Comma = S.indexOf(',');
          Resolve(Comma === -1 ? '' : S.slice(Comma + 1));
        };
        R.onerror = function () {
          Resolve('');
        };
        R.readAsDataURL(Blob);
      } catch (E) {
        Resolve('');
      }
    });
  }
  function B64ToBlob(B64, Type) {
    try {
      var Bin = window.atob(String(B64 || ''));
      var Len = Bin.length,
        Bytes = new Uint8Array(Len);
      for (var I = 0; I < Len; I++) Bytes[I] = Bin.charCodeAt(I);
      return new Blob([Bytes], {
        type: Type || 'application/octet-stream'
      });
    } catch (E) {
      return null;
    }
  }
  var Remote = null;
  function LocalGet(Id) {
    return Tx('readonly', function (Os, Set) {
      var R = Os.get(Id);
      R.onsuccess = function () {
        Set(R.result ? R.result.blob : null);
      };
    });
  }
  function RemoteGet(Id) {
    if (!Remote) return Promise.resolve(null);
    return Promise.resolve().then(function () {
      return Remote.fetch(Id);
    }).then(function (R) {
      if (!R || !R.blob) return null;
      return Tx('readwrite', function (Os, Set) {
        Os.put({
          id: Id,
          tool: String(R.tool || 'unknown'),
          recordId: String(R.recordId || ''),
          name: String(R.name || ''),
          type: R.blob.type || R.type || 'application/octet-stream',
          bytes: R.blob.size || 0,
          createdAt: Date.now(),
          blob: R.blob
        });
        Set(true);
      }).then(function () {
        return R.blob;
      });
    }, function () {
      return null;
    });
  }
  function RemoteInfo(Id) {
    try {
      return Remote && Remote.info ? Remote.info(Id) : null;
    } catch (E) {
      return null;
    }
  }
  var Files = {
    available: IdbAvailable,
    SetRemote: function (R) {
      Remote = R && typeof R.fetch === 'function' ? R : null;
    },
    links: function (Path) {
      var I = RemoteInfo(FileId(Path));
      return I && I.view ? { view: I.view, thumb: I.thumb || '' } : null;
    },
    put: function (Blob, Meta) {
      Meta = Meta || {};
      if (!Blob) return Promise.resolve(null);
      var Rec = {
        id: NewFileId(),
        tool: String(Meta.tool || 'unknown'),
        recordId: String(Meta.recordId || ''),
        name: String(Meta.name || ''),
        type: Blob.type || 'application/octet-stream',
        bytes: Blob.size || 0,
        createdAt: Date.now(),
        blob: Blob
      };
      return Tx('readwrite', function (Os, Set) {
        Os.put(Rec);
        Set(StripMeta(Rec));
      });
    },
    get: function (Path) {
      var Id = FileId(Path);
      if (!Id) return Promise.resolve(null);
      return LocalGet(Id).then(function (Blob) {
        return Blob || RemoteGet(Id);
      });
    },
    meta: function (Path) {
      var Id = FileId(Path);
      if (!Id) return Promise.resolve(null);
      return Tx('readonly', function (Os, Set) {
        var R = Os.get(Id);
        R.onsuccess = function () {
          Set(StripMeta(R.result));
        };
      }).then(function (M) {
        if (M) return M;
        var I = RemoteInfo(Id);
        return I ? {
          path: PathPrefix + Id,
          id: Id,
          tool: I.tool || '',
          recordId: I.recordId || '',
          name: I.name || '',
          type: I.type || '',
          bytes: I.bytes || 0,
          createdAt: 0,
          remote: true
        } : null;
      });
    },
    url: function (Path) {
      var Key = String(Path || '');
      if (UrlCache[Key]) return Promise.resolve(UrlCache[Key]);
      return Files.get(Path).then(function (Blob) {
        if (!Blob) {
          var I = RemoteInfo(FileId(Path));
          if (!I || !I.view) return null;
          return /^image\//.test(I.type || '') && I.thumb ? I.thumb : I.view;
        }
        try {
          UrlCache[Key] = URL.createObjectURL(Blob);
        } catch (E) {
          return null;
        }
        return UrlCache[Key];
      });
    },
    revoke: function (Path) {
      var Key = String(Path || '');
      if (UrlCache[Key]) {
        try {
          URL.revokeObjectURL(UrlCache[Key]);
        } catch (E) {}
        delete UrlCache[Key];
      }
    },
    revokeAll: function () {
      Object.keys(UrlCache).forEach(function (K) {
        Files.revoke(K);
      });
    },
    dataUrl: function (Path) {
      return Files.get(Path).then(function (Blob) {
        if (!Blob) return null;
        return BlobToB64(Blob).then(function (B64) {
          return B64 ? 'data:' + (Blob.type || 'application/octet-stream') + ';base64,' + B64 : null;
        });
      });
    },
    remove: function (Path) {
      var Id = FileId(Path);
      Files.revoke(Path);
      if (!Id) return Promise.resolve(false);
      return Tx('readwrite', function (Os, Set) {
        Os.delete(Id);
        Set(true);
      });
    },
    list: function (Filter) {
      Filter = Filter || {};
      return Tx('readonly', function (Os, Set) {
        var Out = [];
        var R = Os.openCursor();
        R.onsuccess = function () {
          var C = R.result;
          if (!C) {
            Set(Out);
            return;
          }
          var V = C.value;
          var OkTool = !Filter.tool || V.tool === Filter.tool;
          var OkRec = Filter.recordId === undefined || V.recordId === String(Filter.recordId);
          if (OkTool && OkRec) Out.push(StripMeta(V));
          C.continue();
        };
      }).then(function (V) {
        return V || [];
      });
    },
    removeFor: function (Tool, RecordId) {
      return Files.list({
        tool: Tool,
        recordId: RecordId
      }).then(function (Metas) {
        if (!Metas.length) return 0;
        Metas.forEach(function (M) {
          Files.revoke(M.path);
        });
        return Tx('readwrite', function (Os, Set) {
          Metas.forEach(function (M) {
            Os.delete(M.id);
          });
          Set(Metas.length);
        }).then(function () {
          return Metas.length;
        });
      });
    },
    usage: function () {
      return Tx('readonly', function (Os, Set) {
        var Count = 0,
          Bytes = 0,
          ByTool = {};
        var R = Os.openCursor();
        R.onsuccess = function () {
          var C = R.result;
          if (!C) {
            Set({
              count: Count,
              bytes: Bytes,
              byTool: ByTool
            });
            return;
          }
          var V = C.value,
            B = V.bytes || 0;
          Count++;
          Bytes += B;
          if (!ByTool[V.tool]) ByTool[V.tool] = {
            count: 0,
            bytes: 0
          };
          ByTool[V.tool].count++;
          ByTool[V.tool].bytes += B;
          C.continue();
        };
      }).then(function (V) {
        return V || {
          count: 0,
          bytes: 0,
          byTool: {}
        };
      });
    },
    exportAll: function () {
      return Tx('readonly', function (Os, Set) {
        var Recs = [];
        var R = Os.openCursor();
        R.onsuccess = function () {
          var C = R.result;
          if (!C) {
            Set(Recs);
            return;
          }
          Recs.push(C.value);
          C.continue();
        };
      }).then(function (Recs) {
        if (!Recs || !Recs.length) return [];
        return Promise.all(Recs.map(function (Rec) {
          return BlobToB64(Rec.blob).then(function (B64) {
            var M = StripMeta(Rec);
            M.b64 = B64;
            return M;
          });
        }));
      });
    },
    importAll: function (Entries, Opts) {
      Opts = Opts || {};
      if (!Array.isArray(Entries) || !Entries.length) return Promise.resolve(0);
      var Start = Opts.replace ? Files.clear() : Promise.resolve();
      return Start.then(function () {
        return Tx('readwrite', function (Os, Set) {
          var N = 0;
          Entries.forEach(function (E) {
            if (!E || !E.b64) return;
            var Blob = B64ToBlob(E.b64, E.type);
            if (!Blob) return;
            Os.put({
              id: E.id || FileId(E.path) || NewFileId(),
              tool: String(E.tool || 'unknown'),
              recordId: String(E.recordId || ''),
              name: String(E.name || ''),
              type: E.type || Blob.type,
              bytes: Blob.size || E.bytes || 0,
              createdAt: E.createdAt || Date.now(),
              blob: Blob
            });
            N++;
          });
          Set(N);
        });
      }).then(function (N) {
        return N || 0;
      });
    },
    clear: function () {
      Files.revokeAll();
      return Tx('readwrite', function (Os, Set) {
        Os.clear();
        Set(true);
      });
    }
  };
  function Estimate() {
    var Keys = Driver.list(),
      Bytes = 0;
    Keys.forEach(function (K) {
      var V = Driver.read(K);
      Bytes += K.length + (V ? V.length : 0);
    });
    return {
      keys: Keys.length,
      bytes: Bytes
    };
  }
  var Root = Scope('');
  var Prefs = {
    theme: function () {
      return Root.GetText('veyaTheme', 'dark') === 'light' ? 'light' : 'dark';
    },
    setTheme: function (T) {
      return Root.SetText('veyaTheme', T === 'light' ? 'light' : 'dark');
    }
  };
  window.Veya = window.Veya || {};
  window.Veya.store = {
    Ns: Ns,
    scope: Scope,
    AppSettings: AppSettings,
    Brand: Brand,
    BrandImg: BrandImg,
    BrandName: BrandName,
    MadeWith: MADE_WITH,
    AddMadeWith: AddMadeWith,
    prefs: Prefs,
    available: Driver.available,
    KEYS: KEYS,
    files: Files,
    FilesDb: FilesDb,
    workspace: Workspace,
    sync: {
      syncable: Syncable,
      keys: function () {
        return Driver.list().filter(Syncable);
      },
      read: Driver.read,
      WriteSilent: function (K, V) {
        return Driver.write(K, V, true);
      },
      RemoveSilent: function (K) {
        Driver.remove(K, true);
      },
      meta: SyncMeta,
      SetMeta: SetSyncMeta,
      OnDirty: function (Fn) {
        if (typeof Fn === 'function') DirtyListeners.push(Fn);
      }
    },
    Estimate: Estimate,
    LastWriteError: function () {
      return WriteError ? JSON.parse(JSON.stringify(WriteError)) : null;
    },
    OnWriteFail: function (Fn) {
      if (typeof Fn === 'function') WriteFailListeners.push(Fn);
      return function () {
        var I = WriteFailListeners.indexOf(Fn);
        if (I !== -1) WriteFailListeners.splice(I, 1);
      };
    }
  };
})();
