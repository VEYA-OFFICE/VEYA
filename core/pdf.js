(function () {
  var SERIF = "Georgia,'Iowan Old Style','Times New Roman',serif";
  var SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
  var CLASSIC = '--p-head:' + SERIF + ';--p-body:' + SANS + ';--p-ink:#1b1b1b;--p-text:#2c2c2c;--p-muted:#6f6a60;--p-faint:#9a9488;' + '--p-rule:#d8d2c4;--p-rule-soft:#ece7da;--p-panel:#faf8f3;--p-panel-2:#efeadf;' + '--p-a-line:var(--veya-accent,#d8d2c4);--p-a-rule:var(--veya-accent,#1b1b1b);--p-a-num:var(--veya-accent,#8a8270)';
  var CSS = [':root{' + CLASSIC + '}', '@page{size:A4;margin:0}', '*{margin:0;padding:0;box-sizing:border-box}', 'html{text-decoration-skip-ink:none;text-underline-offset:0.26em;text-decoration-thickness:0.07em}', 'body{font-family:var(--p-body);color:var(--p-text);background:#fff;font-size:10pt;line-height:1.55;counter-reset:ksec}', 'strong{color:var(--p-ink)}', 'table{border-collapse:collapse;width:100%}', '.Cover{min-height:84vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:28px 24px;page-break-after:always}', '.CoverBrand{display:flex;align-items:center;justify-content:center;gap:13px;margin-bottom:30px;padding-bottom:20px;border-bottom:2px solid var(--p-a-line);width:100%;max-width:560px}', '.CoverLogo{height:48px;width:auto;display:block}', '.CoverCologo{height:36px;width:auto;display:block}', '.CoverBrandname{font-family:var(--p-head);font-size:15pt;font-weight:700;letter-spacing:3px;color:var(--p-ink)}', '.CoverCobrand{display:flex;align-items:center;gap:9px;padding-left:13px;margin-left:3px;border-left:1px solid var(--p-rule)}', '.CoverConame{font-family:var(--p-body);font-size:10.5pt;font-weight:600;letter-spacing:.3px;color:var(--p-muted)}', '.CoverTitle{font-family:var(--p-head);font-size:30pt;font-weight:700;letter-spacing:.3px;color:var(--p-ink);line-height:1.1;margin-bottom:9px}', '.CoverRule{width:54px;height:3px;background:var(--p-a-rule);border-radius:2px;margin:0 auto 14px}', '.CoverSub{font-size:11pt;font-style:italic;color:var(--p-muted);margin-bottom:30px}', '.CoverStatus{display:inline-block;padding:8px 22px;border:1.5px solid var(--p-ink);border-radius:4px;font-size:10.5pt;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--p-ink);background:#fff;margin-bottom:26px}', '.CoverStatus.kind-bad{background:var(--p-ink);color:#fff}', '.CoverStatus.kind-warn{background:var(--p-panel-2)}', '.CoverMeta{width:100%;max-width:520px;border:1px solid var(--p-rule);margin-bottom:26px}', '.CoverMeta caption{background:var(--p-panel-2);padding:9px 14px;font-size:9pt;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:var(--p-ink);border-bottom:1px solid var(--p-rule)}', '.CoverMeta td{padding:9px 14px;font-size:9.5pt;border-bottom:1px solid var(--p-rule-soft);text-align:left}', '.CoverMeta tr:last-child td{border-bottom:none}', '.CmL{font-weight:700;color:var(--p-ink);width:38%;white-space:nowrap;background:var(--p-panel)}', '.CmV{color:var(--p-text)}', '.CoverIntro{max-width:560px}', '.CoverIntro p{font-size:9pt;font-style:italic;color:var(--p-muted);line-height:1.7;margin-bottom:12px}', '.PdfSec{margin-bottom:14px}', '.Pb{page-break-before:always}', '.SecHdr{font-family:var(--p-head);counter-increment:ksec;font-size:13pt;font-weight:700;color:var(--p-ink);text-transform:uppercase;letter-spacing:.5px;margin:24px 0 12px;padding-bottom:6px;border-bottom:2px solid var(--p-ink);page-break-after:avoid}', '.SecHdr::before{content:counter(ksec) ". ";color:var(--p-a-num);font-weight:700}', '.SecBody{padding:2px 0}', '.CardBlk{background:var(--p-panel);border:1px solid var(--p-rule);border-radius:4px;padding:10px 12px;margin-bottom:9px;page-break-inside:avoid;break-inside:avoid}', '.CardTtl{font-size:8pt;font-weight:700;color:var(--p-ink);text-transform:uppercase;letter-spacing:.8px;padding-bottom:5px;border-bottom:1px solid var(--p-rule);margin-bottom:8px}', '.Cgrid{display:grid;grid-template-columns:1fr 1fr;gap:1px 18px}', '.Ci{display:flex;align-items:flex-start;gap:6px;font-size:8.5pt;padding:2px 0;line-height:1.4}', '.Cico{flex-shrink:0;width:12px;font-size:9pt}', '.cy{color:var(--p-ink)}', '.cy .Cico{color:var(--p-ink);font-weight:700}', '.cn{color:var(--p-faint)}', '.cn .Cico{color:var(--p-faint)}', '.Slist{list-style:none;margin:0;padding:0}', '.Sli{display:flex;align-items:flex-start;gap:10px;font-size:10.5pt;color:var(--p-text);padding:6px 2px;border-bottom:1px solid var(--p-rule-soft);line-height:1.4}', '.Sli:last-child{border-bottom:none}', '.SliBox{flex-shrink:0;width:13px;height:13px;margin-top:2px;border:1.5px solid var(--p-ink);border-radius:2px}', '.Ftbl{width:100%;border-collapse:collapse;margin-bottom:8px}', '.Ftbl td{padding:5px 9px;font-size:9pt;border-bottom:1px solid var(--p-rule-soft);vertical-align:top}', '.Fl{color:var(--p-muted);font-weight:600;width:34%;white-space:nowrap}', '.Fv{color:var(--p-text)}', '.Empty{color:var(--p-faint);font-size:8.5pt;font-style:italic;padding:5px 0}', '.NoteBlk{background:var(--p-panel-2);border-left:3px solid var(--p-ink);padding:8px 11px;font-size:8.5pt;margin-top:8px;border-radius:0 3px 3px 0;line-height:1.55}', '.Dtbl{width:100%;border-collapse:collapse;font-size:8.5pt;margin-bottom:10px}', '.Dtbl th{background:var(--p-panel-2);color:var(--p-ink);padding:6px 9px;text-align:left;font-size:8pt;font-weight:700;text-transform:uppercase;letter-spacing:.4px;border-bottom:2px solid var(--p-ink)}', '.Dtbl td{padding:5px 9px;border-bottom:1px solid var(--p-rule-soft)}', '.Dtbl tr:nth-child(even) td{background:var(--p-panel)}', '.SubGrp{margin-bottom:14px}', '.SubLbl{font-family:var(--p-head);font-size:10pt;font-weight:700;color:var(--p-ink);margin-bottom:7px;padding-bottom:4px;border-bottom:1px solid var(--p-ink)}', '.Psec{margin-bottom:15px;page-break-inside:avoid;break-inside:avoid}', '.Plbl{font-size:8pt;font-weight:700;color:var(--p-ink);margin-bottom:7px;text-transform:uppercase;letter-spacing:.6px}', '.Pcnt{font-weight:400;color:var(--p-faint)}', '.Pgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}', '.Pgrid img{width:100%;height:138px;object-fit:cover;border:1px solid var(--p-rule);border-radius:3px;background:var(--p-panel-2);padding:3px;display:block}', '.PhotoGrid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}', '.PhotoCard{border:1px solid var(--p-rule);border-radius:4px;overflow:hidden;background:#fff;page-break-inside:avoid;break-inside:avoid}', '.PhotoCard img{width:100%;height:188px;object-fit:cover;display:block;background:var(--p-panel-2)}', '.PhotoCard figcaption{padding:6px 8px;font-size:8pt;font-style:italic;color:var(--p-muted);text-align:center;border-top:1px solid var(--p-rule-soft)}', '.IssCard,.DefCard{border:1px solid var(--p-rule);border-left:4px solid var(--p-faint);border-radius:4px;padding:10px 12px;margin-bottom:10px;page-break-inside:avoid;break-inside:avoid}', '.IssCard.sev-critical,.DefCard.def-critical,.DefCard.PriCritical{border-left-color:#111}', '.IssCard.sev-major,.DefCard.def-high,.DefCard.PriHigh{border-left-color:#555}', '.IssCard.sev-minor,.DefCard.def-medium,.DefCard.PriMedium{border-left-color:#8a8270}', '.IssCard.sev-observation,.DefCard.def-low,.DefCard.PriLow{border-left-color:#c4bdae}', '.IssHdr,.DefHdr{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid var(--p-rule-soft)}', '.IssNum,.DefNum{font-weight:700;font-size:9pt;color:var(--p-ink)}', '.IssBadge,.DefBadge{padding:2px 9px;border-radius:10px;font-size:7pt;font-weight:700;text-transform:uppercase;letter-spacing:.4px;border:1px solid var(--p-ink);color:var(--p-ink);background:#fff}', '.BadgeCritical,.dbadge-critical{background:#111;color:#fff;border-color:#111}', '.BadgeMajor,.dbadge-high{background:#555;color:#fff;border-color:#555}', '.BadgeMinor,.BadgeMedium,.dbadge-medium{background:#cfc8b8;color:#1b1b1b;border-color:#b3ab98}', '.BadgeObservation,.BadgeLow,.BadgeHigh,.badge-none,.dbadge-low{background:#f1ede4;color:#6f6a60;border-color:#d8d2c4}', '.IssG2,.DefG2{display:grid;grid-template-columns:1fr 1fr;gap:0 16px}', '.Idl{font-size:7pt;color:var(--p-muted);font-weight:700;text-transform:uppercase;letter-spacing:.4px;margin-bottom:2px;margin-top:6px}', '.Idv{font-size:8.5pt;color:var(--p-text);margin-bottom:2px}', '.status-badge{display:inline-block;padding:8px 18px;border:1.5px solid var(--p-ink);border-radius:4px;font-size:11pt;font-weight:700;letter-spacing:.4px;margin:16px 0 6px;color:var(--p-ink);background:#fff}', '.status-badge.kind-bad{background:var(--p-ink);color:#fff}', '.status-badge.kind-warn{background:var(--p-panel-2)}', '.Legend{font-size:8.5pt;text-align:center;margin-bottom:10px;color:var(--p-text)}', '.Legend .Ldot{display:inline-block;width:9px;height:9px;border-radius:50%;margin:0 4px 0 12px;vertical-align:middle;border:1px solid #1b1b1b}', '.Ldot.DCritical{background:#111}', '.Ldot.DHigh{background:#555}', '.Ldot.DMedium{background:#a8a293}', '.Ldot.DLow{background:#fff}', '.SigGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:30px;margin-top:18px}', '.SigGrid.cols-1{grid-template-columns:1fr;max-width:380px;margin-left:auto;margin-right:auto}', '.SigGrid.cols-2{grid-template-columns:1fr 1fr}', '.SigWrap{max-width:380px;margin:26px auto 0;text-align:center;page-break-inside:avoid;break-inside:avoid}', '.FooterBar{border-top:1.5px solid var(--p-ink);padding:6px 0;font-size:7.5pt;color:#555;display:flex;justify-content:space-between;margin-top:24px}', '.Sig{text-align:center;page-break-inside:avoid;break-inside:avoid}', '.SigName{font-size:11pt;font-weight:700;color:var(--p-ink);margin-bottom:2px}', '.SigRole{font-size:9pt;font-style:italic;color:var(--p-muted);margin-bottom:22px}', '.SigHeading{font-size:10pt;font-weight:700;color:var(--p-ink);text-decoration:underline;margin-bottom:22px}', '.SigLine{border-bottom:1px solid #777;margin-bottom:5px;height:30px}', '.SigLbl{font-size:7.5pt;font-style:italic;color:#888;margin-bottom:16px}', '.SigIntro{font-size:9pt;font-style:italic;color:#444;line-height:1.7;text-align:center;margin:18px 0 4px}', '.PdfFooter{position:fixed;bottom:9mm;left:15mm;right:15mm;border-top:1.5px solid var(--p-ink);padding:6px 0;font-size:7.5pt;color:#555;display:flex;justify-content:space-between;background:#fff}', '@media print{', '  .PdfSheet{padding:16mm 15mm 25mm;-webkit-box-decoration-break:clone;box-decoration-break:clone}', '  body>.VeyaMadeWith{bottom:18.5mm}', '  *{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;color-adjust:exact!important}', '  .PdfSec{page-break-inside:auto}', '  .SecHdr{page-break-after:avoid}', '  .CardBlk,.IssCard,.DefCard,.Psec,.Sig,.SubGrp{page-break-inside:avoid;break-inside:avoid}', '}'].join('\n');
  function Esc(S) {
    return String(S == null ? '' : S).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function LogoURL() {
    try {
      return new URL('../../assets/veya-logo.svg', document.baseURI).href;
    } catch (E) {
      return '../../assets/veya-logo.svg';
    }
  }
  function Settings() {
    var D = {
      companyName: '',
      logo: '',
      accent: '',
      docPrefix: 'VEYA'
    };
    try {
      if (!window.Veya || !window.Veya.store) return D;
      var S = window.Veya.store.AppSettings();
      D.companyName = typeof S.companyName === 'string' ? S.companyName : '';
      D.logo = typeof S.logo === 'string' ? S.logo : '';
      D.accent = S.accent || '';
      D.docPrefix = typeof S.docPrefix === 'string' && S.docPrefix.trim() ? S.docPrefix.trim() : 'VEYA';
    } catch (E) {}
    return D;
  }
  function BrandName() {
    try {
      if (window.Veya && window.Veya.store && window.Veya.store.Brand) return window.Veya.store.Brand().name;
    } catch (E) {}
    var Cfg = Settings();
    return Cfg.companyName || (Cfg.logo ? '' : 'VEYA');
  }
  function Sheet(Html) {
    Html = String(Html || '');
    if (/class="PdfSheet"/.test(Html)) return Html;
    if (!/<body[^>]*>/i.test(Html)) return '<div class="PdfSheet">' + Html + '</div>';
    Html = Html.replace(/<body([^>]*)>/i, '<body$1><div class="PdfSheet">');
    return /<\/body>/i.test(Html) ? Html.replace(/<\/body>(?![\s\S]*<\/body>)/i, '</div></body>') : Html + '</div>';
  }
  function DocName(Base) {
    var P = Settings().docPrefix || 'VEYA';
    var B = String(Base || 'Document').replace(/[\\/:*?"<>|]+/g, '').trim().replace(/\s+/g, '-');
    return P + '-' + B;
  }
  function Cover(Opts) {
    Opts = Opts || {};
    var Cfg = Settings();
    var Html = '<div class="Cover">';
    if (Cfg.logo || Cfg.companyName) {
      Html += '<div class="CoverBrand">' + (Cfg.logo ? '<img class="CoverCologo" src="' + Cfg.logo + '" alt="">' : '') + (Cfg.companyName ? '<span class="CoverBrandname">' + Esc(Cfg.companyName) + '</span>' : '') + '</div>';
    } else {
      Html += '<div class="CoverBrand"><img class="CoverLogo" src="' + LogoURL() + '" alt="VEYA"><span class="CoverBrandname">VEYA</span></div>';
    }
    if (Opts.title) Html += '<div class="CoverTitle">' + Opts.title + '</div>';
    Html += '<div class="CoverRule"></div>';
    if (Opts.subtitle) Html += '<div class="CoverSub">' + Opts.subtitle + '</div>';
    if (Opts.status && Opts.status.label) {
      Html += '<div class="CoverStatus ' + ('Kind' + VeyaName(Opts.status.kind || 'good')) + '">' + Esc(Opts.status.label) + '</div>';
    }
    var Rows = (Opts.meta || []).filter(function (R) {
      return R && R[1];
    });
    if (Rows.length) {
      Html += '<table class="CoverMeta"><caption>' + (Opts.metaTitle || 'Report Information') + '</caption><tbody>';
      Html += Rows.map(function (R) {
        return '<tr><td class="CmL">' + Esc(R[0]) + '</td><td class="CmV">' + Esc(R[1]) + '</td></tr>';
      }).join('');
      Html += '</tbody></table>';
    }
    if (Opts.intro) {
      var Paras = Array.isArray(Opts.intro) ? Opts.intro : [Opts.intro];
      Html += '<div class="CoverIntro">' + Paras.map(function (P) {
        return '<p>' + P + '</p>';
      }).join('') + '</div>';
    }
    Html += '</div>';
    return Html;
  }
  function Signatures(Roles, Lines) {
    Roles = Roles || [];
    Lines = Lines || ['Signature', 'Printed Name', 'Date', 'Initials'];
    var Cols = Math.min(Math.max(Roles.length, 1), 3);
    var Blocks = Roles.map(function (R) {
      var H = '';
      if (R.heading) H += '<div class="SigHeading">' + Esc(R.heading) + '</div>';
      if (R.name) H += '<div class="SigName">' + Esc(R.name) + '</div>';
      if (R.role) H += '<div class="SigRole">' + Esc(R.role) + '</div>';else if (!R.heading) H += '<div style="height:18px"></div>';
      H += Lines.map(function (L) {
        return '<div class="SigLine"></div><div class="SigLbl">' + Esc(L) + '</div>';
      }).join('');
      return '<div class="Sig">' + H + '</div>';
    }).join('');
    return '<div class="SigGrid ' + ('Cols' + VeyaName(Cols)) + '">' + Blocks + '</div>';
  }
  function Footer() {
    var Name = BrandName();
    var Left = Name ? '<strong>' + Esc(Name) + '</strong>' : '';
    return '<div class="PdfFooter"><span>' + Left + '</span><span>Confidential — For Authorized Use Only</span></div>';
  }
  function Doc(Opts) {
    Opts = Opts || {};
    var Cfg = Settings();
    var AccentVar = Cfg.accent ? ':root{--veya-accent:' + Esc(Cfg.accent) + '}\n' : '';
    return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">' + '<meta name="viewport" content="width=device-width,initial-scale=1">' + '<title>' + Esc(Opts.title || 'Report') + '</title><style>' + AccentVar + CSS + '</style></head><body>' + (Opts.body || '') + Footer() + '</body></html>';
  }
  function Render(W, Html, DocTitle) {
    Html = Sheet(Html);
    try {
      if (W && !W.closed) W.close();
    } catch (E) {}
    if (window.Veya && window.Veya.print) {
      return window.Veya.print.open({
        title: DocTitle || 'Report',
        build: window.Veya.print.FromHtml(Html)
      });
    }
    var Nw = window.open('', '_blank');
    if (!Nw) return;
    Nw.document.open();
    Nw.document.write(Html);
    Nw.document.close();
    try {
      Nw.document.title = DocTitle || 'Report';
    } catch (E) {}
    setTimeout(function () {
      Nw.focus();
      Nw.print();
    }, 600);
  }
  window.VeyaPDF = {
    css: CSS,
    Esc: Esc,
    LogoURL: LogoURL,
    settings: Settings,
    DocName: DocName,
    cover: Cover,
    Signatures: Signatures,
    footer: Footer,
    sheet: Sheet,
    BrandName: BrandName,
    doc: Doc,
    Render: Render
  };
})();
