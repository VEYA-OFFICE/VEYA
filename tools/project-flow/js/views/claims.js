(function (Root) {
  'use strict';

  var PM = Root.PM,
    U = PM.util,
    D = PM.data,
    M = PM.model,
    Ui = PM.ui,
    Esc = U.Esc;
  function F() {
    return Ui.filters('claims');
  }
  function TabFilter() {
    return PM.store.get().ui.claimTab || 'open';
  }
  function Claims() {
    var Fl = F(),
      Tab = TabFilter();
    return PM.store.get().claims.filter(function (C) {
      if (C.archived) return false;
      if (Tab === 'open' && !M.ClaimOpen(C)) return false;
      if (Tab !== 'open' && Tab !== 'all' && C.status !== Tab) return false;
      if (!M.matches('claims', C, {
        property: Fl.property,
        staff: Fl.staff,
        from: Fl.from,
        to: Fl.to
      })) return false;
      return Ui.TextMatch(Fl.q, [C.title, C.description, C.guestName, C.reservationCode, C.caseNumber, M.PlaceName(C.propertyId)]);
    }).sort(function (A, B) {
      var Ua = UrgencyRank(A),
        Ub = UrgencyRank(B);
      return Ua - Ub || (M.claimDeadline(A) || '9999').localeCompare(M.claimDeadline(B) || '9999');
    });
  }
  function UrgencyRank(C) {
    if (!M.ClaimOpen(C)) return 9;
    var R = {
        now: 0,
        soon: 1,
        notice: 2,
        past: 3
      },
      Best = 5;
    var Cu = C.status === 'draft' ? M.ClaimUrgency(C) : null,
      Fu = C.status !== 'approved' ? M.FinalInputUrgency(C) : null;
    if (Cu && Cu.tier) Best = Math.min(Best, R[Cu.tier]);
    if (Fu && Fu.tier && Fu.tier !== 'past') Best = Math.min(Best, R[Fu.tier]);
    if (Best === 5 && Cu) Best = 4;
    return Best;
  }
  function DeadlineBadge(C) {
    if (!M.ClaimOpen(C)) return '';
    var Out = '';
    if (C.status === 'draft') {
      var Uu = M.ClaimUrgency(C),
        Dl = M.claimDeadline(C),
        When = Dl ? U.FmtDate(Dl, {
          weekday: true
        }) + (C.deadlineTime ? ' ' + U.FmtTime(C.deadlineTime) : '') : '';
      if (!Uu) Out += '<span class="Dl DlNone" title="Add the checkout date to work out the deadline">No checkout date</span>';else Out += Ui.TierBadge(Uu, Uu.tier === 'past' ? 'Window closed ' + U.FmtDate(Dl) : Uu.tier === 'now' ? M.UrgencyText(Uu) + ' to submit' : Uu.days === 0 ? 'Last day to submit' : U.Plural(Uu.days, 'day') + ' to submit', 'Submit by ' + When);
    }
    if (C.finalInputDate && C.status !== 'approved') {
      var F = M.FinalInputUrgency(C);
      Out += Ui.TierBadge(F, 'Final input ' + (F.tier === 'past' ? 'passed' : F.tier === 'now' ? M.UrgencyText(F) : U.RelDay(C.finalInputDate)), 'Final input ' + U.FmtDate(C.finalInputDate, {
        weekday: true
      }) + (C.finalInputTime ? ' ' + U.FmtTime(C.finalInputTime) : ''));
    }
    return Out;
  }
  function Row(C) {
    var Credited = M.ClaimCredited(C);
    var Awaiting = C.awaiting ? 'Waiting on ' + D.label('awaiting', C.awaiting).toLowerCase() : '';
    return '<article class="' + ('Claim' + (M.ClaimOpen(C) ? '' : ' IsClosed')) + '"><button type="button" class="ClaimMain" data-act="open" data-coll="claims" data-id="' + Esc(C.id) + '"><span class="ClaimTop"><span class="ClaimT">' + Esc(C.title) + '</span>' + Ui.pill('claimStatus', C.status) + '</span><span class="ClaimIds">' + (C.caseNumber ? '<span><em>Case</em> ' + Esc(C.caseNumber) + '</span>' : '<span class="Muted">No case number</span>') + (C.reservationCode ? '<span><em>Res.</em> ' + Esc(C.reservationCode) + '</span>' : '') + (C.guestName ? '<span>' + Esc(C.guestName) + '</span>' : '') + '</span><span class="ClaimSub">' + Esc([M.PlaceShort(C.propertyId), C.checkOut ? 'checked out ' + U.FmtDate(C.checkOut) : '', Awaiting, C.lastContact ? 'last contact ' + U.RelDay(C.lastContact) : ''].filter(Boolean).join(' · ')) + '</span><span class="ClaimBadges">' + DeadlineBadge(C) + (C.attachments.length ? '<span class="Meta">' + Ui.icon('clip') + C.attachments.length + '</span>' : '') + (C.history.length ? '<span class="Meta">' + Ui.icon('chat') + C.history.length + '</span>' : '') + '</span></button><div class="ClaimMoney"><div><span>Claimed</span><b>' + Esc(U.money(C.amountClaimed)) + '</b></div><div><span>Approved</span><b>' + Esc(C.amountApproved != null ? U.money(C.amountApproved) : '—') + '</b></div><div><span>Received</span><b class="' + (Credited ? 'Good' : '') + '">' + Esc(Credited ? U.money(Credited) : '—') + '</b></div></div><div class="ClaimWho">' + (C.assigneeId ? Ui.Avatar(C.assigneeId) : '') + '</div></article>';
  }
  function Render() {
    var S = PM.store.get(),
      List = Claims(),
      Tab = TabFilter(),
      Fl = F();
    var Money = M.ClaimMoney(S.claims.filter(function (C) {
      return M.matches('claims', C, {
        property: Fl.property,
        staff: Fl.staff,
        from: Fl.from,
        to: Fl.to
      });
    }));
    var Html = '<header class="Ph"><div><h1 class="PhTitle">Airbnb claims</h1><p class="PhSub">Damage and reimbursement requests. Airbnb asks for a request within ' + S.settings.claimWindowDays + ' days of checkout.</p></div><div class="PhTools">' + Ui.btn('Print', 'print-claims', {
      icon: 'print'
    }) + Ui.btn('CSV', 'csv-claims', {
      icon: 'download'
    }) + Ui.btn('From template', 'template-menu', {
      icon: 'template',
      data: {
        kind: 'claim',
        coll: 'claims'
      }
    }) + Ui.btn('New claim', 'new', {
      cls: 'btn--primary',
      icon: 'plus',
      data: {
        coll: 'claims'
      }
    }) + '</div></header>';
    Html += '<div class="Tiles TilesMoney"><div class="Tile TilePlain"><span class="TileL">Total claimed</span><span class="TileV">' + Esc(U.money(Money.claimed)) + '</span><span class="TileS">' + U.Plural(Money.count, 'claim') + ', ' + Money.open + ' open</span></div><div class="Tile TilePlain"><span class="TileL">Pending</span><span class="TileV">' + Esc(U.money(Money.pending)) + '</span><span class="TileS">not yet decided</span></div><div class="Tile TileOk"><span class="TileL">Approved</span><span class="TileV">' + Esc(U.money(Money.approved)) + '</span><span class="TileS">' + (Money.outstanding ? Esc(U.money(Money.outstanding)) + ' still to arrive' : 'all received') + '</span></div><div class="Tile TileOk"><span class="TileL">Credits received</span><span class="TileV">' + Esc(U.money(Money.credited)) + '</span><span class="TileS">payouts and credits logged</span></div><div class="Tile ' + ('Tile' + (Money.denied ? 'Danger' : 'Plain')) + '"><span class="TileL">Denied</span><span class="TileV">' + Esc(U.money(Money.denied)) + '</span><span class="TileS">claimed but refused</span></div></div>';
    var Counts = {
      open: 0,
      all: 0
    };
    D.V.claimStatus.forEach(function (X) {
      Counts[X.id] = 0;
    });
    S.claims.forEach(function (C) {
      if (C.archived) return;
      Counts.all++;
      Counts[C.status]++;
      if (M.ClaimOpen(C)) Counts.open++;
    });
    Html += '<div class="Seg SegWrap" role="tablist">' + [['open', 'Open']].concat(D.V.claimStatus.map(function (X) {
      return [X.id, X.label];
    })).concat([['all', 'All']]).map(function (X) {
      return '<button type="button" role="tab" class="' + ('SegB' + (Tab === X[0] ? ' IsOn' : '')) + '" aria-selected="' + (Tab === X[0]) + '" data-act="claim-tab" data-tab="' + X[0] + '">' + Esc(X[1]) + ' <span class="Count">' + Counts[X[0]] + '</span></button>';
    }).join('') + '</div>';
    Html += Ui.FilterBar('claims', {
      text: 'Search guest, case or reservation…',
      property: true,
      staff: true,
      dates: true
    });
    Html += List.length ? '<div class="Claims">' + List.map(Row).join('') + '</div>' : Ui.empty(S.claims.length ? 'No claims here.' : 'No claims yet. Start one when a guest leaves damage, or from a booking or maintenance job.', Ui.btn('New claim', 'new', {
      cls: 'btn--primary',
      icon: 'plus',
      data: {
        coll: 'claims'
      }
    }));
    return Html;
  }
  function Open(Id, Opts) {
    var C = Id ? PM.store.find('claims', Id) : null;
    var St = PM.store.get().settings;
    var Dd = C;
    if (!C) {
      Dd = Object.assign({
        status: 'draft',
        priority: 'medium',
        assigneeId: PM.store.Me(),
        credits: []
      }, Opts.template || {});
      if (Opts.fromBooking) {
        var B = Opts.fromBooking;
        Object.assign(Dd, {
          title: 'Damage after ' + (B.guestName || 'guest') + '’s stay',
          propertyId: B.propertyId,
          guestName: B.guestName,
          reservationCode: B.reservationCode,
          checkIn: B.checkIn,
          checkOut: B.checkOut,
          _booking: B.id
        });
      }
      if (Opts.fromJob) {
        var Mm = Opts.fromJob;
        Object.assign(Dd, {
          title: Mm.title,
          description: Mm.description,
          propertyId: Mm.propertyId,
          amountClaimed: M.JobCost(Mm) != null ? M.JobCost(Mm) : Mm.quote,
          _job: Mm.id
        });
        var Occ = Mm.propertyId && M.BookingsAt(Mm.propertyId).filter(function (Bk) {
          return Bk.checkOut <= (Mm.requestedOn || U.today());
        }).sort(function (A, B2) {
          return B2.checkOut.localeCompare(A.checkOut);
        })[0];
        if (Occ) Object.assign(Dd, {
          guestName: Occ.guestName,
          reservationCode: Occ.reservationCode,
          checkIn: Occ.checkIn,
          checkOut: Occ.checkOut,
          _booking: Occ.id
        });
      }
    }
    var AutoDeadline = Dd.checkOut ? U.addDays(Dd.checkOut, St.claimWindowDays) : '';
    var Form = Ui.field('What is the claim for? *', Ui.input('title', Dd.title, {
      required: true,
      placeholder: 'e.g. Red wine stain on sofa'
    }), {
      wide: true
    }) + Ui.field('Details', Ui.textarea('description', Dd.description, {
      rows: 3,
      placeholder: 'What happened, what was damaged, what it costs to fix'
    }), {
      wide: true
    }) + PM.group('Airbnb', Ui.field('Case number', Ui.input('caseNumber', Dd.caseNumber, {
      placeholder: 'From Airbnb support'
    })) + Ui.field('Reservation code', Ui.input('reservationCode', Dd.reservationCode, {
      placeholder: 'HM…'
    })) + Ui.field('Guest', Ui.input('guestName', Dd.guestName)) + Ui.field('Property', Ui.PlaceSelect('propertyId', Dd.propertyId)) + Ui.field('Check-in', Ui.input('checkIn', Dd.checkIn, {
      type: 'date'
    })) + Ui.field('Checkout', Ui.input('checkOut', Dd.checkOut, {
      type: 'date'
    })) + Ui.field('Damage found on', Ui.input('incidentDate', Dd.incidentDate, {
      type: 'date'
    }))) + PM.group('Status and dates', Ui.field('Status', Ui.VocabSelect('status', 'claimStatus', Dd.status)) + Ui.field('Submitted on', Ui.input('submittedOn', Dd.submittedOn, {
      type: 'date'
    })) + Ui.field('Submit by', Ui.input('deadline', Dd.deadline, {
      type: 'date'
    }), {
      hint: AutoDeadline ? 'blank = ' + U.FmtDate(AutoDeadline) : St.claimWindowDays + ' days after checkout'
    }) + Ui.field('Submit-by time', Ui.input('deadlineTime', Dd.deadlineTime, {
      type: 'time'
    }), {
      hint: 'blank = end of the day'
    }) + Ui.field('Final input date', Ui.input('finalInputDate', Dd.finalInputDate, {
      type: 'date'
    }), {
      hint: 'last day to add evidence or reply'
    }) + Ui.field('Final input time', Ui.input('finalInputTime', Dd.finalInputTime, {
      type: 'time'
    }), {
      hint: 'blank = end of the day'
    }) + Ui.field('Decided on', Ui.input('decidedOn', Dd.decidedOn, {
      type: 'date'
    })) + Ui.field('Waiting on', Ui.VocabSelect('awaiting', 'awaiting', Dd.awaiting)) + Ui.field('Last contact', Ui.input('lastContact', Dd.lastContact, {
      type: 'date'
    })) + Ui.field('Next follow-up', Ui.input('nextFollowUp', Dd.nextFollowUp, {
      type: 'date'
    }), {
      hint: 'blank = ' + St.followUpDays + ' days after last contact'
    })) + PM.group('Money', Ui.field('Amount claimed ($)', Ui.input('amountClaimed', Dd.amountClaimed, {
      type: 'number',
      step: '0.01',
      min: 0,
      num: true
    })) + Ui.field('Amount approved ($)', Ui.input('amountApproved', Dd.amountApproved, {
      type: 'number',
      step: '0.01',
      min: 0,
      num: true
    }))) + PM.group('', Ui.field('Handled by', Ui.StaffSelect('assigneeId', Dd.assigneeId)) + Ui.field('Priority', Ui.VocabSelect('priority', 'priority', Dd.priority))) + '<input type="hidden" name="_booking" value="' + Esc(Dd._booking || '') + '"><input type="hidden" name="_job" value="' + Esc(Dd._job || '') + '"><div class="DeadlineNote" data-noread></div>';
    PM.FormDrawer({
      coll: 'claims',
      rec: C,
      kicker: 'Airbnb claim' + (C && C.caseNumber ? ' · case ' + C.caseNumber : ''),
      title: C ? C.title : '',
      newTitle: 'New Airbnb claim',
      form: Form,
      templateKind: 'claim',
      wide: true,
      tools: C ? '<button type="button" class="Btn BtnGhost BtnSm" data-act="claim-contact" data-id="' + Esc(C.id) + '" title="Note that you contacted Airbnb today">' + Ui.icon('phone') + '<span>Log contact</span></button>' : '',
      after: function (R) {
        return '<div class="ClaimSum" data-widget="claimsum" data-coll="claims" data-id="' + Esc(R.id) + '">' + ClaimSum(R) + '</div>' + Ui.section('Credits received', PM.Widgets.credits('claims', R), {
          icon: 'money'
        }) + Ui.section('Evidence & files', Ui.attachments('claims', R), {
          icon: 'clip'
        }) + Ui.section('Conversation & notes', PM.TimelineBox('claims', R, 'history', {
          placeholder: 'What was said, what Airbnb asked for, what you sent…',
          button: 'Add',
          emptyText: 'Nothing logged yet.',
          kinds: [['note', 'Note'], ['contact', 'Contact with Airbnb']]
        }), {
          icon: 'chat'
        }) + Ui.section('Linked to', Ui.links('claims', R), {
          icon: 'link'
        }) + Ui.section('History', Ui.RecordActivity(R.id), {
          icon: 'activity',
          cls: 'dsec--quiet'
        });
      },
      OnMount: function (Panel, Form) {
        function Note() {
          var Data = Ui.ReadForm(Form),
            El = Panel.querySelector('.DeadlineNote');
          var Dl = Data.deadline || (Data.checkOut ? U.addDays(Data.checkOut, St.claimWindowDays) : '');
          if (!Dl || Data.status !== 'draft') {
            El.innerHTML = '';
            return;
          }
          var Uu = M.urgency(Dl, Data.deadlineTime),
            Left = Uu.days,
            By = Esc(U.FmtDate(Dl, {
              weekday: true
            }) + (Data.deadlineTime ? ' at ' + U.FmtTime(Data.deadlineTime) : ''));
          El.innerHTML = '<div class="Notice NoticeTier ' + ('Notice' + VeyaName(Uu.tier || 'ok')) + '">' + Ui.icon(Uu.tier === 'past' || Uu.tier === 'now' ? 'alert' : Uu.tier === 'notice' ? 'calendar' : 'clock') + '<div>' + (Uu.tier === 'past' ? 'The window to submit closed on ' + By + '.' : Uu.tier === 'now' ? '<b>' + Esc(M.UrgencyText(Uu)) + '</b> to submit this claim, until ' + By + '.' : Left === 0 ? 'Today is the last day to submit this claim' + (Data.deadlineTime ? ', until ' + Esc(U.FmtTime(Data.deadlineTime)) : '') + '.' : Esc(U.Plural(Left, 'day')) + ' left to submit, until ' + By + '.') + '</div></div>';
        }
        Form.addEventListener('change', Note);
        Note();
      },
      save: function (Data, Rec) {
        var Bk = Data._booking,
          Job = Data._job;
        delete Data._booking;
        delete Data._job;
        if (Rec && Rec.status !== Data.status) {
          if ((Data.status === 'submitted' || Data.status === 'under_review') && !Data.submittedOn) Data.submittedOn = U.today();
          if ((Data.status === 'approved' || Data.status === 'denied') && !Data.decidedOn) Data.decidedOn = U.today();
          if (Data.status === 'submitted' && !Data.awaiting) Data.awaiting = 'airbnb';
          if (Data.status === 'resolved' || Data.status === 'denied') Data.awaiting = '';
          PM.store.AddEntry('claims', Rec.id, 'history', D.label('claimStatus', Rec.status) + ' → ' + D.label('claimStatus', Data.status), 'status');
        }
        if (!Rec) {
          if (Data.status === 'submitted' && !Data.submittedOn) Data.submittedOn = U.today();
          if (Data.status === 'submitted' && !Data.awaiting) Data.awaiting = 'airbnb';
          var N = PM.store.add('claims', Data);
          if (Bk && PM.store.find('bookings', Bk)) PM.store.link('claims', N.id, 'bookings', Bk);
          if (Job && PM.store.find('maintenance', Job)) PM.store.link('claims', N.id, 'maintenance', Job);
          return N;
        }
        return PM.store.update('claims', Rec.id, Data);
      }
    });
  }
  function ClaimSum(C) {
    var Credited = M.ClaimCredited(C),
      Dl = M.claimDeadline(C);
    var Approved = C.amountApproved;
    var Left = Approved != null ? Approved - Credited : null;
    return '<dl class="Kv"><div><dt>Claimed</dt><dd>' + Esc(U.money(C.amountClaimed)) + '</dd></div><div><dt>Approved</dt><dd>' + Esc(Approved != null ? U.money(Approved) : '—') + '</dd></div><div><dt>Received</dt><dd class="Good">' + Esc(U.money(Credited)) + '</dd></div><div><dt>Still to come</dt><dd class="' + (Left > 0 ? 'Bad' : '') + '">' + Esc(Left != null ? U.money(Math.max(0, Left)) : '—') + '</dd></div><div><dt>Submit by</dt><dd>' + Esc(Dl ? U.FmtDate(Dl, {
      weekday: true
    }) : '—') + '</dd></div><div><dt>Final input</dt><dd>' + Esc(C.finalInputDate ? U.FmtDate(C.finalInputDate, {
      weekday: true
    }) : '—') + '</dd></div></dl><div class="ClaimSumBadges">' + DeadlineBadge(C) + '</div>';
  }
  PM.Widgets = PM.Widgets || {};
  PM.Widgets.claimsum = function (Coll, R) {
    return '<div class="ClaimSum" data-widget="claimsum" data-coll="claims" data-id="' + Esc(R.id) + '">' + ClaimSum(R) + '</div>';
  };
  PM.Widgets.credits = function (Coll, R) {
    var Total = M.ClaimCredited(R);
    return '<div data-widget="credits" data-coll="' + Esc(Coll) + '" data-id="' + Esc(R.id) + '">' + (R.credits.length ? '<div class="Tablewrap"><table class="Tbl TblEdit"><thead><tr><th>Date</th><th>Type</th><th class="Num">Amount</th><th>Note</th><th></th></tr></thead><tbody>' + R.credits.map(function (X) {
      return '<tr data-cr="' + Esc(X.id) + '"><td><input class="In InXs" type="date" data-f="date" value="' + Esc(X.date) + '" aria-label="Date received"></td><td><select class="In InXs" data-f="kind" aria-label="Type">' + Ui.options([{
        id: 'payout',
        label: 'Airbnb payout'
      }, {
        id: 'credit',
        label: 'Account credit'
      }, {
        id: 'guest',
        label: 'Paid by guest'
      }, {
        id: 'other',
        label: 'Other'
      }], X.kind) + '</select></td><td class="Num"><input class="In InXs" type="number" step="0.01" data-f="amount" value="' + Esc(X.amount) + '" aria-label="Amount"></td><td><input class="In InXs" data-f="note" value="' + Esc(X.note) + '" placeholder="Reference" aria-label="Reference"></td><td><button type="button" class="Iconbtn IconbtnSm" data-act="cr-remove" title="Remove">' + Ui.icon('trash') + '</button></td></tr>';
    }).join('') + '</tbody><tfoot><tr><td colspan="2">Total received</td><td class="Num"><b>' + Esc(U.money(Total)) + '</b></td><td colspan="2"></td></tr></tfoot></table></div>' : '<p class="Muted Small">Log each payout or credit as it arrives, so you can see what is still owed.</p>') + '<button type="button" class="Btn BtnGhost BtnSm" data-act="cr-add">' + Ui.icon('plus') + '<span>Add credit</span></button></div>';
  };
  function CrPatch(El, Fn) {
    var Box = El.closest('[data-widget="credits"]'),
      R = PM.store.find('claims', Box.dataset.id);
    if (!R) return;
    var List = U.clone(R.credits);
    Fn(List);
    PM.store.update('claims', R.id, {
      credits: List
    }, {
      action: 'edited',
      detail: 'credits'
    });
    PM.RefreshWidget(Box);
    var Sum = document.querySelector('[data-widget="claimsum"][data-id="' + R.id + '"]');
    if (Sum) PM.RefreshWidget(Sum);
  }
  var A = PM.Actions;
  A['claim-tab'] = function (El) {
    PM.store.touch(function (S) {
      S.ui.claimTab = El.dataset.tab;
    });
  };
  A['cr-add'] = function (El) {
    var Box = El.closest('[data-widget="credits"]'),
      R = PM.store.find('claims', Box.dataset.id);
    var Owed = R && R.amountApproved != null ? Math.max(0, R.amountApproved - M.ClaimCredited(R)) : null;
    CrPatch(El, function (L) {
      L.push({
        id: U.uid('cr'),
        date: U.today(),
        amount: Owed || 0,
        kind: 'payout',
        note: ''
      });
    });
  };
  A['cr-remove'] = function (El) {
    var Id = El.closest('[data-cr]').dataset.cr;
    CrPatch(El, function (L) {
      var I = L.findIndex(function (X) {
        return X.id === Id;
      });
      if (I !== -1) L.splice(I, 1);
    });
  };
  document.addEventListener('change', function (E) {
    var T = E.target,
      Row = T.closest && T.closest('[data-cr]');
    if (!Row || !T.dataset.f) return;
    CrPatch(T, function (L) {
      L.forEach(function (X) {
        if (X.id === Row.dataset.cr) X[T.dataset.f] = T.type === 'number' ? U.num(T.value) || 0 : T.value;
      });
    });
  });
  A['claim-contact'] = function (El) {
    var C = PM.store.find('claims', El.dataset.id);
    if (!C) return;
    Ui.prompt('Log contact with Airbnb', 'What happened? (optional)', '').then(function (Text) {
      if (Text === null) return;
      PM.store.AddEntry('claims', C.id, 'history', Text || 'Contacted Airbnb.', 'contact');
      var St = PM.store.get().settings;
      PM.store.update('claims', C.id, {
        lastContact: U.today(),
        nextFollowUp: U.addDays(U.today(), St.followUpDays)
      }, {
        silent: true
      });
      Ui.CloseDrawer(true);
      PM.open('claims', C.id);
      Ui.toast('Logged. Next follow-up ' + U.FmtDate(U.addDays(U.today(), St.followUpDays), {
        weekday: true
      }) + '.');
    });
  };
  A['csv-claims'] = function () {
    var Rows = [['Claim', 'Status', 'Case number', 'Reservation', 'Guest', 'Property', 'Check-in', 'Checkout', 'Submit by', 'Submitted', 'Final input', 'Claimed', 'Approved', 'Received', 'Waiting on', 'Last contact', 'Handled by']];
    Claims().forEach(function (C) {
      Rows.push([C.title, D.label('claimStatus', C.status), C.caseNumber, C.reservationCode, C.guestName, M.PlaceName(C.propertyId), C.checkIn, C.checkOut, M.claimDeadline(C), C.submittedOn, C.finalInputDate, C.amountClaimed, C.amountApproved, M.ClaimCredited(C), D.label('awaiting', C.awaiting), C.lastContact, M.StaffName(C.assigneeId)]);
    });
    Ui.download('VEYA-Airbnb-Claims-' + U.today() + '.csv', U.ToCSV(Rows), 'text/csv');
  };
  A['print-claims'] = function () {
    PM.reports.claims(Claims());
  };
  PM.views.claims = {
    title: 'Airbnb claims',
    Render: Render
  };
  PM.Editors.claims = Open;
})(window);
