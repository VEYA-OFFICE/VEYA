(function (Root) {
  'use strict';

  var PM = Root.PM = Root.PM || {};
  var U = PM.util,
    D = PM.data;
  function S() {
    return PM.store.get();
  }
  var UnitSource = function () {
    return {
      units: [],
      buildings: []
    };
  };
  function SetUnitSource(Fn) {
    UnitSource = Fn;
    Cache = null;
  }
  var Cache = null,
    CacheStamp = '',
    ById = {};
  function Places() {
    var Ss = S();
    var Stamp = Ss.properties.length + ':' + Ss.properties.map(function (P) {
      return P.updated;
    }).join('');
    if (Cache && CacheStamp === Stamp) return Cache;
    var Out = [];
    var Src = {
      units: [],
      buildings: []
    };
    try {
      Src = UnitSource() || Src;
    } catch (E) {}
    var Bmap = {};
    (Src.buildings || []).forEach(function (B) {
      if (B && B.id) Bmap[B.id] = B;
    });
    (Src.units || []).forEach(function (U) {
      if (!U || !U.id) return;
      var B = U.buildingId && Bmap[U.buildingId];
      Out.push({
        id: 'up:' + U.id,
        name: (U.unitNo ? U.unitNo + ' · ' : '') + (U.name || 'Untitled unit'),
        group: B ? B.name || 'Untitled building' : '',
        groupId: B ? 'upb:' + B.id : '',
        address: U.address || B && B.address || '',
        source: 'unit-profiles'
      });
    });
    Ss.properties.forEach(function (P) {
      Out.push({
        id: P.id,
        name: P.name,
        group: P.group,
        groupId: P.group ? 'grp:' + P.group.toLowerCase() : '',
        address: P.address,
        source: 'local'
      });
    });
    Out.sort(function (A, B) {
      return (A.group || A.name).localeCompare(B.group || B.name) || A.name.localeCompare(B.name);
    });
    Cache = Out;
    CacheStamp = Stamp;
    ById = {};
    Out.forEach(function (P) {
      ById[P.id] = P;
    });
    return Out;
  }
  function InvalidatePlaces() {
    Cache = null;
  }
  function Place(Id) {
    if (!Id) return null;
    Places();
    return ById[Id] || null;
  }
  function PlaceName(Id) {
    var P = Place(Id);
    if (P) return P.group && P.name.indexOf(P.group) === -1 ? P.name + ' (' + P.group + ')' : P.name;
    return Id ? 'Removed property' : '';
  }
  function PlaceShort(Id) {
    var P = Place(Id);
    return P ? P.name : Id ? 'Removed property' : '';
  }
  function Groups() {
    var Seen = {},
      Out = [];
    Places().forEach(function (P) {
      if (P.groupId && !Seen[P.groupId]) {
        Seen[P.groupId] = 1;
        Out.push({
          id: P.groupId,
          name: P.group
        });
      }
    });
    return Out;
  }
  function PlaceMatches(PlaceId, FilterId) {
    if (!FilterId) return true;
    if (PlaceId === FilterId) return true;
    var P = Place(PlaceId);
    return !!(P && P.groupId === FilterId);
  }
  function Staff(Id) {
    return PM.store.find('staff', Id);
  }
  function StaffName(Id) {
    var P = Staff(Id);
    return P ? P.name : Id ? 'Former staff' : '';
  }
  function Company(Id) {
    return PM.store.find('companies', Id);
  }
  function CompanyName(Id) {
    var C = Company(Id);
    return C ? C.name : Id ? 'Removed company' : '';
  }
  function ActiveStaff() {
    return S().staff.filter(function (P) {
      return P.active;
    });
  }
  function LastUpdate(R) {
    var T = R.updated || R.created || '';
    (R.history || []).concat(R.comments || []).forEach(function (H) {
      if (H.at > T) T = H.at;
    });
    return T;
  }
  function DaysSince(Iso) {
    if (!Iso) return Infinity;
    return U.diffDays(U.ToISO(new Date(Iso)), U.today());
  }
  function TaskOpen(T) {
    return T.status !== 'completed' && !T.archived;
  }
  function TaskOverdue(T) {
    return !!(TaskOpen(T) && T.due && (T.due < U.today() || T.dueTime && T.due === U.today() && Urgency(T.due, T.dueTime).tier === 'past'));
  }
  var TierLevel = {
    now: 'urgent',
    soon: 'warning',
    notice: 'info'
  };
  function DeadlineAt(D, T) {
    var P = D.split('-'),
      H = 23,
      M = 59,
      Sec = 59;
    if (T) {
      var Q = T.split(':');
      H = +Q[0];
      M = +Q[1];
      Sec = 0;
    }
    return new Date(+P[0], +P[1] - 1, +P[2], H, M, Sec);
  }
  function Urgency(D, T, Now) {
    if (!D) return null;
    var W = S().settings.warn;
    var Ms = DeadlineAt(D, T) - (Now || U.now()),
      Hours = Ms / 36e5,
      Days = U.diffDays(U.today(), D);
    var Tier = Ms < 0 ? 'past' : Hours <= W.nowHours ? 'now' : Days <= W.soon ? 'soon' : Days <= W.notice ? 'notice' : '';
    return {
      tier: Tier,
      level: TierLevel[Tier] || '',
      hours: Hours,
      days: Days
    };
  }
  function StepOf(U) {
    return U && U.tier !== 'past' ? U.tier : '';
  }
  function UrgencyText(U) {
    if (!U) return '';
    if (U.tier === 'past') return U.days === 0 ? 'Passed' : U.days === -1 ? 'Yesterday' : Math.abs(U.days) + ' days ago';
    if (U.tier === 'now') {
      var Mins = Math.max(1, Math.floor(U.hours * 60));
      if (Mins < 60) return Mins + ' min left';
      return Math.floor(Mins / 60) + 'h' + (Mins < 180 && Mins % 60 ? ' ' + Mins % 60 + 'm' : '') + ' left';
    }
    if (U.days === 0) return 'Today';
    if (U.days === 1) return 'Tomorrow';
    return 'In ' + U.days + ' days';
  }
  function JobOpen(M) {
    return M.status !== 'completed' && M.status !== 'cancelled' && !M.archived;
  }
  function JobOverdue(M) {
    return JobOpen(M) && M.scheduledDate && (M.scheduledEnd || M.scheduledDate) < U.today();
  }
  function JobOutstanding(M) {
    var T = 0;
    M.invoices.forEach(function (I) {
      if (!I.paid && I.amount) T += I.amount;
    });
    return T;
  }
  function JobCost(M) {
    if (M.cost != null) return M.cost;
    var T = 0,
      Any = false;
    M.invoices.forEach(function (I) {
      if (I.amount != null) {
        T += I.amount;
        Any = true;
      }
    });
    return Any ? T : null;
  }
  function ClaimOpen(C) {
    return !!D.OpenClaim[C.status] && !C.archived;
  }
  function ClaimDeadline(C) {
    if (C.deadline) return C.deadline;
    if (C.checkOut) return U.addDays(C.checkOut, S().settings.claimWindowDays);
    return '';
  }
  function ClaimDaysLeft(C) {
    var D = ClaimDeadline(C);
    return D ? U.diffDays(U.today(), D) : null;
  }
  function ClaimUrgency(C) {
    return Urgency(ClaimDeadline(C), C.deadlineTime);
  }
  function FinalInputUrgency(C) {
    return Urgency(C.finalInputDate, C.finalInputTime);
  }
  function ClaimCredited(C) {
    return C.credits.reduce(function (T, X) {
      return T + (X.amount || 0);
    }, 0);
  }
  function ClaimMoney(List) {
    var M = {
      count: 0,
      open: 0,
      claimed: 0,
      approved: 0,
      credited: 0,
      pending: 0,
      denied: 0,
      outstanding: 0
    };
    List.forEach(function (C) {
      if (C.archived) return;
      M.count++;
      var Claimed = C.amountClaimed || 0,
        Credited = ClaimCredited(C);
      M.claimed += Claimed;
      M.credited += Credited;
      if (ClaimOpen(C)) M.open++;
      if (C.status === 'approved' || C.status === 'resolved') {
        var Appr = C.amountApproved != null ? C.amountApproved : C.status === 'resolved' ? Credited : Claimed;
        M.approved += Appr;
        if (Appr > Credited) M.outstanding += Appr - Credited;
      } else if (C.status === 'denied') {
        M.denied += Claimed;
      } else {
        M.pending += Claimed;
      }
    });
    return M;
  }
  function NextDate(D, R) {
    if (!D || !R || R.freq === 'none') return '';
    var N = R.interval || 1;
    if (R.freq === 'daily') return U.addDays(D, N);
    if (R.freq === 'weekly') return U.addDays(D, 7 * N);
    if (R.freq === 'monthly') return U.addMonths(D, N);
    return '';
  }
  function NthRepeat(Anchor, R, K) {
    var N = R.interval || 1;
    if (R.freq === 'daily') return U.addDays(Anchor, K * N);
    if (R.freq === 'weekly') return U.addDays(Anchor, 7 * K * N);
    if (R.freq === 'monthly') return U.addMonths(Anchor, K * N);
    return '';
  }
  function FirstK(Anchor, R, D) {
    if (!D || D <= Anchor) return 0;
    var N = R.interval || 1;
    if (R.freq === 'daily' || R.freq === 'weekly') return Math.max(0, Math.floor(U.diffDays(Anchor, D) / ((R.freq === 'daily' ? 1 : 7) * N)) - 1);
    var A = U.parse(Anchor),
      B = U.parse(D);
    return Math.max(0, Math.floor(((B.getFullYear() - A.getFullYear()) * 12 + B.getMonth() - A.getMonth()) / N) - 1);
  }
  function RepeatAfter(Anchor, R, After) {
    if (!Anchor || !R || R.freq === 'none') return '';
    for (var K = FirstK(Anchor, R, After), G = 0; G < 400; K++, G++) {
      var D = NthRepeat(Anchor, R, K);
      if (D > After) return D;
    }
    return '';
  }
  function IsRepeatOf(Anchor, R, D) {
    return !!Anchor && (D === Anchor || RepeatAfter(Anchor, R, U.addDays(D, -1)) === D);
  }
  function Occurrences(Ev, From, To) {
    var Len = U.diffDays(Ev.start, Ev.end) || 0;
    var Out = [];
    if (!Ev.recurrence || Ev.recurrence.freq === 'none') {
      if (U.RangesOverlap(Ev.start, Ev.end, From, To)) Out.push(Ev.start);
      return Out;
    }
    var R = Ev.recurrence,
      Until = R.until || '9999-12-31';
    for (var K = FirstK(Ev.start, R, U.addDays(From, -Len)), G = 0; G < 1000; K++, G++) {
      var D = NthRepeat(Ev.start, R, K);
      if (!D || D > To || D > Until) break;
      if (U.RangesOverlap(D, U.addDays(D, Len), From, To) && Ev.exceptions.indexOf(D) === -1) Out.push(D);
    }
    return Out;
  }
  function BookingsAt(PlaceId) {
    return S().bookings.filter(function (B) {
      return B.propertyId === PlaceId && !B.blocked;
    });
  }
  function OccupiedOn(PlaceId, D) {
    return BookingsAt(PlaceId).filter(function (B) {
      return B.checkIn <= D && D < B.checkOut;
    })[0] || null;
  }
  function SameDayTurns(From, To) {
    var Ss = S(),
      Out = [],
      Ins = {};
    Ss.bookings.forEach(function (B) {
      if (!B.blocked && B.checkIn >= From && B.checkIn <= To) (Ins[B.propertyId + '|' + B.checkIn] = Ins[B.propertyId + '|' + B.checkIn] || []).push(B);
    });
    Ss.bookings.forEach(function (Out1) {
      if (Out1.blocked || Out1.checkOut < From || Out1.checkOut > To) return;
      (Ins[Out1.propertyId + '|' + Out1.checkOut] || []).forEach(function (In1) {
        if (In1 !== Out1) Out.push({
          date: Out1.checkOut,
          propertyId: Out1.propertyId,
          out: Out1,
          in: In1
        });
      });
    });
    return Out;
  }
  var AllStaffLayers = {
    events: 1,
    maintenance: 1,
    tasks: 1,
    claims: 1
  };
  var AllGuestLayers = {
    checkin: 1,
    checkout: 1,
    turnover: 1,
    stays: 1
  };
  function CalendarItems(From, To, Layers) {
    Layers = Layers || Object.assign({}, AllStaffLayers);
    var Ss = S(),
      Out = [];
    if (Layers.events) {
      Ss.events.forEach(function (Ev) {
        if (Ev.type === 'holiday' && Ev.holidayStatus === 'declined') return;
        Occurrences(Ev, From, To).forEach(function (D) {
          var Len = U.diffDays(Ev.start, Ev.end) || 0;
          Out.push({
            key: 'evt:' + Ev.id + ':' + D,
            cal: 'staff',
            kind: 'event',
            type: Ev.type,
            title: Ev.title,
            start: D,
            end: U.addDays(D, Len),
            time: Ev.allDay ? '' : Ev.startTime,
            endTime: Ev.allDay ? '' : Ev.endTime,
            staffIds: Ev.staffIds,
            propertyId: Ev.propertyId,
            ref: {
              coll: 'events',
              id: Ev.id,
              occ: D
            },
            pending: Ev.type === 'holiday' && Ev.holidayStatus === 'pending',
            color: Ev.color,
            repeat: Ev.recurrence.freq !== 'none'
          });
        });
      });
    }
    if (Layers.maintenance) {
      Ss.maintenance.forEach(function (M) {
        if (!M.scheduledDate || M.archived || M.status === 'cancelled') return;
        var End = M.scheduledEnd || M.scheduledDate;
        if (!U.RangesOverlap(M.scheduledDate, End, From, To)) return;
        Out.push({
          key: 'mnt:' + M.id,
          cal: 'staff',
          kind: 'maintenance',
          type: 'maintenance',
          title: M.title,
          start: M.scheduledDate,
          end: End,
          time: M.startTime,
          endTime: M.endTime,
          staffIds: M.staffId ? [M.staffId] : [],
          propertyId: M.propertyId,
          companyId: M.companyId,
          ref: {
            coll: 'maintenance',
            id: M.id
          },
          done: M.status === 'completed',
          urgent: M.urgency === 'emergency' || M.urgency === 'high'
        });
      });
    }
    if (Layers.tasks) {
      Ss.tasks.forEach(function (T) {
        if (!T.due || T.archived || T.due < From || T.due > To) return;
        Out.push({
          key: 'tsk:' + T.id,
          cal: 'staff',
          kind: 'task',
          type: 'task',
          title: T.title,
          start: T.due,
          end: T.due,
          time: T.dueTime,
          staffIds: T.assigneeIds,
          propertyId: T.propertyId,
          ref: {
            coll: 'tasks',
            id: T.id
          },
          done: T.status === 'completed',
          urgent: T.priority === 'urgent',
          tier: TaskOpen(T) ? StepOf(Urgency(T.due, T.dueTime)) : ''
        });
      });
    }
    if (Layers.claims) {
      Ss.claims.forEach(function (C) {
        if (!ClaimOpen(C)) return;
        var Dl = ClaimDeadline(C);
        if (C.status === 'draft' && Dl && Dl >= From && Dl <= To) {
          Out.push({
            key: 'clm-dl:' + C.id,
            cal: 'staff',
            kind: 'claim',
            type: 'deadline',
            title: 'Claim deadline: ' + C.title,
            start: Dl,
            end: Dl,
            time: C.deadlineTime,
            tier: StepOf(ClaimUrgency(C)),
            staffIds: C.assigneeId ? [C.assigneeId] : [],
            propertyId: C.propertyId,
            ref: {
              coll: 'claims',
              id: C.id
            }
          });
        }
        if (C.finalInputDate && C.finalInputDate >= From && C.finalInputDate <= To) {
          Out.push({
            key: 'clm-fi:' + C.id,
            cal: 'staff',
            kind: 'claim',
            type: 'deadline',
            title: 'Final input: ' + C.title,
            start: C.finalInputDate,
            end: C.finalInputDate,
            time: C.finalInputTime,
            tier: C.status !== 'approved' ? StepOf(FinalInputUrgency(C)) : '',
            staffIds: C.assigneeId ? [C.assigneeId] : [],
            propertyId: C.propertyId,
            ref: {
              coll: 'claims',
              id: C.id
            }
          });
        }
        if (C.nextFollowUp && C.nextFollowUp >= From && C.nextFollowUp <= To) {
          Out.push({
            key: 'clm-fu:' + C.id,
            cal: 'staff',
            kind: 'claim',
            type: 'followup',
            title: 'Follow up: ' + C.title,
            start: C.nextFollowUp,
            end: C.nextFollowUp,
            staffIds: C.assigneeId ? [C.assigneeId] : [],
            propertyId: C.propertyId,
            ref: {
              coll: 'claims',
              id: C.id
            }
          });
        }
      });
    }
    var Turns = null;
    if (Layers.checkin || Layers.checkout || Layers.turnover || Layers.stays) {
      Turns = {};
      SameDayTurns(From, To).forEach(function (T) {
        Turns[T.propertyId + '|' + T.date] = T;
      });
      Ss.bookings.forEach(function (B) {
        if (!U.RangesOverlap(B.checkIn, B.checkOut, From, To)) return;
        var Who = B.blocked ? 'Blocked' : B.guestName || 'Guest';
        if (Layers.stays && U.diffDays(B.checkIn, B.checkOut) > 1) {
          Out.push({
            key: 'stay:' + B.id,
            cal: 'guest',
            kind: 'stay',
            type: B.blocked ? 'blocked' : 'stay',
            title: Who,
            start: B.checkIn,
            end: U.addDays(B.checkOut, -1),
            propertyId: B.propertyId,
            ref: {
              coll: 'bookings',
              id: B.id
            }
          });
        }
        if (B.blocked) return;
        if (Layers.checkin && B.checkIn >= From && B.checkIn <= To) {
          Out.push({
            key: 'in:' + B.id,
            cal: 'guest',
            kind: 'checkin',
            type: 'checkin',
            title: 'Check-in: ' + Who,
            start: B.checkIn,
            end: B.checkIn,
            time: B.checkInTime,
            propertyId: B.propertyId,
            ref: {
              coll: 'bookings',
              id: B.id
            },
            sameDay: !!Turns[B.propertyId + '|' + B.checkIn]
          });
        }
        if (B.checkOut >= From && B.checkOut <= To) {
          if (Layers.checkout) Out.push({
            key: 'out:' + B.id,
            cal: 'guest',
            kind: 'checkout',
            type: 'checkout',
            title: 'Checkout: ' + Who,
            start: B.checkOut,
            end: B.checkOut,
            time: B.checkOutTime,
            propertyId: B.propertyId,
            ref: {
              coll: 'bookings',
              id: B.id
            },
            sameDay: !!Turns[B.propertyId + '|' + B.checkOut]
          });
          if (Layers.turnover) Out.push({
            key: 'turn:' + B.id,
            cal: 'guest',
            kind: 'turnover',
            type: 'turnover',
            title: 'Turnover' + (Turns[B.propertyId + '|' + B.checkOut] ? ' (same-day)' : ''),
            start: B.checkOut,
            end: B.checkOut,
            time: B.turnover.time,
            staffIds: B.turnover.staffId ? [B.turnover.staffId] : [],
            companyId: B.turnover.companyId,
            propertyId: B.propertyId,
            ref: {
              coll: 'bookings',
              id: B.id
            },
            done: B.turnover.status === 'done',
            sameDay: !!Turns[B.propertyId + '|' + B.checkOut]
          });
        }
      });
    }
    Out.sort(function (A, B) {
      return A.start.localeCompare(B.start) || (A.time || '99').localeCompare(B.time || '99') || A.title.localeCompare(B.title);
    });
    return Out;
  }
  function LeaveOn(StaffId, D, IncludePending) {
    return S().events.filter(function (E) {
      if (E.type !== 'holiday' || E.staffIds.indexOf(StaffId) === -1) return false;
      if (E.holidayStatus === 'declined' || !IncludePending && E.holidayStatus !== 'approved') return false;
      return Occurrences(E, D, D).length > 0;
    })[0] || null;
  }
  function OverlapTimes(A, B) {
    var A1 = U.Minutes(A.time),
      A2 = U.Minutes(A.endTime),
      B1 = U.Minutes(B.time),
      B2 = U.Minutes(B.endTime);
    if (A1 == null || B1 == null) return false;
    if (A2 == null || A2 <= A1) A2 = A1 + 60;
    if (B2 == null || B2 <= B1) B2 = B1 + 60;
    return A1 < B2 && B1 < A2;
  }
  function Conflicts(From, To) {
    var Out = [],
      Seen = {};
    function Push(C) {
      if (!Seen[C.key]) {
        Seen[C.key] = 1;
        Out.push(C);
      }
    }
    var GuestsAt = {};
    S().bookings.forEach(function (B) {
      if (B.blocked || B.checkOut < From || B.checkIn > To) return;
      (GuestsAt[B.propertyId] = GuestsAt[B.propertyId] || []).push(B);
      var P = Place(B.propertyId);
      if (P && P.groupId) (GuestsAt[P.groupId] = GuestsAt[P.groupId] || []).push(B);
    });
    var Work = CalendarItems(From, To, {
      events: 1,
      maintenance: 1,
      tasks: 1
    }).filter(function (I) {
      return !I.done && !(I.kind === 'event' && I.type === 'holiday');
    });
    Work.forEach(function (It) {
      var Days = [],
        D = It.start < From ? From : It.start,
        Last = It.end > To ? To : It.end,
        G = 0;
      while (D <= Last && G++ < 62) {
        Days.push(D);
        D = U.addDays(D, 1);
      }
      Days.forEach(function (Day) {
        if (It.propertyId && It.kind !== 'task') {
          (GuestsAt[It.propertyId] || []).forEach(function (B) {
            if (B.checkIn === Day) {
              Push({
                key: 'cf:in:' + It.key + ':' + B.id,
                level: 'urgent',
                date: Day,
                kind: 'guest',
                text: It.title + ' conflicts with same-day check-in at ' + PlaceShort(B.propertyId),
                detail: (B.guestName || 'Guest') + ' checks in' + (B.checkInTime ? ' at ' + U.FmtTime(B.checkInTime) : '') + '.',
                refs: [It.ref, {
                  coll: 'bookings',
                  id: B.id
                }]
              });
            } else if (B.checkIn < Day && Day < B.checkOut) {
              Push({
                key: 'cf:stay:' + It.key + ':' + B.id,
                level: 'warning',
                date: Day,
                kind: 'guest',
                text: It.title + ' is booked while guests are staying at ' + PlaceShort(B.propertyId),
                detail: (B.guestName || 'Guest') + ' is there ' + U.FmtDate(B.checkIn) + ' to ' + U.FmtDate(B.checkOut) + '.',
                refs: [It.ref, {
                  coll: 'bookings',
                  id: B.id
                }]
              });
            }
          });
        }
        (It.staffIds || []).forEach(function (Sid) {
          var Leave = LeaveOn(Sid, Day, true);
          if (!Leave) return;
          var Approved = Leave.holidayStatus === 'approved';
          Push({
            key: 'cf:leave:' + It.key + ':' + Sid + ':' + Day,
            level: Approved ? 'urgent' : 'warning',
            date: Day,
            kind: 'staff',
            text: StaffName(Sid) + ' is ' + (Approved ? 'on leave' : 'asking for leave') + ' when ' + It.title + ' is due',
            detail: 'Leave: ' + U.FmtDate(Leave.start) + (Leave.end !== Leave.start ? ' to ' + U.FmtDate(Leave.end) : '') + '.',
            refs: [It.ref, {
              coll: 'events',
              id: Leave.id
            }]
          });
        });
      });
    });
    var Timed = Work.filter(function (I) {
      return I.time && I.start === I.end;
    });
    for (var I = 0; I < Timed.length; I++) {
      for (var J = I + 1; J < Timed.length; J++) {
        var A = Timed[I],
          B = Timed[J];
        if (A.start !== B.start || !OverlapTimes(A, B)) continue;
        A.staffIds.forEach(function (Sid) {
          if (B.staffIds.indexOf(Sid) === -1) return;
          Push({
            key: 'cf:dbl:' + [A.key, B.key].sort().join('|') + ':' + Sid,
            level: 'warning',
            date: A.start,
            kind: 'staff',
            text: StaffName(Sid) + ' is booked for ' + A.title + ' and ' + B.title + ' at the same time',
            detail: U.FmtTime(A.time) + ' and ' + U.FmtTime(B.time) + ' on ' + U.FmtDate(A.start) + '.',
            refs: [A.ref, B.ref]
          });
        });
      }
    }
    var Rank = {
      urgent: 0,
      warning: 1,
      info: 2
    };
    Out.sort(function (X, Y) {
      return X.date.localeCompare(Y.date) || Rank[X.level] - Rank[Y.level];
    });
    return Out;
  }
  function Alerts(Opts) {
    Opts = Opts || {};
    var Ss = S(),
      St = Ss.settings,
      N = St.notify,
      Today = U.today(),
      Out = [];
    function Allow(Type, Level) {
      var V = Opts.ignoreSettings ? 'on' : N[Type];
      if (V === 'off') return false;
      if (V === 'urgent') return Level === 'urgent';
      return true;
    }
    function Add(A) {
      if (!Allow(A.type, A.level)) return;
      if (!Opts.includeSnoozed && Ss.snoozed[A.key] && Ss.snoozed[A.key] > Today) return;
      Out.push(A);
    }
    Ss.tasks.forEach(function (T) {
      if (!TaskOpen(T)) return;
      var Tu = Urgency(T.due, T.dueTime);
      if (Tu && Tu.tier === 'past') Add({
        key: 'ov:t:' + T.id,
        type: 'overdue',
        level: T.priority === 'urgent' || T.priority === 'high' ? 'urgent' : 'warning',
        tier: 'past',
        title: 'Overdue task: ' + T.title,
        detail: 'Was due ' + U.RelDay(T.due) + (T.dueTime ? ' at ' + U.FmtTime(T.dueTime) : '') + (T.assigneeIds.length ? ' · ' + T.assigneeIds.map(StaffName).join(', ') : ''),
        date: T.due,
        ref: {
          coll: 'tasks',
          id: T.id
        }
      });else if (Tu && Tu.tier) Add({
        key: 'ds:t:' + T.id + ':' + T.due + ':' + Tu.tier,
        type: 'dueSoon',
        level: Tu.level,
        tier: Tu.tier,
        badge: UrgencyText(Tu),
        title: 'Task due ' + (Tu.tier === 'now' ? 'in ' + UrgencyText(Tu).replace(' left', '') : U.RelDay(T.due)) + ': ' + T.title,
        detail: [T.dueTime ? 'Due ' + U.FmtTime(T.dueTime) : '', T.assigneeIds.map(StaffName).join(', ')].filter(Boolean).join(' · '),
        date: T.due,
        ref: {
          coll: 'tasks',
          id: T.id
        }
      });
      var Quiet = DaysSince(LastUpdate(T));
      if (T.status !== 'not_started' || T.priority === 'urgent' || T.priority === 'high') {
        if (Quiet >= St.stale.task && Quiet !== Infinity) Add({
          key: 'st:t:' + T.id + ':' + LastUpdate(T),
          type: 'stale',
          level: 'info',
          title: 'No updates for ' + Quiet + ' days: ' + T.title,
          detail: D.label('taskStatus', T.status),
          date: Today,
          ref: {
            coll: 'tasks',
            id: T.id
          }
        });
      }
    });
    Ss.maintenance.forEach(function (M) {
      if (!JobOpen(M)) return;
      var Urgent = M.urgency === 'emergency' || M.urgency === 'high',
        Mu;
      if (Urgent && (M.status === 'requested' || !M.scheduledDate)) Add({
        key: 'mu:' + M.id + ':' + M.status,
        type: 'maintenance',
        level: 'urgent',
        title: D.label('urgency', M.urgency) + ' maintenance not scheduled: ' + M.title,
        detail: PlaceName(M.propertyId),
        date: M.requestedOn || Today,
        ref: {
          coll: 'maintenance',
          id: M.id
        }
      });
      if (JobOverdue(M)) Add({
        key: 'ov:m:' + M.id,
        type: 'overdue',
        level: Urgent ? 'urgent' : 'warning',
        title: 'Maintenance past its date: ' + M.title,
        detail: 'Booked for ' + U.FmtDate(M.scheduledDate) + ' · still ' + D.label('maintStatus', M.status).toLowerCase(),
        date: M.scheduledDate,
        ref: {
          coll: 'maintenance',
          id: M.id
        }
      });else if (M.scheduledDate && M.scheduledDate >= Today && (Mu = Urgency(M.scheduledDate, M.startTime)) && Mu.tier && Mu.tier !== 'past') Add({
        key: 'ds:m:' + M.id + ':' + M.scheduledDate + ':' + Mu.tier,
        type: 'dueSoon',
        level: Mu.level,
        tier: Mu.tier,
        badge: UrgencyText(Mu),
        title: 'Maintenance ' + U.RelDay(M.scheduledDate) + ': ' + M.title,
        detail: [PlaceName(M.propertyId), CompanyName(M.companyId)].filter(Boolean).join(' · '),
        date: M.scheduledDate,
        ref: {
          coll: 'maintenance',
          id: M.id
        }
      });
      var Quiet = DaysSince(LastUpdate(M));
      if (Quiet >= St.stale.maintenance && Quiet !== Infinity) Add({
        key: 'st:m:' + M.id + ':' + LastUpdate(M),
        type: 'stale',
        level: Urgent ? 'warning' : 'info',
        title: 'No updates for ' + Quiet + ' days: ' + M.title,
        detail: D.label('maintStatus', M.status),
        date: Today,
        ref: {
          coll: 'maintenance',
          id: M.id
        }
      });
      M.reminders.forEach(function (R) {
        if (!R.done && R.date && R.date <= Today) Add({
          key: 'rm:m:' + M.id + ':' + R.id,
          type: 'reminders',
          level: R.date < Today ? 'warning' : 'info',
          title: 'Reminder: ' + (R.text || M.title),
          detail: M.title + ' · ' + U.RelDay(R.date),
          date: R.date,
          ref: {
            coll: 'maintenance',
            id: M.id
          }
        });
      });
    });
    Ss.claims.forEach(function (C) {
      if (!ClaimOpen(C)) return;
      var Dl = ClaimDeadline(C),
        Cu = ClaimUrgency(C);
      if (C.status === 'draft' && Cu) {
        var By = U.FmtDate(Dl, {
          weekday: true
        }) + (C.deadlineTime ? ' at ' + U.FmtTime(C.deadlineTime) : '');
        if (Cu.tier === 'past') Add({
          key: 'cd:x:' + C.id,
          type: 'claimDeadline',
          level: 'urgent',
          tier: 'past',
          title: 'Claim window closed: ' + C.title,
          detail: 'The deadline was ' + U.FmtDate(Dl) + '. It was never submitted.',
          date: Dl,
          ref: {
            coll: 'claims',
            id: C.id
          }
        });else if (Cu.tier) Add({
          key: 'cd:' + C.id + ':' + Dl + ':' + Cu.tier,
          type: 'claimDeadline',
          level: Cu.level,
          tier: Cu.tier,
          badge: UrgencyText(Cu),
          title: (Cu.tier === 'now' ? UrgencyText(Cu) : Cu.days === 0 ? 'Last day' : Cu.days + (Cu.days === 1 ? ' day' : ' days') + ' left') + ' to submit: ' + C.title,
          detail: 'Deadline ' + By + (C.guestName ? ' · ' + C.guestName : ''),
          date: Dl,
          ref: {
            coll: 'claims',
            id: C.id
          }
        });
      }
      var Fu = C.status !== 'approved' ? FinalInputUrgency(C) : null;
      if (Fu) {
        var Fby = U.FmtDate(C.finalInputDate, {
          weekday: true
        }) + (C.finalInputTime ? ' at ' + U.FmtTime(C.finalInputTime) : '');
        if (Fu.tier === 'past') Add({
          key: 'fi:x:' + C.id,
          type: 'claimDeadline',
          level: 'warning',
          tier: 'past',
          title: 'Final input date passed: ' + C.title,
          detail: 'It was ' + Fby + '.',
          date: C.finalInputDate,
          ref: {
            coll: 'claims',
            id: C.id
          }
        });else if (Fu.tier) Add({
          key: 'fi:' + C.id + ':' + C.finalInputDate + ':' + Fu.tier,
          type: 'claimDeadline',
          level: Fu.level,
          tier: Fu.tier,
          badge: UrgencyText(Fu),
          title: (Fu.tier === 'now' ? 'Final input closes, ' + UrgencyText(Fu) : Fu.days === 0 ? 'Today is the final input date' : 'Final input ' + U.RelDay(C.finalInputDate)) + ': ' + C.title,
          detail: 'Send any last evidence or replies by ' + Fby + '.',
          date: C.finalInputDate,
          ref: {
            coll: 'claims',
            id: C.id
          }
        });
      }
      if (D.AwaitingAirbnb[C.status] || C.awaiting === 'airbnb') {
        var Since = C.lastContact || C.submittedOn || (C.updated || '').slice(0, 10);
        var Due = C.nextFollowUp || (Since ? U.addDays(Since, St.followUpDays) : '');
        if (Due && Due <= Today) Add({
          key: 'fu:' + C.id + ':' + Due,
          type: 'claimFollowUp',
          level: U.diffDays(Due, Today) >= St.followUpDays ? 'warning' : 'info',
          title: 'Follow up with Airbnb: ' + C.title,
          detail: (C.caseNumber ? 'Case ' + C.caseNumber + ' · ' : '') + (Since ? 'last contact ' + U.RelDay(Since) : 'no contact logged'),
          date: Due,
          ref: {
            coll: 'claims',
            id: C.id
          }
        });
      }
      var Quiet = DaysSince(LastUpdate(C));
      if (Quiet >= St.stale.claim && Quiet !== Infinity) Add({
        key: 'st:c:' + C.id + ':' + LastUpdate(C),
        type: 'stale',
        level: 'info',
        title: 'No updates for ' + Quiet + ' days: ' + C.title,
        detail: D.label('claimStatus', C.status),
        date: Today,
        ref: {
          coll: 'claims',
          id: C.id
        }
      });
    });
    Ss.events.forEach(function (E) {
      if (E.reminderDays != null) {
        Occurrences(E, Today, U.addDays(Today, Math.max(0, E.reminderDays))).forEach(function (Dd) {
          var Remind = U.addDays(Dd, -E.reminderDays);
          if (Remind <= Today && Dd >= Today) Add({
            key: 'rm:e:' + E.id + ':' + Dd,
            type: 'reminders',
            level: 'info',
            title: 'Coming up ' + U.RelDay(Dd) + ': ' + E.title,
            detail: [D.label('eventType', E.type), E.staffIds.map(StaffName).join(', ')].filter(Boolean).join(' · '),
            date: Dd,
            ref: {
              coll: 'events',
              id: E.id
            }
          });
        });
      }
      if (E.type === 'holiday' && E.holidayStatus === 'pending' && E.end >= Today) Add({
        key: 'hol:' + E.id,
        type: 'holidays',
        level: U.diffDays(Today, E.start) <= 7 ? 'warning' : 'info',
        title: 'Leave request: ' + (E.staffIds.map(StaffName).join(', ') || 'Staff'),
        detail: U.FmtDate(E.start) + (E.end !== E.start ? ' to ' + U.FmtDate(E.end) : '') + ' · waiting for a decision',
        date: E.start,
        ref: {
          coll: 'events',
          id: E.id
        }
      });
    });
    Conflicts(Today, U.addDays(Today, 30)).forEach(function (C) {
      Add({
        key: C.key,
        type: 'conflicts',
        level: C.level,
        title: C.text,
        detail: U.FmtDate(C.date, {
          weekday: true
        }) + ' · ' + C.detail,
        date: C.date,
        ref: C.refs[0],
        refs: C.refs
      });
    });
    SameDayTurns(Today, U.addDays(Today, 7)).forEach(function (T) {
      Add({
        key: 'sdt:' + T.out.id + ':' + T.in.id,
        type: 'sameDayTurns',
        level: T.date === Today ? 'warning' : 'info',
        title: 'Same-day turnover ' + U.RelDay(T.date) + ' at ' + PlaceShort(T.propertyId),
        detail: (T.out.guestName || 'Guest') + ' out' + (T.out.checkOutTime ? ' ' + U.FmtTime(T.out.checkOutTime) : '') + ', ' + (T.in.guestName || 'guest') + ' in' + (T.in.checkInTime ? ' ' + U.FmtTime(T.in.checkInTime) : ''),
        date: T.date,
        ref: {
          coll: 'bookings',
          id: T.in.id
        }
      });
    });
    var Rank = {
      urgent: 0,
      warning: 1,
      info: 2
    };
    Out.sort(function (A, B) {
      return Rank[A.level] - Rank[B.level] || (A.date || '').localeCompare(B.date || '');
    });
    return Out;
  }
  function Matches(Coll, R, F) {
    F = F || {};
    if (F.property && !PlaceMatches(R.propertyId, F.property)) return false;
    if (F.staff) {
      var Who = Coll === 'tasks' ? R.assigneeIds : Coll === 'maintenance' ? [R.staffId] : Coll === 'claims' ? [R.assigneeId] : Coll === 'events' ? R.staffIds : Coll === 'bookings' ? [R.turnover.staffId] : [];
      if (F.staff === '__none' ? Who.filter(Boolean).length : Who.indexOf(F.staff) === -1) return false;
    }
    if (F.status) {
      if (F.status === '__open') {
        if (Coll === 'tasks' && !TaskOpen(R)) return false;
        if (Coll === 'maintenance' && !JobOpen(R)) return false;
        if (Coll === 'claims' && !ClaimOpen(R)) return false;
      } else if (R.status !== F.status) return false;
    }
    if (F.from || F.to) {
      var D1, D2;
      if (Coll === 'tasks') {
        D1 = D2 = R.due;
      } else if (Coll === 'maintenance') {
        D1 = R.scheduledDate || R.requestedOn || (R.created || '').slice(0, 10);
        D2 = R.scheduledEnd || D1;
      } else if (Coll === 'claims') {
        D1 = R.checkOut || R.incidentDate || (R.created || '').slice(0, 10);
        D2 = D1;
      } else if (Coll === 'bookings') {
        D1 = R.checkIn;
        D2 = R.checkOut;
      } else if (Coll === 'events') {
        D1 = R.start;
        D2 = R.end;
      } else {
        D1 = D2 = (R.created || '').slice(0, 10);
      }
      if (!D1) return false;
      if (!U.RangesOverlap(D1, D2, F.from || '0000-01-01', F.to || '9999-12-31')) return false;
    }
    return true;
  }
  function Search(Q) {
    Q = String(Q || '').trim().toLowerCase();
    if (Q.length < 2) return [];
    var Ss = S(),
      Out = [];
    var Words = Q.split(/\s+/);
    function Hit(Text) {
      Text = Text.toLowerCase();
      return Words.every(function (W) {
        return Text.indexOf(W) !== -1;
      });
    }
    function Each(Coll, Kind, TextFn, SubFn) {
      Ss[Coll].forEach(function (R) {
        var T = TextFn(R);
        if (Hit(T)) Out.push({
          coll: Coll,
          id: R.id,
          kind: Kind,
          title: PM.store.TitleOf(Coll, R),
          sub: SubFn(R)
        });
      });
    }
    Each('claims', 'Claim', function (C) {
      return [C.title, C.description, C.guestName, C.reservationCode, C.caseNumber, PlaceName(C.propertyId), D.label('claimStatus', C.status), C.history.map(function (H) {
        return H.text;
      }).join(' ')].join(' ');
    }, function (C) {
      return [D.label('claimStatus', C.status), C.caseNumber && 'Case ' + C.caseNumber, C.guestName].filter(Boolean).join(' · ');
    });
    Each('tasks', 'Task', function (T) {
      return [T.title, T.description, T.tags.join(' '), T.assigneeIds.map(StaffName).join(' '), PlaceName(T.propertyId), T.comments.map(function (H) {
        return H.text;
      }).join(' ')].join(' ');
    }, function (T) {
      return [D.label('taskStatus', T.status), T.due && 'due ' + U.FmtDate(T.due), T.assigneeIds.map(StaffName).join(', ')].filter(Boolean).join(' · ');
    });
    Each('maintenance', 'Maintenance', function (M) {
      return [M.title, M.description, M.location, M.category, PlaceName(M.propertyId), CompanyName(M.companyId), M.invoices.map(function (I) {
        return I.number;
      }).join(' ')].join(' ');
    }, function (M) {
      return [D.label('maintStatus', M.status), PlaceName(M.propertyId), CompanyName(M.companyId)].filter(Boolean).join(' · ');
    });
    Each('companies', 'Company', function (C) {
      return [C.name, C.trade, C.contact, C.phone, C.email, C.notes].join(' ');
    }, function (C) {
      return [C.trade, C.contact, C.phone].filter(Boolean).join(' · ');
    });
    Each('staff', 'Staff', function (P) {
      return [P.name, P.role, P.email, P.phone].join(' ');
    }, function (P) {
      return [P.role, P.email].filter(Boolean).join(' · ');
    });
    Each('bookings', 'Booking', function (B) {
      return [B.guestName, B.reservationCode, B.platform, PlaceName(B.propertyId), B.notes].join(' ');
    }, function (B) {
      return PlaceName(B.propertyId) + ' · ' + U.FmtDate(B.checkIn) + ' to ' + U.FmtDate(B.checkOut);
    });
    Each('events', 'Event', function (E) {
      return [E.title, E.notes, E.location, D.label('eventType', E.type), E.staffIds.map(StaffName).join(' '), PlaceName(E.propertyId)].join(' ');
    }, function (E) {
      return D.label('eventType', E.type) + ' · ' + U.FmtDate(E.start);
    });
    Each('notes', 'Note', function (N) {
      return [N.title, N.body, N.tags.join(' ')].join(' ');
    }, function (N) {
      return N.date ? U.FmtDate(N.date) : '';
    });
    Places().forEach(function (P) {
      if (Hit([P.name, P.group, P.address].join(' '))) Out.push({
        coll: 'places',
        id: P.id,
        kind: 'Property',
        title: P.name,
        sub: [P.group, P.address].filter(Boolean).join(' · ')
      });
    });
    return Out.slice(0, 80);
  }
  function Workload(From) {
    var Ss = S(),
      Today = U.today(),
      Since = From || U.addDays(Today, -30),
      WeekEnd = U.addDays(Today, 6);
    var Rows = Ss.staff.filter(function (P) {
      return P.active;
    }).map(function (P) {
      return {
        staff: P,
        open: 0,
        overdue: 0,
        waiting: 0,
        urgent: 0,
        done: 0,
        jobs: 0,
        claims: 0,
        events: 0,
        onLeave: !!LeaveOn(P.id, Today)
      };
    });
    var By = U.ByKey(Rows.map(function (R) {
      return {
        id: R.staff.id,
        row: R
      };
    }));
    var None = {
      staff: {
        id: '',
        name: 'Not assigned',
        color: '#8797b4'
      },
      open: 0,
      overdue: 0,
      waiting: 0,
      urgent: 0,
      done: 0,
      jobs: 0,
      claims: 0,
      events: 0
    };
    Ss.tasks.forEach(function (T) {
      var Targets = T.assigneeIds.length ? T.assigneeIds.map(function (Id) {
        return By[Id] && By[Id].row;
      }).filter(Boolean) : [None];
      Targets.forEach(function (R) {
        if (TaskOpen(T)) {
          R.open++;
          if (TaskOverdue(T)) R.overdue++;
          if (T.status === 'waiting') R.waiting++;
          if (T.priority === 'urgent') R.urgent++;
        } else if (T.completedAt && T.completedAt.slice(0, 10) >= Since) R.done++;
      });
    });
    Ss.maintenance.forEach(function (M) {
      if (JobOpen(M) && M.staffId && By[M.staffId]) By[M.staffId].row.jobs++;
    });
    Ss.claims.forEach(function (C) {
      if (ClaimOpen(C) && C.assigneeId && By[C.assigneeId]) By[C.assigneeId].row.claims++;
    });
    CalendarItems(Today, WeekEnd, {
      events: 1
    }).forEach(function (I) {
      I.staffIds.forEach(function (Id) {
        if (By[Id] && I.type !== 'holiday') By[Id].row.events++;
      });
    });
    if (None.open || None.done) Rows.push(None);
    return Rows;
  }
  PM.model = {
    SetUnitSource: SetUnitSource,
    places: Places,
    place: Place,
    PlaceName: PlaceName,
    PlaceShort: PlaceShort,
    Groups: Groups,
    PlaceMatches: PlaceMatches,
    InvalidatePlaces: InvalidatePlaces,
    staff: Staff,
    StaffName: StaffName,
    company: Company,
    companyName: CompanyName,
    ActiveStaff: ActiveStaff,
    LastUpdate: LastUpdate,
    DaysSince: DaysSince,
    TaskOpen: TaskOpen,
    TaskOverdue: TaskOverdue,
    JobOpen: JobOpen,
    JobOverdue: JobOverdue,
    JobOutstanding: JobOutstanding,
    JobCost: JobCost,
    urgency: Urgency,
    UrgencyText: UrgencyText,
    DeadlineAt: DeadlineAt,
    TierLevel: TierLevel,
    ClaimOpen: ClaimOpen,
    claimDeadline: ClaimDeadline,
    ClaimDaysLeft: ClaimDaysLeft,
    ClaimUrgency: ClaimUrgency,
    FinalInputUrgency: FinalInputUrgency,
    ClaimCredited: ClaimCredited,
    ClaimMoney: ClaimMoney,
    NextDate: NextDate,
    RepeatAfter: RepeatAfter,
    IsRepeatOf: IsRepeatOf,
    Occurrences: Occurrences,
    OccupiedOn: OccupiedOn,
    sameDayTurns: SameDayTurns,
    BookingsAt: BookingsAt,
    CalendarItems: CalendarItems,
    AllStaffLayers: AllStaffLayers,
    AllGuestLayers: AllGuestLayers,
    LeaveOn: LeaveOn,
    conflicts: Conflicts,
    alerts: Alerts,
    matches: Matches,
    search: Search,
    workload: Workload
  };
})(typeof window !== 'undefined' ? window : globalThis);
