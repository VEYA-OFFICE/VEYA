const VeyaToolStore = Veya.store.Ns('ready-to-list');
document.getElementById('FooterDate').textContent = new Date().toLocaleDateString();
var Images = {};
var PhotoRoomIds = [],
  PhotoRoomCounter = 0;
function CompressImage(DataUrl, Callback, Opts) {
  Opts = Opts || {};
  var Img = new Image();
  Img.onload = function () {
    var MaxW = Opts.maxW || 900,
      W = Img.width,
      H = Img.height;
    if (W > MaxW) {
      H = Math.round(H * MaxW / W);
      W = MaxW;
    }
    var Canvas = document.createElement('canvas');
    Canvas.width = W;
    Canvas.height = H;
    Canvas.getContext('2d').drawImage(Img, 0, 0, W, H);
    Callback(Canvas.toDataURL('image/jpeg', Opts.quality || 0.72));
  };
  Img.src = DataUrl;
}
var FullsizeGalleries = ['imgCheckinGuide'];
function HandleImg(E, Gid, Hq) {
  var Files = E.target.files;
  if (!Images[Gid]) Images[Gid] = [];
  var Opts = Hq ? {
    maxW: 1600,
    quality: 0.85
  } : {};
  for (var I = 0; I < Files.length; I++) {
    (function (File) {
      var Reader = new FileReader();
      Reader.onload = function (Ev) {
        CompressImage(Ev.target.result, function (Compressed) {
          Images[Gid].push(Compressed);
          RenderGallery(Gid);
          SaveForm(true);
        }, Opts);
      };
      Reader.readAsDataURL(File);
    })(Files[I]);
  }
  E.target.value = '';
}
function RenderGallery(Gid) {
  var Gal = document.getElementById(VeyaName(Gid));
  if (!Gal) return;
  Gal.innerHTML = '';
  var Downloadable = FullsizeGalleries.indexOf(Gid) !== -1;
  (Images[Gid] || []).forEach(function (Src, I) {
    var Div = document.createElement('div');
    Div.className = 'ImageItem';
    Div.innerHTML = '<img src="' + Src + '" alt=""><button class="ImageRemove" onclick="RemoveImg(\'' + Gid + '\',' + I + ')">&#215;</button>' + (Downloadable ? '<a class="ImageDownload" href="' + Src + '" download="checkin-guide-' + (I + 1) + '.jpg" title="Save full-size photo">&#11015;</a>' : '');
    Gal.appendChild(Div);
  });
}
function RemoveImg(Gid, I) {
  Images[Gid].splice(I, 1);
  RenderGallery(Gid);
  SaveForm(true);
}
function AddPhotoRoom() {
  var Id = 1;
  while (PhotoRoomIds.includes(Id)) Id++;
  CreatePhotoRoom(Id);
  SaveForm(true);
}
function CreatePhotoRoom(Id) {
  if (Id > PhotoRoomCounter) PhotoRoomCounter = Id;
  if (!PhotoRoomIds.includes(Id)) PhotoRoomIds.push(Id);
  var Card = document.createElement('div');
  Card.className = 'PhotoSlot';
  Card.id = 'PhotoRoom' + VeyaName(Id);
  Card.innerHTML = '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><input type="text" id="' + ('Room' + VeyaName(Id) + 'Name') + '" placeholder="Label (e.g. Front Entrance, Parking)" style="flex:1;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:var(--primary);border:none;border-bottom:2px solid var(--border);background:transparent;padding:3px 0;outline:none"><button class="Danger" onclick="RemovePhotoRoom(' + Id + ')" style="padding:5px 12px;font-size:12px;transform:none;flex-shrink:0">Remove</button></div><div class="ImageUpload"><label for="' + ('PhotoRoom' + VeyaName(Id)) + '">Click to upload photos</label><input type="file" id="' + ('PhotoRoom' + VeyaName(Id)) + '" multiple accept="image/*" onchange="HandleImg(event,\'imgRoom_' + Id + '\')"><div class="ImageGallery" id="' + ('ImgRoom' + VeyaName(Id)) + '"></div></div>';
  document.getElementById('PhotoRoomList').appendChild(Card);
}
function RemovePhotoRoom(Id) {
  var Card = document.getElementById('PhotoRoom' + VeyaName(Id));
  if (Card) Card.remove();
  PhotoRoomIds = PhotoRoomIds.filter(function (I) {
    return I !== Id;
  });
  delete Images['imgRoom_' + Id];
  SaveForm(true);
}
function ToggleSidebar() {
  var Open = document.getElementById('Sidebar').classList.toggle('Open');
  document.getElementById('SidebarBackdrop').classList.toggle('Open', Open);
  document.getElementById('Hamburger').classList.toggle('Open', Open);
}
function CloseSidebar() {
  document.getElementById('Sidebar').classList.remove('Open');
  document.getElementById('SidebarBackdrop').classList.remove('Open');
  document.getElementById('Hamburger').classList.remove('Open');
}
function SidebarNav(Id) {
  CloseSidebar();
  ScrollTo2(Id);
}
function ScrollTo2(Id) {
  var El = document.getElementById(VeyaName(Id));
  if (!El) return;
  var HeaderH = (document.querySelector('header') || {
    offsetHeight: 0
  }).offsetHeight;
  window.scrollTo({
    top: Math.max(0, El.getBoundingClientRect().top + window.scrollY - HeaderH - 8),
    behavior: 'smooth'
  });
}
function ShowToast(Msg) {
  var T = document.getElementById('Toast');
  T.textContent = Msg;
  T.classList.add('Show');
  setTimeout(function () {
    T.classList.remove('Show');
  }, 2500);
}
function UpdateProgress() {
  var All = Array.from(document.querySelectorAll('.TriCheck'));
  var Checked = All.filter(function (Cb) {
    return Cb.dataset.state === 'pass';
  }).length;
  var Pct = All.length ? Math.round(Checked / All.length * 100) : 0;
  document.getElementById('ProgressFill').style.width = Pct + '%';
  document.getElementById('ProgressLabel').textContent = Checked + ' / ' + All.length;
}
var TriCheckStates = ['', 'pass', 'fail'];
var TriCheckWords = {
  '': 'not checked',
  pass: 'passed',
  fail: 'failed'
};
function SyncTriAria(Btn) {
  var Label = Btn.id && document.querySelector('label[for="' + Btn.id + '"]');
  var Text = Label ? Label.textContent.trim() : 'Check item';
  Btn.setAttribute('aria-label', Text + ': ' + (TriCheckWords[Btn.dataset.state || ''] || 'not checked') + '. Press to change.');
}
function InitTriChecks() {
  var Obs = new MutationObserver(function (List) {
    List.forEach(function (M) {
      SyncTriAria(M.target);
    });
  });
  document.querySelectorAll('.TriCheck').forEach(function (Btn) {
    SyncTriAria(Btn);
    Obs.observe(Btn, {
      attributes: true,
      attributeFilter: ['data-state']
    });
    Btn.addEventListener('click', function () {
      var Idx = TriCheckStates.indexOf(Btn.dataset.state || '');
      Btn.dataset.state = TriCheckStates[(Idx + 1) % TriCheckStates.length];
      SaveForm(true);
      UpdateProgress();
      if (typeof RefreshCheckSectionBtns === 'function') RefreshCheckSectionBtns();
    });
  });
}
function SaveForm(Silent) {
  var Data = {
    fields: {},
    checks: {},
    images: Images,
    photoRoomIds: PhotoRoomIds
  };
  document.querySelectorAll('input[type="text"],input[type="date"],input[type="number"],textarea,select').forEach(function (El) {
    if (El.id) Data.fields[El.id] = El.value;
  });
  document.querySelectorAll('input[type="checkbox"]').forEach(function (El) {
    if (El.id) Data.fields[El.id] = El.checked;
  });
  document.querySelectorAll('.TriCheck').forEach(function (El) {
    if (El.id) Data.checks[El.id] = El.dataset.state || '';
  });
  try {
    if (!VeyaToolStore.set('data', Data)) throw new Error('Storage write failed');
    if (!Silent) ShowToast('Saved');
  } catch (E) {
    if (!Silent) ShowToast('Storage full - try fewer images');
  }
}
function LoadForm() {
  var Raw = VeyaToolStore.GetText('data');
  if (!Raw) return;
  try {
    var Data = JSON.parse(Raw);
    (Data.photoRoomIds || []).forEach(function (Id) {
      CreatePhotoRoom(Id);
    });
    Object.keys(Data.fields || {}).forEach(function (K) {
      var El = document.getElementById(VeyaName(K));
      if (!El) return;
      if (El.type === 'checkbox') El.checked = !!Data.fields[K];else El.value = Data.fields[K];
    });
    Object.keys(Data.checks || {}).forEach(function (K) {
      var El = document.getElementById(VeyaName(K));
      if (!El) return;
      var V = Data.checks[K];
      El.dataset.state = V === 'pass' || V === 'fail' ? V : V === true ? 'pass' : '';
    });
    Images = Data.images || {};
    Object.keys(Images).forEach(function (Gid) {
      RenderGallery(Gid);
    });
  } catch (E) {
    console.error(E);
  }
}
function ResetForm() {
  if (!confirm('Clear all data for this unit? This cannot be undone.')) return;
  VeyaToolStore.remove('data');
  Images = {};
  PhotoRoomIds = [];
  PhotoRoomCounter = 0;
  document.querySelectorAll('input[type="text"],input[type="date"],input[type="number"],textarea').forEach(function (El) {
    El.value = '';
  });
  document.querySelectorAll('select').forEach(function (El) {
    El.selectedIndex = 0;
  });
  document.querySelectorAll('input[type="checkbox"]').forEach(function (El) {
    El.checked = El.defaultChecked;
  });
  document.querySelectorAll('.TriCheck').forEach(function (El) {
    El.dataset.state = '';
  });
  document.querySelectorAll('.ImageGallery').forEach(function (El) {
    El.innerHTML = '';
  });
  var List = document.getElementById('PhotoRoomList');
  if (List) List.innerHTML = '';
  UpdateProgress();
  ShowToast('Form cleared');
}
function ComputeAutoStatus() {
  var Failed = Array.from(document.querySelectorAll('.TriCheck')).filter(function (Cb) {
    return Cb.dataset.state === 'fail';
  });
  if (!Failed.length) return null;
  var RequiredIds = ['ess_wifi', 'acc_enter', 'acc_ci1', 'acc_ci4', 'acc_ci5', 'doc_expense', 'doc_codes'];
  var ListingSec = document.getElementById('SListing');
  var CriticalFailed = Failed.some(function (Cb) {
    return RequiredIds.indexOf(Cb.id) !== -1 || ListingSec && ListingSec.contains(Cb);
  });
  return CriticalFailed || Failed.length >= 3 ? 'hold' : 'conditional';
}
function ExportPDF() {
  var Errors = [];
  var RequiredPhotos = [{
    gid: 'imgWifiCreds',
    label: 'Wi-Fi Credentials'
  }, {
    gid: 'imgWifiLoc',
    label: 'Wi-Fi Router Location'
  }, {
    gid: 'imgPanel',
    label: 'Electrical Panel Location'
  }, {
    gid: 'imgTV',
    label: 'TV / Streaming Proof'
  }, {
    gid: 'imgParking',
    label: 'Parking Stall'
  }, {
    gid: 'imgCheckinGuide',
    label: 'Check-In Guide Photos'
  }];
  var MissingPhotos = RequiredPhotos.filter(function (R) {
    return !(Images[R.gid] && Images[R.gid].length);
  });
  if (MissingPhotos.length) {
    Errors.push('Missing required photos (Final Photos section):\n' + MissingPhotos.map(function (R) {
      return '  • ' + R.label;
    }).join('\n'));
  }
  var RequiredChecks = [{
    id: 'ess_wifi',
    label: 'Unit has Wi-Fi (Unit Essentials)'
  }, {
    id: 'acc_enter',
    label: 'Guest can freely enter the building (Access & Entry)'
  }, {
    id: 'acc_ci1',
    label: 'Check-in instructions written and ready to send to guests (Access & Entry)'
  }, {
    id: 'acc_ci4',
    label: 'Parking instructions included in guest instructions (Access & Entry)'
  }, {
    id: 'acc_ci5',
    label: 'Garbage instructions included in guest instructions (Access & Entry)'
  }, {
    id: 'doc_expense',
    label: 'Expense sheet created (Documents & Pre-Compliance)'
  }, {
    id: 'doc_codes',
    label: 'Codes sheet updated / property added (Documents & Pre-Compliance)'
  }];
  var MissingChecks = RequiredChecks.filter(function (R) {
    var El = document.getElementById(VeyaName(R.id));
    return !El || El.dataset.state === '';
  });
  if (MissingChecks.length) {
    Errors.push('Required items not checked:\n' + MissingChecks.map(function (R) {
      return '  • ' + R.label;
    }).join('\n'));
  }
  var ListingSec = document.getElementById('SListing');
  var UncheckedListing = ListingSec ? Array.from(ListingSec.querySelectorAll('.TriCheck')).filter(function (Cb) {
    return Cb.dataset.state === '';
  }) : [];
  if (UncheckedListing.length) {
    Errors.push('Listing & Platform: ' + UncheckedListing.length + ' item' + (UncheckedListing.length > 1 ? 's' : '') + ' not yet checked - all are required.');
  }
  if (Errors.length) {
    alert('Cannot export - please resolve the following before continuing:\n\n' + Errors.join('\n\n'));
    var ToFlash = [];
    MissingPhotos.forEach(function (R) {
      var Gal = document.getElementById(VeyaName(R.gid));
      var Slot = Gal ? Gal.closest('.PhotoSlot') : null;
      if (Slot && !ToFlash.includes(Slot)) ToFlash.push(Slot);
    });
    MissingChecks.forEach(function (R) {
      var Cb = document.getElementById(VeyaName(R.id));
      var Card = Cb ? Cb.closest('.Card') : null;
      if (Card && !ToFlash.includes(Card)) ToFlash.push(Card);
    });
    var SeenListingCards = [];
    UncheckedListing.forEach(function (Cb) {
      var Card = Cb.closest('.Card');
      if (Card && !SeenListingCards.includes(Card)) {
        SeenListingCards.push(Card);
        ToFlash.push(Card);
      }
    });
    if (ToFlash.length) {
      ToFlash.forEach(function (El) {
        El.classList.remove('RtlErrorFlash');
        void El.offsetWidth;
        El.classList.add('RtlErrorFlash');
        setTimeout(function () {
          El.classList.remove('RtlErrorFlash');
        }, 3600);
      });
      var First = ToFlash.reduce(function (A, B) {
        return A.getBoundingClientRect().top + window.scrollY <= B.getBoundingClientRect().top + window.scrollY ? A : B;
      });
      var HeaderH = (document.querySelector('header') || {
        offsetHeight: 0
      }).offsetHeight;
      window.scrollTo({
        top: Math.max(0, First.getBoundingClientRect().top + window.scrollY - HeaderH - 20),
        behavior: 'smooth'
      });
    }
    return;
  }
  var AutoStatus = ComputeAutoStatus();
  if (AutoStatus) {
    var StatusEl = document.getElementById('RtlStatus');
    var Severity = {
      '': -1,
      approved: 0,
      conditional: 1,
      hold: 2
    };
    if (StatusEl && Severity[AutoStatus] > (Severity[StatusEl.value] !== undefined ? Severity[StatusEl.value] : -1)) {
      StatusEl.value = AutoStatus;
      SaveForm(true);
    }
  }
  var W = null;
  ShowToast('Building report - please wait...');
  setTimeout(function () {
    BuildPDF(W);
  }, 60);
}
function BuildPDF(W) {
  function Val(Id) {
    var El = document.getElementById(VeyaName(Id));
    return El ? (El.value || '').trim() : '';
  }
  function Fmt(V) {
    return V || '—';
  }
  function Esc(S) {
    return String(S).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function FmtDate(Raw) {
    if (!Raw) return '';
    return new Date(Raw + 'T12:00:00').toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }
  var DateStr = FmtDate(Val('rtlDate')) || new Date().toLocaleDateString();
  var SignDateStr = FmtDate(Val('signDate'));
  var LiveDateStr = FmtDate(Val('liveDate'));
  var DocTitle = ['VEYA-ReadyToList', Val('rtlBuilding').replace(/\s+/g, '-'), Val('rtlUnit') ? 'Unit-' + Val('rtlUnit') : '', Val('rtlDate')].filter(Boolean).join('_') || 'VEYA-ReadyToList';
  var StatusMap = {
    approved: {
      label: 'APPROVED - Ready to List',
      color: '#0f7940',
      bg: '#dcfce7'
    },
    conditional: {
      label: 'CONDITIONAL - Minor Items Remain',
      color: '#c97000',
      bg: '#fef3c7'
    },
    hold: {
      label: 'ON HOLD - Not Ready to List',
      color: '#c82525',
      bg: '#fee2e2'
    }
  };
  var Si = StatusMap[Val('rtlStatus')];
  function GetCardTitle(CardEl) {
    var El = CardEl.querySelector('.CardTitle');
    if (!El) return '';
    var Clone = El.cloneNode(true);
    Clone.querySelectorAll('button').forEach(function (B) {
      B.remove();
    });
    return Clone.textContent.trim();
  }
  function ReadSecChecks(SecId) {
    var SecEl = document.getElementById(VeyaName(SecId));
    if (!SecEl) return '';
    var Out = '';
    SecEl.querySelectorAll('.Card').forEach(function (CardEl) {
      var Ttl = GetCardTitle(CardEl);
      var Cis = CardEl.querySelectorAll('.CheckItem');
      if (!Cis.length) return;
      var Body = '<div class="Cgrid">';
      Cis.forEach(function (Ci) {
        var Cb = Ci.querySelector('.TriCheck');
        var Lb = Ci.querySelector('label');
        if (Cb && Lb) {
          var State = Cb.dataset.state;
          var Cls = State === 'pass' ? 'cy' : State === 'fail' ? 'cf' : 'cn';
          var Icon = State === 'pass' ? '&#10003;' : State === 'fail' ? '&#10007;' : '&#9744;';
          Body += '<div class="Ci ' + VeyaName(Cls) + '"><span class="Cico">' + Icon + '</span>' + Esc(Lb.textContent.trim()) + '</div>';
        }
      });
      Body += '</div>';
      Out += '<div class="CardBlk"><div class="CardTtl">' + Esc(Ttl) + '</div>' + Body + '</div>';
    });
    return Out;
  }
  function Pgrid(Gid, Label) {
    var Imgs = Images[Gid] || [];
    if (!Imgs.length) return '';
    return '<div class="Psec"><div class="Plbl">' + Esc(Label) + ' <span class="Pcnt">(' + Imgs.length + ')</span></div><div class="Pgrid">' + Imgs.map(function (S) {
      return '<img src="' + S + '">';
    }).join('') + '</div></div>';
  }
  function Pfull(Gid, Label) {
    var Imgs = Images[Gid] || [];
    if (!Imgs.length) return '';
    var Body = Imgs.map(function (S) {
      return '<div class="PfullImg"><img src="' + S + '"></div>';
    }).join('');
    return '<div class="Psec Pb"><div class="Plbl">' + Esc(Label) + ' <span class="Pcnt">(' + Imgs.length + ')</span></div>' + Body + '</div>';
  }
  var IncludeCheckinEl = document.getElementById('RtlIncludeCheckinPhotos');
  var IncludeCheckinPhotos = !IncludeCheckinEl || IncludeCheckinEl.checked;
  var AllPhotoHTML = Pgrid('imgWifiCreds', 'Wi-Fi Credentials') + Pgrid('imgWifiLoc', 'Wi-Fi Router Location') + Pgrid('imgPanel', 'Electrical Panel Location') + Pgrid('imgTV', 'TV / Streaming Proof') + Pgrid('imgParking', 'Parking Stall') + PhotoRoomIds.map(function (Id) {
    return Pgrid('imgRoom_' + Id, Val('room_' + Id + '_name') || 'Room ' + Id);
  }).join('') + (IncludeCheckinPhotos ? Pfull('imgCheckinGuide', 'Check-In Guide') : '');
  var InfoRows = [['Property / Building', Val('rtlBuilding')], ['Unit Number', Val('rtlUnit')], ['Address', Val('rtlAddress')], ['Date', DateStr], ['Authorized By', Val('rtlAuthorized')], ['Role / Title', Val('rtlRole')]].filter(function (R) {
    return R[1];
  }).map(function (R) {
    return '<tr><td class="Fl">' + Esc(R[0]) + '</td><td>' + Esc(R[1]) + '</td></tr>';
  }).join('');
  var SignRows = [['Listing Status', Si ? Si.label : Val('rtlStatus')], ['Authorization Date', SignDateStr], ['Target Live Date', LiveDateStr]].filter(function (R) {
    return R[1];
  }).map(function (R) {
    return '<tr><td class="Fl">' + Esc(R[0]) + '</td><td>' + Esc(R[1]) + '</td></tr>';
  }).join('');
  var Css = VeyaPDF.css + '.cf{color:#1b1b1b;font-weight:700}.cf .cico{color:#b91c1c;font-weight:700}' + '.pfull-img{margin-bottom:14px;page-break-inside:avoid;break-inside:avoid}' + '.pfull-img img{width:100%;height:auto;display:block;border:1px solid #d8d2c4;border-radius:3px;background:#f4f1ea;padding:3px}';
  var Html = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>' + Esc(DocTitle) + '</title><style>' + Css + '</style></head><body>\n\n' + VeyaPDF.cover({
    title: 'Ready to List &mdash; Compliance Report',
    subtitle: 'Guest Compliance &amp; STR Readiness Sign-Off',
    metaTitle: 'Listing Summary',
    status: Si ? {
      label: Si.label,
      kind: Val('rtlStatus') === 'approved' ? 'good' : Val('rtlStatus') === 'conditional' ? 'warn' : 'bad'
    } : null,
    meta: [['Property', Val('rtlBuilding')], ['Unit', Val('rtlUnit')], ['Address', Val('rtlAddress')], ['Date', DateStr], ['Authorized By', Val('rtlAuthorized')]]
  }) + '\n\n<div class="SecHdr">Unit Information</div>\n<div class="SecBody"><table class="Ftbl"><tbody>' + InfoRows + '</tbody></table>' + (Val('rtlInfoNotes') ? '<div class="NoteBlk"><strong>Notes:</strong> ' + Esc(Val('rtlInfoNotes')) + '</div>' : '') + '</div>\n\n<div class="SecHdr Pb">Documents &amp; Pre-Compliance</div>\n<div class="SecBody">' + ReadSecChecks('s-docs') + '</div>\n\n<div class="SecHdr">Unit Essentials</div>\n<div class="SecBody">' + ReadSecChecks('s-essentials') + '</div>\n\n<div class="SecHdr">Access &amp; Entry</div>\n<div class="SecBody">' + ReadSecChecks('s-access') + (Val('acc_ci4_note') ? '<div class="NoteBlk"><strong>Parking Location(s):</strong> ' + Esc(Val('acc_ci4_note')) + '</div>' : '') + (Val('acc_ci5_note') ? '<div class="NoteBlk" style="margin-top:6px"><strong>Garbage Location:</strong> ' + Esc(Val('acc_ci5_note')) + '</div>' : '') + '</div>\n\n<div class="SecHdr Pb">STR Compliance</div>\n<div class="SecBody">' + ReadSecChecks('s-compliance') + '</div>\n\n<div class="SecHdr">Listing &amp; Platform</div>\n<div class="SecBody">' + ReadSecChecks('s-listing') + '</div>\n\n' + (AllPhotoHTML ? '<div class="SecHdr Pb">Final Photos</div>\n<div class="SecBody">' + AllPhotoHTML + '</div>\n\n' : '') + '<div class="SecHdr Pb">Sign-Off &amp; Authorization</div>\n<div class="SecBody">\n' + (SignRows ? '  <table class="Ftbl"><tbody>' + SignRows + '</tbody></table>\n' : '') + (Val('followUp') ? '  <div class="NoteBlk"><strong>Outstanding Items / Follow-Up:</strong><br>' + Esc(Val('followUp')) + '</div>\n' : '') + (Val('signOffNotes') ? '  <div class="NoteBlk" style="margin-top:8px"><strong>Sign-Off Notes:</strong><br>' + Esc(Val('signOffNotes')) + '</div>\n' : '') + '  <p style="font-size:9pt;font-style:italic;color:#444;margin:26px 0 8px;text-align:center;line-height:1.7">By signing below, I confirm that this unit meets all ' + Veya.store.BrandName() + ' compliance and guest-readiness requirements and is hereby authorized for publication as a short-term rental.</p>\n  <div class="SigWrap">\n' + (Val('rtlAuthorized') ? '    <div class="SigName">' + Esc(Val('rtlAuthorized')) + '</div>\n' : '') + (Val('rtlRole') ? '    <div class="SigRole">' + Esc(Val('rtlRole')) + '</div>\n' : '    <div style="height:20px"></div>\n') + '    <div class="SigLine"></div><div class="SigLbl">Signature</div>\n    <div class="SigLine"></div><div class="SigLbl">Printed Name</div>\n    <div class="SigLine"></div><div class="SigLbl">Date</div>\n    <div class="SigLine"></div><div class="SigLbl">Initials</div>\n  </div>\n  <div class="FooterBar">\n    <span><strong>' + Veya.store.BrandName() + '</strong></span>\n    <span>Confidential &mdash; For Authorized Use Only</span>\n  </div>\n</div>\n\n</body></html>';
  VeyaPDF.Render(null, Html, DocTitle);
}
setInterval(function () {
  SaveForm(true);
}, 30000);
window.addEventListener('load', function () {
  LoadForm();
  UpdateProgress();
  InitTriChecks();
  if (typeof RefreshCheckSectionBtns === 'function') RefreshCheckSectionBtns();
  document.getElementById('SidebarBackdrop').addEventListener('click', CloseSidebar);
});
window.addEventListener('beforeunload', function () {
  SaveForm(true);
});
