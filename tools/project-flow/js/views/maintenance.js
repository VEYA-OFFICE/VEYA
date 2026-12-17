(function (Root) {
  'use strict';

  var PM = Root.PM,
    U = PM.util,
    D = PM.data,
    M = PM.model,
    Ui = PM.ui,
    Esc = U.Esc;
  var URG = D.VMAP.urgency;
  var CATEGORIES = ['Plumbing', 'Electrical', 'Heating / AC', 'Appliance', 'Cleaning', 'Pest control', 'Landscaping', 'Locks / keys', 'Painting', 'Roofing', 'General repair'];
  function Tab() {
    return PM.store.get().ui.maintTab || 'jobs';
  }
  function F() {
    return Ui.filters('maintenance');
  }
  function Jobs() {
    var Fl = F();
    return PM.store.get().maintenance.filter(function (Mm) {
      if (Mm.archived || !M.matches('maintenance', Mm, Fl)) return false;
      if (Fl.company && Mm.companyId !== Fl.company) return false;
      if (Fl.urgency && Mm.urgency !== Fl.urgency) return false;
      return Ui.TextMatch(Fl.q, [Mm.title, Mm.description, Mm.location, Mm.category, M.PlaceName(Mm.propertyId), M.companyName(Mm.companyId), Mm.invoices.map(function (I) {
        return I.number;
      }).join(' ')]);
    });
  }
  var StatusOrder = {
    requested: 0,
    scheduled: 1,
    in_progress: 2,
    completed: 3,
    cancelled: 4
  };
  function SortJobs(List) {
    return List.sort(function (A, B) {
      return StatusOrder[A.status] - StatusOrder[B.status] || URG[A.urgency].rank - URG[B.urgency].rank || (A.scheduledDate || A.requestedOn || '9999').localeCompare(B.scheduledDate || B.requestedOn || '9999');
    });
  }
  function JobsTab() {
    var Fl = F(),
      List = SortJobs(Jobs());
    var Counts = {};
    D.V.maintStatus.forEach(function (S) {
      Counts[S.id] = 0;
    });
    PM.store.get().maintenance.forEach(function (M) {
      if (!M.archived) Counts[M.status]++;
    });
    var Html = '<div class="Statbar">' + D.V.maintStatus.map(function (S) {
      return '<button type="button" class="' + ('StatbarB' + (Fl.status === S.id ? ' IsOn' : '')) + '" data-act="maint-status-filter" data-status="' + S.id + '"><span class="Dot ' + ('DotM' + VeyaName(S.id)) + '"></span>' + Esc(S.label) + ' <b>' + Counts[S.id] + '</b></button>';
    }).join('') + '</div>';
    Html += Ui.FilterBar('maintenance', {
      text: 'Search jobs, invoices…',
      property: true,
      staff: true,
      status: 'maintStatus',
      dates: true,
      extra: '<select class="In InSm" data-filter="company" aria-label="Company">' + Ui.options(PM.store.get().companies.map(function (C) {
        return {
          id: C.id,
          label: C.name
        };
      }), Fl.company, 'All companies') + '</select><select class="In InSm" data-filter="urgency" aria-label="Urgency"><option value="">Any urgency</option>' + Ui.options(D.V.urgency, Fl.urgency) + '</select>'
    });
    if (!List.length) return Html + Ui.empty(PM.store.get().maintenance.length ? 'No jobs match these filters.' : 'No maintenance yet. Log a request when something needs fixing.', Ui.btn('New request', 'new', {
      cls: 'btn--primary',
      icon: 'plus',
      data: {
        coll: 'maintenance'
      }
    }));
    Html += '<div class="Tablewrap"><table class="Tbl TblJobs"><thead><tr><th>Job</th><th>Property</th><th>Who</th><th>Date</th><th>Status</th><th class="Num">Cost</th><th class="Num">Unpaid</th></tr></thead><tbody>' + List.map(function (Mm) {
      var Owed = M.JobOutstanding(Mm),
        Cost = M.JobCost(Mm),
        Late = M.JobOverdue(Mm);
      return '<tr class="' + ('' + (M.JobOpen(Mm) ? '' : 'IsDone') + (Late ? ' IsLate' : '')) + '"><td><button type="button" class="Linkish" data-act="open" data-coll="maintenance" data-id="' + Esc(Mm.id) + '">' + Esc(Mm.title) + '</button><div class="CellSub">' + (Mm.urgency !== 'normal' ? Ui.pill('urgency', Mm.urgency) + ' ' : '') + Esc([Mm.location, Mm.category].filter(Boolean).join(' · ')) + (Mm.attachments.length ? ' <span class="Meta">' + Ui.icon('clip') + Mm.attachments.length + '</span>' : '') + (Mm.links.claims.length ? ' <span class="Tag">Claim</span>' : '') + (Mm.recurrence.freq !== 'none' ? ' <span class="Meta" title="Repeats ' + Esc(D.label('recurrence', Mm.recurrence.freq).toLowerCase() + (Mm.recurrence.interval > 1 ? ', every ' + Mm.recurrence.interval : '')) + '">' + Ui.icon('repeat') + '</span>' : '') + '</div></td><td>' + Esc(M.PlaceShort(Mm.propertyId) || '—') + '</td><td>' + Esc(M.companyName(Mm.companyId) || '') + (Mm.staffId ? (Mm.companyId ? '<br>' : '') + Ui.Avatar(Mm.staffId, 'sm') + ' <span class="Small">' + Esc(M.StaffName(Mm.staffId)) + '</span>' : Mm.companyId ? '' : '<span class="Muted">Not assigned</span>') + '</td><td>' + (Mm.scheduledDate ? '<span class="' + (Late ? 'Bad' : '') + '">' + Esc(U.FmtDate(Mm.scheduledDate, {
        weekday: true
      })) + (Mm.startTime ? ' ' + Esc(U.FmtTime(Mm.startTime)) : '') + '</span>' : '<span class="Muted">' + (Mm.requestedOn ? 'Asked ' + Esc(U.FmtDate(Mm.requestedOn)) : 'Not booked') + '</span>') + '</td><td><select class="In InXs PillSelect ' + ('PillMaintStatus' + VeyaName(Mm.status)) + '" data-act-change="job-status" data-id="' + Esc(Mm.id) + '" aria-label="Status">' + Ui.options(D.V.maintStatus, Mm.status) + '</select></td><td class="Num">' + (Cost != null ? Esc(U.money(Cost)) : '<span class="Muted">' + (Mm.quote != null ? 'quote ' + Esc(U.money(Mm.quote)) : '—') + '</span>') + '</td><td class="Num">' + (Owed ? '<span class="Bad">' + Esc(U.money(Owed)) + '</span>' : '<span class="Muted">—</span>') + '</td></tr>';
    }).join('') + '</tbody></table></div>';
    return Html;
  }
  function CompanyStats(Id) {
    var N = 0,
      Spend = 0,
      Open = 0;
    PM.store.get().maintenance.forEach(function (Mm) {
      if (Mm.companyId !== Id) return;
      N++;
      if (M.JobOpen(Mm)) Open++;
      var C = M.JobCost(Mm);
      if (C && Mm.status === 'completed') Spend += C;
    });
    return {
      jobs: N,
      open: Open,
      spend: Spend
    };
  }
  function CompaniesTab() {
    var Fl = Ui.filters('companies');
    var List = PM.store.get().companies.filter(function (C) {
      if (!Fl.showInactive && !C.active) return false;
      return Ui.TextMatch(Fl.q, [C.name, C.trade, C.contact, C.phone, C.email, C.notes]);
    }).sort(function (A, B) {
      return B.favourite - A.favourite || A.name.localeCompare(B.name);
    });
    var Html = '<div class="Toolbar"><div class="Fb" data-view="companies"><label class="FbSearch">' + Ui.icon('search') + '<input class="In InSm" data-filter="q" id="FbQCompanies" value="' + Esc(Fl.q || '') + '" placeholder="Search companies…"></label><label class="Chk ChkSm"><input type="checkbox" data-act-change="co-inactive"' + (Fl.showInactive ? ' checked' : '') + '><span>Show inactive</span></label></div><span class="Grow"></span>' + Ui.btn('Sample CSV', 'co-sample', {
      icon: 'download',
      title: 'An example file showing the columns the import understands'
    }) + Ui.btn('Import CSV', 'co-import', {
      icon: 'upload'
    }) + Ui.btn('Export CSV', 'co-export', {
      icon: 'download'
    }) + Ui.btn('New company', 'new', {
      cls: 'btn--primary',
      icon: 'plus',
      data: {
        coll: 'companies'
      }
    }) + '</div>';
    if (!List.length) return Html + Ui.empty('No companies saved yet. Add the contractors you use, or import a CSV with columns like Name, Trade, Contact, Phone, Email. “Sample CSV” gives you a file to fill in.');
    return Html + '<div class="Cards">' + List.map(function (C) {
      var St = CompanyStats(C.id);
      return '<article class="' + ('Cocard' + (C.active ? '' : ' IsOff')) + '"><header><button type="button" class="Iconbtn IconbtnSm ' + ('CocardFav' + (C.favourite ? ' IsOn' : '')) + '" data-act="co-fav" data-id="' + Esc(C.id) + '" title="' + (C.favourite ? 'Unpin' : 'Pin to top') + '">' + Ui.icon('star') + '</button><button type="button" class="CocardName" data-act="open" data-coll="companies" data-id="' + Esc(C.id) + '">' + Esc(C.name) + '</button>' + (C.trade ? '<span class="Tag">' + Esc(C.trade) + '</span>' : '') + '</header><dl class="CocardDl">' + (C.contact ? '<div><dt>Contact</dt><dd>' + Esc(C.contact) + '</dd></div>' : '') + (C.phone ? '<div><dt>Phone</dt><dd><a href="tel:' + Esc(C.phone) + '">' + Esc(C.phone) + '</a></dd></div>' : '') + (C.email ? '<div><dt>Email</dt><dd><a href="mailto:' + Esc(C.email) + '">' + Esc(C.email) + '</a></dd></div>' : '') + '</dl><footer class="CocardFoot"><span>' + U.Plural(St.jobs, 'job') + (St.open ? ' · ' + St.open + ' open' : '') + '</span><span>' + (St.spend ? Esc(U.money(St.spend)) + ' spent' : '') + '</span><button type="button" class="Btn BtnGhost BtnSm" data-act="new-job-for" data-id="' + Esc(C.id) + '">' + Ui.icon('plus') + '<span>Job</span></button></footer></article>';
    }).join('') + '</div>';
  }
  function CostsTab() {
    var Fl = Ui.filters('costs');
    var From = Fl.from || U.addMonths(U.today(), -12),
      To = Fl.to || U.today();
    var S = PM.store.get();
    var Spend = 0,
      ByProp = {},
      ByCo = {},
      OpenQuotes = 0,
      Unpaid = [];
    S.maintenance.forEach(function (Mm) {
      if (Mm.archived || !M.PlaceMatches(Mm.propertyId, Fl.property)) return;
      var C = M.JobCost(Mm),
        When = Mm.completedOn || Mm.scheduledDate || (Mm.created || '').slice(0, 10);
      if (Mm.status === 'completed' && C && When >= From && When <= To) {
        Spend += C;
        var Pk = Mm.propertyId || '';
        ByProp[Pk] = (ByProp[Pk] || 0) + C;
        var Ck = Mm.companyId || '';
        ByCo[Ck] = (ByCo[Ck] || 0) + C;
      }
      if (M.JobOpen(Mm) && Mm.quote) OpenQuotes += Mm.quote;
      Mm.invoices.forEach(function (I) {
        if (!I.paid) Unpaid.push({
          job: Mm,
          inv: I
        });
      });
    });
    Unpaid.sort(function (A, B) {
      return (A.inv.dueDate || A.inv.date || '9999').localeCompare(B.inv.dueDate || B.inv.date || '9999');
    });
    var Owed = Unpaid.reduce(function (T, X) {
      return T + (X.inv.amount || 0);
    }, 0);
    var Late = Unpaid.filter(function (X) {
      return X.inv.dueDate && X.inv.dueDate < U.today();
    });
    var Html = '<div class="Fb" data-view="costs">' + Ui.icon('filter', 'fb__ic') + '<select class="In InSm" data-filter="property" aria-label="Property">' + Ui.PlaceOptions(Fl.property || '', 'All properties', true) + '</select><span class="FbDates"><input class="In InSm" type="date" data-filter="from" value="' + Esc(From) + '" aria-label="From"><span>to</span><input class="In InSm" type="date" data-filter="to" value="' + Esc(To) + '" aria-label="To"></span><span class="Grow"></span>' + Ui.btn('Print', 'print-maint', {
      icon: 'print'
    }) + Ui.btn('CSV', 'csv-maint', {
      icon: 'download'
    }) + '</div>';
    Html += '<div class="Tiles"><div class="Tile TilePlain"><span class="TileL">Spent</span><span class="TileV">' + Esc(U.money(Spend)) + '</span><span class="TileS">completed jobs, ' + Esc(U.FmtDate(From)) + ' to ' + Esc(U.FmtDate(To)) + '</span></div><div class="Tile ' + ('Tile' + (Owed ? 'Warn' : 'Ok')) + '"><span class="TileL">Unpaid invoices</span><span class="TileV">' + Esc(U.money(Owed)) + '</span><span class="TileS">' + U.Plural(Unpaid.length, 'invoice') + (Late.length ? ', ' + Late.length + ' past due' : '') + '</span></div><div class="Tile TilePlain"><span class="TileL">Quoted, not done</span><span class="TileV">' + Esc(U.money(OpenQuotes)) + '</span><span class="TileS">open jobs with a quote</span></div></div>';
    Html += '<div class="Card"><h2 class="CardH">' + Ui.icon('money') + 'Unpaid invoices <span class="Count">' + Unpaid.length + '</span></h2>' + (Unpaid.length ? '<div class="Tablewrap"><table class="Tbl"><thead><tr><th>Invoice</th><th>Job</th><th>Company</th><th>Dated</th><th>Due</th><th>Received</th><th class="Num">Amount</th><th></th></tr></thead><tbody>' + Unpaid.map(function (X) {
      var I = X.inv,
        Mm = X.job,
        PastDue = I.dueDate && I.dueDate < U.today();
      return '<tr' + (PastDue ? ' class="IsLate"' : '') + '><td>' + Esc(I.number || '—') + '</td><td><button type="button" class="Linkish" data-act="open" data-coll="maintenance" data-id="' + Esc(Mm.id) + '">' + Esc(Mm.title) + '</button><div class="CellSub">' + Esc(M.PlaceShort(Mm.propertyId)) + '</div></td><td>' + Esc(M.companyName(Mm.companyId)) + '</td><td>' + Esc(U.FmtDate(I.date)) + '</td><td class="' + (PastDue ? 'Bad' : '') + '">' + Esc(U.FmtDate(I.dueDate) || '—') + '</td><td>' + (I.received ? 'Yes' : '<span class="Muted">Not yet</span>') + '</td><td class="Num">' + Esc(U.money(I.amount)) + '</td><td><button type="button" class="Btn BtnGhost BtnSm" data-act="inv-paid" data-job="' + Esc(Mm.id) + '" data-inv="' + Esc(I.id) + '">Mark paid</button></td></tr>';
    }).join('') + '</tbody></table></div>' : Ui.empty('No unpaid invoices.')) + '</div>';
    function Breakdown(Title, Map, NameFn) {
      var Keys = Object.keys(Map).sort(function (A, B) {
        return Map[B] - Map[A];
      });
      if (!Keys.length) return '';
      var Max = Map[Keys[0]] || 1;
      return '<div class="Card"><h2 class="CardH">' + Esc(Title) + '</h2><ul class="Bars">' + Keys.map(function (K) {
        return '<li><span class="BarsL">' + Esc(NameFn(K) || 'Not set') + '</span><span class="BarsTrack"><span class="BarsFill" style="width:' + Map[K] / Max * 100 + '%"></span></span><span class="BarsV">' + Esc(U.money(Map[K])) + '</span></li>';
      }).join('') + '</ul></div>';
    }
    Html += '<div class="Two">' + Breakdown('Spend by property', ByProp, M.PlaceShort) + Breakdown('Spend by company', ByCo, M.companyName) + '</div>';
    return Html;
  }
  function HistoryTab() {
    var Fl = Ui.filters('mhistory');
    var Places = M.places();
    var Pid = Fl.property || Places[0] && Places[0].id || '';
    var Html = '<div class="Fb" data-view="mhistory">' + Ui.icon('building', 'fb__ic') + '<select class="In InSm" data-filter="property" aria-label="Property">' + Ui.PlaceOptions(Pid, 'Choose a property', true) + '</select></div>';
    if (!Pid) return Html + Ui.empty('No properties yet. They come from Unit Profiles, or you can add your own under Directory.');
    var S = PM.store.get();
    var Items = [];
    S.maintenance.forEach(function (Mm) {
      if (M.PlaceMatches(Mm.propertyId, Pid)) Items.push({
        date: Mm.completedOn || Mm.scheduledDate || Mm.requestedOn || (Mm.created || '').slice(0, 10),
        kind: 'job',
        rec: Mm
      });
    });
    S.claims.forEach(function (C) {
      if (M.PlaceMatches(C.propertyId, Pid)) Items.push({
        date: C.checkOut || C.incidentDate || (C.created || '').slice(0, 10),
        kind: 'claim',
        rec: C
      });
    });
    Items.sort(function (A, B) {
      return B.date.localeCompare(A.date);
    });
    var Total = Items.reduce(function (T, X) {
      return T + (X.kind === 'job' && X.rec.status === 'completed' ? M.JobCost(X.rec) || 0 : 0);
    }, 0);
    Html += '<p class="Lead">' + U.Plural(Items.filter(function (X) {
      return X.kind === 'job';
    }).length, 'job') + ' · ' + Esc(U.money(Total)) + ' spent · ' + U.Plural(Items.filter(function (X) {
      return X.kind === 'claim';
    }).length, 'claim') + '</p>';
    if (!Items.length) return Html + Ui.empty('Nothing recorded for this property yet.', Ui.btn('New request', 'new', {
      cls: 'btn--primary',
      icon: 'plus',
      data: {
        coll: 'maintenance'
      }
    }));
    return Html + '<ol class="Hist">' + Items.map(function (X) {
      var R = X.rec;
      if (X.kind === 'job') return '<li class="HistItem"><time>' + Esc(U.FmtDate(X.date, {
        year: true
      })) + '</time><div><button type="button" class="Linkish" data-act="open" data-coll="maintenance" data-id="' + Esc(R.id) + '">' + Esc(R.title) + '</button> ' + Ui.pill('maintStatus', R.status) + '<div class="CellSub">' + Esc([M.PlaceShort(R.propertyId), R.location, M.companyName(R.companyId), M.JobCost(R) != null ? U.money(M.JobCost(R)) : ''].filter(Boolean).join(' · ')) + '</div></div></li>';
      return '<li class="HistItem HistItemClaim"><time>' + Esc(U.FmtDate(X.date, {
        year: true
      })) + '</time><div><span class="Tag">Claim</span> <button type="button" class="Linkish" data-act="open" data-coll="claims" data-id="' + Esc(R.id) + '">' + Esc(R.title) + '</button> ' + Ui.pill('claimStatus', R.status) + '<div class="CellSub">' + Esc([R.guestName, R.amountClaimed != null ? U.money(R.amountClaimed) : ''].filter(Boolean).join(' · ')) + '</div></div></li>';
    }).join('') + '</ol>';
  }
  function Render() {
    var T = Tab();
    var Html = '<header class="Ph"><div><h1 class="PhTitle">Maintenance</h1><p class="PhSub">Requests, jobs, companies and costs.</p></div><div class="PhTools">' + Ui.btn('From template', 'template-menu', {
      icon: 'template',
      data: {
        kind: 'maintenance',
        coll: 'maintenance'
      }
    }) + Ui.btn('New request', 'new', {
      cls: 'btn--primary',
      icon: 'plus',
      data: {
        coll: 'maintenance'
      }
    }) + '</div></header>';
    Html += '<div class="Seg" role="tablist">' + [['jobs', 'Jobs'], ['companies', 'Companies'], ['costs', 'Costs & invoices'], ['history', 'By property']].map(function (X) {
      return '<button type="button" role="tab" class="' + ('SegB' + (T === X[0] ? ' IsOn' : '')) + '" aria-selected="' + (T === X[0]) + '" data-act="maint-tab" data-tab="' + X[0] + '">' + X[1] + '</button>';
    }).join('') + '</div>';
    Html += T === 'companies' ? CompaniesTab() : T === 'costs' ? CostsTab() : T === 'history' ? HistoryTab() : JobsTab();
    return Html;
  }
  function Open(Id, Opts) {
    var Mm = Id ? PM.store.find('maintenance', Id) : null;
    var Tp = Opts.template || {};
    var D = Mm || Object.assign({
      urgency: 'normal',
      status: 'requested',
      requestedOn: U.today(),
      requestedBy: PM.store.Me() ? M.StaffName(PM.store.Me()) : '',
      scheduledDate: Opts.date || '',
      companyId: Opts.companyId || '',
      propertyId: Opts.propertyId || ''
    }, Tp);
    var Form = Ui.field('Job *', Ui.input('title', D.title, {
      required: true,
      placeholder: 'e.g. AC not cooling'
    }), {
      wide: true
    }) + Ui.field('Description', Ui.textarea('description', D.description, {
      rows: 3,
      placeholder: 'What is wrong, where, anything the contractor should know'
    }), {
      wide: true
    }) + PM.group('Where', Ui.field('Property', Ui.PlaceSelect('propertyId', D.propertyId)) + Ui.field('Where in the property', Ui.input('location', D.location, {
      placeholder: 'e.g. Main bathroom'
    })) + Ui.field('Category', Ui.input('category', D.category, {
      attrs: ' list="MaintCats"'
    }) + '<datalist id="MaintCats">' + CATEGORIES.map(function (C) {
      return '<option value="' + Esc(C) + '">';
    }).join('') + '</datalist>') + Ui.field('Urgency', Ui.VocabSelect('urgency', 'urgency', D.urgency))) + PM.group('Who', Ui.field('Company / contractor', Ui.CompanySelect('companyId', D.companyId)) + Ui.field('Staff responsible', Ui.StaffSelect('staffId', D.staffId)) + Ui.field('Requested by', Ui.input('requestedBy', D.requestedBy, {
      placeholder: 'Guest, owner, staff…'
    })) + Ui.field('Requested on', Ui.input('requestedOn', D.requestedOn, {
      type: 'date'
    }))) + PM.group('When', Ui.field('Status', Ui.VocabSelect('status', 'maintStatus', D.status)) + Ui.field('Scheduled for', Ui.input('scheduledDate', D.scheduledDate, {
      type: 'date'
    })) + Ui.field('Until', Ui.input('scheduledEnd', D.scheduledEnd, {
      type: 'date'
    }), {
      hint: 'if more than a day'
    }) + Ui.field('From', Ui.input('startTime', D.startTime, {
      type: 'time'
    })) + Ui.field('To', Ui.input('endTime', D.endTime, {
      type: 'time'
    })) + Ui.field('Completed on', Ui.input('completedOn', D.completedOn, {
      type: 'date'
    })) + Ui.field('Repeats', Ui.RecurrenceFields(D.recurrence), {
      wide: true,
      hint: 'for regular servicing: the next visit is booked when this one is completed'
    })) + PM.group('Money', Ui.field('Quote ($)', Ui.input('quote', D.quote, {
      type: 'number',
      step: '0.01',
      min: 0,
      num: true
    })) + Ui.field('Final cost ($)', Ui.input('cost', D.cost, {
      type: 'number',
      step: '0.01',
      min: 0,
      num: true
    }), {
      hint: 'blank = total of invoices'
    }) + Ui.check('ownerEmailed', D.ownerEmailed, 'Owner emailed')) + '<div class="ConflictNote" data-noread></div>';
    PM.FormDrawer({
      coll: 'maintenance',
      rec: Mm,
      kicker: 'Maintenance',
      title: Mm ? Mm.title : '',
      newTitle: 'New maintenance request',
      form: Form,
      templateKind: 'maintenance',
      wide: true,
      tools: Mm ? '<button type="button" class="Btn BtnGhost BtnSm" data-act="claim-from-job" data-id="' + Esc(Mm.id) + '" title="Start an Airbnb claim for this damage">' + Ui.icon('claim') + '<span>Claim</span></button>' : '',
      after: function (R) {
        return Ui.section('Invoices', PM.Widgets.invoices('maintenance', R), {
          icon: 'money'
        }) + Ui.section('Reminders', PM.Widgets.reminders('maintenance', R), {
          icon: 'bell'
        }) + Ui.section('Photos & files', Ui.attachments('maintenance', R), {
          icon: 'clip'
        }) + Ui.section('Notes', PM.TimelineBox('maintenance', R, 'history', {
          placeholder: 'Add an update, e.g. “Parts ordered, back Tuesday”',
          button: 'Add update',
          emptyText: 'No updates yet.'
        }), {
          icon: 'chat'
        }) + Ui.section('Linked to', Ui.links('maintenance', R), {
          icon: 'link'
        }) + Ui.section('History', Ui.RecordActivity(R.id), {
          icon: 'activity',
          cls: 'dsec--quiet'
        });
      },
      OnMount: function (Panel, Form) {
        function Check() {
          var Data = Ui.ReadForm(Form),
            Note = Panel.querySelector('.ConflictNote');
          if (!Data.propertyId || !Data.scheduledDate) {
            Note.innerHTML = '';
            return;
          }
          var End = Data.scheduledEnd || Data.scheduledDate,
            Msgs = [];
          var Day = Data.scheduledDate,
            G = 0,
            Told = {};
          var Bs = PM.store.get().bookings.filter(function (B) {
            return !B.blocked && M.PlaceMatches(B.propertyId, Data.propertyId);
          });
          var At = function (B) {
            return B.propertyId !== Data.propertyId ? ' at ' + M.PlaceShort(B.propertyId) : '';
          };
          while (Day <= End && G++ < 31) {
            Bs.forEach(function (B) {
              if (B.checkIn === Day) Msgs.push('Same-day check-in' + At(B) + ': ' + (B.guestName || 'guest') + ' arrives ' + U.FmtDate(Day, {
                weekday: true
              }) + (B.checkInTime ? ' at ' + U.FmtTime(B.checkInTime) : '') + '.');else if (B.checkIn < Day && Day < B.checkOut && !Told[B.id]) {
                Told[B.id] = 1;
                Msgs.push('Guests are staying' + At(B) + ' from ' + U.FmtDate(B.checkIn) + ' to ' + U.FmtDate(B.checkOut) + ' (' + (B.guestName || 'guest') + ').');
              } else if (B.checkOut === Day) Msgs.push('Checkout day ' + U.FmtDate(Day, {
                weekday: true
              }) + At(B) + (B.checkOutTime ? ', guests leave by ' + U.FmtTime(B.checkOutTime) : '') + '. Good for work after they leave.');
            });
            if (Data.staffId && M.LeaveOn(Data.staffId, Day, true)) Msgs.push(M.StaffName(Data.staffId) + ' is off on ' + U.FmtDate(Day, {
              weekday: true
            }) + '.');
            Day = U.addDays(Day, 1);
          }
          Note.innerHTML = Msgs.length ? '<div class="Notice ' + (Msgs.some(function (X) {
            return !/^Checkout/.test(X);
          }) ? 'NoticeWarn' : 'NoticeOk') + '">' + Ui.icon('alert') + '<div>' + Msgs.map(Esc).join('<br>') + '</div></div>' : '';
        }
        Form.addEventListener('change', Check);
        Check();
      },
      save: function (Data, Rec) {
        if (Data.scheduledDate && Data.status === 'requested') Data.status = 'scheduled';
        if (Data.status === 'completed' && !Data.completedOn) Data.completedOn = U.today();
        if (Data.scheduledEnd && Data.scheduledEnd < Data.scheduledDate) Data.scheduledEnd = '';
        if (Data.recurrence && Data.recurrence.freq !== 'none' && !Data.scheduledDate) {
          Data.scheduledDate = Data.completedOn || U.today();
          if (Data.status === 'requested') Data.status = 'scheduled';
        }
        if (!Rec) {
          var Made = PM.store.add('maintenance', Data);
          if (Made.status === 'completed') SpawnNextJob(Made);
          return Made;
        }
        var WasOpen = M.JobOpen(Rec);
        var Out = PM.store.update('maintenance', Rec.id, Data);
        if (WasOpen && Out.status === 'completed') SpawnNextJob(Out);
        return Out;
      }
    });
  }
  function SpawnNextJob(Mm) {
    var R = Mm.recurrence;
    if (!R || R.freq === 'none') return null;
    var Series = Mm.seriesId || Mm.id;
    var Base = Mm.scheduledDate || Mm.completedOn || U.today();
    var Anchor = Mm.seriesStart && M.IsRepeatOf(Mm.seriesStart, R, Base) ? Mm.seriesStart : Base;
    var Next = M.RepeatAfter(Anchor, R, Base < U.today() ? U.addDays(U.today(), -1) : Base);
    if (!Next || R.until && Next > R.until) return null;
    if (PM.store.get().maintenance.some(function (X) {
      return (X.seriesId === Series || X.id === Series) && X.id !== Mm.id && M.JobOpen(X);
    })) return null;
    var Span = Mm.scheduledEnd && Mm.scheduledDate ? U.diffDays(Mm.scheduledDate, Mm.scheduledEnd) : 0;
    var N = PM.store.add('maintenance', {
      title: Mm.title,
      description: Mm.description,
      propertyId: Mm.propertyId,
      location: Mm.location,
      category: Mm.category,
      urgency: Mm.urgency,
      companyId: Mm.companyId,
      staffId: Mm.staffId,
      requestedBy: Mm.requestedBy,
      requestedOn: U.today(),
      status: 'scheduled',
      scheduledDate: Next,
      scheduledEnd: Span > 0 ? U.addDays(Next, Span) : '',
      startTime: Mm.startTime,
      endTime: Mm.endTime,
      quote: Mm.quote,
      recurrence: R,
      seriesId: Series,
      seriesStart: Anchor
    }, {
      detail: 'Next visit of a repeating job'
    });
    if (Mm.seriesId !== Series) PM.store.update('maintenance', Mm.id, {
      seriesId: Series
    }, {
      silent: true
    });
    Ui.toast('Next visit booked for ' + U.FmtDate(Next, {
      weekday: true
    }) + '.', {
      action: {
        label: 'Open',
        run: function () {
          PM.open('maintenance', N.id);
        }
      }
    });
    return N;
  }
  PM.SpawnNextJob = SpawnNextJob;
  PM.Widgets = PM.Widgets || {};
  PM.Widgets.invoices = function (Coll, R) {
    var Total = 0,
      Owed = 0;
    R.invoices.forEach(function (I) {
      Total += I.amount || 0;
      if (!I.paid) Owed += I.amount || 0;
    });
    return '<div data-widget="invoices" data-coll="' + Esc(Coll) + '" data-id="' + Esc(R.id) + '">' + (R.invoices.length ? '<div class="Tablewrap"><table class="Tbl TblEdit"><thead><tr><th>Number</th><th class="Num">Amount</th><th>Dated</th><th>Due</th><th>Received</th><th>Paid</th><th></th></tr></thead><tbody>' + R.invoices.map(function (I) {
      return '<tr data-inv="' + Esc(I.id) + '"><td><input class="In InXs" data-f="number" value="' + Esc(I.number) + '" placeholder="#" aria-label="Invoice number"></td><td class="Num"><input class="In InXs" type="number" step="0.01" min="0" data-f="amount" value="' + Esc(I.amount == null ? '' : I.amount) + '" aria-label="Amount"></td><td><input class="In InXs" type="date" data-f="date" value="' + Esc(I.date) + '" aria-label="Invoice date"></td><td><input class="In InXs" type="date" data-f="dueDate" value="' + Esc(I.dueDate) + '" aria-label="Due date"></td><td><input type="checkbox" data-f="received"' + (I.received ? ' checked' : '') + ' aria-label="Received"></td><td><input type="checkbox" data-f="paid"' + (I.paid ? ' checked' : '') + ' aria-label="Paid">' + (I.paid && I.paidOn ? ' <span class="Muted Small">' + Esc(U.FmtDate(I.paidOn)) + '</span>' : '') + '</td><td><button type="button" class="Iconbtn IconbtnSm" data-act="inv-remove" title="Remove">' + Ui.icon('trash') + '</button></td></tr>';
    }).join('') + '</tbody><tfoot><tr><td>Total</td><td class="Num"><b>' + Esc(U.money(Total)) + '</b></td><td colspan="5">' + (Owed ? '<span class="Bad">' + Esc(U.money(Owed)) + ' unpaid</span>' : '<span class="Muted">All paid</span>') + '</td></tr></tfoot></table></div>' : '<p class="Muted Small">No invoices yet.</p>') + '<button type="button" class="Btn BtnGhost BtnSm" data-act="inv-add">' + Ui.icon('plus') + '<span>Add invoice</span></button></div>';
  };
  PM.Widgets.reminders = function (Coll, R) {
    return '<div data-widget="reminders" data-coll="' + Esc(Coll) + '" data-id="' + Esc(R.id) + '">' + (R.reminders.length ? '<ul class="Rems">' + R.reminders.slice().sort(function (A, B) {
      return A.date.localeCompare(B.date);
    }).map(function (X) {
      var Due = !X.done && X.date && X.date <= U.today();
      return '<li class="' + ('RemsItem' + (X.done ? ' IsDone' : '') + (Due ? ' IsDue' : '')) + '" data-rem="' + Esc(X.id) + '"><input type="checkbox" data-f="done"' + (X.done ? ' checked' : '') + ' aria-label="Done"><input class="In InXs" type="date" data-f="date" value="' + Esc(X.date) + '" aria-label="Reminder date"><input class="In InXs RemsText" data-f="text" value="' + Esc(X.text) + '" placeholder="What to remember" aria-label="Reminder"><button type="button" class="Iconbtn IconbtnSm" data-act="rem-remove" title="Remove">' + Ui.icon('x') + '</button></li>';
    }).join('') + '</ul>' : '<p class="Muted Small">Reminders show on the site on their day, in the alerts and on Today.</p>') + '<button type="button" class="Btn BtnGhost BtnSm" data-act="rem-add">' + Ui.icon('plus') + '<span>Add reminder</span></button></div>';
  };
  function WidgetRec(El) {
    var Box = El.closest('[data-widget]');
    return {
      box: Box,
      rec: PM.store.find(Box.dataset.coll, Box.dataset.id)
    };
  }
  function PatchList(El, Field, Fn, Detail) {
    var W = WidgetRec(El);
    if (!W.rec) return;
    var List = U.clone(W.rec[Field]);
    Fn(List);
    PM.store.update(W.box.dataset.coll, W.rec.id, (function () {
      var P = {};
      P[Field] = List;
      return P;
    })(), {
      action: 'edited',
      detail: Detail
    });
    PM.RefreshWidget(W.box);
  }
  var A = PM.Actions,
    C = PM.ChangeActions;
  A['maint-tab'] = function (El) {
    PM.store.touch(function (S) {
      S.ui.maintTab = El.dataset.tab;
    });
  };
  A['maint-status-filter'] = function (El) {
    PM.store.touch(function () {
      var Fl = F();
      Fl.status = Fl.status === El.dataset.status ? '' : El.dataset.status;
    });
  };
  C['job-status'] = function (El) {
    var Patch = {
      status: El.value
    };
    var M = PM.store.find('maintenance', El.dataset.id);
    if (El.value === 'completed' && M && !M.completedOn) Patch.completedOn = U.today();
    var WasOpen = M && PM.model.JobOpen(M);
    var Out = PM.store.update('maintenance', El.dataset.id, Patch);
    if (WasOpen && Out && Out.status === 'completed') SpawnNextJob(Out);
    if (El.value === 'scheduled' && M && !M.scheduledDate) Ui.toast('Add a date so it shows on the calendar.', {
      action: {
        label: 'Open',
        run: function () {
          PM.open('maintenance', M.id);
        }
      }
    });
  };
  A['new-job-for'] = function (El) {
    PM.open('maintenance', null, {
      companyId: El.dataset.id
    });
  };
  A['inv-add'] = function (El) {
    PatchList(El, 'invoices', function (L) {
      L.push({
        id: U.uid('inv'),
        number: '',
        amount: null,
        date: U.today(),
        dueDate: '',
        received: true,
        paid: false
      });
    }, 'invoice added');
  };
  A['inv-remove'] = function (El) {
    var Id = El.closest('[data-inv]').dataset.inv;
    PatchList(El, 'invoices', function (L) {
      var I = L.findIndex(function (X) {
        return X.id === Id;
      });
      if (I !== -1) L.splice(I, 1);
    }, 'invoice removed');
  };
  A['inv-paid'] = function (El) {
    var M = PM.store.find('maintenance', El.dataset.job);
    if (!M) return;
    var List = U.clone(M.invoices);
    List.forEach(function (I) {
      if (I.id === El.dataset.inv) {
        I.paid = true;
        I.paidOn = U.today();
      }
    });
    PM.store.update('maintenance', M.id, {
      invoices: List
    }, {
      action: 'edited',
      detail: 'invoice marked paid'
    });
    Ui.toast('Marked paid.');
  };
  A['rem-add'] = function (El) {
    PatchList(El, 'reminders', function (L) {
      L.push({
        id: U.uid('rem'),
        date: U.addDays(U.today(), 1),
        text: '',
        done: false
      });
    }, 'reminder added');
  };
  A['rem-remove'] = function (El) {
    var Id = El.closest('[data-rem]').dataset.rem;
    PatchList(El, 'reminders', function (L) {
      var I = L.findIndex(function (X) {
        return X.id === Id;
      });
      if (I !== -1) L.splice(I, 1);
    }, 'reminder removed');
  };
  document.addEventListener('change', function (E) {
    var T = E.target,
      Row = T.closest && T.closest('[data-inv], [data-rem]');
    if (!Row || !T.dataset.f || !Row.closest('[data-widget]')) return;
    var IsInv = !!Row.dataset.inv,
      Field = IsInv ? 'invoices' : 'reminders',
      Rid = IsInv ? Row.dataset.inv : Row.dataset.rem;
    PatchList(T, Field, function (L) {
      L.forEach(function (X) {
        if (X.id !== Rid) return;
        var V = T.type === 'checkbox' ? T.checked : T.type === 'number' ? U.num(T.value) : T.value;
        X[T.dataset.f] = V;
        if (T.dataset.f === 'paid') X.paidOn = V ? U.today() : '';
      });
    }, IsInv ? 'invoice' : 'reminder');
  });
  A['co-fav'] = function (El) {
    var C = PM.store.find('companies', El.dataset.id);
    if (C) PM.store.update('companies', C.id, {
      favourite: !C.favourite
    }, {
      silent: true
    });
  };
  C['co-inactive'] = function (El) {
    PM.store.touch(function () {
      Ui.filters('companies').showInactive = El.checked;
    });
  };
  A['co-export'] = function () {
    var Rows = [['Name', 'Trade', 'Contact', 'Phone', 'Email', 'Rate', 'Notes', 'Pinned', 'Active']];
    PM.store.get().companies.forEach(function (C) {
      Rows.push([C.name, C.trade, C.contact, C.phone, C.email, C.rate, C.notes, C.favourite ? 'yes' : '', C.active ? 'yes' : 'no']);
    });
    Ui.download('VEYA-Companies-' + U.today() + '.csv', U.ToCSV(Rows), 'text/csv');
  };
  A['co-sample'] = function () {
    Ui.download('VEYA-Companies-sample.csv', U.ToCSV([['Name', 'Trade', 'Contact', 'Phone', 'Email', 'Rate', 'Notes'], ['Coolbreeze Air', 'Heating / AC', 'Dana Ortiz', '555-0142', 'service@coolbreeze.example', '$95/hr, $60 call-out', 'Same-day for emergencies'], ['Flowright Plumbing', 'Plumbing', 'Sam Patel', '555-0187', 'jobs@flowright.example', '$110/hr', 'Has keys to building B'], ['Sparkle Turnovers', 'Cleaning', 'Lee Chen', '555-0110', 'bookings@sparkle.example', '$85 per turnover', 'Needs 24 hours notice'], ['Northside Pest Co', 'Pest control', '', '555-0199', '', '$140 per treatment', '']]), 'text/csv');
  };
  A['co-import'] = function () {
    Ui.pickFile('.csv,text/csv').then(function (File) {
      if (!File) return;
      return Ui.ReadText(File).then(function (Text) {
        var Rows = U.ParseCSV(Text);
        if (Rows.length < 2) {
          Ui.toast('That file has no rows to import.');
          return;
        }
        var Head = Rows[0].map(function (H) {
          return H.trim().toLowerCase();
        });
        function Col(Names) {
          for (var I = 0; I < Names.length; I++) {
            var K = Head.indexOf(Names[I]);
            if (K !== -1) return K;
          }
          return -1;
        }
        var Ix = {
          name: Col(['name', 'company', 'company name', 'business']),
          trade: Col(['trade', 'type', 'service', 'category']),
          contact: Col(['contact', 'contact name', 'person']),
          phone: Col(['phone', 'phone number', 'mobile', 'tel']),
          email: Col(['email', 'e-mail', 'email address']),
          rate: Col(['rate', 'rates', 'price']),
          notes: Col(['notes', 'note', 'comments'])
        };
        if (Ix.name === -1) {
          Ui.toast('Could not find a Name or Company column.', {
            level: 'warning'
          });
          return;
        }
        var Existing = {};
        PM.store.get().companies.forEach(function (C) {
          Existing[C.name.toLowerCase()] = C;
        });
        var Added = 0,
          Updated = 0;
        Rows.slice(1).forEach(function (R) {
          var Name = (R[Ix.name] || '').trim();
          if (!Name) return;
          var Data = {};
          Object.keys(Ix).forEach(function (K) {
            if (Ix[K] !== -1 && R[Ix[K]] != null && String(R[Ix[K]]).trim() !== '') Data[K] = String(R[Ix[K]]).trim();
          });
          var Ex = Existing[Name.toLowerCase()];
          if (Ex) {
            PM.store.update('companies', Ex.id, Data, {
              silent: true
            });
            Updated++;
          } else {
            Existing[Name.toLowerCase()] = PM.store.add('companies', Data, {
              silent: true
            });
            Added++;
          }
        });
        PM.store.log('imported', 'companies', '', 'Companies', Added + ' added, ' + Updated + ' updated from ' + File.name);
        Ui.toast(U.Plural(Added, 'company', 'companies') + ' added, ' + Updated + ' updated.');
      });
    }).catch(function (E) {
      Ui.toast(E.message, {
        level: 'urgent'
      });
    });
  };
  A['claim-from-job'] = function (El) {
    var M = PM.store.find('maintenance', El.dataset.id);
    if (!M) return;
    Ui.CloseDrawer(true);
    PM.open('claims', null, {
      fromJob: M
    });
  };
  A['csv-maint'] = function () {
    var Rows = [['Job', 'Status', 'Urgency', 'Property', 'Where', 'Category', 'Company', 'Staff', 'Requested', 'Scheduled', 'Completed', 'Quote', 'Cost', 'Invoices', 'Unpaid', 'Owner emailed']];
    SortJobs(PM.store.get().maintenance.filter(function (M) {
      return !M.archived;
    })).forEach(function (Mm) {
      Rows.push([Mm.title, D.label('maintStatus', Mm.status), D.label('urgency', Mm.urgency), M.PlaceName(Mm.propertyId), Mm.location, Mm.category, M.companyName(Mm.companyId), M.StaffName(Mm.staffId), Mm.requestedOn, Mm.scheduledDate, Mm.completedOn, Mm.quote, M.JobCost(Mm), Mm.invoices.map(function (I) {
        return (I.number || '?') + (I.amount != null ? ' ' + I.amount : '');
      }).join('; '), M.JobOutstanding(Mm) || '', Mm.ownerEmailed ? 'yes' : '']);
    });
    Ui.download('VEYA-Maintenance-' + U.today() + '.csv', U.ToCSV(Rows), 'text/csv');
  };
  A['print-maint'] = function () {
    PM.reports.maintenance(SortJobs(Jobs()));
  };
  function OpenCompany(Id) {
    var C = Id ? PM.store.find('companies', Id) : null;
    var D = C || {
      active: true
    };
    var Form = Ui.field('Name *', Ui.input('name', D.name, {
      required: true,
      placeholder: 'Company or person'
    }), {
      wide: true
    }) + Ui.field('Trade', Ui.input('trade', D.trade, {
      attrs: ' list="MaintCats2"',
      placeholder: 'e.g. Plumbing'
    }) + '<datalist id="MaintCats2">' + CATEGORIES.map(function (X) {
      return '<option value="' + Esc(X) + '">';
    }).join('') + '</datalist>') + Ui.field('Contact person', Ui.input('contact', D.contact)) + Ui.field('Phone', Ui.input('phone', D.phone, {
      type: 'tel'
    })) + Ui.field('Email', Ui.input('email', D.email, {
      type: 'email'
    })) + Ui.field('Rates', Ui.input('rate', D.rate, {
      placeholder: 'e.g. $85/hr, $120 call-out'
    })) + Ui.field('Notes', Ui.textarea('notes', D.notes, {
      rows: 3
    }), {
      wide: true
    }) + Ui.check('favourite', D.favourite, 'Pin to the top of lists') + Ui.check('active', D.active, 'Active (shown when assigning jobs)');
    PM.FormDrawer({
      coll: 'companies',
      rec: C,
      kicker: 'Company',
      title: C ? C.name : '',
      newTitle: 'New company',
      form: Form,
      deleteText: 'Delete this company? Jobs keep their history but lose the link.',
      after: function (R) {
        var List = PM.store.get().maintenance.filter(function (M) {
          return M.companyId === R.id;
        }).sort(function (A, B) {
          return (B.scheduledDate || B.created).localeCompare(A.scheduledDate || A.created);
        });
        var St = CompanyStats(R.id);
        return Ui.section('Jobs', (List.length ? '<p class="Muted Small">' + U.Plural(St.jobs, 'job') + ' · ' + Esc(U.money(St.spend)) + ' spent on completed work</p><ul class="Mini">' + List.slice(0, 30).map(function (M) {
          return '<li><button type="button" data-act="open" data-coll="maintenance" data-id="' + Esc(M.id) + '">' + Esc(M.title) + '</button>' + Ui.pill('maintStatus', M.status) + '<span class="Muted Small">' + Esc(U.FmtDate(M.scheduledDate || M.requestedOn)) + '</span></li>';
        }).join('') + '</ul>' : '<p class="Muted Small">No jobs yet.</p>') + '<button type="button" class="Btn BtnGhost BtnSm" data-act="new-job-for" data-id="' + Esc(R.id) + '">' + Ui.icon('plus') + '<span>New job for ' + Esc(R.name) + '</span></button>', {
          icon: 'wrench'
        }) + Ui.section('History', Ui.RecordActivity(R.id), {
          icon: 'activity',
          cls: 'dsec--quiet'
        });
      },
      save: function (Data, Rec) {
        return Rec ? PM.store.update('companies', Rec.id, Data) : PM.store.add('companies', Data);
      }
    });
  }
  PM.CompaniesHtml = CompaniesTab;
  PM.views.maintenance = {
    title: 'Maintenance',
    Render: Render
  };
  PM.Editors.maintenance = Open;
  PM.Editors.companies = OpenCompany;
})(window);
