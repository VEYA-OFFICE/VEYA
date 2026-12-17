(function (Root) {
  'use strict';

  var PM = Root.PM,
    U = PM.util,
    D = PM.data,
    M = PM.model,
    Ui = PM.ui,
    Esc = U.Esc;
  function DirTab() {
    return PM.store.get().ui.dirTab || 'staff';
  }
  function StaffTab() {
    var S = PM.store.get(),
      List = S.staff.slice().sort(function (A, B) {
        return B.active - A.active || A.name.localeCompare(B.name);
      });
    var Html = '<div class="Toolbar"><p class="Muted">Everyone who can be given tasks, events, jobs or claims.</p><span class="Grow"></span>' + Ui.btn('Add person', 'new', {
      cls: 'btn--primary',
      icon: 'plus',
      data: {
        coll: 'staff'
      }
    }) + '</div>';
    if (!List.length) return Html + Ui.empty('No staff yet. Add the people on your team.');
    var Wl = U.ByKey(M.workload().filter(function (R) {
      return R.staff.id;
    }).map(function (R) {
      return {
        id: R.staff.id,
        r: R
      };
    }));
    return Html + '<div class="Cards">' + List.map(function (P) {
      var R = Wl[P.id] && Wl[P.id].r;
      return '<article class="' + ('Pcard' + (P.active ? '' : ' IsOff')) + '"><button type="button" class="PcardMain" data-act="open" data-coll="staff" data-id="' + Esc(P.id) + '">' + Ui.Avatar(P.id, 'lg') + '<span><b>' + Esc(P.name) + '</b>' + (P.id === S.settings.currentStaffId ? ' <span class="Tag">You</span>' : '') + (P.active ? '' : ' <span class="Tag">Former</span>') + '<span class="Muted Small">' + Esc(P.role || '') + '</span></span></button>' + (R ? '<div class="PcardNums"><span><b>' + R.open + '</b> open</span><span class="' + (R.overdue ? 'Bad' : '') + '"><b>' + R.overdue + '</b> overdue</span><span><b>' + R.done + '</b> done (30d)</span>' + (R.onLeave ? '<span class="Tag TagOk">On leave</span>' : '') + '</div>' : '') + '<div class="PcardLinks">' + (P.email ? '<a href="mailto:' + Esc(P.email) + '">' + Esc(P.email) + '</a>' : '') + (P.phone ? '<a href="tel:' + Esc(P.phone) + '">' + Esc(P.phone) + '</a>' : '') + '</div></article>';
    }).join('') + '</div>';
  }
  function PropertiesTab() {
    var S = PM.store.get(),
      All = M.places();
    var Ups = All.filter(function (P) {
        return P.source === 'unit-profiles';
      }),
      Mine = All.filter(function (P) {
        return P.source === 'local';
      });
    function Counts(Pid) {
      var Jobs = S.maintenance.filter(function (Mm) {
        return Mm.propertyId === Pid && M.JobOpen(Mm);
      }).length;
      var Claims = S.claims.filter(function (C) {
        return C.propertyId === Pid && M.ClaimOpen(C);
      }).length;
      var Next = S.bookings.filter(function (B) {
        return B.propertyId === Pid && B.checkIn >= U.today() && !B.blocked;
      }).sort(function (A, B) {
        return A.checkIn.localeCompare(B.checkIn);
      })[0];
      return '<span class="Muted Small">' + [Jobs ? Jobs + ' open job' + (Jobs > 1 ? 's' : '') : '', Claims ? Claims + ' open claim' + (Claims > 1 ? 's' : '') : '', Next ? 'next check-in ' + U.FmtDate(Next.checkIn) : ''].filter(Boolean).join(' · ') + '</span>';
    }
    function Row(P, Editable) {
      return '<li class="PlistRow"><div><b>' + Esc(P.name) + '</b>' + (P.group ? ' <span class="Muted Small">' + Esc(P.group) + '</span>' : '') + (P.address ? '<div class="Muted Small">' + Esc(P.address) + '</div>' : '') + '</div>' + Counts(P.id) + '<div class="PlistBtns"><button type="button" class="Btn BtnGhost BtnSm" data-act="prop-history" data-id="' + Esc(P.id) + '">History</button>' + (Editable ? '<button type="button" class="Btn BtnGhost BtnSm" data-act="open" data-coll="properties" data-id="' + Esc(P.id) + '">Edit</button>' : '') + '</div></li>';
    }
    var Html = '<div class="Toolbar"><p class="Muted">Units from <a href="../unit-profiles/unit-profiles.html">Unit Profiles</a> appear here on their own. Add others below if they are not in Unit Profiles.</p><span class="Grow"></span>' + Ui.btn('Add property', 'new', {
      cls: 'btn--primary',
      icon: 'plus',
      data: {
        coll: 'properties'
      }
    }) + '</div>';
    Html += '<div class="Card"><h2 class="CardH">' + Ui.icon('building') + 'From Unit Profiles <span class="Count">' + Ups.length + '</span></h2>' + (Ups.length ? '<ul class="Plist">' + Ups.map(function (P) {
      return Row(P, false);
    }).join('') + '</ul>' : '<p class="Muted Small">No units in Unit Profiles yet.</p>') + '</div>';
    Html += '<div class="Card"><h2 class="CardH">' + Ui.icon('building') + 'Added here <span class="Count">' + Mine.length + '</span></h2>' + (Mine.length ? '<ul class="Plist">' + Mine.map(function (P) {
      return Row(P, true);
    }).join('') + '</ul>' : '<p class="Muted Small">None yet.</p>') + '</div>';
    return Html;
  }
  function RenderDirectory() {
    var T = DirTab();
    var Html = '<header class="Ph"><div><h1 class="PhTitle">Directory</h1><p class="PhSub">Staff, companies and properties used across Project Manager.</p></div></header>';
    Html += '<div class="Seg" role="tablist">' + [['staff', 'Staff'], ['companies', 'Companies'], ['properties', 'Properties']].map(function (X) {
      return '<button type="button" role="tab" class="' + ('SegB' + (T === X[0] ? ' IsOn' : '')) + '" aria-selected="' + (T === X[0]) + '" data-act="dir-tab" data-tab="' + X[0] + '">' + X[1] + '</button>';
    }).join('') + '</div>';
    if (T === 'companies') return Html + PM.CompaniesHtml();
    return Html + (T === 'properties' ? PropertiesTab() : StaffTab());
  }
  function OpenStaff(Id) {
    var P = Id ? PM.store.find('staff', Id) : null;
    var Dd = P || {
      active: true,
      color: D.StaffColours[PM.store.get().staff.length % D.StaffColours.length]
    };
    var Form = Ui.field('Name *', Ui.input('name', Dd.name, {
      required: true
    }), {
      wide: true
    }) + Ui.field('Role', Ui.input('role', Dd.role, {
      placeholder: 'e.g. Cleaner, Office manager'
    })) + Ui.field('Email', Ui.input('email', Dd.email, {
      type: 'email'
    })) + Ui.field('Phone', Ui.input('phone', Dd.phone, {
      type: 'tel'
    })) + '<div class="Fld"><span class="FldL">Colour</span><div class="Swatches">' + D.StaffColours.map(function (C) {
      return '<label class="Swatch" style="--sw:' + C + '"><input type="radio" name="color" value="' + C + '"' + (Dd.color === C ? ' checked' : '') + '><span></span></label>';
    }).join('') + '</div></div>' + Ui.check('active', Dd.active, 'Active (can be assigned work)');
    PM.FormDrawer({
      coll: 'staff',
      rec: P,
      kicker: 'Staff',
      title: P ? P.name : '',
      newTitle: 'Add person',
      form: Form,
      deleteText: 'Delete this person? Their past work keeps their name as “Former staff”. To keep their name, untick Active instead.',
      after: function (R) {
        var S = PM.store.get(),
          Today = U.today();
        var Tasks = S.tasks.filter(function (T) {
          return M.TaskOpen(T) && T.assigneeIds.indexOf(R.id) !== -1;
        }).sort(function (A, B) {
          return (A.due || '9999').localeCompare(B.due || '9999');
        });
        var Leave = S.events.filter(function (E) {
          return E.type === 'holiday' && E.staffIds.indexOf(R.id) !== -1 && E.end >= Today;
        });
        return Ui.section('Open tasks', Tasks.length ? '<ul class="Mini">' + Tasks.slice(0, 15).map(function (T) {
          return '<li><button type="button" data-act="open" data-coll="tasks" data-id="' + Esc(T.id) + '"><span class="Pri ' + ('Pri' + VeyaName(T.priority)) + '"></span>' + Esc(T.title) + '</button>' + Ui.DueBadge(T.due, true, T.dueTime) + '</li>';
        }).join('') + '</ul>' : '<p class="Muted Small">None.</p>', {
          icon: 'tasks',
          count: Tasks.length
        }) + Ui.section('Leave', (Leave.length ? '<ul class="Mini">' + Leave.map(function (E) {
          return '<li><button type="button" data-act="open" data-coll="events" data-id="' + Esc(E.id) + '">' + Esc(U.FmtDate(E.start)) + (E.end !== E.start ? ' – ' + Esc(U.FmtDate(E.end)) : '') + '</button>' + Ui.pill('holidayStatus', E.holidayStatus) + '</li>';
        }).join('') + '</ul>' : '<p class="Muted Small">No leave booked.</p>') + '<button type="button" class="Btn BtnGhost BtnSm" data-act="leave-for" data-id="' + Esc(R.id) + '">' + Ui.icon('plus') + '<span>Add leave</span></button>', {
          icon: 'calendar'
        }) + Ui.section('History', Ui.RecordActivity(R.id), {
          icon: 'activity',
          cls: 'dsec--quiet'
        });
      },
      save: function (Data, Rec) {
        var Out = Rec ? PM.store.update('staff', Rec.id, Data) : PM.store.add('staff', Data);
        var Who = document.getElementById('WhoSel');
        if (Who) Who.innerHTML = Ui.StaffOptions(PM.store.get().settings.currentStaffId, 'Choose who you are');
        return Out;
      }
    });
  }
  function OpenProperty(Id) {
    var P = Id ? PM.store.find('properties', Id) : null;
    var D = P || {};
    var Groups = M.Groups().map(function (G) {
      return G.name;
    });
    var Form = Ui.field('Name *', Ui.input('name', D.name, {
      required: true,
      placeholder: 'e.g. Unit 4 or Beach House'
    }), {
      wide: true
    }) + Ui.field('Building / group', Ui.input('group', D.group, {
      attrs: ' list="PropGroups"',
      placeholder: 'Optional'
    }) + '<datalist id="PropGroups">' + Groups.map(function (G) {
      return '<option value="' + Esc(G) + '">';
    }).join('') + '</datalist>') + Ui.field('Address', Ui.input('address', D.address)) + Ui.field('Notes', Ui.textarea('notes', D.notes, {
      rows: 3
    }), {
      wide: true
    });
    PM.FormDrawer({
      coll: 'properties',
      rec: P,
      kicker: 'Property',
      title: P ? P.name : '',
      newTitle: 'Add property',
      form: Form,
      deleteText: 'Delete this property? Records that use it will show “Removed property”.',
      save: function (Data, Rec) {
        var Out = Rec ? PM.store.update('properties', Rec.id, Data) : PM.store.add('properties', Data);
        M.InvalidatePlaces();
        return Out;
      }
    });
  }
  function RenderNotes() {
    var Fl = Ui.filters('notes');
    var List = PM.store.get().notes.filter(function (N) {
      if (!Fl.showDone && N.done) return false;
      return Ui.TextMatch(Fl.q, [N.title, N.body, N.tags.join(' ')]);
    }).sort(function (A, B) {
      return B.pinned - A.pinned || (B.updated || '').localeCompare(A.updated || '');
    });
    var Html = '<header class="Ph"><div><h1 class="PhTitle">Notes</h1><p class="PhSub">Quick notes for the office.</p></div><div class="PhTools">' + Ui.btn('New note', 'new', {
      cls: 'btn--primary',
      icon: 'plus',
      data: {
        coll: 'notes'
      }
    }) + '</div></header>';
    Html += '<div class="Fb" data-view="notes">' + Ui.icon('filter', 'fb__ic') + '<label class="FbSearch">' + Ui.icon('search') + '<input class="In InSm" data-filter="q" id="FbQNotes" value="' + Esc(Fl.q || '') + '" placeholder="Search notes…"></label><label class="Chk ChkSm"><input type="checkbox" data-act-change="notes-done"' + (Fl.showDone ? ' checked' : '') + '><span>Show done</span></label></div>';
    if (!List.length) return Html + Ui.empty('No notes.');
    return Html + '<div class="Notes">' + List.map(function (N) {
      return '<article class="' + ('Ncard' + (N.done ? ' IsDone' : '') + (N.pinned ? ' IsPinned' : '')) + '"><button type="button" class="NcardMain" data-act="open" data-coll="notes" data-id="' + Esc(N.id) + '"><b>' + Esc(N.title || 'Untitled note') + '</b><span class="NcardBody">' + Esc((N.body || '').slice(0, 220)) + '</span><span class="NcardMeta">' + (N.date ? Esc(U.FmtDate(N.date)) : Esc(U.FmtDateTime(N.updated))) + N.tags.map(function (T) {
        return ' <span class="Tag">' + Esc(T) + '</span>';
      }).join('') + '</span></button><div class="NcardTools"><button type="button" class="Iconbtn ' + ('IconbtnSm' + (N.pinned ? ' IsOn' : '')) + '" data-act="note-pin" data-id="' + Esc(N.id) + '" title="' + (N.pinned ? 'Unpin' : 'Pin') + '">' + Ui.icon('star') + '</button><button type="button" class="Iconbtn IconbtnSm" data-act="note-done" data-id="' + Esc(N.id) + '" title="' + (N.done ? 'Mark not done' : 'Mark done') + '">' + Ui.icon('check') + '</button></div></article>';
    }).join('') + '</div>';
  }
  function OpenNote(Id, Opts) {
    var N = Id ? PM.store.find('notes', Id) : null,
      D = N || {
        date: Opts.date || ''
      };
    var Form = Ui.field('Title', Ui.input('title', D.title), {
      wide: true
    }) + Ui.field('Date', Ui.input('date', D.date, {
      type: 'date'
    })) + Ui.field('Tags', Ui.input('tags', (D.tags || []).join(', '), {
      placeholder: 'Comma separated'
    })) + Ui.field('Note', Ui.textarea('body', D.body, {
      rows: 10
    }), {
      wide: true
    }) + Ui.check('pinned', D.pinned, 'Pin to the top') + Ui.check('done', D.done, 'Done');
    PM.FormDrawer({
      coll: 'notes',
      rec: N,
      kicker: 'Note',
      title: N ? N.title || 'Note' : '',
      newTitle: 'New note',
      form: Form,
      save: function (Data, Rec) {
        Data.tags = String(Data.tags || '').split(',').map(function (X) {
          return X.trim();
        }).filter(Boolean);
        if (!Data.title && !Data.body) {
          Ui.toast('Write something first.');
          return null;
        }
        return Rec ? PM.store.update('notes', Rec.id, Data) : PM.store.add('notes', Data);
      }
    });
  }
  var VERB = {
    created: 'created',
    edited: 'edited',
    completed: 'completed',
    rescheduled: 'rescheduled',
    deleted: 'deleted',
    status: 'changed the status of',
    commented: 'commented on',
    noted: 'added a note to',
    attached: 'attached a file to',
    'removed attachment': 'removed a file from',
    linked: 'linked',
    imported: 'imported',
    migrated: 'moved data for',
    'approved leave': 'approved',
    'declined leave': 'declined'
  };
  function RenderActivity() {
    var Fl = Ui.filters('activity'),
      S = PM.store.get();
    var List = S.activity.slice().reverse().filter(function (A) {
      if (Fl.entity && A.entity !== Fl.entity) return false;
      if (Fl.staff && A.by !== Fl.staff) return false;
      if (Fl.action && A.action !== Fl.action) return false;
      var Day = A.at.slice(0, 10);
      if (Fl.from && Day < Fl.from) return false;
      if (Fl.to && Day > Fl.to) return false;
      return Ui.TextMatch(Fl.q, [A.label, A.detail, A.action, M.StaffName(A.by)]);
    });
    var Html = '<header class="Ph"><div><h1 class="PhTitle">Activity log</h1><p class="PhSub">Who created, changed, completed or rescheduled what. Changes are logged under the name chosen at the top right.</p></div><div class="PhTools">' + Ui.btn('CSV', 'csv-activity', {
      icon: 'download'
    }) + '</div></header>';
    var Ents = Object.keys(PM.store.ENTITY).map(function (K) {
      return {
        id: K,
        label: PM.store.ENTITY[K].replace(/^./, function (C) {
          return C.toUpperCase();
        })
      };
    });
    Html += '<div class="Fb" data-view="activity">' + Ui.icon('filter', 'fb__ic') + '<label class="FbSearch">' + Ui.icon('search') + '<input class="In InSm" data-filter="q" id="FbQActivity" value="' + Esc(Fl.q || '') + '" placeholder="Search the log…"></label><select class="In InSm" data-filter="entity" aria-label="Kind">' + Ui.options(Ents, Fl.entity, 'Everything') + '</select><select class="In InSm" data-filter="staff" aria-label="Person">' + Ui.StaffOptions(Fl.staff || '', 'Anyone', true) + '</select><select class="In InSm" data-filter="action" aria-label="Action">' + Ui.options(['created', 'edited', 'completed', 'rescheduled', 'status', 'deleted', 'commented', 'attached'].map(function (X) {
      return {
        id: X,
        label: X === 'status' ? 'Status change' : X.replace(/^./, function (C) {
          return C.toUpperCase();
        })
      };
    }), Fl.action, 'Any change') + '</select><span class="FbDates"><input class="In InSm" type="date" data-filter="from" value="' + Esc(Fl.from || '') + '" aria-label="From"><span>to</span><input class="In InSm" type="date" data-filter="to" value="' + Esc(Fl.to || '') + '" aria-label="To"></span>' + (Object.keys(Fl).some(function (K) {
      return Fl[K];
    }) ? '<button type="button" class="Btn BtnGhost BtnSm" data-act="filter-clear" data-view="activity">' + Ui.icon('x') + '<span>Clear</span></button>' : '') + '</div>';
    if (!List.length) return Html + Ui.empty('Nothing logged yet.');
    var Day = '',
      Out = '<div class="Log">';
    List.slice(0, 400).forEach(function (A) {
      var D = A.at.slice(0, 10);
      if (D !== U.ToISO(new Date(A.at))) D = U.ToISO(new Date(A.at));
      if (D !== Day) {
        if (Day) Out += '</ol>';
        Day = D;
        Out += '<h3 class="LogDay">' + Esc(U.FmtDate(D, {
          weekday: true,
          year: true
        })) + '</h3><ol class="LogList">';
      }
      var Exists = A.entityId && PM.store.find(A.entity, A.entityId);
      Out += '<li class="LogRow ' + ('LogRow' + VeyaName(Esc(A.action.replace(/\s+/g, '-')))) + '"><time>' + Esc(U.FmtTime(new Date(A.at).toTimeString().slice(0, 5))) + '</time>' + (A.by ? Ui.Avatar(A.by, 'sm') : '<span class="Av AvSm AvSys">' + Ui.icon('activity') + '</span>') + '<span><b>' + Esc(A.by ? M.StaffName(A.by) : 'Someone') + '</b> ' + Esc(VERB[A.action] || A.action) + ' ' + Esc(PM.store.ENTITY[A.entity] || A.entity || '') + ' ' + (Exists ? '<button type="button" class="Linkish" data-act="open" data-coll="' + Esc(A.entity) + '" data-id="' + Esc(A.entityId) + '">' + Esc(A.label) + '</button>' : '<b>' + Esc(A.label) + '</b>') + (A.detail ? ' <span class="Muted">' + Esc(A.detail) + '</span>' : '') + '</span></li>';
    });
    Out += '</ol>' + (List.length > 400 ? '<p class="Muted Small">Showing the latest 400 of ' + List.length + '. Narrow the filters or download the CSV for the rest.</p>' : '') + '</div>';
    return Html + Out;
  }
  var A = PM.Actions,
    C = PM.ChangeActions;
  A['dir-tab'] = function (El) {
    PM.store.touch(function (S) {
      S.ui.dirTab = El.dataset.tab;
    });
  };
  A['prop-history'] = function (El) {
    PM.store.touch(function (S) {
      S.ui.maintTab = 'history';
      Ui.filters('mhistory').property = El.dataset.id;
    });
    PM.go('maintenance');
  };
  A['leave-for'] = function (El) {
    Ui.CloseDrawer(true);
    PM.open('events', null, {
      type: 'holiday',
      staffIds: [El.dataset.id],
      date: U.addDays(U.today(), 7)
    });
  };
  A['note-pin'] = function (El) {
    var N = PM.store.find('notes', El.dataset.id);
    if (N) PM.store.update('notes', N.id, {
      pinned: !N.pinned
    }, {
      silent: true
    });
  };
  A['note-done'] = function (El) {
    var N = PM.store.find('notes', El.dataset.id);
    if (N) PM.store.update('notes', N.id, {
      done: !N.done
    }, {
      action: N.done ? 'edited' : 'completed'
    });
  };
  C['notes-done'] = function (El) {
    PM.store.touch(function () {
      Ui.filters('notes').showDone = El.checked;
    });
  };
  A['csv-activity'] = function () {
    var Rows = [['When', 'Who', 'Action', 'Kind', 'Item', 'Detail']];
    PM.store.get().activity.slice().reverse().forEach(function (A) {
      Rows.push([A.at, M.StaffName(A.by), A.action, PM.store.ENTITY[A.entity] || A.entity, A.label, A.detail]);
    });
    Ui.download('VEYA-Activity-' + U.today() + '.csv', U.ToCSV(Rows), 'text/csv');
  };
  PM.views.directory = {
    title: 'Directory',
    Render: RenderDirectory
  };
  PM.views.notes = {
    title: 'Notes',
    Render: RenderNotes
  };
  PM.views.activity = {
    title: 'Activity log',
    Render: RenderActivity
  };
  PM.Editors.staff = OpenStaff;
  PM.Editors.properties = OpenProperty;
  PM.Editors.notes = OpenNote;
})(window);
