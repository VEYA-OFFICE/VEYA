(function (Root) {
  'use strict';

  var PM = Root.PM,
    U = PM.util,
    Ui = PM.ui,
    Esc = U.Esc;
  PM.FormDrawer = function (O) {
    var IsNew = !O.rec;
    var Body = '<form class="Form" data-form="' + Esc(O.coll) + '" autocomplete="off" novalidate>' + O.form + '</form>';
    if (IsNew) Body += '<p class="SaveFirst">' + Ui.icon('clip') + 'Save first, then you can add files, notes and links.</p>';else if (O.after) Body += O.after(O.rec);
    var Foot = (IsNew ? '' : '<button type="button" class="Btn BtnGhost BtnDangerText" data-del>' + Ui.icon('trash') + '<span>Delete</span></button>') + (O.templateKind ? '<button type="button" class="Btn BtnGhost" data-tpl title="Save these details to reuse">' + Ui.icon('template') + '<span>Save as template</span></button>' : '') + '<span class="Grow"></span><button type="button" class="Btn BtnGhost" data-act="drawer-close">Cancel</button><button type="button" class="Btn BtnPrimary" data-save>' + (IsNew ? 'Create' : 'Save') + '</button>';
    var Doc = !IsNew && PM.reports && PM.reports.docs[O.coll];
    var PrintBtn = Doc ? '<button type="button" class="Btn BtnGhost BtnSm" data-act="print-doc" data-coll="' + Esc(O.coll) + '" data-id="' + Esc(O.rec.id) + '" title="Print or save as PDF: ' + Esc(Doc.label.toLowerCase()) + '">' + Ui.icon('print') + '<span>Print</span></button>' : '';
    function Reopen() {
      PM.open(O.coll, O.rec ? O.rec.id : null, O.reopenOpts || {});
    }
    return Ui.drawer({
      kicker: O.kicker,
      title: IsNew ? O.newTitle || 'New' : O.title,
      body: Body,
      foot: Foot,
      tools: (O.tools || '') + PrintBtn,
      wide: O.wide,
      push: O.push,
      reopen: O.rec ? Reopen : null,
      Mount: function (Panel) {
        var Form = Panel.querySelector('form');
        Form.addEventListener('submit', function (E) {
          E.preventDefault();
        });
        Panel.querySelectorAll('.Tl').forEach(function (T) {
          if (T.dataset.opts) T._opts = JSON.parse(T.dataset.opts);
        });
        Panel.querySelector('[data-save]').addEventListener('click', function () {
          var Data = Ui.ReadForm(Form);
          var Bad = Form.querySelector('[required]');
          if (Bad && !Bad.value.trim()) {
            Bad.focus();
            Bad.classList.add('IsBad');
            Ui.toast('Please fill in ' + (Bad.closest('.Fld') ? Bad.closest('.Fld').querySelector('.FldL').textContent.replace(/\s*\*$/, '') : 'the required field') + '.');
            return;
          }
          var Rec = O.save(Data, O.rec);
          if (!Rec) return;
          Form.dataset.dirty = '';
          if (IsNew) {
            Ui.CloseDrawer(true);
            PM.open(O.coll, Rec.id);
            Ui.toast('Created.');
          } else {
            Ui.CloseDrawer(true);
            Ui.toast('Saved.');
          }
        });
        var Del = Panel.querySelector('[data-del]');
        if (Del) Del.addEventListener('click', function () {
          Ui.confirm(O.deleteText || 'Delete this for good? Its files are removed too.', {
            danger: true,
            ok: 'Delete'
          }).then(function (Ok) {
            if (!Ok) return;
            PM.store.remove(O.coll, O.rec.id);
            Ui.CloseDrawer(true);
            Ui.toast('Deleted.');
          });
        });
        var Tpl = Panel.querySelector('[data-tpl]');
        if (Tpl) Tpl.addEventListener('click', function () {
          var Data = Ui.ReadForm(Form);
          Ui.prompt('Save as template', 'Template name', Data.title || '').then(function (Name) {
            if (!Name) return;
            var KeepData = PM.TemplateData(O.templateKind, Data);
            PM.store.add('templates', {
              kind: O.templateKind,
              name: Name,
              data: KeepData
            });
            Ui.toast('Template “' + Name + '” saved.');
          });
        });
        if (O.OnMount) O.OnMount(Panel, Form);
      }
    });
  };
  var KEEP = {
    task: ['title', 'description', 'priority', 'assigneeIds', 'propertyId', 'tags', 'recurrence', 'checklistText'],
    event: ['title', 'type', 'allDay', 'startTime', 'endTime', 'staffIds', 'propertyId', 'location', 'notes', 'recurrence', 'reminderDays'],
    maintenance: ['title', 'description', 'category', 'urgency', 'companyId', 'staffId', 'propertyId', 'location', 'quote', 'recurrence'],
    claim: ['title', 'description', 'priority', 'assigneeId', 'propertyId']
  };
  var KIND_WORD = {
    task: 'task',
    event: 'event',
    maintenance: 'maintenance job',
    claim: 'claim'
  };
  function FindTemplate(Id) {
    return PM.store.find('templates', Id) || PM.data.STARTERS.filter(function (T) {
      return T.id === Id;
    })[0] || null;
  }
  PM.FindTemplate = FindTemplate;
  PM.TemplateData = function (Kind, Data) {
    var Out = {};
    (KEEP[Kind] || []).forEach(function (K) {
      if (Data[K] !== undefined && Data[K] !== '' && Data[K] !== null) Out[K] = Data[K];
    });
    return Out;
  };
  PM.TemplateMenu = function (Anchor, Kind, Coll) {
    var List = PM.store.get().templates.filter(function (T) {
      return T.kind === Kind;
    });
    var Examples = PM.data.STARTERS.filter(function (T) {
      return T.kind === Kind;
    });
    function Item(T) {
      return '<button type="button" class="MenuItem" data-act="from-template" data-coll="' + Esc(Coll) + '" data-tpl="' + Esc(T.id) + '">' + Ui.icon(T.data.recurrence && T.data.recurrence.freq && T.data.recurrence.freq !== 'none' ? 'repeat' : 'template') + '<span class="MenuItemT">' + Esc(T.name) + (T.note ? '<em>' + Esc(T.note) + '</em>' : '') + '</span></button>';
    }
    var Html = '<div class="Menu MenuTpl"><div class="MenuH">Your templates</div>' + (List.length ? List.map(Item).join('') : '<p class="MenuNone">None saved yet. Open any ' + Esc(KIND_WORD[Kind] || Kind) + ' and choose “Save as template”.</p>') + (Examples.length ? '<div class="MenuH">Examples</div>' + Examples.map(Item).join('') : '') + '</div>';
    Ui.popover(Anchor, Html);
  };
  PM.Actions['from-template'] = function (El) {
    var T = FindTemplate(El.dataset.tpl);
    Ui.ClosePopover();
    if (T) PM.open(El.dataset.coll, null, {
      template: U.clone(T.data)
    });
  };
  PM.Actions['template-menu'] = function (El) {
    PM.TemplateMenu(El, El.dataset.kind, El.dataset.coll);
  };
  PM.group = function (Title, Html, Cls) {
    return '<fieldset class="' + ('Fgroup' + (Cls ? ' ' + VeyaName(Cls) : '')) + '">' + (Title ? '<legend>' + Esc(Title) + '</legend>' : '') + '<div class="Fgrid">' + Html + '</div></fieldset>';
  };
  PM.TimelineBox = function (Coll, Rec, Field, Opts) {
    var Html = Ui.timeline(Coll, Rec, Field, Opts);
    return Html.replace('<div class="Tl"', '<div class="Tl" data-opts="' + Esc(JSON.stringify(Opts || {})) + '"');
  };
})(window);
