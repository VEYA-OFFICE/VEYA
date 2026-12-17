(function (Root) {
  'use strict';

  var PM = Root.PM = Root.PM || {};
  var U = PM.util;
  var VERSION = 2;
  var V = {
    priority: [{
      id: 'urgent',
      label: 'Urgent',
      rank: 0
    }, {
      id: 'high',
      label: 'High',
      rank: 1
    }, {
      id: 'medium',
      label: 'Medium',
      rank: 2
    }, {
      id: 'low',
      label: 'Low',
      rank: 3
    }],
    taskStatus: [{
      id: 'not_started',
      label: 'Not started'
    }, {
      id: 'in_progress',
      label: 'In progress'
    }, {
      id: 'waiting',
      label: 'Waiting'
    }, {
      id: 'completed',
      label: 'Completed'
    }],
    maintStatus: [{
      id: 'requested',
      label: 'Requested'
    }, {
      id: 'scheduled',
      label: 'Scheduled'
    }, {
      id: 'in_progress',
      label: 'In progress'
    }, {
      id: 'completed',
      label: 'Completed'
    }, {
      id: 'cancelled',
      label: 'Cancelled'
    }],
    urgency: [{
      id: 'emergency',
      label: 'Emergency',
      rank: 0
    }, {
      id: 'high',
      label: 'High',
      rank: 1
    }, {
      id: 'normal',
      label: 'Normal',
      rank: 2
    }, {
      id: 'low',
      label: 'Low',
      rank: 3
    }],
    claimStatus: [{
      id: 'draft',
      label: 'Not submitted'
    }, {
      id: 'submitted',
      label: 'Submitted'
    }, {
      id: 'under_review',
      label: 'Under review'
    }, {
      id: 'approved',
      label: 'Approved'
    }, {
      id: 'denied',
      label: 'Denied'
    }, {
      id: 'resolved',
      label: 'Resolved'
    }],
    eventType: [{
      id: 'meeting',
      label: 'Meeting'
    }, {
      id: 'maintenance',
      label: 'Maintenance'
    }, {
      id: 'holiday',
      label: 'Holiday / leave'
    }, {
      id: 'training',
      label: 'Training'
    }, {
      id: 'inspection',
      label: 'Inspection'
    }, {
      id: 'deadline',
      label: 'Deadline'
    }, {
      id: 'other',
      label: 'Other'
    }],
    holidayStatus: [{
      id: 'pending',
      label: 'Requested'
    }, {
      id: 'approved',
      label: 'Approved'
    }, {
      id: 'declined',
      label: 'Declined'
    }],
    recurrence: [{
      id: 'none',
      label: 'Does not repeat'
    }, {
      id: 'daily',
      label: 'Daily'
    }, {
      id: 'weekly',
      label: 'Weekly'
    }, {
      id: 'monthly',
      label: 'Monthly'
    }],
    attachmentKind: [{
      id: 'photo',
      label: 'Photo'
    }, {
      id: 'receipt',
      label: 'Receipt'
    }, {
      id: 'invoice',
      label: 'Invoice'
    }, {
      id: 'evidence',
      label: 'Evidence'
    }, {
      id: 'other',
      label: 'Other'
    }],
    awaiting: [{
      id: '',
      label: 'Nobody'
    }, {
      id: 'airbnb',
      label: 'Airbnb'
    }, {
      id: 'guest',
      label: 'Guest'
    }, {
      id: 'us',
      label: 'Us'
    }],
    turnStatus: [{
      id: 'pending',
      label: 'Not arranged'
    }, {
      id: 'scheduled',
      label: 'Scheduled'
    }, {
      id: 'done',
      label: 'Done'
    }]
  };
  var OpenClaim = {
    draft: 1,
    submitted: 1,
    under_review: 1,
    approved: 1
  };
  var AwaitingAirbnb = {
    submitted: 1,
    under_review: 1
  };
  var CanBeUrgent = {
    overdue: 1,
    dueSoon: 1,
    claimDeadline: 1,
    maintenance: 1,
    conflicts: 1
  };
  var StaffColours = ['#2b5ce6', '#0b7668', '#b45309', '#7546b3', '#be185d', '#0e7490', '#4d7c0f', '#9a3412', '#475569', '#6d28d9'];
  var TEMPLATE_KINDS = ['task', 'event', 'maintenance', 'claim'];
  function Rep(Freq, Every) {
    return {
      freq: Freq,
      interval: Every || 1,
      until: ''
    };
  }
  var STARTERS = [{
    id: 'ex-task-restock',
    kind: 'task',
    name: 'Weekly supplies check',
    note: 'Repeats every week, with a restock checklist',
    data: {
      title: 'Check and restock guest supplies',
      description: 'Count what is left in each unit and refill anything under two stays’ worth. Note anything that needs ordering.',
      priority: 'medium',
      tags: ['supplies'],
      recurrence: Rep('weekly'),
      checklistText: 'Toilet paper and paper towels\nCoffee, tea and sugar\nDish soap and dishwasher tablets\nLaundry detergent\nBin bags\nShampoo, conditioner and body wash\nSpare light bulbs and batteries'
    }
  }, {
    id: 'ex-task-messages',
    kind: 'task',
    name: 'Daily guest messages',
    note: 'Repeats every day',
    data: {
      title: 'Guest messages and arrivals',
      description: 'Clear the inbox and get tomorrow’s guests ready to arrive.',
      priority: 'high',
      tags: ['guests'],
      recurrence: Rep('daily'),
      checklistText: 'Reply to every unread guest message\nSend check-in instructions to tomorrow’s arrivals\nConfirm door codes are set for tomorrow\nAsk today’s departures for a review'
    }
  }, {
    id: 'ex-task-statement',
    kind: 'task',
    name: 'Monthly owner statements',
    note: 'Repeats every month',
    data: {
      title: 'Prepare owner statements',
      description: 'Send each owner last month’s income, costs and payout.',
      priority: 'high',
      tags: ['owners', 'finance'],
      recurrence: Rep('monthly'),
      checklistText: 'Export last month’s bookings\nAdd maintenance costs charged to owners\nCheck cleaning fees and platform fees\nAttach receipts over $100\nSend statements to owners'
    }
  }, {
    id: 'ex-task-newlisting',
    kind: 'task',
    name: 'New listing set-up',
    note: 'One-off checklist for a new property',
    data: {
      title: 'Get the new listing ready',
      description: 'Everything a new property needs before the first guest.',
      priority: 'high',
      tags: ['onboarding'],
      checklistText: 'Book the photographer\nWrite the listing title and description\nSet house rules and check-in time\nSet up the smart lock and codes\nStock the starter supplies\nPrint the welcome guide\nSet prices and minimum stay\nDo a test stay or walk-through'
    }
  }, {
    id: 'ex-task-review',
    kind: 'task',
    name: 'Reply to a bad review',
    note: 'Steps for a review under 4 stars',
    data: {
      title: 'Reply to a low review',
      description: 'Reply within 48 hours. Stay calm, thank them, explain what was fixed. Never argue in public.',
      priority: 'urgent',
      tags: ['guests', 'reviews'],
      checklistText: 'Read the review and the guest’s messages\nCheck the turnover and inspection notes for that stay\nFix the problem, or log a maintenance job\nWrite the public reply and have someone read it\nPost the reply'
    }
  }, {
    id: 'ex-mnt-ac',
    kind: 'maintenance',
    name: 'AC not cooling',
    note: 'High urgency, for the heating and AC company',
    data: {
      title: 'AC not cooling',
      description: 'Guest reports the AC is running but the room is not cooling.\nThermostat set to: \nFilter last changed: \nError code on the unit (if any): \nBest time to visit: after checkout, before 3 pm check-in.',
      category: 'Heating / AC',
      urgency: 'high',
      location: 'Living room'
    }
  }, {
    id: 'ex-mnt-acservice',
    kind: 'maintenance',
    name: 'AC service every 3 months',
    note: 'Repeats: a new visit is booked when one is completed',
    data: {
      title: 'AC service',
      description: 'Clean or replace filters, clear the drain line, check refrigerant and test cooling.',
      category: 'Heating / AC',
      urgency: 'normal',
      recurrence: Rep('monthly', 3)
    }
  }, {
    id: 'ex-mnt-leak',
    kind: 'maintenance',
    name: 'Leak under the sink',
    note: 'High urgency plumbing job',
    data: {
      title: 'Leak under the sink',
      description: 'Water under the sink cabinet. Water turned off at the valve: yes / no.\nPhotos of the leak and any damage to the cabinet floor attached.',
      category: 'Plumbing',
      urgency: 'high',
      location: 'Kitchen'
    }
  }, {
    id: 'ex-mnt-alarms',
    kind: 'maintenance',
    name: 'Smoke and CO alarm check',
    note: 'Repeats every 6 months',
    data: {
      title: 'Test smoke and CO alarms',
      description: 'Test every alarm, replace batteries, and replace any alarm past its expiry date. Note the dates for the compliance record.',
      category: 'Electrical',
      urgency: 'normal',
      recurrence: Rep('monthly', 6)
    }
  }, {
    id: 'ex-mnt-deepclean',
    kind: 'maintenance',
    name: 'Deep clean',
    note: 'Repeats every 3 months',
    data: {
      title: 'Deep clean',
      description: 'Behind and under furniture, inside the oven and fridge, windows, grout, mattress and sofa covers.',
      category: 'Cleaning',
      urgency: 'low',
      recurrence: Rep('monthly', 3)
    }
  }, {
    id: 'ex-mnt-pest',
    kind: 'maintenance',
    name: 'Pest control',
    note: 'Repeats every 3 months',
    data: {
      title: 'Pest control treatment',
      description: 'Routine treatment inside and out. Guests must not be in the unit for 4 hours after.',
      category: 'Pest control',
      urgency: 'normal',
      recurrence: Rep('monthly', 3)
    }
  }, {
    id: 'ex-evt-team',
    kind: 'event',
    name: 'Weekly team meeting',
    note: 'Mondays, 30 minutes, with an agenda',
    data: {
      title: 'Weekly team meeting',
      type: 'meeting',
      allDay: false,
      startTime: '09:00',
      endTime: '09:30',
      location: 'Office or video call',
      notes: 'Agenda:\n1. Last week: guest issues and reviews\n2. This week: check-ins, same-day turnovers and maintenance visits\n3. Open claims and deadlines\n4. Anything else',
      recurrence: Rep('weekly'),
      reminderDays: 0
    }
  }, {
    id: 'ex-evt-owner',
    kind: 'event',
    name: 'Monthly owner call',
    note: 'Repeats monthly, reminder the day before',
    data: {
      title: 'Owner check-in call',
      type: 'meeting',
      allDay: false,
      startTime: '10:00',
      endTime: '10:30',
      location: 'Phone',
      notes: 'Go over: occupancy and income, upcoming bookings, maintenance done and planned, anything the owner needs to approve.',
      recurrence: Rep('monthly'),
      reminderDays: 1
    }
  }, {
    id: 'ex-evt-inspection',
    kind: 'event',
    name: 'Quarterly inspection',
    note: 'All day, reminder a week before',
    data: {
      title: 'Property inspection',
      type: 'inspection',
      allDay: true,
      notes: 'Walk every room with the inspection checklist. Photograph anything worn or damaged and log a maintenance job for it.',
      recurrence: Rep('monthly', 3),
      reminderDays: 7
    }
  }, {
    id: 'ex-evt-training',
    kind: 'event',
    name: 'New starter training',
    note: 'Half day',
    data: {
      title: 'New starter training',
      type: 'training',
      allDay: false,
      startTime: '09:00',
      endTime: '12:00',
      location: 'Office',
      notes: 'Cover: turnover checklist and standards, door codes and keys, reporting damage with photos, who to call in an emergency.',
      reminderDays: 1
    }
  }, {
    id: 'ex-clm-stain',
    kind: 'claim',
    name: 'Stain or spill',
    note: 'Wine, makeup or other stains',
    data: {
      title: 'Stain on the sofa',
      description: 'What: \nWhere in the unit: \nFound by and when: \n\nEvidence to attach:\n- Photo from the last turnover before this stay (shows it was clean)\n- Photos of the stain, close up and wide\n- Cleaning or replacement quote or receipt',
      priority: 'high'
    }
  }, {
    id: 'ex-clm-broken',
    kind: 'claim',
    name: 'Broken or missing item',
    note: 'Damaged furniture, appliances or missing items',
    data: {
      title: 'Broken item',
      description: 'Item: \nWhere it was: \nAge and what it cost: \n\nEvidence to attach:\n- Photo of the item before the stay\n- Photo of the damage (or the empty spot)\n- Receipt or link for the replacement\n- Messages with the guest about it, if any',
      priority: 'high'
    }
  }, {
    id: 'ex-clm-clean',
    kind: 'claim',
    name: 'Extra cleaning',
    note: 'Smoking, pets or a very dirty unit',
    data: {
      title: 'Extra cleaning after the stay',
      description: 'Reason (smoking, pet, excessive mess): \nExtra hours needed: \n\nEvidence to attach:\n- Photos taken on arrival at turnover\n- Cleaner’s invoice showing the extra time\n- The house rule the guest broke (from the listing)',
      priority: 'medium'
    }
  }];
  function Ids(List) {
    var M = {};
    List.forEach(function (X) {
      M[X.id] = X;
    });
    return M;
  }
  var VMAP = {};
  Object.keys(V).forEach(function (K) {
    VMAP[K] = Ids(V[K]);
  });
  function Label(Vocab, Id) {
    var X = VMAP[Vocab] && VMAP[Vocab][Id];
    return X ? X.label : Id || '';
  }
  function Valid(Vocab, Id, Fallback) {
    return VMAP[Vocab] && VMAP[Vocab][Id] ? Id : Fallback;
  }
  function DefaultSettings() {
    return {
      startView: 'dashboard',
      currentStaffId: '',
      claimWindowDays: 14,
      warn: {
        notice: 3,
        soon: 1,
        nowHours: 12
      },
      followUpDays: 3,
      stale: {
        task: 7,
        maintenance: 5,
        claim: 5
      },
      combineCalendars: false,
      notify: {
        overdue: 'on',
        dueSoon: 'on',
        claimDeadline: 'on',
        claimFollowUp: 'on',
        maintenance: 'on',
        stale: 'on',
        conflicts: 'on',
        reminders: 'on',
        holidays: 'on',
        sameDayTurns: 'off'
      },
      toastOnOpen: true
    };
  }
  function EmptyState() {
    return {
      version: VERSION,
      settings: DefaultSettings(),
      staff: [],
      companies: [],
      properties: [],
      tasks: [],
      maintenance: [],
      claims: [],
      events: [],
      bookings: [],
      notes: [],
      templates: [],
      activity: [],
      snoozed: {},
      ui: {
        view: '',
        filters: {},
        cal: {}
      }
    };
  }
  function Str(V, D) {
    return typeof V === 'string' ? V : D || '';
  }
  function Date(V) {
    return U.IsISODate(V) ? V : '';
  }
  function Arr(V) {
    return Array.isArray(V) ? V : [];
  }
  function StrArr(V) {
    return Arr(V).filter(function (X) {
      return typeof X === 'string' && X;
    });
  }
  function Bool(V) {
    return !!V;
  }
  function NumOrNull(V) {
    return typeof V === 'number' && isFinite(V) ? V : null;
  }
  function Time(V) {
    return typeof V === 'string' && /^\d{2}:\d{2}$/.test(V) ? V : '';
  }
  function Stamp(O, X) {
    var Now = U.NowISO();
    O.created = Str(X.created, Now);
    O.updated = Str(X.updated, O.created);
    O.createdBy = Str(X.createdBy);
    return O;
  }
  function NormRecurrence(R) {
    R = R && typeof R === 'object' ? R : {};
    return {
      freq: Valid('recurrence', R.freq, 'none'),
      interval: Math.max(1, Math.min(52, parseInt(R.interval, 10) || 1)),
      until: Date(R.until)
    };
  }
  function NormAttachment(A) {
    A = A || {};
    return {
      id: Str(A.id) || U.uid('att'),
      path: Str(A.path),
      name: Str(A.name, 'file'),
      type: Str(A.type),
      bytes: NumOrNull(A.bytes) || 0,
      kind: Valid('attachmentKind', A.kind, 'other'),
      addedAt: Str(A.addedAt, U.NowISO()),
      addedBy: Str(A.addedBy),
      missing: Bool(A.missing),
      note: Str(A.note)
    };
  }
  function NormEntry(H) {
    H = H || {};
    return {
      id: Str(H.id) || U.uid('h'),
      at: Str(H.at, U.NowISO()),
      by: Str(H.by),
      kind: Str(H.kind, 'note'),
      text: Str(H.text)
    };
  }
  function NormLinks(L) {
    L = L && typeof L === 'object' ? L : {};
    return {
      tasks: StrArr(L.tasks),
      maintenance: StrArr(L.maintenance),
      claims: StrArr(L.claims),
      bookings: StrArr(L.bookings),
      events: StrArr(L.events)
    };
  }
  var Norm = {
    staff: function (S) {
      return Stamp({
        id: Str(S.id) || U.uid('stf'),
        name: Str(S.name, 'Unnamed').trim() || 'Unnamed',
        role: Str(S.role),
        email: Str(S.email),
        phone: Str(S.phone),
        color: Str(S.color),
        active: S.active !== false
      }, S);
    },
    company: function (C) {
      return Stamp({
        id: Str(C.id) || U.uid('co'),
        name: Str(C.name, 'Unnamed').trim() || 'Unnamed',
        trade: Str(C.trade),
        contact: Str(C.contact),
        phone: Str(C.phone),
        email: Str(C.email),
        notes: Str(C.notes),
        rate: Str(C.rate),
        favourite: Bool(C.favourite),
        active: C.active !== false
      }, C);
    },
    property: function (P) {
      return Stamp({
        id: Str(P.id) || U.uid('prop'),
        name: Str(P.name, 'Unnamed').trim() || 'Unnamed',
        group: Str(P.group),
        address: Str(P.address),
        notes: Str(P.notes)
      }, P);
    },
    task: function (T) {
      return Stamp({
        id: Str(T.id) || U.uid('tsk'),
        title: Str(T.title, 'Untitled').trim() || 'Untitled',
        description: Str(T.description),
        assigneeIds: StrArr(T.assigneeIds),
        priority: Valid('priority', T.priority, 'medium'),
        status: Valid('taskStatus', T.status, 'not_started'),
        waitingOn: Str(T.waitingOn),
        due: Date(T.due),
        dueTime: Time(T.dueTime),
        propertyId: Str(T.propertyId),
        tags: StrArr(T.tags),
        recurrence: NormRecurrence(T.recurrence),
        seriesId: Str(T.seriesId),
        seriesStart: Date(T.seriesStart),
        checklist: Arr(T.checklist).map(function (C) {
          return {
            id: Str(C.id) || U.uid('chk'),
            text: Str(C.text),
            done: Bool(C.done)
          };
        }),
        comments: Arr(T.comments).map(NormEntry),
        attachments: Arr(T.attachments).map(NormAttachment),
        links: NormLinks(T.links),
        completedAt: Str(T.completedAt),
        completedBy: Str(T.completedBy),
        archived: Bool(T.archived)
      }, T);
    },
    maintenance: function (M) {
      return Stamp({
        id: Str(M.id) || U.uid('mnt'),
        title: Str(M.title, 'Untitled job').trim() || 'Untitled job',
        description: Str(M.description),
        propertyId: Str(M.propertyId),
        location: Str(M.location),
        category: Str(M.category),
        urgency: Valid('urgency', M.urgency, 'normal'),
        status: Valid('maintStatus', M.status, 'requested'),
        companyId: Str(M.companyId),
        staffId: Str(M.staffId),
        requestedBy: Str(M.requestedBy),
        requestedOn: Date(M.requestedOn),
        scheduledDate: Date(M.scheduledDate),
        scheduledEnd: Date(M.scheduledEnd),
        startTime: Time(M.startTime),
        endTime: Time(M.endTime),
        completedOn: Date(M.completedOn),
        quote: NumOrNull(M.quote),
        cost: NumOrNull(M.cost),
        invoices: Arr(M.invoices).map(function (I) {
          return {
            id: Str(I.id) || U.uid('inv'),
            number: Str(I.number),
            amount: NumOrNull(I.amount),
            date: Date(I.date),
            dueDate: Date(I.dueDate),
            received: Bool(I.received),
            paid: Bool(I.paid),
            paidOn: Date(I.paidOn)
          };
        }),
        ownerEmailed: Bool(M.ownerEmailed),
        recurrence: NormRecurrence(M.recurrence),
        seriesId: Str(M.seriesId),
        seriesStart: Date(M.seriesStart),
        reminders: Arr(M.reminders).map(function (R) {
          return {
            id: Str(R.id) || U.uid('rem'),
            date: Date(R.date),
            text: Str(R.text),
            done: Bool(R.done)
          };
        }),
        history: Arr(M.history).map(NormEntry),
        attachments: Arr(M.attachments).map(NormAttachment),
        links: NormLinks(M.links),
        archived: Bool(M.archived)
      }, M);
    },
    claim: function (C) {
      return Stamp({
        id: Str(C.id) || U.uid('clm'),
        title: Str(C.title, 'Untitled claim').trim() || 'Untitled claim',
        description: Str(C.description),
        propertyId: Str(C.propertyId),
        guestName: Str(C.guestName),
        reservationCode: Str(C.reservationCode),
        caseNumber: Str(C.caseNumber),
        checkIn: Date(C.checkIn),
        checkOut: Date(C.checkOut),
        incidentDate: Date(C.incidentDate),
        status: Valid('claimStatus', C.status, 'draft'),
        submittedOn: Date(C.submittedOn),
        decidedOn: Date(C.decidedOn),
        deadline: Date(C.deadline),
        deadlineTime: Time(C.deadlineTime),
        finalInputDate: Date(C.finalInputDate),
        finalInputTime: Time(C.finalInputTime),
        amountClaimed: NumOrNull(C.amountClaimed),
        amountApproved: NumOrNull(C.amountApproved),
        credits: Arr(C.credits).map(function (X) {
          return {
            id: Str(X.id) || U.uid('cr'),
            date: Date(X.date),
            amount: NumOrNull(X.amount) || 0,
            kind: Str(X.kind, 'payout'),
            note: Str(X.note)
          };
        }),
        awaiting: Valid('awaiting', C.awaiting, ''),
        lastContact: Date(C.lastContact),
        nextFollowUp: Date(C.nextFollowUp),
        assigneeId: Str(C.assigneeId),
        priority: Valid('priority', C.priority, 'medium'),
        history: Arr(C.history).map(NormEntry),
        attachments: Arr(C.attachments).map(NormAttachment),
        links: NormLinks(C.links),
        archived: Bool(C.archived)
      }, C);
    },
    event: function (E) {
      var Start = Date(E.start) || U.today();
      var End = Date(E.end);
      return Stamp({
        id: Str(E.id) || U.uid('evt'),
        title: Str(E.title, 'Untitled').trim() || 'Untitled',
        type: Valid('eventType', E.type, 'other'),
        start: Start,
        end: End && End >= Start ? End : Start,
        allDay: E.allDay !== false || !Time(E.startTime),
        startTime: Time(E.startTime),
        endTime: Time(E.endTime),
        staffIds: StrArr(E.staffIds),
        propertyId: Str(E.propertyId),
        location: Str(E.location),
        notes: Str(E.notes),
        color: Str(E.color),
        holidayStatus: E.type === 'holiday' ? Valid('holidayStatus', E.holidayStatus, 'pending') : '',
        recurrence: NormRecurrence(E.recurrence),
        reminderDays: NumOrNull(E.reminderDays),
        attachments: Arr(E.attachments).map(NormAttachment),
        links: NormLinks(E.links),
        exceptions: StrArr(E.exceptions)
      }, E);
    },
    booking: function (B) {
      var Ci = Date(B.checkIn) || U.today();
      var Co = Date(B.checkOut);
      return Stamp({
        id: Str(B.id) || U.uid('bk'),
        propertyId: Str(B.propertyId),
        guestName: Str(B.guestName),
        reservationCode: Str(B.reservationCode),
        platform: Str(B.platform, 'Airbnb'),
        checkIn: Ci,
        checkOut: Co && Co >= Ci ? Co : U.addDays(Ci, 1),
        checkInTime: Time(B.checkInTime),
        checkOutTime: Time(B.checkOutTime),
        guests: NumOrNull(B.guests),
        source: Str(B.source, 'manual'),
        externalId: Str(B.externalId),
        notes: Str(B.notes),
        blocked: Bool(B.blocked),
        turnover: (function (T) {
          T = T || {};
          return {
            status: Valid('turnStatus', T.status, 'pending'),
            staffId: Str(T.staffId),
            companyId: Str(T.companyId),
            time: Time(T.time),
            notes: Str(T.notes)
          };
        })(B.turnover),
        attachments: Arr(B.attachments).map(NormAttachment),
        links: NormLinks(B.links)
      }, B);
    },
    note: function (N) {
      return Stamp({
        id: Str(N.id) || U.uid('note'),
        title: Str(N.title),
        body: Str(N.body),
        date: Date(N.date),
        tags: StrArr(N.tags),
        done: Bool(N.done),
        pinned: Bool(N.pinned)
      }, N);
    },
    template: function (T) {
      return {
        id: Str(T.id) || U.uid('tpl'),
        kind: TEMPLATE_KINDS.indexOf(T.kind) !== -1 ? T.kind : 'task',
        name: Str(T.name, 'Template'),
        data: T.data && typeof T.data === 'object' ? T.data : {}
      };
    },
    activity: function (A) {
      return {
        id: Str(A.id) || U.uid('act'),
        at: Str(A.at, U.NowISO()),
        by: Str(A.by),
        action: Str(A.action),
        entity: Str(A.entity),
        entityId: Str(A.entityId),
        label: Str(A.label),
        detail: Str(A.detail)
      };
    }
  };
  var COLLECTIONS = {
    staff: 'staff',
    companies: 'company',
    properties: 'property',
    tasks: 'task',
    maintenance: 'maintenance',
    claims: 'claim',
    events: 'event',
    bookings: 'booking',
    notes: 'note',
    templates: 'template',
    activity: 'activity'
  };
  function Normalize(S) {
    var Out = EmptyState();
    if (!S || typeof S !== 'object') return Out;
    Object.keys(COLLECTIONS).forEach(function (K) {
      Out[K] = Arr(S[K]).filter(function (X) {
        return X && typeof X === 'object';
      }).map(Norm[COLLECTIONS[K]]);
    });
    var Ds = DefaultSettings(),
      Ss = S.settings && typeof S.settings === 'object' ? S.settings : {};
    Object.keys(Ds).forEach(function (K) {
      if (K === 'notify' || K === 'stale' || K === 'warn') Out.settings[K] = Object.assign({}, Ds[K], Ss[K] && typeof Ss[K] === 'object' ? Ss[K] : {});
      if (K === 'notify') Object.keys(Out.settings.notify).forEach(function (T) {
        if (Out.settings.notify[T] === 'urgent' && !CanBeUrgent[T]) Out.settings.notify[T] = 'off';
      });else if (typeof Ss[K] === typeof Ds[K]) Out.settings[K] = Ss[K];
    });
    Out.snoozed = S.snoozed && typeof S.snoozed === 'object' ? S.snoozed : {};
    Out.ui = Object.assign(Out.ui, S.ui && typeof S.ui === 'object' ? S.ui : {});
    if (!Out.ui.filters || typeof Out.ui.filters !== 'object') Out.ui.filters = {};
    if (!Out.ui.cal || typeof Out.ui.cal !== 'object') Out.ui.cal = {};
    Out.staff.forEach(function (P, I) {
      if (!P.color) P.color = StaffColours[I % StaffColours.length];
    });
    return Out;
  }
  var KeepFalse = {
    active: 1,
    allDay: 1
  };
  function Lean(V, Key) {
    if (Array.isArray(V)) {
      var A = [];
      V.forEach(function (X) {
        var Y = Lean(X);
        if (Y !== undefined) A.push(Y);
      });
      return A.length ? A : undefined;
    }
    if (V && typeof V === 'object') {
      if (Key === 'recurrence' && V.freq === 'none') return undefined;
      var O = {},
        Any = false;
      Object.keys(V).forEach(function (K) {
        var Y = Lean(V[K], K);
        if (Y !== undefined) {
          O[K] = Y;
          Any = true;
        }
      });
      return Any ? O : undefined;
    }
    if (V === '' || V === null || V === undefined) return undefined;
    if (V === false && !KeepFalse[Key]) return undefined;
    return V;
  }
  function Compact(S) {
    var Out = {};
    Object.keys(S).forEach(function (K) {
      Out[K] = COLLECTIONS[K] && Array.isArray(S[K]) ? S[K].map(function (R) {
        return Lean(R) || {};
      }) : S[K];
    });
    return Out;
  }
  function IsLegacy(S) {
    return !!S && typeof S === 'object' && S.version !== VERSION && ('maintenanceWorkers' in S || 'tasks' in S || 'maintenance' in S || 'notes' in S || 'events' in S);
  }
  function SplitWorker(W) {
    var Parts = String(W || '').split(/\s+-\s+/);
    if (Parts.length >= 2) return {
      contact: Parts[0].trim(),
      company: Parts.slice(1).join(' - ').trim()
    };
    return {
      contact: '',
      company: String(W || '').trim()
    };
  }
  function MigrateLegacy(Old) {
    var S = EmptyState();
    var PendingFiles = [];
    var Created = U.NowISO();
    var CompanyByWorker = {};
    var Workers = Arr(Old.maintenanceWorkers).concat(Arr(Old.maintenance).map(function (M) {
      return M && M.worker;
    }));
    Workers.forEach(function (W) {
      if (typeof W !== 'string' || !W.trim() || CompanyByWorker[W]) return;
      var P = SplitWorker(W);
      var Co = Norm.company({
        name: P.company || P.contact,
        contact: P.contact,
        notes: 'Added from the old worker list: "' + W + '"'
      });
      CompanyByWorker[W] = Co.id;
      S.companies.push(Co);
    });
    var REPEAT = {
      daily: ['daily', 1],
      weekly: ['weekly', 1],
      biweekly: ['weekly', 2],
      monthly: ['monthly', 1],
      yearly: ['monthly', 12]
    };
    Arr(Old.tasks).forEach(function (T) {
      if (!T || typeof T !== 'object') return;
      var Tags = StrArr(T.tags);
      if (!Tags.length && T.tag) Tags = [T.tag];
      var Rep = REPEAT[T.repeat];
      S.tasks.push(Norm.task({
        id: T.id,
        title: T.name,
        description: T.notes,
        priority: T.priority === 'critical' ? 'urgent' : T.priority,
        status: T.closed ? 'completed' : 'not_started',
        due: T.due,
        tags: Tags,
        recurrence: Rep ? {
          freq: Rep[0],
          interval: Rep[1]
        } : null,
        completedAt: T.closed ? Str(T.closedAt, Created) : '',
        created: T.created,
        updated: T.updated
      }));
    });
    Arr(Old.events).forEach(function (E) {
      if (!E || typeof E !== 'object') return;
      var Tags = StrArr(E.tags);
      if (!Tags.length && E.tag) Tags = [E.tag];
      var Type = Tags.indexOf('Maintenance') !== -1 ? 'maintenance' : 'other';
      S.events.push(Norm.event({
        id: E.id,
        title: E.name,
        type: Type,
        start: E.start,
        end: E.end,
        color: E.color,
        notes: E.notes + (Tags.length ? (E.notes ? '\n' : '') + 'Tags: ' + Tags.join(', ') : ''),
        created: E.created,
        updated: E.updated
      }));
    });
    Arr(Old.notes).forEach(function (N) {
      if (!N || typeof N !== 'object') return;
      var Tags = StrArr(N.tags);
      if (!Tags.length && N.tag) Tags = [N.tag];
      S.notes.push(Norm.note({
        id: N.id,
        title: N.title,
        body: N.body,
        date: N.date,
        tags: Tags,
        done: N.done,
        created: N.created,
        updated: N.updated
      }));
    });
    var CLAIM = {
      not_started: 'draft',
      claim_started: 'submitted',
      claim_closed: 'resolved'
    };
    Arr(Old.maintenance).forEach(function (M) {
      if (!M || typeof M !== 'object') return;
      var Att = [];
      var F = M.invoiceFile;
      var AttId = U.uid('att');
      if (F && typeof F === 'object' && typeof F.name === 'string') {
        if (typeof F.dataUrl === 'string') {
          Att.push(NormAttachment({
            id: AttId,
            name: F.name,
            type: F.type,
            kind: 'invoice',
            missing: true,
            note: 'Moving into storage…'
          }));
        } else if (typeof F.driveFileId === 'string') {
          Att.push(NormAttachment({
            id: AttId,
            name: F.name,
            kind: 'invoice',
            missing: true,
            note: 'This file was kept in Google Drive, which Project Manager no longer connects to. Open it from Drive and attach it again if you need it here.'
          }));
        }
      }
      var Cost = NumOrNull(M.cost);
      var HasWork = !!(M.worker || M.invoiceNumber || M.workComplete || M.invoiceReceived);
      if (M.airbnbClaim) {
        var Claim = Norm.claim({
          title: Str(M.description, 'Airbnb claim') || 'Airbnb claim',
          guestName: M.guestName,
          reservationCode: M.reservationNumber,
          incidentDate: M.itemFoundDate,
          checkOut: M.checkoutDate,
          status: CLAIM[M.claimStatus] || 'draft',
          amountClaimed: Cost,
          credits: NumOrNull(M.amountPaid) ? [{
            date: Str(M.updated).slice(0, 10),
            amount: M.amountPaid,
            kind: 'payout',
            note: 'Recorded in the old version'
          }] : [],
          amountApproved: NumOrNull(M.amountPaid),
          attachments: HasWork ? [] : Att,
          history: [{
            kind: 'system',
            text: 'Moved from the old maintenance tracker.'
          }],
          created: M.created,
          updated: M.updated
        });
        if (Claim.status === 'submitted' && !Claim.submittedOn) Claim.submittedOn = Str(M.updated).slice(0, 10);
        S.claims.push(Claim);
        if (!HasWork) {
          if (Att.length && F.dataUrl) PendingFiles.push({
            entity: 'claims',
            id: Claim.id,
            attId: AttId,
            name: F.name,
            type: F.type,
            dataUrl: F.dataUrl
          });
          return;
        }
        var Job = BuildJob(M, Cost, Att, CompanyByWorker);
        Job.links.claims.push(Claim.id);
        Claim.links.maintenance.push(Job.id);
        S.maintenance.push(Job);
        if (Att.length && F.dataUrl) PendingFiles.push({
          entity: 'maintenance',
          id: Job.id,
          attId: AttId,
          name: F.name,
          type: F.type,
          dataUrl: F.dataUrl
        });
        return;
      }
      var J = BuildJob(M, Cost, Att, CompanyByWorker);
      S.maintenance.push(J);
      if (Att.length && F.dataUrl) PendingFiles.push({
        entity: 'maintenance',
        id: J.id,
        attId: AttId,
        name: F.name,
        type: F.type,
        dataUrl: F.dataUrl
      });
    });
    S.activity.push(Norm.activity({
      action: 'migrated',
      entity: 'app',
      label: 'Project Manager',
      detail: 'Data moved from the old version: ' + S.tasks.length + ' tasks, ' + S.maintenance.length + ' maintenance jobs, ' + S.claims.length + ' claims, ' + S.events.length + ' events, ' + S.notes.length + ' notes.'
    }));
    if (Old.startPage === 'maintenance') S.settings.startView = 'maintenance';
    return {
      state: S,
      pendingFiles: PendingFiles
    };
  }
  function BuildJob(M, Cost, Att, CompanyByWorker) {
    var Inv = M.invoiceNumber || M.invoiceReceived ? [{
      number: M.invoiceNumber,
      amount: Cost,
      received: !!M.invoiceReceived,
      date: M.date
    }] : [];
    return Norm.maintenance({
      title: Str(M.description, 'Maintenance job') || 'Maintenance job',
      companyId: CompanyByWorker[M.worker] || '',
      status: M.workComplete ? 'completed' : M.date ? 'scheduled' : 'requested',
      scheduledDate: M.date,
      completedOn: M.workComplete ? M.date || Str(M.updated).slice(0, 10) : '',
      cost: Cost,
      invoices: Inv,
      ownerEmailed: M.ownerEmailed,
      attachments: Att,
      history: [{
        kind: 'system',
        text: 'Moved from the old maintenance tracker.'
      }],
      created: M.created,
      updated: M.updated
    });
  }
  PM.data = {
    VERSION: VERSION,
    V: V,
    VMAP: VMAP,
    OpenClaim: OpenClaim,
    AwaitingAirbnb: AwaitingAirbnb,
    CanBeUrgent: CanBeUrgent,
    StaffColours: StaffColours,
    TEMPLATE_KINDS: TEMPLATE_KINDS,
    STARTERS: STARTERS,
    COLLECTIONS: COLLECTIONS,
    label: Label,
    valid: Valid,
    norm: Norm,
    normalize: Normalize,
    EmptyState: EmptyState,
    DefaultSettings: DefaultSettings,
    compact: Compact,
    IsLegacy: IsLegacy,
    MigrateLegacy: MigrateLegacy,
    SplitWorker: SplitWorker,
    NormAttachment: NormAttachment
  };
})(typeof window !== 'undefined' ? window : globalThis);
