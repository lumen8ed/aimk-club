/* app.js: Reggie setup. Collects the setup answers, shows the registry layout, and fills in the four package files. */
(function () {
  'use strict';
  var T = window.ReggieTemplates;
  var STORE = 'reggie-setup-v1';
  var STARTER = ['ai', 'business', 'business-strategy', 'coaching', 'content-creation', 'marketing', 'social-media', 'sales', 'offers', 'leadership', 'mindset', 'productivity', 'finance', 'events', 'website', 'brand', 'email-marketing', 'lead-generation', 'ideal-client', 'launches', 'habits', 'goals', 'values', 'relationships', 'money-mindset', 'storytelling', 'public-speaking', 'time-management', 'self-care', 'communication'];
  var S = null, resetArmed = false, REG = [];
  var $ = function (id) { return document.getElementById(id); };

  function fresh() {
    return { screen: 0, name: '', business: '', ownerPick: '', legal: '', subjects: [], startFolder: '', logFolder: '', batch: '50', allowed: '', never: '', peek: 'transcript' };
  }
  function load() {
    try { var raw = localStorage.getItem(STORE); if (raw) { var o = JSON.parse(raw), f = fresh(); Object.keys(f).forEach(function (k) { if (o[k] !== undefined && o[k] !== null) f[k] = o[k]; }); return f; } } catch (e) { /* storage may be blocked */ }
    return null;
  }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { /* ignore */ } }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function slug(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  function ownerSlug() { return S.ownerPick === 'me' ? slug(S.name) : S.ownerPick === 'biz' ? slug(S.business) : ''; }

  /* ---------- the registry, read from the registry file itself ---------- */
  function parseRegistry(md) {
    var out = [], sec = '';
    md.split('\n').forEach(function (l) {
      var h = l.match(/^## (.+)/); if (h) { sec = h[1].trim(); return; }
      if (l.charAt(0) !== '|') return;
      var c = l.split('|').slice(1, -1).map(function (x) { return x.trim(); });
      if (c.length < 4 || !/^[a-z][a-z-]*$/.test(c[0])) return;
      var f = c[2].match(/`([^`]+)`/); if (!f) return;
      out.push({ sec: sec, prefix: c[0], what: c[1].replace(/`/g, ''), formula: f[1], ex: c[3].split('<br>')[0].replace(/`/g, '').trim() });
    });
    return out;
  }
  function kindOf(part, i) {
    var p = part.replace(/[\[\]]/g, '');
    if (i === 0) return 'type';
    if (/^date$/.test(p)) return 'date';
    if (/^vNN$/.test(p)) return 'version';
    if (/subject|topic|category/.test(p)) return 'topic';
    if (/owner|author|artist|company|people|brand|teacher|presenter|agent-name|subject-name/.test(p)) return 'author';
    return 'title';
  }
  function chips(parts, kinds) {
    return parts.map(function (p, i) {
      return (i ? '<span class="sep">--</span>' : '') + '<span class="seg seg-' + (kinds ? kinds[i] : 'title') + '">' + esc(p) + '</span>';
    }).join('');
  }
  function peekHtml(r) {
    var fparts = r.formula.split('--'), kinds = fparts.map(kindOf);
    var o = ownerSlug(), legal = slug(S.legal);
    var eparts = r.ex.split('--').map(function (p) {
      if (o && (p === 'owner' || p === 'author' || p === 'artist')) return o;
      if (legal && p === 'your-business-llc') return legal;
      return p;
    });
    var req = kinds.filter(function (k, i) { return fparts[i].charAt(0) !== '['; });
    var ek = eparts.length === fparts.length ? kinds : (eparts.length === req.length ? req : null);
    return '<div class="what">' + esc(r.what) + '</div>' +
      '<div class="peek-row"><div class="lbl">Formula</div><div class="nm">' + chips(fparts, kinds) + '</div></div>' +
      '<div class="peek-row"><div class="lbl">Example name</div><div class="nm">' + chips(eparts, ek) + '</div></div>' +
      '<div class="legend"><span><i style="background:#1e4120"></i>type</span><span><i style="background:#2c2316"></i>title</span><span><i style="background:#053527"></i>subject</span><span><i style="background:#9c7b34"></i>owner</span><span><i style="background:#b28900"></i>date</span><span><i style="background:#2e5a38"></i>version</span></div>';
  }

  /* ---------- filling in the four files ---------- */
  function fillFile(t) {
    var none = 'none yet';
    var plain = {
      'your-name': S.name.trim(), 'business-name': S.business.trim(), 'owner-author-name-slug': ownerSlug(),
      'automation-allowed': S.allowed.trim() || none, 'automation-never': S.never.trim() || none,
      'batch-size': String(parseInt(S.batch, 10) || 50), 'log-folder-path': S.logFolder.trim()
    };
    var regVals = {
      'your-name': slug(S.name), 'owner-author-name-slug': ownerSlug(), 'business-name-slug': slug(S.business), 'legal-business-name-slug': slug(S.legal),
      'subject-words': S.subjects.join(', '), 'log-folder-path': S.logFolder.trim(), 'starting-folder': S.startFolder.trim(),
      'automation-allowed': S.allowed.trim(), 'automation-never': S.never.trim() || none, 'batch-size': String(parseInt(S.batch, 10) || 50)
    };
    var vals = t.name.indexOf('prefix-registry') === 0 ? regVals : plain;
    var text = t.text;
    if (t.name.indexOf('start-here') === 0) text = text.replace('such as {{business-name}}', 'such as @@KEEP@@');
    text = text.replace(/\{\{([a-z-]+)\}\}/g, function (m, k) { return Object.prototype.hasOwnProperty.call(vals, k) ? vals[k] : m; });
    return text.replace('@@KEEP@@', '{{business-name}}');
  }
  function packageFiles() { return T.map(function (t) { return { name: t.name, text: fillFile(t) }; }); }

  /* ---------- screens ---------- */
  function field(label, id, key, ph, hint) {
    return '<div class="q"><div class="q-head"><h3 class="qt"><label for="' + id + '">' + label + '</label></h3></div>' + (hint ? '<p class="hint" style="margin-left:0">' + hint + '</p>' : '') +
      '<div class="q-body"><input type="text" id="' + id + '" data-bind="' + key + '" value="' + esc(S[key]) + '" placeholder="' + esc(ph) + '" autocomplete="off"></div></div>';
  }
  function s0() {
    return '<section class="screen hero" aria-labelledby="h"><h1 id="h" tabindex="-1">Meet Reggie, your file-naming agent</h1>' +
      '<p class="tag">Your files. Your words. Your way.</p>' +
      '<p class="lede">Reggie looks at each file, works out what it is, and gives it a simple name, so a name alone tells you what the file is, who it belongs to, and when it was made. A few quick questions set Reggie up for you.</p>' +
      '<div class="ba"><div class="row"><span class="tagline">Before</span><span class="before">morning meeting notes FINAL.txt</span></div>' +
      '<div class="row"><span class="tagline">After</span><span class="nm"><span class="seg seg-type">transcript</span><span class="sep">--</span><span class="seg seg-title">morning-meeting</span><span class="sep">--</span><span class="seg seg-topic">catch-up</span><span class="sep">--</span><span class="seg seg-author">jordan-and-sam</span><span class="sep">--</span><span class="seg seg-date">2026-12-05</span></span></div></div>' +
      '<p class="count">Illustrative sample.</p>' +
      '<div class="promise"><span>Reggie only renames</span><span>You approve every preview</span><span>Nothing is ever deleted or moved</span></div>' +
      '<div class="nav" style="justify-content:flex-start"><button type="button" class="btn" data-act="start" id="startBtn">Set up Reggie</button></div></section>';
  }
  function s1() {
    var radio = function (v, label, sl) {
      return '<label class="opt"><input type="radio" name="ownerPick" value="' + v + '"' + (S.ownerPick === v ? ' checked' : '') + '><span><b>' + label + '</b><small class="mono" id="sl-' + v + '">' + esc(sl) + '</small></span></label>';
    };
    return field('Your name', 'name', 'name', 'For example: Jordan Lee', '') +
      '<div class="slug" id="slug-name"></div>' +
      field('Your business name', 'business', 'business', 'For example: Lee Coaching Studio', '') +
      '<div class="slug" id="slug-business"></div>' +
      '<div class="q"><div class="q-head"><h3 class="qt">Which name goes in the owner & author spot of your file names?</h3></div><p class="hint" style="margin-left:0">Reggie uses the same choice every time.</p>' +
      '<div class="q-body"><div class="opts two">' + radio('me', 'My own name', slug(S.name) || 'your-name') + radio('biz', 'My business name', slug(S.business) || 'your-business') + '</div></div></div>' +
      field('Your legal business name', 'legal', 'legal', 'For example: Lee Coaching Studio LLC', 'This goes on contracts. Leave it empty if you do not have one yet.') +
      '<div class="slug" id="slug-legal"></div>';
  }
  function s2() {
    var list = STARTER.slice();
    S.subjects.forEach(function (w) { if (list.indexOf(w) < 0) list.push(w); });
    var ch = list.map(function (w) {
      return '<label class="chip"><input type="checkbox" data-subj="' + esc(w) + '"' + (S.subjects.indexOf(w) > -1 ? ' checked' : '') + '><span>' + esc(w) + '</span></label>';
    }).join('');
    return '<div class="q"><div class="q-head"><h3 class="qt">Which subject words do you use?</h3></div><p class="hint" style="margin-left:0">These are the topics you file by and the words you search with. Every file name carries one subject.</p>' +
      '<div class="q-body"><div class="chips" id="subjChips">' + ch + '</div>' +
      '<div class="addrow"><input type="text" id="customSubj" placeholder="Add your own word" autocomplete="off" aria-label="Add your own subject word"><button type="button" class="btn ghost" data-act="add-subj">Add</button></div>' +
      '<div class="count" id="subjCount"></div></div></div>';
  }
  function s3() {
    return field('Which folder should Reggie work in first?', 'startFolder', 'startFolder', 'For example: Drive / Inbox', 'Reggie starts in one folder so the first batch stays small.') +
      field('Where should Reggie save its logs?', 'logFolder', 'logFolder', 'For example: Drive / Reggie logs', 'Reggie makes one folder per day, named yyyy-mm-dd, but only on days when there is something to save.');
  }
  function s4() {
    return '<div class="q"><div class="q-head"><h3 class="qt"><label for="batch">How many files per batch?</label></h3></div><p class="hint" style="margin-left:0">The first batch is a 20-file practice batch. After that, 50 is the starting point and you can change it.</p>' +
      '<div class="q-body"><input type="text" inputmode="numeric" id="batch" data-bind="batch" value="' + esc(S.batch) + '" autocomplete="off" style="max-width:140px"></div></div>' +
      '<div class="q"><div class="q-head"><h3 class="qt"><label for="allowed">What may Reggie rename on its own, once you trust it?</label></h3></div><p class="hint" style="margin-left:0">Scheduled runs are off until you choose. Leave this empty for now.</p>' +
      '<div class="q-body"><textarea id="allowed" data-bind="allowed" placeholder="Leave empty until you trust Reggie">' + esc(S.allowed) + '</textarea></div></div>' +
      '<div class="q"><div class="q-head"><h3 class="qt"><label for="never">What must Reggie never rename on its own?</label></h3></div>' +
      '<div class="q-body"><textarea id="never" data-bind="never" placeholder="For example: anything in the Contracts folder">' + esc(S.never) + '</textarea></div></div>';
  }
  function s5() {
    var secs = [], by = {};
    REG.forEach(function (r) { if (!by[r.sec]) { by[r.sec] = []; secs.push(r.sec); } by[r.sec].push(r); });
    var opts = secs.map(function (s) {
      return '<optgroup label="' + esc(s) + '">' + by[s].map(function (r) { return '<option value="' + esc(r.prefix) + '"' + (r.prefix === S.peek ? ' selected' : '') + '>' + esc(r.prefix) + '</option>'; }).join('') + '</optgroup>';
    }).join('');
    var cur = REG.filter(function (r) { return r.prefix === S.peek; })[0] || REG[0];
    return '<div class="q"><div class="q-head"><h3 class="qt"><label for="peekSel">Pick a file type</label></h3></div><p class="hint" style="margin-left:0">Every type has its own formula in the prefix registry. The example names are made up.</p>' +
      '<div class="q-body"><select id="peekSel">' + opts + '</select><div id="peekOut">' + (cur ? peekHtml(cur) : '') + '</div></div></div>';
  }
  function s6() {
    var rows = [['Your name', slug(S.name)], ['Business name', slug(S.business)], ['Owner & author name', ownerSlug()], ['Legal business name', slug(S.legal) || 'not set'],
      ['Subject words', S.subjects.join(', ')], ['Starting folder', S.startFolder.trim()], ['Log folder', S.logFolder.trim()], ['Batch size', String(parseInt(S.batch, 10) || 50)],
      ['May rename on its own', S.allowed.trim() || 'nothing yet'], ['Never rename on its own', S.never.trim() || 'nothing yet']];
    var sum = rows.map(function (r) { return '<div><small>' + r[0] + '</small><b>' + esc(r[1]) + '</b></div>'; }).join('');
    var files = packageFiles().map(function (f, i) {
      return '<details><summary><span style="color:var(--ink)">' + esc(f.name) + '</span><span>' + f.text.length.toLocaleString('en-US') + ' characters</span></summary><div class="body"><button type="button" class="btn ghost small" data-copy="' + i + '">Copy this file</button><pre id="pre-' + i + '">' + esc(f.text) + '</pre></div></details>';
    }).join('');
    return '<div class="sum">' + sum + '</div><div class="files">' + files + '</div>' +
      '<div class="cta"><button type="button" class="btn" id="dlBtn" data-act="download">Download the 4 files (.zip)</button></div><div class="fmsg" id="dlMsg" role="status"></div>';
  }

  var SCREENS = [
    { id: 'welcome' },
    { tag: 'About you', title: 'First, let\'s get acquainted.', sub: 'A few quick details so Reggie knows who it works for.', body: s1, check: function () {
      if (!S.name.trim()) return 'Add your name to continue.';
      if (!S.business.trim()) return 'Add your business name to continue.';
      if (!S.ownerPick) return 'Pick which name goes in the owner & author spot.';
      return ''; }, next: 'Next: subject words' },
    { tag: 'Subjects', title: 'Your subject words.', sub: 'The words you search with become the subject in every name.', body: s2, check: function () { return S.subjects.length ? '' : 'Pick or add at least one subject word.'; }, next: 'Next: folders' },
    { tag: 'Folders', title: 'Where Reggie works & saves.', sub: 'One folder to start in, and one folder for the logs.', body: s3, check: function () {
      if (!S.startFolder.trim()) return 'Add the folder Reggie starts in.';
      if (!S.logFolder.trim()) return 'Add the folder where Reggie saves its logs.';
      return ''; }, next: 'Next: limits' },
    { tag: 'Limits', title: 'Limits & trust.', sub: 'Reggie starts slow on purpose, and you decide how far it grows.', body: s4, check: function () {
      var n = parseInt(S.batch, 10); return (n > 0 && String(n) === String(S.batch).trim()) ? '' : 'Batch size needs to be a whole number, like 50.'; }, next: 'Next: peek at the names' },
    { tag: 'Registry', title: 'Peek at the names.', sub: 'See how the prefix registry builds a file name.', body: s5, next: 'Next: your package' },
    { tag: 'Package', title: 'Your Reggie package.', sub: 'Four files, filled in with your answers.', body: s6 }
  ];
  var LAST = SCREENS.length - 1;

  /* ---------- render ---------- */
  function renderChrome() {
    var k = S.screen, bar = '';
    for (var i = 1; i <= LAST; i++) bar += '<i' + (i <= k ? ' class="on"' : '') + '></i>';
    $('bar').innerHTML = bar;
    $('stepTag').innerHTML = k === 0 ? 'Welcome' : '<b>' + (k < 10 ? '0' : '') + k + ' / 0' + LAST + '</b> &middot; ' + SCREENS[k].tag;
    $('safety').hidden = k === 0;
  }
  function render(top) {
    var sc = SCREENS[S.screen], app = $('app');
    if (S.screen === 0) app.innerHTML = s0();
    else {
      var nav = '<div class="nav"><div class="err" id="stepErr" role="alert"></div><button type="button" class="btn ghost" data-act="back">Back</button>' +
        (S.screen < LAST ? '<button type="button" class="btn" data-act="next" id="nextBtn">' + sc.next + '</button>' : '') + '</div>';
      app.innerHTML = '<section class="screen" aria-labelledby="h"><h2 id="h" tabindex="-1">' + sc.title + '</h2><p class="sub">' + sc.sub + '</p>' + sc.body() + nav + '</section>';
    }
    renderChrome(); updateLive();
    if (top) { var h = $('h'); if (h) { h.focus({ preventScroll: true }); } try { window.scrollTo(0, 0); } catch (e) { /* ignore */ } }
  }
  function updateLive() {
    var set = function (id, t) { var e = $(id); if (e) e.textContent = t; };
    set('slug-name', S.name.trim() ? 'File-name version: ' + slug(S.name) : '');
    set('slug-business', S.business.trim() ? 'File-name version: ' + slug(S.business) : '');
    set('slug-legal', S.legal.trim() ? 'File-name version: ' + slug(S.legal) : '');
    set('sl-me', slug(S.name) || 'your-name'); set('sl-biz', slug(S.business) || 'your-business');
    set('subjCount', S.subjects.length + ' chosen');
  }
  function showErr(m) { var e = $('stepErr'); if (e) e.textContent = m || ''; }
  function go(d) {
    if (d > 0) { var chk = SCREENS[S.screen].check; var err = chk ? chk() : ''; if (err) { showErr(err); return; } }
    S.screen = Math.max(0, Math.min(LAST, S.screen + d)); save(); render(true);
  }
  function addSubj() {
    var inp = $('customSubj'); if (!inp) return;
    var w = slug(inp.value); inp.value = ''; if (!w) return;
    if (S.subjects.indexOf(w) < 0) S.subjects.push(w);
    save(); render(false); var n = $('customSubj'); if (n) n.focus();
  }

  /* ---------- events ---------- */
  function copyText(text, btn) {
    var done = function (ok) { var old = btn.getAttribute('data-label') || btn.textContent; btn.setAttribute('data-label', old); btn.textContent = ok ? 'Copied' : 'Select the text to copy'; setTimeout(function () { btn.textContent = old; }, 1800); };
    try { navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
  }
  function download() {
    var msg = $('dlMsg'); msg.textContent = '';
    if (!window.JSZip) { msg.textContent = 'The zip tool did not load. Use the Copy buttons on each file instead.'; return; }
    try {
      var z = new window.JSZip(), folder = z.folder('reggie-file-naming-agent');
      packageFiles().forEach(function (f) { folder.file(f.name, f.text); });
      z.generateAsync({ type: 'blob' }).then(function (blob) {
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'reggie-file-naming-agent.zip';
        document.body.appendChild(a); a.click(); a.remove();
        msg.textContent = 'Your zip is ready. Check your downloads folder. If nothing downloads, use the Copy buttons on each file.';
      }, function () { msg.textContent = 'The zip could not be made. Use the Copy buttons on each file instead.'; });
    } catch (e) { msg.textContent = 'The zip could not be made. Use the Copy buttons on each file instead.'; }
  }
  document.addEventListener('input', function (e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-bind');
    if (k) { S[k] = e.target.value; save(); updateLive(); showErr(''); }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'ownerPick') { S.ownerPick = t.value; save(); showErr(''); }
    else if (t.hasAttribute('data-subj')) {
      var w = t.getAttribute('data-subj'), i = S.subjects.indexOf(w);
      if (t.checked && i < 0) S.subjects.push(w); else if (!t.checked && i > -1) S.subjects.splice(i, 1);
      save(); updateLive(); showErr('');
    } else if (t.id === 'peekSel') {
      S.peek = t.value; save();
      var r = REG.filter(function (x) { return x.prefix === S.peek; })[0]; if (r) $('peekOut').innerHTML = peekHtml(r);
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'customSubj') { e.preventDefault(); addSubj(); } });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    var act = t.getAttribute('data-act');
    if (t.hasAttribute('data-copy')) { var i = +t.getAttribute('data-copy'); copyText(packageFiles()[i].text, t); return; }
    if (act !== 'reset') { resetArmed = false; var rb = $('resetBtn'); if (rb) rb.textContent = 'Start over'; }
    if (act === 'start') go(1);
    else if (act === 'next') go(1);
    else if (act === 'back') go(-1);
    else if (act === 'add-subj') addSubj();
    else if (act === 'download') download();
    else if (act === 'reset') {
      if (!resetArmed) { resetArmed = true; t.textContent = 'Click again to erase your answers'; }
      else { resetArmed = false; S = fresh(); try { localStorage.removeItem(STORE); } catch (x) { /* ignore */ } render(true); t.textContent = 'Start over'; }
    }
  });

  var reg = T.filter(function (t) { return t.name.indexOf('prefix-registry') === 0; })[0];
  REG = reg ? parseRegistry(reg.text) : [];
  S = load() || fresh();
  render(false);
})();
