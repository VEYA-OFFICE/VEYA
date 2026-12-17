const ToolGroups = {
  field: {
    label: 'Checklists',
    order: 6,
    tone: 'marine'
  },
  admin: {
    label: 'Guests & operations',
    order: 2,
    tone: 'teal'
  },
  finance: {
    label: 'Finance',
    order: 3,
    tone: 'brass'
  },
  system: {
    label: 'System',
    order: 4,
    tone: 'slate'
  },
  standalone: {
    label: 'Print & planning',
    order: 5,
    tone: 'plum'
  }
};
const TOOLS = [{
  id: 'my-work',
  name: 'My Work',
  group: 'field',
  category: 'Operations',
  short: "Your jobs, turnovers and receipts for today.",
  keywords: 'me today my jobs tasks assigned to me phone mobile report problem submit receipt staff cleaner handyman',
  desc: 'A phone-first page for each person: turnovers with your name on them, jobs assigned to you, upkeep coming up and your receipts. Report a problem or submit a receipt in a few taps. Managers also see what needs their attention.',
  url: 'tools/my-work/my-work.html',
  color: '#6366f1',
  status: 'live',
  icon: `<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>`
}, {
  id: 'checklist-builder',
  name: 'Checklist Creator',
  group: 'field',
  category: 'Builder',
  short: "Make your own fillable checklists.",
  keywords: 'form template tick list custom builder',
  desc: 'Build fillable checklists with a live checklist preview — checkboxes, dropdowns, notes and sections. Add them to Checklists, print, or save as JSON.',
  url: 'tools/checklist-builder/checklist-builder.html',
  color: '#65a30d',
  status: 'live',
  icon: `<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>`
}, {
  id: 'inspection',
  name: 'Inspection',
  group: 'field',
  category: 'Inspection',
  short: "Walk a unit, take photos, print the report.",
  keywords: 'walkthrough inventory condition property check photos',
  desc: 'Full property walkthrough — checklists, inventory, photos, and a print-ready inspection report.',
  url: 'tools/inspection/inspection.html',
  color: '#3b82f6',
  status: 'live',
  icon: `<rect x="8" y="3" width="8" height="4" rx="1"/><path d="M9 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3"/><path d="m9 14 2 2 4-4"/>`
}, {
  id: 'deficiency',
  name: 'Deficiency',
  group: 'field',
  category: 'Inspection',
  short: "Log what needs fixing, and how urgent it is.",
  keywords: 'defect repair fix broken problem issue maintenance priority snag punch list damage',
  desc: 'Log deficiencies, set priorities, and export a formal, shareable deficiency report.',
  url: 'tools/deficiency/deficiency.html',
  color: '#f0b429',
  status: 'live',
  icon: `<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>`
}, {
  id: 'ready-to-list',
  name: 'Ready to List',
  group: 'field',
  category: 'Compliance',
  short: "Sign off that a unit is ready to go live.",
  keywords: 'str compliance launch airbnb listing safety documents sign-off',
  desc: 'STR compliance and guest-readiness sign-off — documents, essentials, access, safety, and listing setup.',
  url: 'tools/ready-to-list/ready-to-list.html',
  color: '#14c894',
  status: 'live',
  icon: `<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>`
}, {
  id: 'onboarding',
  name: 'Unit Onboarding',
  group: 'field',
  category: 'Readiness',
  short: "Get a new unit guest-ready, room by room.",
  keywords: 'setup new unit launch wifi access readiness',
  desc: 'Guest-readiness and onboarding checklist for new unit launches, post-turnover, and pre-photography.',
  url: 'tools/onboarding/onboarding.html',
  color: '#22c07a',
  status: 'live',
  icon: `<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>`
}, {
  id: 'photography',
  name: 'Photography',
  group: 'field',
  category: 'Capture',
  short: "Capture and sort photos for a listing.",
  keywords: 'pictures camera shoot images gallery listing',
  desc: 'Capture, organise, and export unit photos for listings and records.',
  url: 'tools/photography/photography.html',
  color: '#b15ae8',
  status: 'live',
  icon: `<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>`
}, {
  id: 'shopping-list',
  name: 'Shopping List',
  group: 'field',
  category: 'Supplies',
  short: "Tick off what a unit needs restocked.",
  keywords: 'supplies restock buy groceries stock essentials',
  desc: 'Guest-supply and stock checklist. Export the full list or missing items only.',
  url: 'tools/shopping-list/shopping-list.html',
  color: '#ec4899',
  status: 'live',
  icon: `<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>`
}, {
  id: 'welcome-guide',
  name: 'Welcome Guide',
  group: 'admin',
  category: 'Guest Experience',
  short: "Print the Wi-Fi, house rules and door codes for guests.",
  keywords: 'house rules wifi wi-fi internet password parking garbage lock handbook manual',
  desc: 'Print-ready guest welcome guides — Wi-Fi, house rules, parking, garbage, and door-lock instructions per unit.',
  url: 'tools/welcome-guide/welcome-guide.html',
  color: '#A8832A',
  status: 'live',
  icon: `<path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>`
}, {
  id: 'sop-builder',
  name: 'SOP Builder',
  group: 'admin',
  category: 'Operations',
  short: "Write step-by-step procedures, ready to print.",
  keywords: 'procedure process manual instructions steps document pdf print',
  desc: 'Build SOPs from content blocks — titles, steps, tables, warnings — and print or save a branded PDF.',
  url: 'tools/sop-builder/sop-builder.html',
  color: '#4f8ef7',
  status: 'live',
  icon: `<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/><line x1="8" y1="9" x2="10" y2="9"/>`
}, {
  id: 'unit-guide',
  name: 'Unit Guide Creator',
  group: 'admin',
  category: 'Guest Experience',
  short: "Lay out a guest guide, block by block.",
  keywords: 'guidebook guest manual wifi rules parking lock',
  desc: 'Build per-unit guest guides from reorderable section blocks — Wi-Fi, rules, door lock, parking and more — across three print-ready layouts.',
  url: 'tools/unit-guide/unit-guide.html',
  color: '#6366f1',
  status: 'live',
  icon: `<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>`
}, {
  id: 'unit-profiles',
  name: 'Unit Profiles',
  group: 'admin',
  category: 'Operations',
  short: "Every unit's access codes, Wi-Fi, parking and owner.",
  keywords: 'directory property building contacts owner access code lockbox wifi',
  desc: 'The master unit directory — one source of truth for access codes, Wi-Fi, parking, owners, listings and quirks. Other tools read from it.',
  url: 'tools/unit-profiles/unit-profiles.html',
  color: '#0891b2',
  status: 'live',
  icon: `<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="9" y1="7" x2="15" y2="7"/><line x1="9" y1="11" x2="15" y2="11"/><line x1="9" y1="15" x2="13" y2="15"/>`,
  views: [{
    name: 'Unit Directory',
    hash: 'directory'
  }, {
    name: 'Buildings',
    hash: 'buildings'
  }, {
    name: 'Contacts',
    hash: 'contacts'
  }, {
    name: 'Income Outlook',
    hash: 'outlook'
  }]
}, {
  id: 'turnover',
  name: 'Turnover Board',
  group: 'admin',
  category: 'Operations',
  short: "See who's checking out, cleaning and checking in.",
  keywords: 'cleaning clean schedule checkout check-out checkin check-in board cleaner housekeeping run sheet same-day',
  desc: 'Date-driven board of units moving checkout → clean → inspect → ready → check-in, with same-day flags, assignments and a printable daily run sheet.',
  url: 'tools/turnover/turnover.html',
  color: '#0d9488',
  status: 'live',
  icon: `<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/><line x1="15" y1="4" x2="15" y2="20"/>`
}, {
  id: 'work-orders',
  name: 'Work Orders',
  group: 'admin',
  category: 'Operations',
  short: "Track every repair from reported to checked.",
  keywords: 'maintenance repair fix job ticket work order handyman contractor broken assign due recurring upkeep preventive filter smoke detector',
  desc: 'One job per problem: who is on it, when it is due, before and after photos, and a manager check before it closes. Recurring upkeep creates its own jobs on schedule. Prints job sheets and open-job lists.',
  url: 'tools/work-orders/work-orders.html',
  color: '#ea580c',
  status: 'live',
  icon: `<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>`,
  views: [{
    name: 'Open Jobs',
    hash: 'open'
  }, {
    name: 'Recurring Upkeep',
    hash: 'upkeep'
  }, {
    name: 'Closed Jobs',
    hash: 'closed'
  }]
}, {
  id: 'message-templates',
  name: 'Message Templates',
  group: 'admin',
  category: 'Guest Experience',
  short: "Ready-made guest replies that fill themselves in.",
  keywords: 'reply email text sms canned airbnb communication guest chat',
  desc: 'Canned guest replies with unit-aware placeholders ({guest}, {wifi_pass}, {lock_code}) that auto-fill from a selected unit — one-click copy.',
  url: 'tools/message-templates/message-templates.html',
  color: '#fb7185',
  status: 'live',
  icon: `<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>`
}, {
  id: 'damage-report',
  name: 'Damage & Incident',
  group: 'admin',
  category: 'Operations',
  short: "Photos and costs for a guest-damage claim.",
  keywords: 'claim claims aircover insurance guest broken repair cost evidence incident report',
  desc: 'One report per incident: booking details, photos and itemized repair costs, printed as a formal claim document. Send it to Project Manager to track the claim, or to Work Orders for the repair.',
  url: 'tools/damage-report/damage-report.html',
  color: '#dc2626',
  status: 'live',
  icon: `<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>`
}, {
  id: 'compliance',
  name: 'Compliance & Renewals',
  group: 'admin',
  category: 'Compliance',
  short: "Know which licences and insurance expire next.",
  keywords: 'license permit renewal expiry insurance audit deadline',
  desc: 'Dated register of licences, insurance, inspections and agreements — per unit, building, business or vendor — with a renewal horizon and a printable audit pack.',
  url: 'tools/compliance/compliance.html',
  color: '#059669',
  status: 'live',
  icon: `<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>`,
  views: [{
    name: 'All Obligations',
    hash: 'register'
  }, {
    name: 'Renewal Horizon',
    hash: 'horizon'
  }]
}, {
  id: 'costs',
  name: 'Costs',
  group: 'finance',
  category: 'Finance',
  short: "Receipts and contractor bills, approved and paid.",
  keywords: 'expense expenses receipt bill bills contractor approve approval pay payable reimburse spend spending vendor year-end t4a 1099 owner charge',
  desc: 'Every receipt and contractor bill against a unit or job. Managers approve, payments are recorded, staff get paid back, and approved costs for the owner flow into Owner Statements. Year-end contractor totals included.',
  url: 'tools/costs/costs.html',
  color: '#ca8a04',
  status: 'live',
  icon: `<path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 1 .7V2l-1 .7-3-2-3 2-3-2-3 2-3-2z"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="12" y2="16"/>`,
  views: [{
    name: 'Waiting for Approval',
    hash: 'waiting'
  }, {
    name: 'All Costs',
    hash: 'all'
  }, {
    name: 'To Pay',
    hash: 'pay'
  }, {
    name: 'Year-End Contractors',
    hash: 'year'
  }]
}, {
  id: 'reimbursement',
  name: 'Reimbursement',
  group: 'finance',
  category: 'Finance',
  short: "Claim back what you spent.",
  keywords: 'expense expenses receipt claim refund spending spent reimburse out of pocket paid back costco supplies',
  desc: 'Expense reimbursement form with itemised entries and export.',
  url: 'tools/reimbursement/reimbursement.html',
  color: '#0ea5e9',
  status: 'live',
  icon: `<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/><circle cx="7" cy="15" r="1.4"/>`
}, {
  id: 'invoices',
  name: 'Invoices & Quotes',
  group: 'finance',
  category: 'Billing',
  short: "Bill clients and see what's still unpaid.",
  keywords: 'bill invoice charge owner client quote estimate payment tax gst overdue outstanding',
  desc: 'Outgoing billing — line items, tax in basis points, part payments and aging. Prints on three complete paper themes (Vellum, Meridian, Atrium); a quote becomes an invoice by converting it.',
  url: 'tools/invoices/invoices.html',
  color: '#2d4cff',
  status: 'live',
  icon: `<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>`,
  views: [{
    name: 'Quotes & Invoices',
    hash: 'docs'
  }, {
    name: 'Outstanding',
    hash: 'outstanding'
  }, {
    name: 'Themes & Setup',
    hash: 'themes'
  }]
}, {
  id: 'statements',
  name: 'Statement Creator',
  group: 'finance',
  category: 'Billing',
  short: "Show an owner what came in and what they're owed.",
  keywords: 'owner payout balance account period report month end month-end monthly fee management',
  desc: 'Period account statements — opening balance, dated movements in and out, running balance and the net payable to the owner. Entries pull from Invoices; one click opens next period carrying the balance forward.',
  url: 'tools/statements/statements.html',
  color: '#b45309',
  status: 'live',
  icon: `<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="7" y1="8" x2="12" y2="8"/><path d="M7 16l3-3 2 2 5-5"/>`,
  views: [{
    name: 'All Statements',
    hash: 'statements'
  }, {
    name: 'Payouts Due',
    hash: 'payouts'
  }, {
    name: 'Statement Setup',
    hash: 'setup'
  }]
}, {
  id: 'rate-calculator',
  name: 'Rate & Payout',
  group: 'finance',
  category: 'Finance',
  short: "Work out the guest price and the owner's payout.",
  keywords: 'nightly price pricing calculator commission adr occupancy profit fee',
  desc: 'Nightly rate, fees, commission and splits in → guest total, owner payout, your management fee, break-even cleaning cost and an ADR/occupancy readout.',
  url: 'tools/rate-calculator/rate-calculator.html',
  color: '#7c3aed',
  status: 'live',
  icon: `<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="8" y2="10.01"/><line x1="12" y1="10" x2="12" y2="10.01"/><line x1="16" y1="10" x2="16" y2="10.01"/><line x1="8" y1="14" x2="8" y2="14.01"/><line x1="12" y1="14" x2="12" y2="14.01"/><line x1="16" y1="14" x2="16" y2="18"/>`
}, {
  id: 'guest-info-card',
  name: 'Business Card Creator',
  group: 'standalone',
  category: 'Print',
  short: "Design and print business cards.",
  keywords: 'card print logo contact details',
  desc: 'Design print-ready business cards from presets and styles — front, back, logo and duplex print sheets.',
  url: 'tools/guest-info-card/guest-info-card.html',
  color: '#ef4444',
  status: 'live',
  icon: `<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M15 8h3M15 12h3M6 16h12"/>`
}, {
  id: 'project-flow',
  name: 'Project Manager',
  group: 'standalone',
  category: 'Productivity',
  short: "Tasks, notes and logs for longer jobs.",
  keywords: 'todo task kanban notes drive google calendar log',
  desc: 'Project manager — tasks, notes, logs, and tags, with optional Google Drive sync.',
  url: 'tools/project-flow/index.html',
  color: '#8b5cf6',
  status: 'live',
  external: true,
  note: 'Keeps the Google Drive external dependency (the only tool with an external data surface).',
  icon: `<path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6" rx="1"/><rect x="12" y="8" width="3" height="10" rx="1"/><rect x="17" y="5" width="3" height="13" rx="1"/>`
}];
(function AddSavedChecklists() {
  if (typeof window === 'undefined' || !window.Veya || !Veya.store) return;
  var Lib;
  try {
    Lib = Veya.store.Ns('checklist-builder').get('library', []);
  } catch (E) {
    return;
  }
  if (!Array.isArray(Lib)) return;
  function Clean(S) {
    return String(S == null ? '' : S).replace(/[<>&"]/g, '');
  }
  Lib.forEach(function (C) {
    if (!C || !C.id) return;
    var Items = Array.isArray(C.items) ? C.items : [];
    var N = Items.filter(function (It) {
      return It.type !== 'section';
    }).length;
    TOOLS.push({
      id: 'checklist-' + Clean(C.id),
      name: Clean(C.title) || 'Untitled Checklist',
      group: 'field',
      category: 'Custom',
      desc: N + ' item' + (N === 1 ? '' : 's') + ' · saved from Checklist Creator.',
      url: 'tools/checklist-builder/checklist-builder.html?id=' + encodeURIComponent(C.id) + '&view=1',
      color: '#65a30d',
      status: 'live',
      custom: true,
      icon: `<rect x="5" y="3" width="14" height="18" rx="2"/><path d="m8.5 9 1.5 1.5L13 7.5"/><line x1="14" y1="9" x2="16" y2="9"/><path d="m8.5 15 1.5 1.5 3-3"/><line x1="14" y1="15" x2="16" y2="15"/>`
    });
  });
})();
if (typeof window !== 'undefined') {
  window.TOOLS = TOOLS;
  window.ToolGroups = ToolGroups;
}
