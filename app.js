/* Weather: render day tiles from wx-data; tap a day for its 3-hourly rows */
(function () {
  var el = document.getElementById('wx-data'), bar = document.getElementById('wx'), panel = document.getElementById('wxday');
  if (!el || !bar || !panel) return;
  var days = [];
  try { days = JSON.parse(el.textContent); } catch (e) { return; }
  function cell(cls, text, tag) { var s = document.createElement(tag || 'span'); if (cls) s.className = cls; s.textContent = text; return s; }
  function rainMax(d) { return d.h.reduce(function (m, r) { return Math.max(m, r[3] || 0); }, 0); }
  function show(i) {
    Array.prototype.forEach.call(bar.children, function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
    var d = days[i]; panel.textContent = '';
    panel.appendChild(cell('hd', d.date + ': ' + d.sum + ', ' + d.hi + '° / ' + d.lo + '°', 'div'));
    var head = cell('hr head', '', 'div');
    ['Time', 'Weather', 'Temp', 'Rain', 'Wind'].forEach(function (t, k) { var s = cell(k > 1 ? (k === 2 ? 'tc' : k === 3 ? 'rc' : 'wc') : '', t); if (k === 2) s.style.fontFamily = 'inherit'; if (k === 2) s.style.fontSize = 'inherit'; head.appendChild(s); });
    panel.appendChild(head);
    d.h.forEach(function (r) {
      var row = cell('hr' + ((r[3] || 0) >= 60 ? ' wet' : ''), '', 'div');
      row.appendChild(cell('', r[0], 'b'));
      row.appendChild(cell('', r[1]));
      row.appendChild(cell('tc', r[2] + '°'));
      row.appendChild(cell('rc', (r[3] == null ? '-' : r[3] + '%')));
      row.appendChild(cell('wc', (r[4] == null ? '-' : r[4] + 'mph')));
      panel.appendChild(row);
    });
  }
  days.forEach(function (d, i) {
    var b = document.createElement('button'); b.type = 'button'; if (d.best) b.className = 'best';
    b.setAttribute('aria-label', d.date + ', ' + d.sum);
    b.appendChild(cell('', d.d, 'b')); b.appendChild(cell('t', d.hi + '/' + d.lo)); b.appendChild(cell('r', rainMax(d) + '%'));
    b.addEventListener('click', function () { show(i); });
    bar.appendChild(b);
  });
  if (days.length) show(0);
})();
/* Job Radar: separate view (#jobboard), rendered live from the jobs collection */
(function () {
  var main = document.querySelector('main');
  var today = main ? main.getAttribute('data-edition') : '';
  var area = 'all', jobs = [], db = null, open = {}, showAll = false;
  function isTop(j) { return showAll || j.fit === 'strong'; }
  var FIT = { strong: ['Strong fit', 'tag fit'], good: ['Good fit', 'tag fit'], look: ['Worth a look', 'tag'] };
  var STAGES = ['Applied', 'Interview', 'Offer', 'Rejected', 'Withdrawn'];
  function $(id) { return document.getElementById(id); }
  function route() {
    var on = location.hash === '#jobboard';
    document.body.classList.toggle('jb-on', on);
    if (on || location.hash === '#sheet') window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route); route();
  function daysAgo(d) { if (!d || !today) return 999; return Math.round((new Date(today) - new Date(d)) / 86400000); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function safeUrl(u) { return typeof u === 'string' && u.indexOf('https://') === 0 ? u : ''; }
  function save(j, fields) {
    if (!db) return Promise.reject();
    var ref = db.doc('jobs/' + j.id);
    return ref.update(fields).catch(function () { var m = 'Couldn\'t save that. Check you\'re signed in and try again.'; $('jb-status').textContent = m; alert(m); });
  }
  function setStatus(j, st) {
    var f = { status: st, statusAt: new Date().toISOString() };
    if (st === 'applied' && !j.appliedOn) { f.appliedOn = today; f.stage = 'Applied'; }
    Object.keys(f).forEach(function (k) { j[k] = f[k]; }); render();
    save(j, f);
  }
  function row(j, hist) {
    var d = el('details', 'job'); var key = j.id + (hist ? ':h' : '');
    if (open[key]) d.open = true;
    d.addEventListener('toggle', function () { open[key] = d.open; });
    var s = el('summary');
    s.appendChild(el('span', 'when', j.town || (j.area === 'remote' ? 'Remote' : '')));
    var w = el('span', 'what');
    w.appendChild(el('b', '', j.title || 'Untitled role'));
    w.appendChild(document.createTextNode(' · ' + [j.company, j.salary].filter(Boolean).join(' · ')));
    if (hist) w.appendChild(el('span', 'tag stage ' + (j.stage || 'Applied'), j.stage || 'Applied'));
    else if (FIT[j.fit]) w.appendChild(el('span', FIT[j.fit][1], FIT[j.fit][0]));
    if (!hist) { if (j.direct) w.appendChild(el('span', 'tag home', 'Apply direct')); else if (j.agency) w.appendChild(el('span', 'tag paid', 'Agency')); }
    s.appendChild(w); d.appendChild(s);
    if (j.why) d.appendChild(el('p', '', j.why));
    var meta = [j.location, j.posted ? 'Posted ' + j.posted : '', j.closing ? 'Closes ' + j.closing : '', j.source ? 'via ' + j.source : '', hist && j.appliedOn ? 'Applied ' + j.appliedOn : ''].filter(Boolean).join(' · ');
    if (meta) d.appendChild(el('p', 'jbmeta', meta));
    var acts = el('div', 'jobacts');
    var u = safeUrl(j.url);
    if (u) { var a = el('a', '', hist ? 'Open advert' : 'View and apply'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; acts.appendChild(a); }
    if (!hist) {
      [['saved', 'Save'], ['applied', 'Applied'], ['hidden', 'Not for me']].forEach(function (p) {
        var b = el('button', '', p[1]); b.type = 'button';
        b.setAttribute('aria-pressed', j.status === p[0] ? 'true' : 'false');
        b.addEventListener('click', function () { setStatus(j, j.status === p[0] ? 'new' : p[0]); });
        acts.appendChild(b);
      });
    } else {
      var undo = el('button', '', 'Move back to saved'); undo.type = 'button';
      undo.addEventListener('click', function () { setStatus(j, 'saved'); });
      acts.appendChild(undo);
    }
    d.appendChild(acts);
    if (hist) {
      var h = el('div', 'jbhist');
      var l1 = el('label', '', 'Stage'); var sel = el('select');
      STAGES.forEach(function (st) { var o = el('option', '', st); o.value = st; if ((j.stage || 'Applied') === st) o.selected = true; sel.appendChild(o); });
      sel.addEventListener('change', function () { j.stage = sel.value; render(); save(j, { stage: sel.value, stageAt: new Date().toISOString() }); });
      l1.appendChild(sel); h.appendChild(l1);
      var l2 = el('label', '', 'Notes'); var ta = el('textarea'); ta.value = j.notes || ''; ta.placeholder = 'Recruiter, interview date, follow-ups…';
      ta.addEventListener('blur', function () { if (ta.value !== (j.notes || '')) { j.notes = ta.value; save(j, { notes: ta.value }); } });
      l2.appendChild(ta); h.appendChild(l2); d.appendChild(h);
    }
    return d;
  }
  function fill(id, list, emptyText, hist) {
    var box = $(id); if (!box) return; box.textContent = '';
    if (!list.length) { box.appendChild(el('p', 'jbempty', emptyText)); return; }
    list.forEach(function (j) { box.appendChild(row(j, hist)); });
  }
  var rank = { strong: 0, good: 1, look: 2 };
  function byFit(a, b) { return (a.direct ? 0 : 1) - (b.direct ? 0 : 1) || (rank[a.fit] || 3) - (rank[b.fit] || 3) || String(b.firstSeen).localeCompare(String(a.firstSeen)); }
  function render() {
    var vis = jobs.filter(function (j) { return area === 'all' || j.area === area; });
    var fresh = vis.filter(function (j) { return (j.status || 'new') === 'new'; });
    var weaker = fresh.filter(function (j) { return !isTop(j) && daysAgo(j.firstSeen) <= 14; }).length;
    fresh = fresh.filter(isTop);
    var t = fresh.filter(function (j) { return j.firstSeen === today; }).sort(byFit);
    var wk = fresh.filter(function (j) { var n = daysAgo(j.firstSeen); return n > 0 && n <= 14; }).sort(byFit);
    var sv = vis.filter(function (j) { return j.status === 'saved'; }).sort(byFit);
    var ap = vis.filter(function (j) { return j.status === 'applied'; }).sort(function (a, b) { return String(b.appliedOn).localeCompare(String(a.appliedOn)); });
    var hid = vis.filter(function (j) { return j.status === 'hidden'; }).length;
    fill('jb-today', t, showAll ? 'Nothing new today. Fresh searches run every morning.' : 'No strong matches today. Only really good fits make the cut now, so quiet days are normal.');
    var sb = $('jb-strong'); if (sb) { sb.setAttribute('aria-pressed', showAll ? 'false' : 'true'); sb.textContent = showAll ? 'Showing all' : 'Strong fits only' + (weaker ? ' (' + weaker + ' hidden)' : ''); }
    fill('jb-week', wk, 'Nothing else from the last two weeks waiting for you.');
    fill('jb-saved', sv, 'Nothing saved yet. Tap Save on any job to keep it here.');
    fill('jb-applied', ap, 'No applications yet. Tap Applied on a job and it moves down here with the date.', true);
    $('jb-hidden').textContent = hid ? hid + ' marked Not for me (they won\'t come back).' : '';
    var all = jobs.filter(function (j) { return (j.status || 'new') === 'new' && isTop(j); });
    $('jb-n-today').textContent = all.filter(function (j) { return j.firstSeen === today; }).length;
    $('jb-n-week').textContent = all.filter(function (j) { return daysAgo(j.firstSeen) <= 7; }).length;
    $('jb-n-saved').textContent = jobs.filter(function (j) { return j.status === 'saved'; }).length;
    $('jb-n-applied').textContent = jobs.filter(function (j) { return j.status === 'applied'; }).length;
    var nt = all.filter(function (j) { return j.firstSeen === today; });
    $('jb-btn-count').textContent = nt.length ? nt.length + ' new today' : 'Open';
    var tz = $('jbteaser');
    if (tz) {
      tz.textContent = '';
      var top = nt.slice().sort(byFit).slice(0, 3);
      if (!top.length) tz.appendChild(el('p', 'jbempty', 'No new matches today. Your saved jobs and history are in the Job Radar.'));
      top.forEach(function (j) { tz.appendChild(row(j, false)); });
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll('.jbfilter button'), function (b) {
    b.addEventListener('click', function () {
      area = b.dataset.area;
      Array.prototype.forEach.call(document.querySelectorAll('.jbfilter button'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      render();
    });
  });
  (function () {
    var bar = document.querySelector('.jbfilter'); if (!bar) return;
    var b = el('button', '', 'Strong fits only'); b.type = 'button'; b.id = 'jb-strong'; b.className = 'jbstrong'; b.setAttribute('aria-pressed', 'true');
    b.addEventListener('click', function () { showAll = !showAll; render(); });
    bar.appendChild(b);
  })();
  var manual = null, manualRef = null;
  function renderManual() {
    var box = $('jb-manual'), sec = $('jb-manual-sec'); if (!box) return; box.textContent = '';
    var items = manual && manual.sites ? manual.sites : [];
    var due = items.map(function (m, i) { return { m: m, i: i, age: m.lastChecked ? daysAgo(m.lastChecked) : 999 }; })
      .filter(function (x) { return x.age >= (x.m.every || 7); })
      .sort(function (a, b) { return b.age - a.age; }).slice(0, manual && manual.perDay ? manual.perDay : 4);
    if (sec) sec.hidden = !items.length;
    if (!due.length) { box.appendChild(el('p', 'jbempty', 'All checked. Nothing to look at by hand today.')); return; }
    due.forEach(function (x) {
      var d = el('details', 'job'); var sm = el('summary');
      sm.appendChild(el('span', 'when', x.age >= 999 ? 'New' : x.age + 'd ago'));
      var w = el('span', 'what'); w.appendChild(el('b', '', x.m.n)); if (x.m.kind) w.appendChild(el('span', 'tag', x.m.kind)); sm.appendChild(w); d.appendChild(sm);
      if (x.m.why) d.appendChild(el('p', '', x.m.why));
      var acts = el('div', 'jobacts');
      var u = safeUrl(x.m.u); if (u) { var a = el('a', '', 'Open site'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; acts.appendChild(a); }
      var b = el('button', '', 'Done, checked'); b.type = 'button';
      b.addEventListener('click', function () {
        var sites = manual.sites.map(function (m) { return Object.assign({}, m); });
        sites[x.i].lastChecked = today; manual = Object.assign({}, manual, { sites: sites }); renderManual();
        if (manualRef) manualRef.update({ sites: sites }).catch(function () { alert('Couldn\'t save that. Check you\'re signed in and try again.'); });
      });
      acts.appendChild(b); d.appendChild(acts); box.appendChild(d);
    });
  }
  var timer = setTimeout(function () { $('jb-status').textContent = 'Jobs can\'t be reached yet. Open the page in Claude while signed in.'; var tz = $('jbteaser'); if (tz && !jobs.length) tz.textContent = 'Open the page in Claude while signed in to see today\'s matches.'; }, 10000);
  if (!window.claude || typeof window.claude.use !== 'function') return;
  window.claude.use('db').then(function (d) {
    if (!d) { clearTimeout(timer); $('jb-status').textContent = 'Open the page in Claude while signed in to see your jobs.'; return; }
    db = d;
    manualRef = db.doc('jobconfig/manual');
    manualRef.onSnapshot(function (snap) { manual = snap && snap.exists !== false && typeof snap.data === 'function' ? Object.assign({}, snap.data() || {}) : null; renderManual(); }, function () {});
    db.collection('jobs').onSnapshot(function (snap) {
      jobs = snap.docs.map(function (x) { var v = Object.assign({}, x.data() || {}); v.id = x.id; return v; });
      if (!snap.metadata || !snap.metadata.fromCache) { clearTimeout(timer); $('jb-status').textContent = 'Up to date.'; }
      render();
    }, function () { clearTimeout(timer); $('jb-status').textContent = 'Couldn\'t load jobs right now.'; });
  }).catch(function () {});
})();
/* Quiz: records every answer (right or wrong) so questions aren't repeated, and remembers today's answers on reload */
(function () {
  var dataEl = document.getElementById('quiz-data');
  var box = document.getElementById('quiz-box');
  var scoreEl = document.getElementById('quiz-score');
  if (!dataEl || !box) return;
  var qs = [];
  try { qs = JSON.parse(dataEl.textContent); } catch (e) { return; }
  var main = document.querySelector('main');
  var edition = main ? main.getAttribute('data-edition') : '';
  var db = null, answered = 0, right = 0, ui = [];
  function read(r) {
    if (!r) return null;
    if (typeof r.data === 'function') return r.exists === false ? null : r.data();
    if (r.data !== undefined) return r.data;
    return r;
  }
  function score() { scoreEl.textContent = 'You got ' + right + ' out of ' + answered + (answered === qs.length ? '.' : ' so far.'); }
  function reveal(i, k, fromSave) {
    var u = ui[i], q = qs[i];
    if (u.done) return; u.done = true;
    var ok = k === q.a;
    u.buttons.forEach(function (x, j) { x.disabled = true; if (j === q.a) x.classList.add('right'); });
    if (!ok && u.buttons[k]) u.buttons[k].classList.add('wrong');
    u.note.textContent = (ok ? 'Right. ' : (q.retry ? 'Not this time. ' : 'Not this time; it\'ll come back. ')) + q.n; u.note.hidden = false;
    answered++; if (ok) right++; score();
    if (!fromSave) record(q, ok, k);
  }
  function record(q, ok, k) {
    if (!db) return;
    var ref = db.doc('quiz/' + q.id);
    var now = new Date().toISOString();
    ref.get().then(function (r) {
      var v = read(r) || {};
      var doc = { q: q.q, o: q.o, a: q.a, n: q.n, pick: k, answeredOn: edition, lastAnswered: now };
      if (ok) {
        doc.status = v.status === 'missed' ? 'cleared' : (v.status === 'cleared' ? 'cleared' : 'right');
        doc.lastRight = now;
      } else {
        doc.status = 'missed'; doc.misses = (v.misses || 0) + 1; doc.lastMissed = now;
      }
      return read(r) ? ref.update(doc) : ref.set(doc);
    }).catch(function () {});
  }
  qs.forEach(function (q, i) {
    var wrap = document.createElement('div'); wrap.className = 'qz';
    if (q.retry) { var t = document.createElement('span'); t.className = 'tagline'; t.textContent = 'Second chance'; wrap.appendChild(t); }
    var qq = document.createElement('div'); qq.className = 'qq'; qq.textContent = (i + 1) + '. ' + q.q; wrap.appendChild(qq);
    var opts = document.createElement('div'); opts.className = 'opts'; wrap.appendChild(opts);
    var note = document.createElement('p'); note.className = 'note'; note.hidden = true; wrap.appendChild(note);
    var u = { done: false, note: note, buttons: [] }; ui.push(u);
    u.buttons = q.o.map(function (label, k) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = label;
      b.addEventListener('click', function () { reveal(i, k, false); });
      opts.appendChild(b); return b;
    });
    box.appendChild(wrap);
  });
  if (window.claude && typeof window.claude.use === 'function') {
    window.claude.use('db').then(function (d) {
      db = d; if (!db) return;
      qs.forEach(function (q, i) {
        db.doc('quiz/' + q.id).get().then(function (r) {
          var v = read(r);
          if (v && v.answeredOn === edition && typeof v.pick === 'number') reveal(i, v.pick, true);
        }).catch(function () {});
      });
    }).catch(function () {});
  }
})();
/* Chess puzzle: tap a piece then a square. Progress is saved to chess/<puzzle id> */
(function () {
  var el = document.getElementById('chess-data'); if (!el) return;
  var P; try { P = JSON.parse(el.textContent); } catch (e) { return; }
  if (!P || !P.fen || !P.solution) { var s = document.getElementById('chess'); if (s) s.hidden = true; return; }
  var GL = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }, GW = { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' };
  var boardEl = document.getElementById('cz-board'), msg = document.getElementById('cz-msg');
  var me = P.fen.split(' ')[1]; // side to move = the solver
  var pos, step, sel, hintSq, lastMv, done, tries = 0, hints = 0, db = null, ref = null, state = 'new';
  var main = document.querySelector('main'), today = main ? main.getAttribute('data-edition') : '';
  document.getElementById('cz-info').textContent = (me === 'w' ? 'White' : 'Black') + ' to move and win. Rated ' + P.rating + (P.themes && P.themes.length ? ' · ' + P.themes.slice(0, 3).join(', ') : '') + '. Tap a piece, then where it goes.';
  if (P.id) document.getElementById('cz-link').href = 'https://lichess.org/training/' + P.id;
  function parse(fen) { var b = {}, rows = fen.split(' ')[0].split('/'); rows.forEach(function (r, i) { var f = 0; r.split('').forEach(function (c) { if (/\d/.test(c)) f += +c; else { b['abcdefgh'[f] + (8 - i)] = c; f++; } }); }); return b; }
  function apply(b, uci) {
    var a = uci.slice(0, 2), z = uci.slice(2, 4), pr = uci[4], pc = b[a]; if (!pc) return;
    var isP = pc.toLowerCase() === 'p', isK = pc.toLowerCase() === 'k';
    if (isP && a[0] !== z[0] && !b[z]) delete b[z[0] + a[1]];
    if (isK && Math.abs(a.charCodeAt(0) - z.charCodeAt(0)) === 2) { var rk = z[0] === 'g' ? 'h' : 'a', rt = z[0] === 'g' ? 'f' : 'd'; b[rt + a[1]] = b[rk + a[1]]; delete b[rk + a[1]]; }
    delete b[a]; b[z] = pr ? (pc === pc.toUpperCase() ? pr.toUpperCase() : pr) : pc;
  }
  function mine(pc) { return pc && ((me === 'w') === (pc === pc.toUpperCase())); }
  function draw(bad) {
    boardEl.textContent = '';
    var files = 'abcdefgh', ranks = [8, 7, 6, 5, 4, 3, 2, 1];
    if (me === 'b') { files = 'hgfedcba'; ranks = ranks.slice().reverse(); }
    ranks.forEach(function (r, ri) { files.split('').forEach(function (f, fi) {
      var sq = f + r, b = document.createElement('button'); b.type = 'button';
      var dark = ('abcdefgh'.indexOf(f) + r) % 2 === 0; b.className = dark ? 'dk' : 'lt';
      var pc = pos[sq]; if (pc) { b.textContent = (pc === pc.toUpperCase() ? GW : GL)[pc.toLowerCase()] + '︎'; b.classList.add(pc === pc.toUpperCase() ? 'pw' : 'pb'); }
      if (lastMv && (sq === lastMv.slice(0, 2) || sq === lastMv.slice(2, 4))) b.classList.add('last');
      if (sq === sel) b.classList.add('sel'); if (sq === hintSq) b.classList.add('hint'); if (sq === bad) b.classList.add('bad');
      if (ri === 7) { var c1 = document.createElement('span'); c1.className = 'co f'; c1.textContent = f; b.appendChild(c1); }
      if (fi === 0) { var c2 = document.createElement('span'); c2.className = 'co r'; c2.textContent = r; b.appendChild(c2); }
      b.setAttribute('aria-label', sq + (pc ? ' ' + pc : ''));
      b.addEventListener('click', function () { tap(sq); });
      boardEl.appendChild(b);
    }); });
  }
  function save(st) {
    state = st; if (!ref) return;
    ref.set({ status: st, tries: tries, hints: hints, on: today, rating: P.rating }).catch(function () {});
  }
  function reset() { pos = parse(P.fen); step = 0; sel = null; hintSq = null; lastMv = P.lastMove || null; done = false; msg.textContent = 'Your move.'; draw(); }
  function finish(text, st) { done = true; sel = null; hintSq = null; msg.textContent = text; draw(); if (st) save(st); }
  function tap(sq) {
    if (done) return;
    if (!sel) { if (mine(pos[sq])) { sel = sq; draw(); } return; }
    if (sq === sel) { sel = null; draw(); return; }
    if (mine(pos[sq])) { sel = sq; draw(); return; }
    var want = P.solution[step], tryMv = sel + sq;
    if (want.slice(0, 4) === tryMv) {
      apply(pos, want); lastMv = want; step++; sel = null; hintSq = null;
      if (step >= P.solution.length) return finish(tries ? 'Solved, after ' + tries + ' wrong ' + (tries === 1 ? 'try' : 'tries') + '. Nice.' : 'Solved first time. Brilliant.', 'solved');
      msg.textContent = 'Good move. Wait for the reply…'; draw();
      setTimeout(function () { var r = P.solution[step]; apply(pos, r); lastMv = r; step++; msg.textContent = 'Right. Keep going.'; draw(); if (step >= P.solution.length) finish('Solved.', 'solved'); }, 600);
    } else {
      tries++; var from = sel; sel = null; msg.textContent = 'Not that one. Try again.'; draw(sq);
      if (ref) save('trying');
      setTimeout(function () { if (!done) draw(); }, 700);
    }
  }
  document.getElementById('cz-hint').addEventListener('click', function () { if (done) return; hints++; hintSq = P.solution[step].slice(0, 2); msg.textContent = 'The highlighted piece moves next.'; draw(); });
  document.getElementById('cz-reset').addEventListener('click', reset);
  document.getElementById('cz-show').addEventListener('click', function () {
    reset(); done = true; var i = 0; msg.textContent = 'Here\'s the line.';
    (function next() { if (i >= P.solution.length) { msg.textContent = 'That\'s the solution. Start again to try it yourself.'; if (state !== 'solved') save('revealed'); return; } apply(pos, P.solution[i]); lastMv = P.solution[i]; i++; draw(); setTimeout(next, 900); })();
  });
  reset();
  if (window.claude && typeof window.claude.use === 'function' && P.id) {
    window.claude.use('db').then(function (d) {
      if (!d) return; db = d; ref = db.doc('chess/' + P.id);
      ref.get().then(function (r) { var v = r && typeof r.data === 'function' ? (r.exists === false ? null : r.data()) : null;
        if (v) { tries = v.tries || 0; hints = v.hints || 0; state = v.status || 'new';
          if (v.status === 'solved') { pos = parse(P.fen); P.solution.forEach(function (m) { apply(pos, m); }); lastMv = P.solution[P.solution.length - 1]; finish('You solved this one. Start again to replay it.', null); }
          else if (v.status === 'revealed') { msg.textContent = 'You looked at the solution earlier. Have another go.'; } }
      }).catch(function () {});
    }).catch(function () {});
  }
})();
/* Phrasebook: language lessons view (#lang). Today's lesson comes from #lang-data; progress lives in langitems/<id> and langstats/me */
(function () {
  var dataEl = document.getElementById('lang-data');
  if (!dataEl) return;
  var L = {};
  try { L = JSON.parse(dataEl.textContent); } catch (e) { return; }
  var LANG = { fr: { name: 'French', code: 'fr-FR' }, ru: { name: 'Russian', code: 'ru-RU' }, zh: { name: 'Mandarin', code: 'zh-CN' } };
  var INT = [1, 1, 2, 4, 7, 15, 30];
  var db = null, tts = null, dict = null, items = {}, stats = {}, rules = {}, loaded = false;
  var queue = [], qi = 0, sessionDone = false, score = { done: 0, right: 0 }, chains = {}, listen = null;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(n) { var d = new Date(); d.setDate(d.getDate() + n); return iso(d); }
  var today = iso(new Date());
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function read(r) { if (!r) return null; if (typeof r.data === 'function') return r.exists === false ? null : r.data(); return r.data !== undefined ? r.data : r; }
  function all() { return Object.keys(items).map(function (k) { return items[k]; }); }
  function btn(label, fn, cls) { var b = el('button', 'lgbtn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; }
  function chip(it, label) { return el('span', 'lgchip ' + it.lang, LANG[it.lang].name + ' · ' + label); }
  function sayOf(it) { return it.say || it.t; }
  function face(it) { return (it.kind || 'word') === 'letter' ? String(it.t).split(/\s+/)[0] : it.t; }

  function route() { var on = location.hash === '#lang'; document.body.classList.toggle('lg-on', on); if (on) window.scrollTo(0, 0); }
  window.addEventListener('hashchange', route); route();

  /* Sound: the phone's own voices first, then Claude's voice */
  var voices = [];
  function loadVoices() { try { voices = window.speechSynthesis ? (speechSynthesis.getVoices() || []) : []; } catch (e) { voices = []; } }
  loadVoices();
  try { if (window.speechSynthesis) speechSynthesis.addEventListener('voiceschanged', function () { loadVoices(); envLine(); }); } catch (e) {}
  function voiceFor(lang) {
    var code = LANG[lang].code.toLowerCase(), best = null;
    for (var i = 0; i < voices.length; i++) {
      var v = String(voices[i].lang || '').toLowerCase().replace('_', '-');
      if (v === code) return voices[i];
      if (!best && v.indexOf(lang) === 0) best = voices[i];
    }
    return best;
  }
  function speak(text, lang, slow) {
    if (!text || !LANG[lang]) return;
    var v = voiceFor(lang);
    if (v) { try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = slow ? 0.55 : 0.85; speechSynthesis.speak(u); return; } catch (e) {} }
    if (tts) { tts.speak(text, { language: lang, rate: slow ? 0.7 : 1 }).catch(function () {}); return; }
    if (window.speechSynthesis) { try { speechSynthesis.cancel(); var u2 = new SpeechSynthesisUtterance(text); u2.lang = LANG[lang].code; u2.rate = slow ? 0.55 : 0.85; speechSynthesis.speak(u2); } catch (e) {} }
  }
  function envLine() {
    var e = $('lg-env'); if (!e) return;
    var langs = L.active || [], parts = [];
    var have = langs.filter(function (l) { return voiceFor(l); });
    if (have.length === langs.length && langs.length) parts.push('Sound: your phone\'s voices.');
    else if (tts) parts.push('Sound: Claude\'s voice.');
    else if (window.speechSynthesis) parts.push('Sound: trying your phone\'s voices. If you hear nothing, open this page in Chrome.');
    else parts.push('No sound in this view. Open the page in Chrome to hear words.');
    parts.push(dict ? 'Speaking check is on: tap Say it.' : 'Speaking check works when the page is open in Chrome.');
    if (!db && loaded) parts.push('Progress only saves when you\'re signed in.');
    e.textContent = parts.join(' ');
  }

  /* Speaking check: the platform's dictation turns what you say into text, then it's compared with the target */
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim(); }
  function sim(a, b) {
    if (!a || !b) return 0;
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) d[i] = [i];
    for (j = 1; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return 1 - d[m][n] / Math.max(m, n);
  }
  var MSG = { not_granted: 'The mic is off for this page. You can switch it on in the page\'s Permissions menu.', unavailable: 'Speaking check isn\'t available for this language here.', dismissed: 'No problem. Tap Say it when you\'re ready.', rate_limited: 'Too many tries at once. Give it a minute.', upstream_error: 'The mic or the speech service hiccuped. Try again.' };
  function setupDict(d) {
    dict = d;
    d.onFinal(function (e) { if (listen) listen.heard += e.text; });
    d.onPartial(function (e) { if (listen && e.text) listen.out.textContent = 'Hearing: ' + (listen.heard + ' ' + e.text).trim(); });
    d.onState(function (e) { if (e.state === 'idle' && listen) { var l = listen; listen = null; clearTimeout(l.timer); l.btn.textContent = l.label || 'Say it'; doneListen(l, e.reason); } });
  }
  function startListen(b, it, out, cb) {
    if (!dict) return;
    if (listen) { dict.stop().catch(function () {}); return; }
    var l = { btn: b, item: it, out: out, heard: '', timer: null, cb: cb };
    listen = l;
    var p = dict.start({ language: it.lang });
    b.textContent = 'Stop';
    out.textContent = 'Listening. Say: ' + sayOf(it);
    p.then(function () { if (listen === l) l.timer = setTimeout(function () { dict.stop().catch(function () {}); }, 6000); })
      .catch(function (err) { if (listen === l) { listen = null; clearTimeout(l.timer); b.textContent = 'Say it'; } out.textContent = MSG[err && err.code] || 'Couldn\'t start the mic. Try again.'; });
  }
  function doneListen(l, reason) {
    var heard = l.heard.trim();
    if (!heard) { l.out.textContent = MSG[reason] || 'Didn\'t catch that. Try again, a little slower.'; return; }
    if (l.free) { l.out.textContent = ''; l.free(heard); return; }
    var s = sim(norm(heard), norm(sayOf(l.item)));
    l.out.textContent = (s >= 0.85 ? 'Spot on. ' : s >= 0.6 ? 'Close. ' : 'Not quite, have another go. ') + 'I heard: "' + heard + '"';
    if (l.cb) l.cb(s);
  }

  /* Saving: one write at a time per document */
  function write(id, fields, create) {
    items[id] = Object.assign({}, items[id] || {}, fields, { id: id });
    if (!db) return;
    var ref = db.doc('langitems/' + id), body = Object.assign({}, items[id]);
    delete body.id;
    chains[id] = (chains[id] || Promise.resolve()).then(function () {
      return create ? ref.set(body) : ref.update(fields).catch(function () { return ref.set(body); });
    }).catch(function () {});
  }
  function learn(it, known) {
    if (items[it.id]) return;
    write(it.id, { lang: it.lang, kind: it.kind || 'word', t: it.t, r: it.r || '', e: it.e, say: it.say || '', note: it.note || '', ex: it.ex || null, drills: it.drills || null, added: today, lastSeen: today, box: known ? 5 : 0, due: addDays(known ? 15 : 1), right: 0, wrong: 0, known: !!known }, true);
    if (it.alts) write(it.id, { alts: it.alts }, false);
    addXp(known ? 2 : 5);
  }
  function grade(it, ok) {
    var cur = items[it.id]; if (!cur) return;
    var box = ok ? Math.min((cur.box || 0) + 1, 6) : 1;
    var f = { box: box, due: addDays(ok ? INT[box] : 1), lastSeen: today, right: (cur.right || 0) + (ok ? 1 : 0), wrong: (cur.wrong || 0) + (ok ? 0 : 1) };
    if (!ok) f.lastWrong = today;
    write(it.id, f, false);
    addXp(ok ? 10 : 2);
  }

  /* What's on today */
  function newToday() { return (L.new || []).filter(function (it) { return !items[it.id]; }); }
  function moreLeft() { return (L.more || []).filter(function (it) { return !items[it.id]; }); }
  function rulesToday(lang) { return (L.rules || []).filter(function (r) { return r.lang === lang && !rules[r.id]; }); }
  function seeRule(r) {
    if (rules[r.id]) return;
    rules[r.id] = Object.assign({}, r, { seen: today });
    if (db) { var b = Object.assign({}, r, { seen: today }); delete b.id; db.doc('langrules/' + r.id).set(b).catch(function () {}); }
  }
  function canSpeak(it) { return dict && !isLetter(it); }
  function dueList() { return all().filter(function (it) { return it.due && it.due <= today && it.lastSeen !== today; }).sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : 0; }); }
  function streakNow() { return stats.last === today || stats.last === addDays(-1) || stats.last === addDays(-2) ? (stats.streak || 0) : 0; }
  function isLetter(x) { return (x.kind || 'word') === 'letter'; }
  function exFor(it, review) {
    var types = isLetter(it) ? (it.ex ? ['sound', 'read'] : ['sound']) : ['listen', 'recall', 'recall'];
    if (!isLetter(it) && it.drills && it.drills.length) types = ['gap', 'gap', 'gap', 'recall'];
    if (!isLetter(it) && it.ex && it.ex.e) types.push('exlisten');
    return { type: pick(types), item: it, practice: !review, review: !!review };
  }
  function matchPairs(list) {
    var seen = {}, out = [];
    shuffle(list).forEach(function (it) {
      if (out.length >= 5 || seen[it.id]) return; seen[it.id] = 1;
      out.push({ k: it.id, a: face(it), b: isLetter(it) ? it.r : it.e, say: isLetter(it) && it.ex ? it.ex.t : sayOf(it), lang: it.lang });
    });
    var bs = {}; return out.filter(function (p) { if (bs[p.b]) return false; bs[p.b] = 1; return true; });
  }
  function buildSession(extra) {
    var q = [];
    if (extra === 'practice') {
      var pool = shuffle(all()).slice(0, 12);
      pool.forEach(function (it) { q.push(Object.assign(exFor(it, true), { extra: true })); });
      var talk = shuffle(pool.filter(canSpeak)).slice(0, 2);
      talk.forEach(function (it) { q.splice(Math.floor(Math.random() * (q.length + 1)), 0, { type: 'speak', item: it, extra: true }); });
      var mp0 = matchPairs(pool); if (mp0.length >= 3) q.push({ type: 'match', pairs: mp0 });
      var bb = pool.filter(function (it) { return it.ex && it.ex.w && it.ex.w.length >= 3; }); if (bb.length) q.push({ type: 'build', item: pick(bb) });
      drillQs([], 5, null).forEach(function (x) { x.extra = true; q.push(x); });
      return q;
    }
    var fresh = extra === 'more' ? moreLeft().slice(0, 4) : newToday(), langs = [];
    fresh.forEach(function (it) { if (langs.indexOf(it.lang) < 0) langs.push(it.lang); });
    if (!extra) (L.active || []).forEach(function (lang) { if (langs.indexOf(lang) < 0 && rulesToday(lang).length) langs.push(lang); });
    langs.forEach(function (lang) {
      if (!extra) rulesToday(lang).forEach(function (r) { q.push({ type: 'rule', rule: r }); });
      var g = fresh.filter(function (it) { return it.lang === lang; });
      g.forEach(function (it) { q.push({ type: 'learn', item: it }); });
      shuffle(g).forEach(function (it) { q.push(exFor(it, false)); });
    });
    var talkers = shuffle(fresh.filter(canSpeak)).slice(0, 2);
    talkers.forEach(function (it) { q.push({ type: 'speak', item: it, practice: true }); });
    if (extra === 'more') { var m1 = matchPairs(fresh.concat(shuffle(all()).slice(0, 3))); if (m1.length >= 3) q.push({ type: 'match', pairs: m1 }); return q; }
    var dl = dueList(), due;
    if ((L.active || []).length === 1) {
      var dayL = L.active[0];
      due = dl.filter(function (it) { return it.lang === dayL; }).slice(0, 10).concat(dl.filter(function (it) { return it.lang !== dayL; }).slice(0, 5));
    } else due = dl.slice(0, 10);
    var mp = matchPairs(fresh.concat(due).concat(fresh.length + due.length < 3 ? all() : []));
    if (mp.length >= 3) q.push({ type: 'match', pairs: mp });
    var b = fresh.concat(due).filter(function (it) { return it.ex && it.ex.w && it.ex.w.length >= 3; });
    if (b.length) q.push({ type: 'build', item: pick(b) });
    due.forEach(function (it) { q.push(exFor(it, true)); });
    var seenG = {}; q.forEach(function (x) { if (x.type === 'gap' && x.item) seenG[x.item.id] = 1; });
    drillQs(L.active || [], 4, seenG).forEach(function (x) { q.push(x); });
    return q;
  }
  function start(extra) { queue = buildSession(extra); var w = $('lg-stage'); if (w) w.scrollIntoView(); qi = 0; sessionDone = false; score = { done: 0, right: 0 }; if (!queue.length) { finish(); return; } renderStage(); }
  function next() { qi++; if (qi >= queue.length) { finish(); return; } renderStage(); var st = $('lg-stage'); if (st && st.getBoundingClientRect().top < 0) st.scrollIntoView(); }
  function finish() {
    if (score.done) addXp(20);
    sessionDone = true; queue = []; qi = 0;
    if (stats.last !== today) {
      var s = stats.last === addDays(-1) || stats.last === addDays(-2) ? (stats.streak || 0) + 1 : 1;
      stats = { streak: s, last: today, sessions: (stats.sessions || 0) + 1, best: Math.max(stats.best || 0, s) };
      if (db) db.doc('langstats/me').set(stats).catch(function () {});
    }
    render();
  }

  /* Close answers: the wrong options should be near misses (I've eaten / you've eaten / I want to eat), not obvious ones.
     First entry in each row is the right answer, the rest are near misses in the same language. */
  var NEAR_ROWS = [
    ["Hello / good morning", "Goodbye / good night", "Good night / sleep well", "Good morning, did you sleep well?"],
    ["Bonjour", "Bonsoir", "Bonne nuit", "Bonne journée"],
    ["Hello, everyone!", "Goodbye, everyone!", "Hello, Mum!", "Good night, everyone!", "Thank you, everyone!"],
    ["How's it going?", "Where's it going?", "How was it?", "How's your mum?", "Where are you going?"],
    ["Comment ça va ?", "Comment va ta mère ?", "Comment il va ?", "Comment ça s'est passé ?", "Où tu vas ?"],
    ["Hi Dad, how's it going?", "Hi Mum, how's it going?", "Hi Dad, how are you getting there?", "Bye Dad, see you later!", "Hi Dad, where are you going?"],
    ["I'm good, thanks. And you?", "He's good, thanks. And you?", "I'm hungry, thanks. And you?", "We're good, thanks. And you?", "I'm good, thanks. And your mum?"],
    ["Ça va bien, merci. Et toi ?", "Tu vas bien ? Et ta mère ?", "Il va bien, merci. Et toi ?", "On va bien, merci. Et toi ?", "Ça va mieux, merci. Et toi ?"],
    ["Very good, thanks. And you?", "Very good, thanks. And your sister?", "Very tired, thanks. And you?", "Not very good, thanks. And you?"],
    ["Food's ready! (literally: to the table)", "The table's ready! (literally: the table)", "Time to eat out! (literally: to the market)", "Food's gone cold! (literally: at the table)"],
    ["À table !", "À demain !", "À tout à l'heure !", "La table !"],
    ["Food's ready, everyone!", "We're ready, everyone!", "See you later, everyone!", "Have you eaten, everyone?"],
    ["Enjoy your meal!", "Thanks for the meal!", "Did you enjoy your meal?", "Enjoy your evening!"],
    ["Bon appétit !", "Bonne nuit !", "Merci pour le repas !", "Bonne soirée !"],
    ["Enjoy your meal, everyone!", "Thanks for the meal, everyone!", "Food's ready, everyone!", "Happy Christmas, everyone!"],
    ["I'm hungry.", "You're hungry.", "I'm thirsty.", "We're hungry.", "Are you hungry?"],
    ["J'ai faim.", "Tu as faim.", "J'ai soif.", "On a faim.", "Il a faim."],
    ["Mum, I'm hungry!", "Mum, are you hungry?", "Mum, I'm thirsty!", "Mum, we're hungry!", "Mum, he's hungry!"],
    ["It's delicious!", "It was delicious!", "They're delicious!", "Is it delicious?", "It's ready!"],
    ["C'est délicieux !", "C'était délicieux !", "Ils sont délicieux !", "C'est dangereux !"],
    ["Thanks, it's delicious!", "Thanks, it was delicious!", "No thanks, it's delicious!", "Thanks, I've eaten well!"],
    ["A bit more?", "A bit less?", "Not any more?", "Do you want to eat?", "In a bit?"],
    ["Encore un peu ?", "Un peu moins ?", "Pas encore ?", "Dans un petit moment ?"],
    ["Do you want a bit more?", "I want a bit more.", "Do you want a bit less?", "Did you want more?", "Do we want a bit more?"],
    ["Please (to family)", "Thank you (to family)", "You're welcome (to family)", "Sorry (to family)"],
    ["S'il te plaît", "Merci à toi", "De rien", "Pardon"],
    ["The bread, please.", "The salt, please.", "The water, please.", "The bread, thank you.", "More bread, please."],
    ["Can you pass me the salt?", "Can I pass you the salt?", "Can you pass me the bread?", "Did you pass me the salt?", "Can he pass me the salt?"],
    ["Tu peux me passer le sel ?", "Je peux te passer le sel ?", "Tu peux me passer le pain ?", "Il peut me passer le sel ?", "Tu veux me passer le sel ?"],
    ["Grandad, can you pass me the salt?", "Grandad, can I pass you the salt?", "Grandad, can you pass me the bread?", "Grandma, can you pass me the salt?"],
    ["I've eaten well.", "You've eaten well.", "We've eaten well.", "I want to eat well.", "I'm going to eat well."],
    ["J'ai bien mangé.", "Tu as bien mangé.", "On a bien mangé.", "Je vais bien manger.", "Je veux bien manger."],
    ["No thanks, I've eaten well.", "No thanks, I'm going to eat well.", "No thanks, I've already drunk.", "Yes please, I haven't eaten.", "No thanks, we've eaten well."],
    ["Thank you for the meal.", "Thank you for the bread.", "Enjoy your meal.", "Can you help with the meal?", "Thank you for the evening."],
    ["Merci pour le repas.", "Merci pour le pain.", "Merci pour la soirée.", "Merci pour ton repas."],
    ["Thanks for the meal, it was delicious!", "Thanks for the meal, it is delicious!", "Thanks for the bread, it was delicious!", "Thanks for the meal, it will be delicious!"],
    ["Did you sleep well?", "Did I sleep well?", "I slept well.", "Are you going to sleep well?", "Did you eat well?"],
    ["Tu as bien dormi ?", "J'ai bien dormi.", "Tu as bien mangé ?", "Tu vas bien dormir ?", "On a bien dormi ?"],
    ["Good morning Grandma, did you sleep well?", "Good morning Grandma, did you eat well?", "Good night Grandma, sleep well.", "Good morning Grandad, did you sleep well?", "Good morning Grandma, I slept well."],
    ["Good night!", "Good evening!", "Have a good day!", "Sleep well tonight?"],
    ["Bonne nuit !", "Bonne soirée !", "Bonne journée !", "Bonsoir !"],
    ["Good night, see you tomorrow!", "Good night, see you later today!", "Good morning, see you tomorrow!", "Good evening, are you coming tomorrow?"],
    ["I'm thirsty.", "You're thirsty.", "I'm hungry.", "We're thirsty.", "Are you thirsty?"],
    ["J'ai soif.", "Tu as soif.", "J'ai faim.", "On a soif.", "Il a soif."],
    ["I'm thirsty, have you got any water?", "I'm hungry, have you got any bread?", "Are you thirsty? Do you want some water?", "I'm thirsty, I've got some water.", "We're thirsty, have you got any water?"],
    ["See you later (today)!", "See you tomorrow!", "See you at the weekend!", "Did you see it earlier (today)?"],
    ["À tout à l'heure !", "À demain !", "À ce week-end !", "À quelle heure ?"],
    ["I'm going to the market, see you later!", "I went to the market, see you later!", "We're going to the market, see you later!", "I'm going to the market, see you tomorrow!", "Are you going to the market later?"],
    ["This is my sister.", "This is my brother.", "This is your sister.", "These are my sisters.", "I am your sister."],
    ["Voici ma sœur.", "Voici mon frère.", "Voici ta sœur.", "Voici mes sœurs.", "Voici sa sœur."],
    ["This is my sister, she lives in London.", "This is my sister, she works in London.", "This is my brother, he lives in London.", "These are my sisters, they live in London.", "This is your sister, she lives in London."],
    ["That's my dad.", "That's your dad.", "That's my mum.", "Is that your dad?", "Those are my parents."],
    ["C'est mon père.", "C'est ton père.", "C'est ma mère.", "C'est son père.", "Ce sont mes parents."],
    ["That's my dad, he's called Tom.", "That's your dad, he's called Tom.", "That's my brother, he's called Tom.", "That's my dad, I'm called Tom."],
    ["How's your mum?", "How's your dad?", "How's my mum?", "Where's your mum?", "How are your parents?"],
    ["Comment va ta mère ?", "Comment va ton père ?", "Comment va sa mère ?", "Où va ta mère ?", "Comment vont tes parents ?"],
    ["Hi! How's your mum?", "Hi! Where's your mum?", "Hi! How's your dad?", "Bye! Say hi to your mum."],
    ["Have you got brothers and sisters?", "I've got brothers and sisters.", "Has she got brothers and sisters?", "Have you got a brother and a sister?", "Are these your brothers and sisters?"],
    ["Tu as des frères et sœurs ?", "J'ai des frères et sœurs.", "Elle a des frères et sœurs ?", "Tu as un frère et une sœur ?", "Tu es leur frère ou leur sœur ?"],
    ["And you, have you got brothers and sisters?", "And she, has she got brothers and sisters?", "Me, I've got brothers and sisters.", "And you, have you got children?"],
    ["She is very kind.", "He is very kind.", "You are very kind.", "She is very tired.", "They are very kind."],
    ["Elle est très gentille.", "Il est très gentil.", "Tu es très gentille.", "Elle est très fatiguée.", "Elles sont très gentilles."],
    ["Your mum is very kind.", "My mum is very kind.", "Your dad is very kind.", "Your mum is very tired.", "Your parents are very kind."],
    ["I'm tired.", "You're tired.", "We're tired.", "I'm hungry.", "I was tired."],
    ["Je suis fatigué.", "Tu es fatigué.", "Il est fatigué.", "J'ai faim.", "J'étais fatigué."],
    ["I'm a bit tired this evening.", "You're a bit tired this evening.", "I'm very tired this evening.", "I was a bit tired this evening.", "We're a bit tired this morning."],
    ["Can I help you?", "Can you help me?", "Can we help you?", "I want to help you.", "Do you need help?"],
    ["Je peux t'aider ?", "Tu peux m'aider ?", "On peut t'aider ?", "Je veux t'aider.", "Je vais t'aider."],
    ["Can I help you with the meal?", "Can you help me with the meal?", "I'm going to help you with the meal.", "Can we help you with the meal?"],
    ["What are you doing this weekend?", "What am I doing this weekend?", "What did you do this weekend?", "What are we doing this weekend?", "What are you doing this evening?"],
    ["Tu fais quoi ce week-end ?", "Tu as fait quoi ce week-end ?", "On fait quoi ce week-end ?", "Tu fais quoi ce soir ?", "Je fais quoi ce week-end ?"],
    ["What are you doing tomorrow evening?", "What are you doing tomorrow morning?", "What are we doing tomorrow evening?", "What did you do yesterday evening?"],
    ["I'm going to go to the market.", "I went to the market.", "We're going to go to the market.", "I want to go to the market.", "You're going to go to the market."],
    ["Je vais aller au marché.", "Je suis allé au marché.", "On va aller au marché.", "Je veux aller au marché.", "Tu vas aller au marché."],
    ["On Saturday I'm going to go to the Christmas market.", "On Saturday I went to the Christmas market.", "On Sunday I'm going to go to the Christmas market.", "On Saturday we're going to go to the Christmas market.", "On Saturday I want to go to the Christmas market."],
    ["What time are we eating?", "What time are you eating?", "What time did we eat?", "What time are we leaving?", "What are we eating?"],
    ["On mange à quelle heure ?", "Tu manges à quelle heure ?", "On a mangé à quelle heure ?", "On part à quelle heure ?", "On mange quoi ?"],
    ["What time are we leaving tomorrow?", "What time are you leaving tomorrow?", "What time are we eating tomorrow?", "What time did we leave yesterday?"],
    ["It's eight o'clock.", "It's nine o'clock.", "It's one o'clock.", "At eight o'clock.", "It was eight o'clock."],
    ["Il est huit heures.", "Il est neuf heures.", "À huit heures.", "Il était huit heures.", "Il est une heure."],
    ["It's already eight o'clock!", "It's nearly eight o'clock!", "It's only eight o'clock!", "Is it already nine o'clock?"],
    ["Happy Christmas!", "Happy New Year!", "Happy birthday!", "Have a good weekend!"],
    ["Joyeux Noël !", "Bonne année !", "Joyeux anniversaire !", "Bon week-end !"],
    ["Happy Christmas to all the family!", "Happy New Year to all the family!", "Happy Christmas to all your friends!", "Happy birthday from all the family!"],
    ["Do you want a coffee?", "Do I want a coffee?", "Do you want a tea?", "Do you want some coffees?", "Did you have a coffee?"],
    ["Tu veux un café ?", "Je veux un café.", "Tu veux un thé ?", "Tu veux des cafés ?", "Tu as pris un café ?"],
    ["See you tomorrow!", "See you later (today)!", "See you at the weekend!", "Are you coming tomorrow?"],
    ["What did you do today?", "What are you doing today?", "What did I do today?", "What did we do today?", "What are you going to do today?"],
    ["Qu'est-ce que tu as fait aujourd'hui ?", "Qu'est-ce que tu fais aujourd'hui ?", "Qu'est-ce que j'ai fait aujourd'hui ?", "Qu'est-ce qu'on a fait aujourd'hui ?", "Qu'est-ce que tu vas faire aujourd'hui ?"],
    ["I'm happy.", "You're happy.", "We're happy.", "I'm tired.", "I was happy."],
    ["Je suis content.", "Tu es content.", "Il est content.", "Je suis fatigué.", "J'étais content."],
    ["What time is it?", "What day is it?", "What time was it?", "At what time?"],
    ["Quelle heure est-il ?", "À quelle heure ?", "Quel jour est-il ?", "Quelle heure était-il ?"],
    ["Hi!", "Bye!", "Thank you!", "Yes!", "Hello (polite)"],
    ["Привет!", "Пока!", "Здравствуйте!", "Спасибо!"],
    ["Thank you", "Please", "You're welcome", "Sorry"],
    ["Спасибо", "Пожалуйста", "Здравствуйте", "Спокойной ночи"],
    ["Thanks a lot!", "Thank you, Mum!", "You're very welcome!", "Sorry, so sorry!"],
    ["Yes, thanks.", "No, thanks.", "Yes, please.", "No, sorry."],
    ["Please, or you're welcome", "Thank you, or thanks a lot", "Hello, or goodbye", "Sorry, or excuse me"],
    ["Tea, please.", "Coffee, please.", "Tea, thank you.", "Water, please."],
    ["Good, OK", "Bad, not OK", "Yes, of course", "Very, a lot"],
    ["Everything's fine.", "Is everything fine?", "Everything's bad.", "I'm fine."],
    ["No, thank you.", "Yes, thank you.", "No, sorry.", "Yes, please."],
    ["How are things?", "Where are you?", "What's your name?", "What are you doing?"],
    ["Как дела?", "Как тебя зовут?", "Где ты?", "Что ты делаешь?"],
    ["Hi, how are things?", "Hi, where are you?", "Bye, see you later!", "Hi, what are you doing?"]
  ];
  var NEAR = {};
  NEAR_ROWS.forEach(function (r) { NEAR[norm(r[0])] = r.slice(1); });

  /* For anything new that isn't in the table yet: swap who is speaking, the tense or the small word */
  var SWAPS = {
    en: [["I'm", ["You're", "We're", "He's"]], ["You're", ["I'm", "We're"]], ["We're", ["I'm", "You're"]], ["He's", ["She's", "I'm"]], ["She's", ["He's", "I'm"]], ["I've", ["You've", "We've"]], ["You've", ["I've", "We've"]], ["We've", ["I've", "You've"]], ["I am", ["You are", "We are"]], ["I have", ["You have", "We have"]], ["Can I", ["Can you", "Can we"]], ["Can you", ["Can I", "Can we"]], ["Do you", ["Do we", "Do I"]], ["Did you", ["Did I", "Did we"]], ["Are you", ["Are we", "Am I"]], ["are we", ["are you", "are they"]], ["are you", ["are we", "are they"]], ["I want", ["You want", "We want"]], ["I like", ["You like", "We like"]], ["my", ["your", "his"]], ["your", ["my", "her"]], ["is", ["was"]], ["It's", ["It was", "They're"]], ["today", ["tomorrow", "yesterday"]], ["tomorrow", ["today", "yesterday"]], ["a", ["two"]]],
    fr: [["Je suis", ["Tu es", "Il est", "Nous sommes"]], ["Tu es", ["Je suis", "Il est"]], ["J'ai", ["Tu as", "Il a", "On a"]], ["Tu as", ["J'ai", "Il a", "On a"]], ["Je vais", ["Tu vas", "On va", "Je veux"]], ["Tu vas", ["Je vais", "On va"]], ["Je peux", ["Tu peux", "On peut", "Je veux"]], ["Tu peux", ["Je peux", "Tu veux"]], ["Je veux", ["Tu veux", "Je peux"]], ["Tu veux", ["Je veux", "Tu peux"]], ["C'est", ["C'était", "Ce sera"]], ["mon", ["ton", "son"]], ["ma", ["ta", "sa"]], ["mes", ["tes", "ses"]], ["ton", ["mon", "son"]], ["ta", ["ma", "sa"]], ["tes", ["mes", "ses"]], ["demain", ["hier", "ce soir"]]]
  };
  function swapped(s, lang) {
    var out = [], padded = ' ' + s + ' ';
    (SWAPS[lang] || []).forEach(function (sw) {
      var from = sw[0], i = padded.toLowerCase().indexOf(' ' + from.toLowerCase() + ' ');
      if (i < 0) return;
      sw[1].forEach(function (to) {
        var cap = padded.charAt(i + 1) !== padded.charAt(i + 1).toLowerCase();
        var word = cap ? to.charAt(0).toUpperCase() + to.slice(1) : /^I\b/.test(to) ? to : to.charAt(0).toLowerCase() + to.slice(1);
        out.push((padded.slice(0, i + 1) + word + padded.slice(i + 1 + from.length)).trim());
      });
    });
    return out;
  }
  function nearFor(it, answer) {
    var side = answer === it.e || (it.ex && answer === it.ex.e) ? 'e' : 't';
    var list = (it.alts && answer === (side === 'e' ? it.e : it.t) && it.alts[side]) || NEAR[norm(answer)] || swapped(String(answer), side === 'e' ? 'en' : it.lang);
    var seen = {}; seen[norm(answer)] = 1;
    return shuffle(list).filter(function (v) { var k = norm(v); if (!v || seen[k]) return false; seen[k] = 1; return true; });
  }
  var TOPICS = [/eat|meal|food|hungry|thirst|bread|salt|water|coffee|tea|delicious|mang|repas|faim|soif|pain|café|table|appétit/i, /mum|dad|sister|brother|grand|family|kind|mère|père|sœur|frère|famille/i, /sleep|night|morning|tired|dorm|nuit|matin|fatigu/i, /time|clock|tomorrow|today|weekend|later|heure|demain|soir/i, /hello|bye|how|going|thank|please|bonjour|salut|merci|ça va/i];
  /* The wrong answers for one question: two near misses, then one on the same subject and one from anywhere */
  function wrongsFor(it, answer, pool, n) {
    var near = nearFor(it, answer), out = near.slice(0, Math.min(2, n)), seen = {}; seen[norm(answer)] = 1;
    out.forEach(function (v) { seen[norm(v)] = 1; });
    var other = shuffle(pool).filter(function (v) { var k = norm(v); if (!v || seen[k]) return false; seen[k] = 1; return true; });
    var topic = TOPICS.filter(function (re) { return re.test(answer); })[0];
    if (topic) { var same = other.filter(function (v) { return topic.test(v); })[0]; if (same && out.length < n) { out.push(same); other.splice(other.indexOf(same), 1); } }
    var words = String(answer).split(/\s+/).length;
    other.sort(function (a, b) { return Math.abs(String(a).split(/\s+/).length - words) - Math.abs(String(b).split(/\s+/).length - words) + (Math.random() - 0.5) * 3; });
    while (out.length < n && other.length) out.push(other.shift());
    near.slice(2).forEach(function (v) { if (out.length < n && !out.some(function (o) { return norm(o) === norm(v); })) out.push(v); });
    return out;
  }
  /* Sentences get five choices, single words four */
  function optionCount(answer) { return String(answer).split(/\s+/).length > 1 ? 5 : 4; }

  /* The little words, spelt out: who is doing it, and one or more than one */
  var CRIB = [["j'ai faim", "I'm hungry (word for word: I have hunger)"], ["j'ai soif", "I'm thirsty (word for word: I have thirst)"], ["j'ai", "I have"], ["tu as", "you have"], ["il a", "he has"], ["elle a", "she has"], ["on a", "we have"], ["nous avons", "we have"], ["je suis", "I am"], ["tu es", "you are"], ["il est", "he is, or it is for the time"], ["elle est", "she is"], ["c'est", "it is, that is"], ["je vais", "I'm going"], ["tu vas", "you're going"], ["je peux", "I can"], ["tu peux", "you can"], ["je veux", "I want"], ["tu veux", "you want"], ["tu fais", "you're doing"], ["on mange", "we're eating"], ["on part", "we're leaving"], ["t'aider", "help you"], ["me", "me, to me"], ["mon", "my (for a le word)"], ["ma", "my (for a la word)"], ["mes", "my (more than one)"], ["ton", "your (for a le word)"], ["ta", "your (for a la word)"], ["tes", "your (more than one)"], ["des", "some (more than one)"], ["les", "the (more than one)"], ["un", "a (le word)"], ["une", "a (la word)"]];
  function crib(text, lang) {
    if (lang !== 'fr') return '';
    var t = ' ' + String(text).toLowerCase().replace(/’/g, "'").replace(/[.,!?;:]/g, ' ').replace(/\s+/g, ' ') + ' ', found = [];
    CRIB.forEach(function (c) { var k = ' ' + c[0] + ' '; if (found.length < 3 && t.indexOf(k) >= 0) { found.push(c[0] + ' = ' + c[1]); t = t.replace(k, ' | '); } });
    return found.join('  ·  ');
  }

  /* Steps */
  function stepLearn(c, it) {
    c.appendChild(chip(it, isLetter(it) ? 'New letter' : 'New'));
    if (pic(it)) c.appendChild(el('div', 'lgpic', pic(it)));
    c.appendChild(el('div', 'lgbig', face(it)));
    var lp = String(it.t).split(/\s+/);
    if (isLetter(it) && lp[1]) c.appendChild(el('p', 'lgnote', 'That\'s the capital. The small one is ' + lp[1] + '. Same letter, two sizes, like A and a.'));
    if (it.r) c.appendChild(el('div', isLetter(it) ? 'lgeng' : 'lgrom', isLetter(it) ? 'Sound: "' + it.r + '"' : it.r));
    var lk = isLetter(it) ? /^looks like (?:an? )?(\S+?),?\s/i.exec(it.e || '') : null;
    if (lk) { var fw = el('p', 'lgfalse'); fw.appendChild(el('span', null, 'Not an English ' + lk[1] + '. ')); fw.appendChild(document.createTextNode('It only looks like one. In Russian this letter always says "' + it.r + '".')); c.appendChild(fw); }
    else c.appendChild(el(isLetter(it) ? 'p' : 'div', isLetter(it) ? 'lgnote' : 'lgeng', it.e));
    if (it.note) c.appendChild(el('p', 'lgnote', it.note));
    if (crib(it.t, it.lang)) c.appendChild(el('p', 'lgcrib', crib(it.t, it.lang)));
    var out = el('p', 'lgheard'), row = el('div', 'lgbtns');
    if (!isLetter(it)) {
      row.appendChild(btn('Hear it', function () { speak(sayOf(it), it.lang); }));
      row.appendChild(btn('Slowly', function () { speak(sayOf(it), it.lang, true); }));
      if (dict) { var sb = btn('Say it'); sb.addEventListener('click', function () { startListen(sb, it, out); }); row.appendChild(sb); }
      c.appendChild(row); c.appendChild(out);
    }
    if (it.ex) {
      var x = el('div', 'lgex');
      x.appendChild(el('span', 'lgstep', isLetter(it) ? 'Now read it in a real word' : 'In context'));
      x.appendChild(el('b', null, it.ex.t));
      if (it.ex.r) x.appendChild(el('span', 'lgrom', it.ex.r));
      x.appendChild(el('span', null, it.ex.e));
      var xb = el('div', 'lgbtns');
      xb.appendChild(btn(isLetter(it) ? 'Hear the word' : 'Hear it', function () { speak(it.ex.t, it.lang); }));
      if (isLetter(it)) xb.appendChild(btn('Slowly', function () { speak(it.ex.t, it.lang, true); }));
      x.appendChild(xb);
      c.appendChild(x);
    }
    var go = el('div', 'lgbtns');
    go.appendChild(btn('Got it', function () { learn(it, false); next(); }, 'go'));
    go.appendChild(btn('I know this already', function () {
      learn(it, true);
      queue = queue.filter(function (q, i) { return i <= qi || !(q.practice && q.item.id === it.id); });
      next();
    }));
    c.appendChild(go);
    if (!isLetter(it)) setTimeout(function () { speak(sayOf(it), it.lang); }, 300);
  }
  function stepChoice(c, q) {
    var it = q.item, answer, optOf, sound = isLetter(it) && q.type === 'read' ? it.ex.t : sayOf(it);
    c.appendChild(chip(it, q.review ? 'Review' : 'Practice'));
    if (q.type === 'sound') { c.appendChild(el('p', 'lgnote', 'This is a Russian letter (capital and small), not an English one. What sound does it make?')); c.appendChild(el('div', 'lgbig', it.t)); answer = it.r; optOf = function (x) { return isLetter(x) ? x.r : null; }; }
    else if (q.type === 'read') { c.appendChild(el('p', 'lgnote', 'Read this word. How does it sound?')); c.appendChild(el('div', 'lgbig', it.ex.t)); answer = it.ex.r; optOf = function (x) { return isLetter(x) && x.ex ? x.ex.r : null; }; }
    else if (q.type === 'exlisten') { sound = it.ex.t; c.appendChild(el('p', 'lgnote', 'Listen to the sentence. What does it mean?')); c.appendChild(btn('Play it again', function () { speak(sound, it.lang); }, 'go')); c.appendChild(btn('Slowly', function () { speak(sound, it.lang, true); })); answer = it.ex.e; optOf = function (x) { return !isLetter(x) && x.ex && x.ex.e ? x.ex.e : null; }; setTimeout(function () { speak(sound, it.lang); }, 300); }
    else if (q.type === 'listen') { c.appendChild(el('p', 'lgnote', 'Listen. What does it mean?')); c.appendChild(btn('Play it again', function () { speak(sound, it.lang); }, 'go')); answer = it.e; optOf = function (x) { return isLetter(x) ? null : x.e; }; setTimeout(function () { speak(sound, it.lang); }, 300); }
    else { c.appendChild(el('p', 'lgnote', 'How do you say this in ' + LANG[it.lang].name + '?')); c.appendChild(el('div', 'lgeng', it.e)); answer = it.t; optOf = function (x) { return isLetter(x) ? null : x.t; }; }
    var pool = [].concat(all(), L.new || [], L.more || [], L.pool || []).filter(function (x) { return x.lang === it.lang; });
    var plain = q.type === 'sound' || q.type === 'read' || isLetter(it);
    var cands = pool.map(optOf).filter(function (v) { return v && v !== answer; });
    var wrong = plain ? shuffle(cands.filter(function (v, i) { return cands.indexOf(v) === i; })).slice(0, 3) : wrongsFor(it, answer, cands, optionCount(answer) - 1);
    if (!wrong.length) { next(); return false; }
    var opts = shuffle([answer].concat(wrong));
    var grid = el('div', 'lgopts'), fb = el('p', 'lgfb'), done = false, buttons = [];
    opts.forEach(function (o) {
      var b = el('button', null, o); b.type = 'button';
      b.addEventListener('click', function () {
        if (done) return; done = true;
        var ok = o === answer;
        buttons.forEach(function (x) { x.disabled = true; if (x.textContent === answer) x.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        fb.textContent = ok ? pick(['Nice.', 'Yes.', 'Spot on.', 'Correct.']) : 'Not this time. ' + it.t + (it.r ? ' (' + it.r + ')' : '') + ': ' + it.e + '. It\'ll come back.';
        var help = crib(q.type === 'exlisten' ? it.ex.t : it.t, it.lang);
        if (help && !isLetter(it)) fb.appendChild(el('span', 'lgcrib', help));
        speak(sound, it.lang);
        score.done++; if (ok) score.right++;
        if (!ok && !q.again) queue.push(Object.assign({}, q, { again: true }));
        if (!q.again && (!q.extra || !ok)) grade(it, ok);
        c.appendChild(btn('Continue', next, 'go'));
      });
      grid.appendChild(b); buttons.push(b);
    });
    c.appendChild(grid); c.appendChild(fb);
    return true;
  }
  /* Fill the gap: every option is a real form of the same word, so knowing one word in the sentence does not give it away. */
  function hasDrills(it) { return it && it.drills && it.drills.length && !isLetter(it); }
  function drillQs(langs, n, skip) {
    var pool = all().filter(function (it) { return hasDrills(it) && (!langs.length || langs.indexOf(it.lang) >= 0) && !(skip && skip[it.id]); });
    return shuffle(pool).slice(0, n).map(function (it) { return { type: 'gap', item: it, drill: pick(it.drills), review: true }; });
  }
  function stepGap(c, q) {
    var it = q.item, d = q.drill || pick(it.drills || []);
    if (!d || !d.s || !d.a || !d.o) { next(); return false; }
    q.drill = d;
    var filled = d.s.replace('___', d.a);
    c.appendChild(chip(it, q.review ? 'Review' : 'Fill the gap'));
    c.appendChild(el('p', 'lgnote', 'Which one fits the gap?'));
    c.appendChild(el('div', 'lgeng', d.e));
    var sent = el('div', 'lgbig small', d.s.replace('___', '_____'));
    c.appendChild(sent);
    var opts = shuffle(d.o.filter(function (v, i) { return d.o.indexOf(v) === i; }));
    var grid = el('div', 'lgopts'), fb = el('p', 'lgfb'), done = false, buttons = [];
    opts.forEach(function (o) {
      var b = el('button', null, o); b.type = 'button';
      b.addEventListener('click', function () {
        if (done) return; done = true;
        var ok = o === d.a;
        buttons.forEach(function (x) { x.disabled = true; if (x.textContent === d.a) x.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        sent.textContent = filled;
        fb.textContent = (ok ? pick(['Nice.', 'Yes.', 'Spot on.', 'Correct.']) : 'Not this time. It is "' + d.a + '". It\'ll come back.') + (d.n ? ' ' + d.n : '');
        speak(d.say || filled, it.lang);
        score.done++; if (ok) score.right++;
        if (!ok && !q.again) queue.push(Object.assign({}, q, { again: true }));
        if (!q.again && (!q.extra || !ok)) grade(it, ok);
        c.appendChild(btn('Continue', next, 'go'));
      });
      grid.appendChild(b); buttons.push(b);
    });
    c.appendChild(grid); c.appendChild(fb);
    return true;
  }
  function stepRule(c, r) {
    c.appendChild(el('span', 'lgchip ' + r.lang, LANG[r.lang].name + ' · How it works'));
    c.appendChild(el('div', 'lgeng', r.title));
    String(r.body || '').split(/\n+/).forEach(function (para) { if (para.trim()) c.appendChild(el('p', 'lgrule', para)); });
    (r.ex || []).forEach(function (x) {
      var row = el('div', 'lgrow'), l = el('div');
      l.appendChild(el('div', 't', x.t));
      l.appendChild(el('div', 's', (x.r ? x.r + ': ' : '') + x.e));
      var p = el('button', 'lgplay', '\u25B6'); p.type = 'button'; p.setAttribute('aria-label', 'Hear ' + x.t);
      p.addEventListener('click', function () { speak(x.say || x.t, r.lang); });
      row.appendChild(l); row.appendChild(p); c.appendChild(row);
    });
    var go = el('div', 'lgbtns');
    go.appendChild(btn('Makes sense', function () { seeRule(r); next(); }, 'go'));
    c.appendChild(go);
  }
  function stepSpeak(c, q) {
    var it = q.item, done = false;
    c.appendChild(chip(it, 'Say it out loud'));
    c.appendChild(el('p', 'lgnote', 'Say this in ' + LANG[it.lang].name + '. Listen first if you like.'));
    c.appendChild(el('div', 'lgeng', it.e));
    var hint = el('div', 'lgbig small', it.t); hint.hidden = true; c.appendChild(hint);
    var rom = el('div', 'lgrom', it.r || ''); rom.hidden = true; c.appendChild(rom);
    var out = el('p', 'lgheard'), row = el('div', 'lgbtns'), go = el('div', 'lgbtns');
    var sb = btn('Say it', null, 'go');
    function end(ok, graded) {
      if (done) return; done = true;
      if (graded) { score.done++; if (ok) score.right++; if (!q.extra || !ok) grade(it, ok); }
      hint.hidden = false; rom.hidden = false;
      go.textContent = ''; go.appendChild(btn('Continue', next, 'go'));
    }
    sb.addEventListener('click', function () { startListen(sb, it, out, function (s) { if (s >= 0.6) end(true, true); else if (q.tries) end(false, true); else q.tries = 1; }); });
    row.appendChild(sb);
    row.appendChild(btn('Hear it', function () { speak(sayOf(it), it.lang); }));
    row.appendChild(btn('Show me', function () { hint.hidden = false; rom.hidden = false; }));
    c.appendChild(row); c.appendChild(out);
    go.appendChild(btn('Skip', function () { end(false, false); next(); }));
    c.appendChild(go);
  }
  function stepMatch(c, q) {
    c.appendChild(el('span', 'lgchip', 'Match them up'));
    c.appendChild(el('p', 'lgnote', 'Tap one on the left, then its partner on the right.'));
    var grid = el('div', 'lgmatch'), colL = el('div', 'lgcol'), colR = el('div', 'lgcol'), fb = el('p', 'lgfb'), sel = null, matched = 0, misses = 0;
    shuffle(q.pairs).forEach(function (p) {
      var b = el('button', null, p.a); b.type = 'button'; b.setAttribute('data-k', p.k);
      b.addEventListener('click', function () { if (b.classList.contains('done')) return; Array.prototype.forEach.call(colL.children, function (x) { x.classList.remove('sel'); }); b.classList.add('sel'); sel = b; speak(p.say, p.lang); });
      colL.appendChild(b);
    });
    shuffle(q.pairs).forEach(function (p) {
      var b = el('button', null, p.b); b.type = 'button';
      b.addEventListener('click', function () {
        if (!sel || b.classList.contains('done')) return;
        if (sel.getAttribute('data-k') === p.k) {
          sel.classList.remove('sel'); sel.classList.add('done'); b.classList.add('done'); sel = null; matched++;
          if (matched === q.pairs.length) { fb.textContent = misses ? 'All matched, with ' + misses + ' slip' + (misses > 1 ? 's' : '') + '.' : 'All matched, no slips.'; c.appendChild(btn('Continue', next, 'go')); }
        } else { misses++; b.classList.add('wrong'); setTimeout(function () { b.classList.remove('wrong'); }, 500); }
      });
      colR.appendChild(b);
    });
    grid.appendChild(colL); grid.appendChild(colR);
    c.appendChild(grid); c.appendChild(fb);
  }
  function stepBuild(c, q) {
    var it = q.item, ex = it.ex, placed = [], bankList = shuffle(ex.w.map(function (w, i) { return { w: w, i: i }; }).concat((ex.x || []).map(function (w, k) { return { w: w, i: -1 - k }; })));
    if (bankList.map(function (t) { return t.i; }).join() === ex.w.map(function (w, i) { return i; }).join()) bankList.reverse();
    c.appendChild(chip(it, 'Build it'));
    c.appendChild(el('p', 'lgnote', 'Tap the words in order to say:'));
    c.appendChild(el('div', 'lgeng', ex.e));
    var line = el('div', 'lgbuild'), bank = el('div', 'lgtokens'), fb = el('p', 'lgfb'), row = el('div', 'lgbtns'), finished = false;
    function draw() {
      line.textContent = ''; bank.textContent = '';
      placed.forEach(function (t, k) { var b = el('button', null, t.w); b.type = 'button'; b.addEventListener('click', function () { if (finished) return; placed.splice(k, 1); bankList.push(t); draw(); }); line.appendChild(b); });
      bankList.forEach(function (t, k) { var b = el('button', null, t.w); b.type = 'button'; b.addEventListener('click', function () { if (finished || placed.length >= ex.w.length) return; bankList.splice(k, 1); placed.push(t); draw(); }); bank.appendChild(b); });
      if (placed.length >= ex.w.length) {
        var ok = placed.map(function (t) { return t.w; }).join(' ') === ex.w.join(' ');
        if (ok) { finished = true; fb.textContent = 'Yes. ' + ex.t; speak(ex.t, it.lang); row.textContent = ''; row.appendChild(btn('Continue', next, 'go')); }
        else fb.textContent = 'Not quite. Tap a word up top to send it back.';
      } else fb.textContent = '';
    }
    row.appendChild(btn('Hear it', function () { speak(ex.t, it.lang); }));
    row.appendChild(btn('Show me', function () { finished = true; placed = ex.w.map(function (w, i) { return { w: w, i: i }; }); bankList = []; draw(); fb.textContent = ex.t + (ex.r ? ' (' + ex.r + ')' : ''); speak(ex.t, it.lang); row.textContent = ''; row.appendChild(btn('Continue', next, 'go')); }));
    c.appendChild(line); c.appendChild(bank); c.appendChild(fb); c.appendChild(row);
    draw();
  }

  /* Word of the day: one meaning in French, Russian and Mandarin */
  var WL = ['fr', 'ru', 'zh'];
  function wotdId(lang) { return 'w-' + String(L.date || today).replace(/-/g, '') + '-' + lang; }
  function wotdCard(compact) {
    var w = L.wotd; if (!w || !w.e) return null;
    var card = el('div', 'lgwotd');
    card.appendChild(el('span', 'lgstep', 'Word of the day · three ways'));
    card.appendChild(el('div', 'lgeng', w.e));
    WL.forEach(function (lang) {
      var x = w[lang]; if (!x || !x.t) return;
      var row = el('div', 'lgrow'), l = el('div'), t = el('div', 't');
      t.appendChild(el('span', 'lgchip ' + lang, lang.toUpperCase())); t.appendChild(document.createTextNode(' ' + x.t));
      l.appendChild(t); if (x.r) l.appendChild(el('div', 's', x.r));
      var p = el('button', 'lgplay', '\u25B6'); p.type = 'button'; p.setAttribute('aria-label', 'Hear ' + x.t);
      p.addEventListener('click', function () { speak(x.say || x.t, lang); });
      row.appendChild(l); row.appendChild(p); card.appendChild(row);
    });
    if (w.use) card.appendChild(el('p', 'lgnote', w.use));
    if (!compact && loaded) {
      var have = WL.every(function (lang) { return !w[lang] || items[wotdId(lang)]; });
      if (have) card.appendChild(el('p', 'lgnote', 'In your words. They\'ll come back in reviews.'));
      else card.appendChild(btn('Add all three to my words', function () {
        WL.forEach(function (lang) { var x = w[lang]; if (!x || !x.t) return; learn({ id: wotdId(lang), lang: lang, kind: 'word', t: x.t, r: x.r || '', e: w.e, say: x.say || x.t, note: x.note || w.use || '', ex: null }, false); });
        render();
      }));
    }
    return card;
  }

  /* Rendering */
  function renderStage() {
    var st = $('lg-stage'); if (!st) return;
    st.textContent = '';
    if (queue.length && qi < queue.length) {
      var bar = el('div', 'lgbar'), fill = el('i'); fill.style.width = Math.round(qi / queue.length * 100) + '%'; bar.appendChild(fill);
      st.appendChild(bar); st.appendChild(el('span', 'lgstep', 'Step ' + (qi + 1) + ' of ' + queue.length));
      var c = el('div', 'lgcard'), q = queue[qi];
      st.appendChild(c);
      if (q.type === 'learn') stepLearn(c, q.item);
      else if (q.type === 'match') stepMatch(c, q);
      else if (q.type === 'build') stepBuild(c, q);
      else if (q.type === 'rule') stepRule(c, q.rule);
      else if (q.type === 'speak') stepSpeak(c, q);
      else if (q.type === 'gap') stepGap(c, q);
      else stepChoice(c, q);
      st.appendChild(btn('Stop for now', function () { queue = []; qi = 0; render(); }));
      return;
    }
    var card = el('div', 'lgcard'), n = newToday(), due = dueList();
    card.appendChild(el('span', 'lgchip', 'Today · day ' + (L.day || 1)));
    if (!loaded) { card.appendChild(el('p', 'lgnote', 'Loading your progress…')); st.appendChild(card); return; }
    var rl = (L.active || []).reduce(function (k, lang) { return k + rulesToday(lang).length; }, 0);
    if ((sessionDone || (stats.last === today && !n.length && !due.length)) && !rl) {
      card.appendChild(el('div', 'lgeng', 'That\'s today done.' + (score.done ? ' ' + score.right + ' out of ' + score.done + ' right.' : '') + ' Streak: ' + streakNow() + (streakNow() === 1 ? ' day.' : ' days.')));
      card.appendChild(el('p', 'lgnote', 'Want more? Learn a few extra new ones, or do a longer practice round with speaking and listening.'));
      var more = el('div', 'lgbtns'), ml = moreLeft().length;
      if (ml) more.appendChild(btn('Learn ' + Math.min(4, ml) + ' more', function () { start('more'); }, 'go'));
      if (all().length) more.appendChild(btn('Practise more', function () { start('practice'); }));
      card.appendChild(more);
      if (!ml) card.appendChild(el('p', 'lgnote', 'That\'s all the extra new words for today. More land with tomorrow\'s Sheet.'));
    } else {
      if (L.plan) card.appendChild(el('p', 'lgnote', L.plan));
      if (n.length) {
        var list = el('div', 'lgnew');
        n.forEach(function (it) { var s = el('span', 'lgpill'); s.appendChild(el('span', 'lgchip ' + it.lang, it.lang.toUpperCase())); s.appendChild(document.createTextNode(' ' + it.t)); list.appendChild(s); });
        card.appendChild(list);
      }
      var mins = Math.max(2, Math.round((n.length * 35 + due.length * 12) / 60));
      if (n.length || due.length) card.appendChild(el('div', 'lgeng', n.length + ' new, ' + due.length + ' to review. About ' + mins + ' minutes.'));
      if (!n.length && !due.length && rl) card.appendChild(el('div', 'lgeng', 'New: ' + rl + ' short note' + (rl > 1 ? 's' : '') + ' on how the languages work.'));
      if (n.length + due.length + rl) card.appendChild(btn('Start', function () { start(false); }, 'go big'));
      else if (all().length) card.appendChild(btn('Nothing due. Practise a few', function () { start('practice'); }));
      if (moreLeft().length) card.appendChild(el('p', 'lgnote', 'Extra new words are ready once you\'ve done this.'));
    }
    st.appendChild(card);
    var wc = wotdCard(false); if (wc) st.appendChild(wc);
  }
  function renderRules() {
    var box = $('lg-rules'); if (!box) return;
    box.textContent = '';
    var list = Object.keys(rules).map(function (k) { return rules[k]; });
    if (!list.length) { box.appendChild(el('p', 'jbempty', loaded ? 'The grammar notes you meet in lessons collect here, so you can read them again.' : 'Loading…')); return; }
    ['fr', 'ru', 'zh'].forEach(function (lang) {
      var g = list.filter(function (r) { return r.lang === lang; }).sort(function (a, b) { return (a.seen || '') < (b.seen || '') ? -1 : 1; });
      if (!g.length) return;
      box.appendChild(el('h3', null, LANG[lang].name));
      g.forEach(function (r) {
        var d = el('details', 'lgruled'), s = el('summary', null, r.title); d.appendChild(s);
        String(r.body || '').split(/\n+/).forEach(function (para) { if (para.trim()) d.appendChild(el('p', 'lgrule', para)); });
        (r.ex || []).forEach(function (x) { d.appendChild(el('p', 'lgnote', x.t + (x.r ? ' (' + x.r + ')' : '') + ': ' + x.e)); });
        box.appendChild(d);
      });
    });
  }
  function levelOf(it) { var w = el('span', 'lglvl'); for (var i = 1; i <= 6; i++) { var d = el('i'); if ((it.box || 0) >= i) d.className = 'on'; w.appendChild(d); } w.setAttribute('aria-label', 'Level ' + (it.box || 0) + ' of 6'); return w; }
  function wordRow(it, withLevel) {
    var r = el('div', 'lgrow'), l = el('div'), t = el('div', 't');
    t.appendChild(el('span', 'lgchip ' + it.lang, it.lang.toUpperCase()));
    t.appendChild(document.createTextNode(' ' + it.t));
    if (withLevel) t.appendChild(levelOf(it));
    l.appendChild(t);
    l.appendChild(el('div', 's', (it.r ? it.r + ': ' : '') + it.e + (isLetter(it) && it.ex ? ' (' + it.ex.t + ', ' + it.ex.e + ')' : '')));
    var p = el('button', 'lgplay', '▶'); p.type = 'button'; p.setAttribute('aria-label', 'Hear ' + it.t);
    p.addEventListener('click', function () { speak(sayOf(it), it.lang); });
    r.appendChild(l); r.appendChild(p);
    return r;
  }
  function renderWords() {
    var box = $('lg-words'); if (!box) return;
    box.textContent = '';
    var list = all();
    if (!list.length) { box.appendChild(el('p', 'jbempty', loaded ? 'Nothing yet. Everything you learn lands here, with how well you know it (six squares = solid).' : 'Loading…')); return; }
    ['fr', 'ru', 'zh'].forEach(function (lang) {
      var g = list.filter(function (x) { return x.lang === lang; }).sort(function (a, b) { return (a.added || '') < (b.added || '') ? -1 : 1; });
      if (!g.length) return;
      box.appendChild(el('h3', null, LANG[lang].name + ' · ' + g.length));
      g.forEach(function (it) { box.appendChild(wordRow(it, true)); });
    });
  }
  function renderTeaser() {
    var box = $('lg-teaser'); if (!box) return;
    box.textContent = '';
    var n = newToday().length, due = dueList().length, s = streakNow(), done = stats.last === today;
    box.appendChild(el('p', 'lede', !loaded ? 'Loading your progress…' : (done ? 'Done today. ' : '') + 'Day ' + (L.day || 1) + ': ' + n + ' new, ' + due + ' to review' + (s ? '. Streak: ' + s + (s === 1 ? ' day' : ' days') : '') + '.'));
    var wc = wotdCard(true);
    if (wc) box.appendChild(wc);
    else (L.active || []).forEach(function (lang) {
      var it = (L.new || []).filter(function (x) { return x.lang === lang; })[0];
      if (it) box.appendChild(wordRow(it, false));
    });
    var extra = moreLeft().length, rl = (L.active || []).reduce(function (k, lang) { return k + rulesToday(lang).length; }, 0);
    if (loaded && done && (extra || rl)) box.appendChild(el('p', 'lgnote', 'Fancy more? ' + [extra ? extra + ' extra words' : '', rl ? rl + ' grammar note' + (rl > 1 ? 's' : '') : ''].filter(Boolean).join(' and ') + ' waiting.'));
    var b = $('lg-btn'); if (b) b.textContent = !loaded ? 'Open' : done ? (extra || rl ? 'Extras ready' : 'Done today') : (n + due) + ' to do';
  }
  function renderStats() {
    var set = function (id, v) { var e = $(id); if (e) e.textContent = v; };
    set('lg-n-day', L.day || 1); set('lg-n-streak', streakNow()); set('lg-n-words', all().length); set('lg-n-due', dueList().length);
  }
  function render() { renderTeaser(); renderStats(); renderStage(); renderWords(); renderRules(); renderProgress(); renderGames(); envLine(); }

  /* ===== Games and progress (Phrasebook) ===== */
  LANG.en = { name: 'English', code: 'en-GB' };
  var G = { xp: 0, weeks: {}, best: {}, badges: {}, counts: {} }, gLoaded = false, gTimer = null, sample = null, gRun = null, gCtl = null;
  var GOAL = 300;
  function weekKey(d) { var x = new Date((d || today) + 'T12:00:00'); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return iso(x); }
  function saveG() { clearTimeout(gTimer); gTimer = setTimeout(function () { if (db && gLoaded) db.doc('langgames/me').set(G).catch(function () {}); }, 700); }
  function mergeG(s) {
    s = s || {};
    var o = { xp: (s.xp || 0) + (G.xp || 0), weeks: Object.assign({}, s.weeks || {}), best: Object.assign({}, s.best || {}), badges: Object.assign({}, s.badges || {}, G.badges), counts: Object.assign({}, s.counts || {}) };
    Object.keys(G.weeks).forEach(function (k) { o.weeks[k] = (o.weeks[k] || 0) + G.weeks[k]; });
    Object.keys(G.counts).forEach(function (k) { o.counts[k] = (o.counts[k] || 0) + G.counts[k]; });
    Object.keys(G.best).forEach(function (k) { o.best[k] = Math.max(o.best[k] || 0, G.best[k]); });
    G = o;
  }
  function addXp(n) { if (!n) return; G.xp = (G.xp || 0) + n; var w = weekKey(); G.weeks[w] = (G.weeks[w] || 0) + n; checkBadges(); saveG(); renderProgress(); }
  function bump(k, n) { G.counts[k] = (G.counts[k] || 0) + (n == null ? 1 : n); checkBadges(); saveG(); }
  function setBest(k, v) { if (v > (G.best[k] || 0)) { G.best[k] = v; saveG(); return true; } return false; }
  function wordCount() { return all().filter(function (it) { return !isLetter(it); }).length; }
  function ruLetterSet() { var s = {}; all().forEach(function (it) { if (it.lang === 'ru' && isLetter(it)) s[String(it.t).split(/\s+/)[0]] = 1; }); return Object.keys(s).length; }
  var BADGES = [
    ['words10', 'First 10 words', function () { return wordCount() >= 10; }],
    ['words50', '50 words', function () { return wordCount() >= 50; }],
    ['words100', '100 words', function () { return wordCount() >= 100; }],
    ['alpha', 'The whole Russian alphabet', function () { return ruLetterSet() >= 33; }],
    ['decode25', 'Decoded 25 Russian words', function () { return (G.counts.decode || 0) >= 25; }],
    ['speed15', '15 pairs in one speed round', function () { return (G.best.speedPairs || 0) >= 15; }],
    ['gap25', 'Filled 25 gaps', function () { return (G.counts.gap || 0) >= 25; }],
    ['hands1', 'First hands-free session', function () { return (G.counts.hands || 0) >= 1; }],
    ['story1', 'First story', function () { return (G.counts.story || 0) >= 1; }],
    ['chat1', 'First conversation', function () { return (G.counts.chat || 0) >= 1; }],
    ['chat10', '10 conversations', function () { return (G.counts.chat || 0) >= 10; }],
    ['goal1', 'Hit a weekly goal', function () { return Object.keys(G.weeks).some(function (k) { return G.weeks[k] >= GOAL; }); }],
    ['xp1000', '1,000 points', function () { return (G.xp || 0) >= 1000; }]
  ];
  function checkBadges(quiet) { BADGES.forEach(function (b) { if (!G.badges[b[0]] && b[2]()) { G.badges[b[0]] = today; if (!quiet) { toast('Milestone: ' + b[1]); burst(); } } }); }
  function toast(t) {
    var d = el('div', 'lgtoast', t); document.body.appendChild(d);
    setTimeout(function () { d.classList.add('on'); }, 20);
    setTimeout(function () { d.classList.remove('on'); setTimeout(function () { d.remove(); }, 400); }, 2600);
  }

  /* Sound that tells you when it's finished (hands-free and stories need it) */
  function hush() { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} try { if (tts && tts.stop) tts.stop(); } catch (e) {} }
  function speakP(text, lang, o) {
    o = o || {};
    return new Promise(function (res) {
      var fin = function () { if (fin.d) return; fin.d = 1; clearTimeout(t); res(); };
      var t = setTimeout(fin, 3000 + String(text || '').length * 150);
      if (!text || !LANG[lang]) return fin();
      var v = voiceFor(lang);
      if (v || (!tts && window.speechSynthesis)) {
        try {
          speechSynthesis.cancel();
          var u = new SpeechSynthesisUtterance(text);
          if (v) { u.voice = v; u.lang = v.lang; } else u.lang = LANG[lang].code;
          u.rate = o.slow ? 0.6 : 0.9; if (o.pitch) u.pitch = o.pitch;
          u.onend = fin; u.onerror = fin; speechSynthesis.speak(u); return;
        } catch (e) {}
      }
      if (tts) { var opt = { language: lang, rate: o.slow ? 0.75 : 1 }; if (o.voice) opt.voice = o.voice; tts.speak(text, opt).then(fin, fin); return; }
      fin();
    });
  }

  /* Free speech for the conversation game: dictation without a target to match */
  function listenFree(b, lang, out, cb) {
    if (!dict) return;
    if (listen) { dict.stop().catch(function () {}); return; }
    var l = { btn: b, item: { say: '' }, out: out, heard: '', timer: null, free: cb, label: b.textContent };
    listen = l;
    b.textContent = 'Stop';
    out.textContent = 'Listening…';
    dict.start({ language: lang }).then(function () { if (listen === l) l.timer = setTimeout(function () { dict.stop().catch(function () {}); }, 15000); })
      .catch(function (err) { if (listen === l) { listen = null; b.textContent = l.label; } out.textContent = MSG[err && err.code] || 'Couldn\'t start the mic. Try again.'; });
  }

  var SMSG = { not_granted: 'Claude isn\'t allowed on this page yet. You can allow it from the page\'s Permissions menu.', sampling_disabled: 'Claude isn\'t available on this account here.', rate_limited: 'Claude\'s busy or you\'ve hit a usage limit. Try again in a bit.', refused: 'Claude wouldn\'t answer that one. Try something different.', invalid_json: 'That came back garbled. Try again.', session_expired: 'You need to sign in again.' };
  function smsg(e) { return SMSG[e && e.code] || 'Something went wrong. Try again.'; }
  function known(lang) { return all().filter(function (it) { return it.lang === lang && !isLetter(it); }); }
  function knownList(lang, n) { return known(lang).slice(-(n || 60)).map(function (it) { return it.t + ' = ' + it.e; }).join('; '); }
  function langsWith(min) { return ['fr', 'ru', 'zh'].filter(function (l) { return known(l).length >= min; }); }

  /* Layout: progress card and games menu, added to the Phrasebook once */
  function mountGames() {
    if ($('lg-games')) return true;
    var r = $('lg-rules'); if (!r) return false;
    var sec = r.closest('section'); if (!sec) return false;
    var p = el('section', 'alt'); p.appendChild(el('h2', null, 'Your progress')); p.lastChild.appendChild(el('small', null, 'points and milestones'));
    var pb = el('div'); pb.id = 'lg-progress'; p.appendChild(pb);
    var g = el('section'); g.id = 'lg-games-sec'; g.appendChild(el('h2', null, 'Games')); g.lastChild.appendChild(el('small', null, 'practise for fun'));
    var gm = el('div', 'lggames'); gm.id = 'lg-games'; g.appendChild(gm);
    var ga = el('div', 'lggame'); ga.id = 'lg-game'; ga.hidden = true; g.appendChild(ga);
    sec.parentNode.insertBefore(p, sec); sec.parentNode.insertBefore(g, sec);
    return true;
  }
  function renderProgress() {
    if (!mountGames()) return;
    var box = $('lg-progress'); box.textContent = '';
    var wk = weekKey(), now = G.weeks[wk] || 0;
    var top = el('div', 'lgxp');
    var head = el('div', 'lgxphead'); head.appendChild(el('b', null, now + ' / ' + GOAL)); head.appendChild(el('span', null, 'points this week · ' + (G.xp || 0) + ' all time'));
    top.appendChild(head);
    var bar = el('div', 'lgbar'), fill = el('i'); fill.style.width = Math.min(100, Math.round(now / GOAL * 100)) + '%'; bar.appendChild(fill); top.appendChild(bar);
    top.appendChild(el('p', 'lgnote', now >= GOAL ? 'Weekly goal done. Anything else is a bonus.' : 'Points come from getting things right: 10 a correct answer, 5 a new word, plus bonuses in the games.'));
    box.appendChild(top);
    var weeks = [], mx = GOAL;
    for (var i = 5; i >= 0; i--) { var d = new Date(wk + 'T12:00:00'); d.setDate(d.getDate() - i * 7); var k = iso(d); weeks.push([k, G.weeks[k] || 0]); mx = Math.max(mx, G.weeks[k] || 0); }
    var chart = el('div', 'lgweeks'); chart.setAttribute('aria-label', 'Points for the last six weeks');
    weeks.forEach(function (w, j) {
      var col = el('div'), b2 = el('i'); b2.style.height = Math.max(3, Math.round(w[1] / mx * 64)) + 'px'; if (j === 5) b2.className = 'now';
      col.appendChild(el('span', null, String(w[1]))); col.appendChild(b2); col.appendChild(el('small', null, j === 5 ? 'This wk' : new Date(w[0] + 'T12:00:00').getDate() + '/' + (new Date(w[0] + 'T12:00:00').getMonth() + 1)));
      chart.appendChild(col);
    });
    box.appendChild(chart);
    var got = BADGES.filter(function (b) { return G.badges[b[0]]; }), next = BADGES.filter(function (b) { return !G.badges[b[0]]; }).slice(0, 3);
    var bl = el('div', 'lgbadges');
    got.forEach(function (b) { bl.appendChild(el('span', 'lgbadge on', b[1])); });
    next.forEach(function (b) { bl.appendChild(el('span', 'lgbadge', b[1])); });
    renderPath(box);
    box.appendChild(el('h3', null, 'Milestones')); box.appendChild(bl);
  }
  /* ===== Added 7 Dec: pictures, confetti, lesson path, boss round, falling words, memory, headline decoder ===== */
  var PICS = [[/sleep|dream|good night/, '😴'], [/\bbread\b/, '🍞'], [/water/, '💧'], [/\bcat\b/, '🐈'], [/\btea\b/, '🍵'], [/coffee/, '☕'], [/soup/, '🍲'], [/juice/, '🧃'], [/milk/, '🥛'], [/cheese/, '🧀'], [/salt/, '🧂'], [/house|home/, '🏠'], [/park/, '🌳'], [/metro|underground/, '🚇'], [/bank/, '🏦'], [/mouth/, '👄'], [/\bear\b/, '👂'], [/hungry/, '😋'], [/thirsty/, '🥤'], [/delicious/, '🤤'], [/meal|table|food|eaten/, '🍽️'], [/hello|\bhi\b|good morning/, '👋'], [/goodbye|see you/, '👋'], [/thank/, '🙏'], [/please/, '🙂'], [/^yes/, '👍'], [/^no\b/, '👎'], [/sister/, '👩'], [/dad|father|grandad/, '👨'], [/mum|mother|grandma/, '👩'], [/brother/, '👦'], [/kind\b/, '💛'], [/rock/, '🎸'], [/choir/, '🎶'], [/poppy/, '🌺'], [/atom/, '⚛️'], [/market/, '🧺'], [/how are|how's|going/, '💬'], [/^good|\bok\b|fine/, '👌'], [/more\b/, '➕'], [/\bwar\b/, '⚔️'], [/salt|pass me/, '🧂'], [/vera|name/, '🪪']];
  function pic(it) {
    if (!it) return ''; if (it.pic) return it.pic;
    var e = String((isLetter(it) && it.ex ? it.ex.e : it.e) || '').toLowerCase();
    for (var i = 0; i < PICS.length; i++) if (PICS[i][0].test(e)) return PICS[i][1];
    return '';
  }
  function burst(n) {
    var box = el('div', 'lgburst'), cols = ['#c8102e', '#1a4fa0', '#0a7a3e', '#ff9aa9', '#111111'];
    for (var i = 0; i < (n || 46); i++) { var s = el('i'); s.style.left = (Math.random() * 100) + 'vw'; s.style.background = cols[i % 5]; s.style.animationDelay = (Math.random() * 0.35) + 's'; s.style.setProperty('--dx', (Math.random() * 140 - 70) + 'px'); s.style.setProperty('--r', (Math.random() * 900) + 'deg'); box.appendChild(s); }
    document.body.appendChild(box); setTimeout(function () { box.remove(); }, 2600);
  }
  window.sheetBurst = burst;
  function floatTxt(host, t) { var f = el('span', 'lgfloat', t); host.appendChild(f); setTimeout(function () { f.remove(); }, 950); }
  function ansOf(it) { return isLetter(it) ? 'Sound: ' + it.r : it.e; }
  function optionsFor(it, n) {
    var a = ansOf(it), seen = {}, out = [a]; seen[a] = 1;
    var src = shuffle(all().concat(L.pool || [])).filter(function (x) { return x.lang === it.lang && isLetter(x) === isLetter(it) && (isLetter(x) ? x.r : x.e); });
    if (!isLetter(it)) {
      var pool = src.concat(all().filter(function (x) { return !isLetter(x) && x.lang !== it.lang; })).map(ansOf);
      return shuffle([a].concat(wrongsFor(it, a, pool, (n > 3 ? optionCount(a) : n) - 1)));
    }
    src.concat(shuffle(all())).forEach(function (x) { var v = ansOf(x); if (out.length < n && !seen[v]) { seen[v] = 1; out.push(v); } });
    return shuffle(out);
  }
  function playable() { return all().filter(function (it) { return it.t && (isLetter(it) ? it.r : it.e); }); }
  function renderPath(box) {
    var cur = L.day || 1, doneToday = stats.last === today, from = Math.max(1, cur - 5), to = cur + 3;
    var p = el('div', 'lgpath'); p.setAttribute('aria-label', 'Lesson path');
    for (var d = from; d <= to; d++) {
      var done = d < cur || (d === cur && doneToday), cls = done ? 'done' : d === cur ? 'now' : 'lock';
      p.appendChild(el('span', cls, d % 7 === 0 ? '🏆' : done ? '✓' : d === cur ? String(d) : '🔒'));
    }
    box.appendChild(el('h3', null, 'Your path')); box.appendChild(p);
    box.appendChild(el('p', 'lgnote', 'Lesson ' + cur + (doneToday ? ' done.' : ' is next.') + ' Every seventh stop is a trophy.'));
  }
  function gameBoss(c) {
    var run = gRun, pool = playable(), due = pool.filter(function (it) { return !it.due || it.due <= today; });
    var qs = shuffle(due).concat(shuffle(pool.filter(function (it) { return due.indexOf(it) < 0; }))).slice(0, 10);
    var max = qs.length, hp = max, hearts = 3, i = 0, combo = 0;
    c.textContent = '';
    var arena = el('div', 'lgarena'), boss = el('div', 'lgboss', pick(['🐉', '👹', '🦖', '🐙', '🤖'])), bar = el('div', 'lghp'), fill = el('i'); fill.style.width = '100%'; bar.appendChild(fill);
    var hud = el('div', 'lghud'), hEl = el('span', 'lghearts', ''), cEl = el('span', 'lgcombo', '');
    hud.appendChild(hEl); hud.appendChild(cEl); arena.appendChild(boss); arena.appendChild(bar); c.appendChild(arena); c.appendChild(hud);
    var q = el('div'); c.appendChild(q);
    c.appendChild(el('p', 'lgnote', 'Your words due for review come first. Each right answer is a hit. Three wrong and the boss wins.'));
    function hearts_() { hEl.textContent = '❤️'.repeat(hearts) + '🖤'.repeat(3 - hearts); cEl.textContent = combo >= 3 ? 'Combo x' + combo + ' 🔥' : ''; }
    function next() {
      if (!live(run)) return; hearts_(); q.textContent = '';
      if (hp <= 0) { boss.className = 'lgboss dead'; burst(); addXp(30 + hearts * 10); bump('boss'); setTimeout(function () { if (live(run)) endCard(c, 'Boss beaten! 🎉', 'All ' + max + ' hits landed with ' + hearts + ' heart' + (hearts === 1 ? '' : 's') + ' left. +' + (30 + hearts * 10) + ' points.', function () { gameBoss(c); }); }, 900); return; }
      if (hearts <= 0) { endCard(c, 'The boss got away', 'You landed ' + (max - hp) + ' of ' + max + ' hits. The ones you missed come up first next time.', function () { gameBoss(c); }); return; }
      var it = qs[i++ % qs.length];
      q.appendChild(el('div', 'lgbig', face(it)));
      if (!isLetter(it)) speak(it.say || it.t, it.lang);
      var o = el('div', 'lgopts'), fb = el('p', 'lgfb', '');
      optionsFor(it, 4).forEach(function (v) {
        var b = el('button', null, v); b.type = 'button';
        b.addEventListener('click', function () {
          Array.prototype.forEach.call(o.children, function (x) { x.disabled = true; if (x.textContent === ansOf(it)) x.className = 'right'; });
          if (v === ansOf(it)) { hp--; combo++; boss.className = 'lgboss'; void boss.offsetWidth; boss.className = 'lgboss hit'; floatTxt(arena, combo >= 3 ? 'CRIT x' + combo : 'HIT'); fill.style.width = Math.round(hp / max * 100) + '%'; fb.textContent = (pic(it) ? pic(it) + ' ' : '') + 'Right!'; }
          else { b.className = 'wrong'; hearts--; combo = 0; c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); fb.textContent = 'It was "' + ansOf(it) + '".'; qs.push(it); }
          hearts_(); setTimeout(next, v === ansOf(it) ? 650 : 1400);
        });
        o.appendChild(b);
      });
      q.appendChild(o); q.appendChild(fb);
    }
    next();
  }
  function gameFall(c) {
    var run = gRun, pool = playable(), lives = 3, score = 0, n = 0, dur = 7;
    c.textContent = '';
    var hud = el('div', 'lghud'), sEl = el('b', null, '0'), lEl = el('span', 'lghearts', '');
    hud.appendChild(sEl); hud.appendChild(lEl); c.appendChild(hud);
    var sky = el('div', 'lgsky'); c.appendChild(sky);
    var o = el('div', 'lgopts'); c.appendChild(o);
    c.appendChild(el('p', 'lgnote', 'Tap the meaning before the word lands. It speeds up as you go.'));
    function drop() {
      if (!live(run)) return;
      lEl.textContent = '❤️'.repeat(lives) + '🖤'.repeat(3 - lives);
      if (lives <= 0) { var b = setBest('fall', score); addXp(score * 2); endCard(c, score + ' caught' + (b ? ', a new best! 🎉' : ''), 'Best: ' + (G.best.fall || score) + '. +' + score * 2 + ' points.', function () { gameFall(c); }); if (b) burst(); return; }
      var it = pick(pool), d = el('div', 'lgdrop', face(it)), over = false; n++;
      d.style.setProperty('--dur', dur + 's'); d.style.left = (20 + Math.random() * 60) + '%';
      sky.textContent = ''; sky.appendChild(d); o.textContent = '';
      if (!isLetter(it)) speak(it.say || it.t, it.lang);
      function finish(ok) {
        if (over) return; over = true;
        Array.prototype.forEach.call(o.children, function (x) { x.disabled = true; if (x.textContent === ansOf(it)) x.className = 'right'; });
        if (ok) { score++; sEl.textContent = score; d.className = 'lgdrop got'; d.style.top = getComputedStyle(d).top; dur = Math.max(2.6, dur * 0.92); }
        else { lives--; d.className = 'lgdrop splat'; d.style.top = 'calc(100% - 50px)'; }
        setTimeout(drop, ok ? 500 : 1200);
      }
      d.addEventListener('animationend', function () { finish(false); });
      optionsFor(it, 3).forEach(function (v) { var b = el('button', null, v); b.type = 'button'; b.addEventListener('click', function () { if (v !== ansOf(it)) b.className = 'wrong'; finish(v === ansOf(it)); }); o.appendChild(b); });
    }
    drop();
  }
  function gameMemory(c) {
    var run = gRun, src = shuffle(playable()), pairs = [], seen = {};
    src.forEach(function (it) { var a = ansOf(it); if (pairs.length < 6 && !seen[a] && !seen['t' + face(it)]) { seen[a] = 1; seen['t' + face(it)] = 1; pairs.push(it); } });
    var cards = [];
    pairs.forEach(function (it, k) { cards.push({ k: k, txt: face(it) }); cards.push({ k: k, txt: (pic(it) ? pic(it) + ' ' : '') + ansOf(it) }); });
    cards = shuffle(cards);
    var up = [], moves = 0, got = 0, t0 = Date.now(), lock = false;
    c.textContent = '';
    var hud = el('div', 'lghud'), mEl = el('b', null, '0'), info = el('span', null, 'moves. Find the ' + pairs.length + ' pairs.');
    hud.appendChild(mEl); hud.appendChild(info); c.appendChild(hud);
    var g = el('div', 'lgmem'); c.appendChild(g);
    cards.forEach(function (cd) {
      var b = el('button'); b.type = 'button'; b.setAttribute('aria-label', 'Card');
      b.appendChild(el('span', 'fr', '?')); b.appendChild(el('span', 'bk', cd.txt));
      b.addEventListener('click', function () {
        if (lock || !live(run) || b.classList.contains('up') || b.classList.contains('done')) return;
        b.classList.add('up'); up.push([b, cd]);
        if (up.length < 2) return;
        moves++; mEl.textContent = moves; lock = true;
        var a = up[0], z = up[1]; up = [];
        if (a[1].k === z[1].k) {
          setTimeout(function () { a[0].className = 'done'; z[0].className = 'done'; lock = false; got++;
            if (got === pairs.length) { var secs = Math.round((Date.now() - t0) / 1000), best = !G.best.memMoves || moves < G.best.memMoves; if (best) { G.best.memMoves = moves; saveG(); } burst(); addXp(20); bump('memory');
              setTimeout(function () { if (live(run)) endCard(c, 'All pairs found! 🎉', moves + ' moves in ' + secs + ' seconds.' + (best ? ' A new best.' : ' Best: ' + G.best.memMoves + ' moves.') + ' +20 points.', function () { gameMemory(c); }); }, 1200); } }, 350);
        } else setTimeout(function () { a[0].classList.remove('up'); z[0].classList.remove('up'); lock = false; }, 900);
      });
      g.appendChild(b);
    });
  }
  var TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
  function translit(w) { return String(w).toLowerCase().split('').map(function (ch, k) { if (ch === 'е' && k === 0) return 'ye'; return TR[ch] != null ? TR[ch] : ch; }).join(''); }
  function ruNorm(w) { return String(w).toLowerCase().replace(/[^а-яё-]/g, ''); }
  function gameNews(c) {
    var run = gRun, news = (L.news || []).slice(), idx = 0;
    var letters = {}; all().forEach(function (it) { if (it.lang === 'ru' && isLetter(it)) String(it.t).split(/\s+/).forEach(function (ch) { letters[ch.toLowerCase()] = 1; }); });
    var words = {}; all().forEach(function (it) { if (it.lang === 'ru' && !isLetter(it)) String(it.t).split(/\s+/).forEach(function (w) { if (ruNorm(w)) words[ruNorm(w)] = it.e; }); });
    function show() {
      if (!live(run)) return;
      c.textContent = '';
      if (idx >= news.length) { burst(30); endCard(c, 'All headlines decoded 📰', 'More with tomorrow\'s Sheet. The more letters and words you learn, the more of each headline lights up.', null); return; }
      var h = news[idx], tot = 0, kn = 0, kw = 0;
      c.appendChild(el('span', 'lgstep', 'Headline ' + (idx + 1) + ' of ' + news.length + ' · BBC Russian'));
      var line = el('div', 'lghead'), det = el('p', 'lgfb', 'Tap any word to hear it and see how it sounds.');
      String(h.t).split(/\s+/).forEach(function (w) {
        var b = el('button'); b.type = 'button'; var nw = ruNorm(w), known = nw && (words[nw] || (h.g && h.g[nw] && words[nw]));
        if (words[nw]) { b.className = 'kw'; kw++; }
        w.split('').forEach(function (ch) { var lo = ch.toLowerCase(); if (/[а-яё]/.test(lo)) { tot++; if (letters[lo]) kn++; b.appendChild(el('span', letters[lo] ? 'k' : 'u', ch)); } else b.appendChild(document.createTextNode(ch)); });
        b.addEventListener('click', function () { if (!nw) return; speak(w.replace(/[«»"“”:,.?!]/g, ''), 'ru'); var g = (h.g || {})[nw] || words[nw]; det.textContent = w.replace(/[«»"“”:,.?!]/g, '') + ' = "' + translit(nw) + '"' + (g ? ', ' + g : ''); });
        line.appendChild(b);
      });
      var pct = tot ? Math.round(kn / tot * 100) : 0;
      var m = el('div', 'lgmeter'), mf = el('i'); mf.style.width = pct + '%'; m.appendChild(mf);
      c.appendChild(line); c.appendChild(m);
      c.appendChild(el('p', 'lgnote', 'You can sound out ' + pct + '% of these letters. Faded ones you haven\'t learned yet.' + (kw ? ' Blue words are ones you know.' : '')));
      c.appendChild(det);
      var eng = el('p', 'lgeng', h.e || ''); eng.hidden = true; c.appendChild(eng);
      var r = el('div', 'lgbtns');
      var rv = btn('Show the English', function () { eng.hidden = false; rv.remove(); addXp(5); bump('news'); });
      r.appendChild(rv); r.appendChild(btn('Hear it all', function () { speak(h.t, 'ru', true); }));
      r.appendChild(btn(idx + 1 < news.length ? 'Next headline' : 'Finish', function () { idx++; show(); }, 'go'));
      c.appendChild(r);
      if (/^https:\/\//.test(h.url || '')) { var a = el('a', 'src', 'Read on BBC Russian'); a.href = h.url; a.target = '_blank'; a.rel = 'noopener'; c.appendChild(a); }
    }
    show();
  }
  var GICONS = { decode: '🔍', speed: '⚡', gap: '🧩', hands: '🎧', story: '📖', chat: '💬', boss: '🐉', fall: '🌧️', memory: '🃏', news: '📰', spell: '🔤', cards: '♠️' };
  var GAMES = [
    { id: 'decode', name: 'Cyrillic decoder', blurb: 'Russian words that are really English in disguise. Sound them out and crack the code.', ok: function () { return ''; }, run: gameDecode },
    { id: 'boss', name: 'Boss round', blurb: 'Your review words become a boss fight. Hit it with right answers, build combos, keep your hearts.', ok: function () { return playable().length >= 4 ? '' : 'Learn 4 words or letters first.'; }, best: function () { return G.counts.boss ? G.counts.boss + ' beaten' : ''; }, run: gameBoss },
    { id: 'news', name: 'Headline decoder', blurb: 'Real BBC Russian headlines. See how much you can already sound out, and watch it grow.', ok: function () { return (L.news || []).length ? '' : 'No headlines today. New ones come with tomorrow\'s Sheet.'; }, best: function () { return G.counts.news ? G.counts.news + ' decoded' : ''; }, run: gameNews },
    { id: 'fall', name: 'Falling words', blurb: 'Hear it, see it drop, tap the meaning before it lands. Gets faster.', ok: function () { return playable().length >= 4 ? '' : 'Learn 4 words or letters first.'; }, best: function () { return G.best.fall ? 'Best: ' + G.best.fall : ''; }, run: gameFall },
    { id: 'memory', name: 'Memory match', blurb: 'Flip the cards and pair each word with its meaning in as few moves as you can.', ok: function () { return playable().length >= 6 ? '' : 'Learn 6 words or letters first.'; }, best: function () { return G.best.memMoves ? 'Best: ' + G.best.memMoves + ' moves' : ''; }, run: gameMemory },
    { id: 'speed', name: 'Speed round', blurb: '60 seconds to match as many pairs as you can. Build a combo, beat your best.', ok: function () { return all().length >= 5 ? '' : 'Learn 5 words or letters first.'; }, run: gameSpeed },
    { id: 'cards', name: 'Card clash', blurb: 'A deckbuilder made from the words you know. Play cards, build streaks, pick jokers. Cards get stronger as you learn.', ok: function () { return playable().length >= 8 ? '' : 'Learn 8 words or letters first.'; }, best: function () { return G.best.cardRounds ? 'Best: ' + G.best.cardRounds + ' rounds' : ''; }, run: gameCards },
    { id: 'spell', name: 'Spell it', blurb: 'Hear the word, then build it from letter tiles. Cyrillic gets easy fast.', ok: function () { return spellItems().length >= 4 ? '' : 'Learn 4 words first.'; }, best: function () { return G.counts.spell ? G.counts.spell + ' spelled' : ''; }, run: gameSpell },
    { id: 'gap', name: 'Fill the gap', blurb: 'A real sentence with a word missing. Pick the one that fits.', ok: function () { return gapItems().length >= 3 ? '' : 'Unlocks after a few more phrases.'; }, run: gameGap },
    { id: 'hands', name: 'Hands-free', blurb: 'Audio only, for the car. It says the English, you say it out loud, then it tells you.', ok: function () { return known('fr').length + known('ru').length + known('zh').length >= 4 ? '' : 'Learn a few words first.'; }, run: gameHands },
    { id: 'story', name: 'Mini story', blurb: 'A short scene written around the words you know. Listen, read, then answer a few questions.', ok: function () { return !sample ? 'Needs Claude, which this view can\'t reach.' : langsWith(5).length ? '' : 'Unlocks once you know 5 words.'; }, run: gameStory },
    { id: 'chat', name: 'Talk to a character', blurb: 'A real back-and-forth, typed or spoken, with gentle corrections and a few tips at the end.', ok: function () { return sample ? '' : 'Needs Claude, which this view can\'t reach.'; }, run: gameChat }
  ];
  function renderGames() {
    if (!mountGames() || gRun) return;
    var box = $('lg-games'); box.textContent = ''; box.hidden = false; $('lg-game').hidden = true;
    GAMES.forEach(function (g) {
      var why = g.ok(), t = el('div', 'lgtile' + (why ? ' off' : ''));
      t.appendChild(el('span', 'lgticon', GICONS[g.id] || '🎮')); t.appendChild(el('b', null, g.name)); t.appendChild(el('p', null, why || g.blurb));
      var best = g.id === 'speed' && G.best.speedPairs ? 'Best: ' + G.best.speedPairs + ' pairs' : g.id === 'decode' && G.counts.decode ? G.counts.decode + ' decoded' : g.id === 'chat' && G.counts.chat ? G.counts.chat + ' chats' : '';
      if (!best && g.best) best = g.best();
      if (best) t.appendChild(el('span', 'lgstep', best));
      if (!why) t.appendChild(btn('Play', function () { openGame(g); }, 'go'));
      box.appendChild(t);
    });
  }
  function openGame(g) {
    gRun = { id: g.id, stop: false, paused: false };
    $('lg-games').hidden = true;
    var a = $('lg-game'); a.hidden = false; a.textContent = '';
    var top = el('div', 'lggtop'); top.appendChild(el('b', null, g.name)); top.appendChild(btn('Back to games', closeGame));
    a.appendChild(top);
    var c = el('div', 'lgcard'); a.appendChild(c);
    a.scrollIntoView();
    g.run(c);
  }
  function closeGame() {
    if (gRun) gRun.stop = true;
    if (gCtl) { try { gCtl.abort(); } catch (e) {} gCtl = null; }
    if (listen && dict) dict.stop().catch(function () {});
    hush(); releaseWake();
    gRun = null; renderGames(); renderProgress();
    var s = $('lg-games-sec'); if (s) s.scrollIntoView();
  }
  function live(run) { return gRun === run && !run.stop; }
  function endCard(c, title, line, again) {
    c.textContent = '';
    c.appendChild(el('div', 'lgeng', title)); if (line) c.appendChild(el('p', 'lgnote', line));
    var r = el('div', 'lgbtns'); if (again) r.appendChild(btn('Play again', again, 'go')); r.appendChild(btn('Back to games', closeGame)); c.appendChild(r);
  }
  function choices(c, list, answer, onPick) {
    var grid = el('div', 'lgopts'), done = false, bs = [];
    shuffle(list).forEach(function (o) {
      var b = el('button', null, o); b.type = 'button'; bs.push(b);
      b.addEventListener('click', function () {
        if (done) return; done = true;
        bs.forEach(function (x) { x.disabled = true; if (x.textContent === answer) x.classList.add('right'); });
        if (o !== answer) b.classList.add('wrong');
        onPick(o === answer);
      });
      grid.appendChild(b);
    });
    c.appendChild(grid);
  }
  function others(pool, answer, n) { var seen = {}; seen[answer] = 1; return shuffle(pool).filter(function (x) { if (!x || seen[x]) return false; seen[x] = 1; return true; }).slice(0, n); }

  /* 1. Cyrillic decoder */
  var LOAN = [['такси','TAK-si','taxi'],['кафе','ka-FE','café'],['футбол','fut-BOL','football'],['спорт','SPORT','sport'],['парк','PARK','park'],['банк','BANK','bank'],['рок','ROK','rock music'],['джаз','DZHAZ','jazz'],['гитара','gi-TA-ra','guitar'],['компьютер','kam-PYU-ter','computer'],['интернет','in-ter-NET','internet'],['телефон','te-le-FON','telephone'],['радио','RA-di-o','radio'],['кофе','KO-fe','coffee'],['пицца','PI-tsa','pizza'],['бургер','BUR-ger','burger'],['шоколад','sha-ka-LAD','chocolate'],['банан','ba-NAN','banana'],['лимон','li-MON','lemon'],['суп','SUP','soup'],['паспорт','PAS-part','passport'],['аэропорт','a-e-ra-PORT','airport'],['отель','a-TEL','hotel'],['туалет','tu-a-LET','toilet'],['доктор','DOK-tar','doctor'],['студент','stu-DENT','student'],['президент','pri-zi-DENT','president'],['министр','mi-NISTR','minister'],['парламент','par-la-MENT','parliament'],['дрон','DRON','drone'],['танк','TANK','tank'],['ракета','ra-KE-ta','rocket, missile'],['атака','a-TA-ka','attack'],['Москва','mask-VA','Moscow'],['Лондон','LON-dan','London'],['Париж','pa-RIZH','Paris'],['Бристоль','BRI-stal','Bristol'],['Манчестер','MAN-che-ster','Manchester'],['Америка','a-ME-ri-ka','America'],['Европа','yev-RO-pa','Europe'],['Украина','u-kra-I-na','Ukraine'],['Франция','FRAN-tsi-ya','France'],['хоккей','kha-KEY','ice hockey'],['теннис','TE-nis','tennis'],['гольф','GOLF','golf'],['бокс','BOKS','boxing'],['марафон','ma-ra-FON','marathon'],['трамвай','tram-VAI','tram'],['автобус','af-TO-bus','bus'],['музыка','MU-zy-ka','music'],['концерт','kan-TSERT','concert'],['фильм','FILM','film'],['театр','te-ATR','theatre'],['музей','mu-ZEY','museum'],['клуб','KLUB','club'],['мама','MA-ma','mum'],['папа','PA-pa','dad'],['метро','mi-TRO','underground, metro'],['кот','KOT','cat'],['торт','TORT','cake'],['мост','MOST','bridge'],['сок','SOK','juice'],['актёр','ak-TYOR','actor'],['йогурт','YO-gurt','yoghurt'],['чемпион','chem-pi-ON','champion']];
  var ABC = { 'а':'a','б':'b','в':'v','г':'g','д':'d','е':'ye','ё':'yo','ж':'zh','з':'z','и':'ee','й':'y','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'oo','ф':'f','х':'kh','ц':'ts','ч':'ch','ш':'sh','щ':'shch','ъ':'hard sign, silent','ы':'a deep i','ь':'soft sign, softens the letter before','э':'e as in "met"','ю':'yu','я':'ya' };
  function ruKnown() { var s = {}; all().forEach(function (it) { if (it.lang === 'ru' && isLetter(it)) String(it.t).split(/\s+/).forEach(function (ch) { s[ch.toLowerCase()] = 1; }); }); return s; }
  function gameDecode(c) {
    var run = gRun, k = ruKnown();
    var list = LOAN.map(function (w) { var u = {}; w[0].toLowerCase().split('').forEach(function (ch) { if (ABC[ch] && !k[ch]) u[ch] = 1; }); return { w: w, unk: Object.keys(u) }; });
    list = shuffle(list).sort(function (a, b) { return a.unk.length - b.unk.length; }).slice(0, 10);
    var i = 0, right = 0;
    function round() {
      if (!live(run)) return;
      if (i >= list.length) { bump('decode', right); addXp(right * 5); endCard(c, 'You decoded ' + right + ' of ' + list.length + '.', right >= 8 ? 'Brilliant. Your Cyrillic is really coming along.' : 'The letter key gets shorter as you learn more letters.', function () { openGame(GAMES[0]); }); return; }
      var x = list[i]; c.textContent = '';
      c.appendChild(el('span', 'lgstep', 'Word ' + (i + 1) + ' of ' + list.length));
      c.appendChild(el('span', 'lgchip ru', 'Russian · Decode it'));
      c.appendChild(el('div', 'lgbig', x.w[0]));
      if (x.unk.length) {
        var key = el('div', 'lgkey'); key.appendChild(el('span', 'lgnote', 'New letters here: '));
        x.unk.forEach(function (ch) { key.appendChild(el('span', 'lgpill', ch.toUpperCase() + ' ' + ch + ' = ' + ABC[ch])); });
        c.appendChild(key);
      } else c.appendChild(el('p', 'lgnote', 'You know every letter in this one. Sound it out.'));
      c.appendChild(el('p', 'lgnote', 'What does it mean?'));
      var fb = el('p', 'lgfb');
      choices(c, others(LOAN.map(function (w) { return w[2]; }), x.w[2], 3).concat([x.w[2]]), x.w[2], function (ok) {
        if (ok) right++;
        fb.textContent = (ok ? 'Yes! ' : 'It\'s ' + x.w[2] + '. ') + 'Said ' + x.w[1] + '.';
        speak(x.w[0], 'ru');
        var r = el('div', 'lgbtns'); r.appendChild(btn('Hear it again', function () { speak(x.w[0], 'ru'); })); r.appendChild(btn('Next', function () { i++; round(); }, 'go')); c.appendChild(r);
      });
      c.appendChild(fb);
    }
    round();
  }

  /* 2. Speed round */
  function gameSpeed(c) {
    var run = gRun, pool = all().filter(function (it) { return it.t && (isLetter(it) ? it.r : it.e); });
    var langs = []; pool.forEach(function (it) { if (langs.indexOf(it.lang) < 0) langs.push(it.lang); });
    function intro() {
      c.textContent = '';
      c.appendChild(el('div', 'lgeng', '60 seconds. Match as many pairs as you can.'));
      c.appendChild(el('p', 'lgnote', 'Three right in a row doubles your points, six triples them. A wrong match costs 2 seconds and your combo.' + (G.best.speedPairs ? ' Your best: ' + G.best.speedPairs + ' pairs, ' + (G.best.speedScore || 0) + ' points.' : '')));
      var r = el('div', 'lgbtns');
      r.appendChild(btn('Everything', function () { play(pool); }, 'go'));
      if (langs.length > 1) langs.forEach(function (l) { var p = pool.filter(function (it) { return it.lang === l; }); if (p.length >= 4) r.appendChild(btn(LANG[l].name, function () { play(p); })); });
      c.appendChild(r);
    }
    function play(src) {
      var left = 60, score = 0, pairs = 0, combo = 0, board = [], sel = null, over = false;
      c.textContent = '';
      var hud = el('div', 'lghud'), tEl = el('b', null, '60'), sEl = el('span', null, '0 points'), cEl = el('span', 'lgcombo', '');
      hud.appendChild(tEl); hud.appendChild(sEl); hud.appendChild(cEl); c.appendChild(hud);
      var tb = el('div', 'lgbar'), tf = el('i'); tf.style.width = '100%'; tb.appendChild(tf); c.appendChild(tb);
      var m = el('div', 'lgmatch'), L1 = el('div', 'lgcol'), R1 = el('div', 'lgcol'); m.appendChild(L1); m.appendChild(R1); c.appendChild(m);
      function ans(it) { return isLetter(it) ? it.r : it.e; }
      function fresh() {
        var used = {}; board.forEach(function (b) { if (b) { used[b.id] = 1; used['a:' + ans(b)] = 1; } });
        var cand = shuffle(src).filter(function (it) { return !used[it.id] && !used['a:' + ans(it)]; });
        return cand[0] || null;
      }
      for (var j = 0; j < Math.min(4, src.length); j++) board.push(fresh());
      var order = board.map(function (_, i2) { return i2; });
      var rOrder = shuffle(order);
      function draw() {
        L1.textContent = ''; R1.textContent = '';
        board.forEach(function (it, i2) {
          var b = el('button', sel && sel.side === 'L' && sel.i === i2 ? 'sel' : null, it ? face(it) : ''); b.type = 'button'; b.disabled = !it;
          b.addEventListener('click', function () { tap('L', i2); }); L1.appendChild(b);
        });
        rOrder.forEach(function (i2) {
          var it = board[i2], b = el('button', sel && sel.side === 'R' && sel.i === i2 ? 'sel' : null, it ? ans(it) : ''); b.type = 'button'; b.disabled = !it;
          b.addEventListener('click', function () { tap('R', i2); }); R1.appendChild(b);
        });
      }
      function tap(side, i2) {
        if (over) return;
        if (!sel || sel.side === side) { sel = { side: side, i: i2 }; draw(); return; }
        if (sel.i === i2) {
          pairs++; combo++; var mult = combo >= 6 ? 3 : combo >= 3 ? 2 : 1; score += mult;
          board[i2] = null; board[i2] = fresh();
          rOrder = shuffle(order);
        } else { combo = 0; left = Math.max(0, left - 2); c.classList.add('shake'); setTimeout(function () { c.classList.remove('shake'); }, 300); }
        sel = null; sEl.textContent = score + ' points · ' + pairs + ' pairs'; cEl.textContent = combo >= 6 ? 'Combo x3' : combo >= 3 ? 'Combo x2' : ''; draw();
      }
      draw();
      var t0 = Date.now(), iv = setInterval(function () {
        if (!live(run)) { clearInterval(iv); return; }
        left -= 0.1; tEl.textContent = String(Math.max(0, Math.ceil(left))); tf.style.width = Math.max(0, left / 60 * 100) + '%';
        if (left <= 0) {
          clearInterval(iv); over = true;
          var nb = setBest('speedPairs', pairs); setBest('speedScore', score); bump('speed');
          addXp(pairs * 2 + (nb ? 10 : 0));
          endCard(c, pairs + ' pairs, ' + score + ' points.', nb ? 'New personal best!' : 'Best so far: ' + (G.best.speedPairs || pairs) + ' pairs.', function () { openGame(GAMES[1]); });
        }
      }, 100);
      void t0;
    }
    intro();
  }


  /* Spell it */
  function spellItems() { return all().filter(function (it) { return it.lang !== 'zh' && !isLetter(it) && String(it.t).indexOf(' ') < 0 && strip(it.t).length >= 3 && strip(it.t).length <= 12; }); }
  function gameSpell(c) {
    var run = gRun, src = shuffle(spellItems()).slice(0, 8), i = 0, right = 0, streak = 0;
    function round() {
      if (!live(run)) return;
      if (i >= src.length) { bump('spell', right); addXp(right * 6); endCard(c, right + ' of ' + src.length + ' spelled first go.', 'Words come from what you have learned, so it grows with you.', function () { openGame(GAMES.filter(function (g) { return g.id === 'spell'; })[0]); }); return; }
      var it = src[i], word = Array.from(strip(it.t)), lang = it.lang, tries = 0, got = [], used = {};
      var abc = lang === 'ru' ? 'абвгдежзийклмнопрстуфхцчшщыэюя' : 'abcdefghilmnopqrstuvxyzéèàùçêôî';
      var extra = shuffle(Array.from(abc).filter(function (ch) { return word.indexOf(ch) < 0 && word.indexOf(ch.toUpperCase()) < 0; })).slice(0, 3);
      var tiles = shuffle(word.map(function (ch, j) { return { ch: ch, j: j }; }).concat(extra.map(function (ch, j) { return { ch: ch, j: 100 + j }; })));
      c.textContent = '';
      c.appendChild(el('span', 'lgstep', 'Word ' + (i + 1) + ' of ' + src.length));
      c.appendChild(el('span', 'lgchip ' + lang, LANG[lang].name + ' · Spell it'));
      c.appendChild(el('div', 'lgeng', it.e));
      var hr = el('div', 'lgbtns'); hr.appendChild(btn('🔊 Hear it', function () { speak(sayOf(it), lang); }, 'go')); hr.appendChild(btn('Slow', function () { speak(sayOf(it), lang, true); })); c.appendChild(hr);
      var slots = el('div', 'lggap'); slots.style.letterSpacing = '0.15em'; c.appendChild(slots);
      var bank = el('div', 'lgbtns'); c.appendChild(bank);
      var fb = el('p', 'lgfb'); c.appendChild(fb);
      var ctl = el('div', 'lgbtns'); c.appendChild(ctl);
      function draw() { slots.textContent = word.map(function (x, k) { return got[k] ? got[k].ch : '_'; }).join(' '); }
      function finishWord(ok) {
        if (ok) { right += tries === 0 ? 1 : 0; streak++; } else streak = 0;
        fb.textContent = (ok ? 'Yes. ' : 'It is ') + it.t + (it.r ? ' (' + it.r + ')' : '');
        speak(sayOf(it), lang);
        bank.textContent = ''; ctl.textContent = '';
        ctl.appendChild(btn('Next', function () { i++; round(); }, 'go'));
      }
      tiles.forEach(function (t) {
        var b = btn(t.ch, function () {
          if (b.disabled) return;
          var want = word[got.length];
          if (t.ch === want) { got.push(t); b.disabled = true; b.classList.add('on'); draw(); if (got.length === word.length) finishWord(true); }
          else { tries++; fb.textContent = 'Not that one.'; if (tries >= 3) { got = word.map(function (ch) { return { ch: ch }; }); draw(); finishWord(false); } }
        });
        bank.appendChild(b);
      });
      ctl.appendChild(btn('Skip', function () { got = word.map(function (ch) { return { ch: ch }; }); draw(); tries = 9; finishWord(false); }));
      draw(); speak(sayOf(it), lang);
    }
    round();
  }


  /* Card clash (deckbuilder prototype) */
  var JOKERS = [
    { id: 'plays', ic: '🃏', name: 'Spare hand', d: '+1 play every round' },
    { id: 'chips', ic: '💎', name: 'Sharpened', d: '+4 chips on every card' },
    { id: 'mult', ic: '🔥', name: 'Hot streak', d: 'Streak adds +0.75 mult per win instead of +0.5' },
    { id: 'shield', ic: '🛡️', name: 'Safety net', d: 'First wrong answer each round keeps your streak' },
    { id: 'poly', ic: '🌍', name: 'Polyglot', d: 'x1.5 when a card is a different language to the last one' },
    { id: 'under', ic: '🐺', name: 'Underdog', d: 'x1.5 on cards you barely know (worth 16 chips or more)' }
  ];
  function cardVal(it) { return 4 + 3 * (6 - Math.min(6, it.box || 0)); }
  var SUIT = { fr: ['♥', '#e0566b'], ru: ['♠', '#7aa7ff'], zh: ['♦', '#f0b429'] };
  function rarity(v) { return v >= 19 ? ['Fresh', '#f0b429'] : v >= 13 ? ['Shaky', '#b77bff'] : v >= 8 ? ['Getting there', '#4aa8ff'] : ['Solid', '#8a93a0']; }
  function cardCss() {
    if (document.getElementById('cc-css')) return;
    var st = document.createElement('style'); st.id = 'cc-css';
    st.textContent = '.lgcard.cc{background:radial-gradient(ellipse at 50% 0,#1d5a46 0,#0d2f25 70%);border-radius:16px;padding:14px;color:#f3efe3;box-shadow:inset 0 0 40px rgba(0,0,0,.55),0 6px 20px rgba(0,0,0,.35);font-family:inherit}'
    + '.cc *{box-sizing:border-box}.cc .ccblind{display:flex;justify-content:space-between;align-items:center;gap:8px;background:#122a22;border:2px solid #2a5a49;border-radius:12px;padding:8px 12px}'
    + '.cc .ccblind b{font-size:1.05rem;letter-spacing:.04em;text-transform:uppercase}.cc .ccblind.boss{border-color:#e0566b;background:#3a1620}'
    + '.cc .ccscore{display:flex;align-items:center;justify-content:center;gap:8px;margin:12px 0;font-weight:800}.cc .ccbox{min-width:84px;padding:8px 12px;border-radius:10px;text-align:center;font-size:1.6rem;line-height:1.1}'
    + '.cc .ccbox small{display:block;font-size:.62rem;letter-spacing:.12em;opacity:.85;font-weight:600}.cc .ccchips{background:#2c6fd1}.cc .ccmult{background:#d1344a}.cc .ccx{font-size:1.4rem;opacity:.8}'
    + '.cc .cctot{text-align:center;font-size:.8rem;opacity:.85;margin:-4px 0 8px}.cc .ccbar{height:10px;border-radius:6px;background:rgba(0,0,0,.4);overflow:hidden}.cc .ccbar i{display:block;height:100%;background:linear-gradient(90deg,#f0b429,#ffd86b);transition:width .5s}'
    + '.cc .ccjk{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0;min-height:34px}.cc .ccj{background:#2a1f3d;border:2px solid #7a5cc2;border-radius:8px;padding:3px 8px;font-size:.78rem}'
    + '.cc .cchand{display:flex;justify-content:center;gap:0;margin:16px 0 6px;padding:10px 0 4px;flex-wrap:nowrap}'
    + '.cc .card{width:19%;max-width:92px;min-width:58px;aspect-ratio:5/7;background:#fbf7ea;color:#1b1b1b;border-radius:10px;border:3px solid var(--rc,#888);position:relative;cursor:pointer;margin:0 -3px;transition:transform .15s,box-shadow .15s;box-shadow:0 4px 10px rgba(0,0,0,.45);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4px;font:inherit}'
    + '.cc .card:nth-child(1){transform:rotate(-7deg) translateY(6px)}.cc .card:nth-child(2){transform:rotate(-3.5deg) translateY(1px)}.cc .card:nth-child(3){transform:none}.cc .card:nth-child(4){transform:rotate(3.5deg) translateY(1px)}.cc .card:nth-child(5){transform:rotate(7deg) translateY(6px)}'
    + '.cc .card:hover,.cc .card:focus{transform:translateY(-14px) rotate(0) scale(1.07);z-index:3;box-shadow:0 12px 22px rgba(0,0,0,.55)}'
    + '.cc .card .cv{position:absolute;top:3px;left:5px;font-weight:800;font-size:.8rem;line-height:1}.cc .card .cs{position:absolute;bottom:3px;right:5px;font-size:1rem;line-height:1}'
    + '.cc .card .cw{font-weight:700;font-size:clamp(.8rem,3.6vw,1.1rem);text-align:center;word-break:break-word;line-height:1.15}.cc .card .cr{position:absolute;bottom:3px;left:4px;font-size:.5rem;opacity:.7;text-transform:uppercase;letter-spacing:.05em;max-width:70%}'
    + '.cc .ccq{background:#fbf7ea;color:#1b1b1b;border-radius:14px;padding:14px;text-align:center;border:3px solid var(--rc,#888);margin:10px auto;max-width:360px}.cc .ccq .big{font-size:1.7rem;font-weight:800;margin:4px 0}'
    + '.cc .ccq .tag{font-size:.7rem;letter-spacing:.1em;text-transform:uppercase;opacity:.7}.cc .lgopts button{background:#122a22;color:#f3efe3;border:2px solid #2a5a49}.cc .lgopts button.right{background:#1f7a4d;border-color:#58d68d}.cc .lgopts button.wrong{background:#7a2234;border-color:#e0566b}'
    + '.cc .ccmsg{text-align:center;min-height:1.3em;font-size:.9rem;margin:6px 0}.cc .ccpop{animation:ccpop .5s}@keyframes ccpop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.15)}100%{transform:scale(1);opacity:1}}'
    + '.cc .ccshake{animation:ccsh .35s}@keyframes ccsh{0%,100%{transform:translateX(0)}25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}'
    + '.cc .ccpick{display:grid;gap:8px;margin:10px 0}.cc .ccpick button{display:flex;gap:10px;align-items:center;text-align:left;background:#2a1f3d;color:#f3efe3;border:2px solid #7a5cc2;border-radius:12px;padding:10px;font:inherit;cursor:pointer}.cc .ccpick button:hover{background:#3a2c57;transform:translateY(-2px)}.cc .ccpick .ji{font-size:1.8rem}'
    + '.cc .lgnote,.cc .lgeng,.cc .lgstep,.cc .lghud,.cc .lgcrib{color:#f3efe3}'
    + '.cc .cctrack{display:flex;gap:6px;margin:0 0 10px}.cc .cctrack span{flex:1;text-align:center;font-size:.72rem;padding:4px 2px;border-radius:8px;border:1px solid #2a5a49;opacity:.55}.cc .cctrack span.now{opacity:1;border-color:#ffd86b;color:#ffd86b;font-weight:700}.cc .cctrack span.done{opacity:.85;background:#1f7a4d}'
    + '.cc .ccmonster{font-size:4.5rem;text-align:center;line-height:1.2}'
    + '.cc .ccline{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;min-height:62px;border:2px dashed #4b7d6b;border-radius:12px;padding:8px;margin:10px 0}.cc .ccline.right{border:2px solid #58d68d;background:rgba(31,122,77,.35)}.cc .ccline.wrong{border:2px solid #e0566b;background:rgba(122,34,52,.35)}.cc .cchint{opacity:.6;font-size:.85rem}'
    + '.cc .cctiles{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:12px 0}.cc .cctile{background:#fbf7ea;color:#1b1b1b;border:3px solid #f0b429;border-radius:10px;padding:12px 12px;min-width:56px;font:inherit;font-weight:700;font-size:1.05rem;cursor:pointer;box-shadow:0 4px 10px rgba(0,0,0,.45)}.cc .cctiles .cctile:nth-child(odd){transform:rotate(-2.5deg)}.cc .cctiles .cctile:nth-child(even){transform:rotate(2.5deg)}';
    document.head.appendChild(st);
  }
  function gameCards(c) {
    cardCss();
    var run = gRun, deck = playable(), J = {}, mine = [], round = 0, pile = [];
    var TARGET = [0.9, 1.25, 1.6, 1.95, 2.3];
    c.classList.add('cc');
    function fresh() { pile = []; deck.forEach(function (it) { var w = 1 + Math.max(0, 5 - (it.box || 0)); for (var k = 0; k < w; k++) pile.push(it); }); pile = shuffle(pile); }
    function draw(hand) { for (var t = 0; t < 400; t++) { if (!pile.length) fresh(); var it = pile.pop(); if (!hand.some(function (h) { return h && h.id === it.id; })) return it; } return deck[0]; }
    function chips(it) { return cardVal(it) + (J.chips ? 4 : 0); }
    function ptxt(it, flip) { return flip ? (isLetter(it) ? it.r : it.e) : face(it); }
    function wrong3(it, flip, letter) {
      var key = function (x) { return flip ? face(x) : (isLetter(x) ? x.r : x.e); };
      var ans = key(it), cand = deck.concat((L.pool || []).filter(function (p) { return p.lang && p.t && p.e; })).filter(function (x) { return x.id !== it.id && isLetter(x) === letter && (!flip || x.lang === it.lang); });
      var keys = cand.map(key).filter(function (k) { return k && k !== ans; });
      if (letter) { var seen = {}; return shuffle(keys).filter(function (k) { if (seen[k]) return false; seen[k] = 1; return true; }).slice(0, 3).concat([ans]); }
      return wrongsFor(it, ans, keys, optionCount(ans) - 1).concat([ans]);
    }
    function intro() {
      if (!live(run)) return;
      c.textContent = '';
      c.appendChild(el('div', 'lgeng', 'Card clash'));
      c.appendChild(el('p', 'lgnote', 'Your deck is every word and letter you have learned. The less you know a card, the more chips it is worth, so the shaky ones are your big hitters. Win rounds, grab jokers, and every answer feeds your revision.'));
      c.appendChild(el('p', 'lgnote', 'Chips x Mult = score. Each right answer in a row adds to your Mult. A wrong one resets it. Some cards will ask you the English, some the other way round, and every third round is a Boss fight, where you play word cards in order to build a whole sentence.'));
      var r = el('div', 'lgbtns'); r.appendChild(btn('Deal me in', function () { play(); }, 'go')); r.appendChild(btn('Back to games', closeGame)); c.appendChild(r);
    }
    /* Where you are in the run: two blinds, then a boss */
    function track() {
      var t = el('div', 'cctrack'), at = round % 3;
      ['Small blind', 'Big blind', 'Boss'].forEach(function (n, i) { t.appendChild(el('span', i < at ? 'done' : i === at ? 'now' : '', (i < at ? '✓ ' : i === 2 ? '👹 ' : '') + n)); });
      return t;
    }
    function tokens(it) { return String(it.t).replace(/\s+([?!:;])/g, '').split(/\s+/).map(function (w) { return w.replace(/[.,!?;:]+$/, ''); }).filter(function (w) { return w; }); }
    function bossPool() { return deck.filter(function (it) { var n = it.t ? tokens(it).length : 0; return it.lang !== 'zh' && !isLetter(it) && it.e && n >= 2 && n <= 8; }); }
    /* Boss fight: pick cards in order to say a whole sentence. Three clean sentences finish it off. */
    function bossFight() {
      var due = shuffle(bossPool()).sort(function (a, b) { return (a.box || 0) - (b.box || 0) + (Math.random() - 0.5) * 3; });
      var queueB = due.slice(), need = Math.min(3, due.length), hp = need, hearts = 3 + (J.plays ? 1 : 0), maxHearts = hearts, shield = !!J.shield, combo = 0, total = 0;
      var face_ = pick(['🐉', '👹', '🦖', '🐙', '🤖']), said = {};
      function turn(entry) {
        if (!live(run)) return;
        var it = queueB.shift(); queueB.push(it);
        var words = tokens(it), have = words.map(norm), spare = [];
        words.forEach(function (w) { shuffle(formsOf(w)).slice(0, 2).forEach(function (f) { spare.push(f); }); });
        var borrowed = [], little = it.lang === 'fr' ? shuffle(['suis', 'ai', 'as', 'est', 'tu', 'je', 'des', 'les', 'vais']) : [];
        shuffle(bossPool()).forEach(function (x) { if (x.lang === it.lang && x.id !== it.id) borrowed.push(pick(tokens(x))); });
        spare = spare.concat(spare.length ? little.concat(borrowed) : borrowed.concat(little));
        var decoys = [], seen = {}; have.forEach(function (h) { seen[h] = 1; });
        spare.forEach(function (w) { var k = norm(w); if (decoys.length < Math.max(2, Math.min(3, 9 - words.length)) && k && !seen[k] && String(w).indexOf(' ') < 0) { seen[k] = 1; decoys.push(w); } });
        var hand = shuffle(words.concat(decoys).map(function (w, i) { return { w: w, i: i }; })), placed = [], locked = false;
        c.textContent = '';
        c.appendChild(track());
        var arena = el('div', 'lgarena'), mon = el('div', 'lgboss' + (entry ? ' ' + entry : ''), face_), bar = el('div', 'lghp'), fill = el('i'); fill.style.width = Math.round(hp / need * 100) + '%'; bar.appendChild(fill); arena.appendChild(mon); arena.appendChild(bar); c.appendChild(arena);
        var hud = el('div', 'lghud'); hud.appendChild(el('span', 'lghearts', '❤️'.repeat(Math.max(0, hearts)) + '🖤'.repeat(maxHearts - Math.max(0, hearts)))); var dmgEl = el('span', null, 'Damage ' + total); hud.appendChild(dmgEl); if (combo >= 2) hud.appendChild(el('span', 'lgcombo', 'Combo x' + combo + ' 🔥')); c.appendChild(hud);
        var q = el('div', 'ccq'); q.appendChild(el('div', 'tag', 'Say this in ' + LANG[it.lang].name)); q.appendChild(el('div', 'big', it.e)); c.appendChild(q);
        var line = el('div', 'ccline'), row = el('div', 'cctiles'), fb = el('div'), act = el('div', 'lgbtns');
        var go = btn('⚔️ Strike', strike, 'go');
        function tile(t, from, to) { var b = el('button', 'cctile', t.w); b.type = 'button'; b.addEventListener('click', function () { if (locked) return; from.splice(from.indexOf(t), 1); to.push(t); draw(); }); return b; }
        function draw() {
          line.textContent = ''; row.textContent = '';
          placed.forEach(function (t) { line.appendChild(tile(t, placed, hand)); });
          if (!placed.length) line.appendChild(el('span', 'cchint', 'Tap your cards in order'));
          hand.forEach(function (t) { row.appendChild(tile(t, hand, placed)); });
          go.disabled = !placed.length;
        }
        function strike() {
          if (locked || !placed.length) return; locked = true; go.disabled = true;
          var ok = placed.map(function (t) { return norm(t.w); }).join(' ') === have.join(' ');
          if (!said[it.id]) { grade(it, ok); said[it.id] = 1; }
          speak(sayOf(it), it.lang);
          var msg;
          if (ok) {
            combo++; hp--; var dmg = (chips(it) + 4 * words.length) * combo; total += dmg; dmgEl.textContent = 'Damage ' + total;
            mon.className = 'lgboss hit'; floatTxt(arena, (combo >= 2 ? 'CRIT ' : '') + '-' + dmg); fill.style.width = Math.round(hp / need * 100) + '%';
            line.classList.add('right'); msg = 'Direct hit. ' + it.t;
          } else {
            combo = 0; line.classList.add('wrong'); c.classList.remove('ccshake'); void c.offsetWidth; c.classList.add('ccshake');
            if (shield) { shield = false; msg = 'Missed, but your safety net holds. It\'s: ' + it.t; } else { hearts--; msg = 'Missed. It\'s: ' + it.t; }
          }
          fb.appendChild(el('p', 'ccmsg ccpop', msg + (it.r ? ' (' + it.r + ')' : '')));
          if (crib(it.t, it.lang)) fb.appendChild(el('p', 'lgcrib', crib(it.t, it.lang)));
          act.textContent = '';
          if (hp <= 0) { mon.className = 'lgboss dead'; burst(); act.appendChild(btn('Claim your joker', function () { bump('boss'); win(total, 0); }, 'go')); }
          else if (hearts <= 0) act.appendChild(btn('Continue', function () { lose(0, 0, 'The boss got you. You landed ' + (need - hp) + ' of ' + need + ' sentences.'); }, 'go'));
          else act.appendChild(btn('Next sentence', function () { turn(); }, 'go'));
        }
        c.appendChild(line); c.appendChild(row); c.appendChild(fb); act.appendChild(go); act.appendChild(btn('Hear it', function () { speak(sayOf(it), it.lang); })); c.appendChild(act);
        draw();
      }
      c.textContent = '';
      c.appendChild(track());
      c.appendChild(el('div', 'ccmonster', face_));
      c.appendChild(el('div', 'lgeng', 'Boss fight'));
      c.appendChild(el('p', 'lgnote', 'Build ' + need + ' sentences from your word cards to beat it. Tap the cards in order, then strike. Some cards are traps. You have ' + hearts + ' hearts.'));
      var r = el('div', 'lgbtns'); r.appendChild(btn('Fight', function () { turn(); }, 'go')); c.appendChild(r);
    }
    function play() {
      var boss = (round + 1) % 3 === 0;
      if (boss && bossPool().length >= 3) { bossFight(); return; }
      var plays = 5 + (J.plays ? 1 : 0), score = 0, streak = 0, shield = !!J.shield, last = null;
      var avg = deck.reduce(function (a, x) { return a + chips(x); }, 0) / deck.length;
      var target = Math.round(avg * 5 * (TARGET[round] || 2.3 + 0.35 * (round - 4)) * (boss ? 1.15 : 1));
      var hand = []; for (var k = 0; k < 5; k++) hand.push(draw(hand));
      var fl = hand.map(function () { return boss || Math.random() < 0.4; });
      var step = function () { return J.mult ? 0.75 : 0.5; };
      function head(msg, lastGain, bad) {
        c.textContent = '';
        c.appendChild(track());
        var bl = el('div', 'ccblind' + (boss ? ' boss' : ''));
        bl.appendChild(el('b', null, boss ? 'Boss blind: all flipped' : ['Small blind', 'Big blind'][round % 3] || 'Blind'));
        bl.appendChild(el('span', null, 'Target ' + target + ' · plays ' + plays));
        c.appendChild(bl);
        var jk = el('div', 'ccjk'); mine.forEach(function (j) { jk.appendChild(el('span', 'ccj', j.ic + ' ' + j.name)); }); c.appendChild(jk);
        var sc = el('div', 'ccscore' + (bad ? ' ccshake' : ''));
        var b1 = el('div', 'ccbox ccchips', String(lastGain ? lastGain.chips : '0')); b1.appendChild(el('small', null, 'CHIPS'));
        var b2 = el('div', 'ccbox ccmult', 'x' + (1 + step() * streak).toFixed(1)); b2.appendChild(el('small', null, 'MULT'));
        sc.appendChild(b1); sc.appendChild(el('span', 'ccx', 'X'.replace('X', '×'))); sc.appendChild(b2); c.appendChild(sc);
        c.appendChild(el('div', 'cctot', 'Round score ' + score + ' / ' + target));
        var bar = el('div', 'ccbar'); var f = el('i'); f.style.width = Math.min(100, Math.round(score / target * 100)) + '%'; bar.appendChild(f); c.appendChild(bar);
        var m = el('div', 'ccmsg' + (msg ? ' ccpop' : ''), msg || ''); c.appendChild(m);
      }
      function view(msg, lastGain, bad) {
        if (!live(run)) return;
        head(msg, lastGain, bad);
        var row = el('div', 'cchand');
        hand.forEach(function (it, idx) {
          var v = chips(it), rc = rarity(cardVal(it)), su = SUIT[it.lang] || ['★', '#aaa'];
          var b = el('button', 'card'); b.type = 'button'; b.style.setProperty('--rc', rc[1]); b.title = LANG[it.lang].name + ' · ' + rc[0] + ' · ' + v + ' chips';
          var cv = el('span', 'cv', String(v)); cv.style.color = rc[1] === '#8a93a0' ? '#555' : rc[1]; b.appendChild(cv);
          b.appendChild(el('span', 'cw', fl[idx] ? (isLetter(it) ? '"' + it.r + '"' : it.e) : face(it)));
          var cs = el('span', 'cs', su[0]); cs.style.color = su[1]; b.appendChild(cs);
          b.appendChild(el('span', 'cr', rc[0]));
          b.addEventListener('click', function () { ask(idx); });
          row.appendChild(b);
        });
        c.appendChild(row);
        c.appendChild(el('p', 'lgnote', 'Pick a card. The number in the corner is its chips: the less you know a card, the more it is worth. ' + (boss ? 'Boss: everything is flipped.' : '')));
      }
      function ask(idx) {
        var it = hand[idx], letter = isLetter(it), flip = fl[idx], rc = rarity(cardVal(it));
        var ans = flip ? face(it) : (letter ? it.r : it.e);
        c.textContent = '';
        var q = el('div', 'ccq'); q.style.setProperty('--rc', rc[1]);
        q.appendChild(el('div', 'tag', LANG[it.lang].name + ' · ' + chips(it) + ' chips · ' + rc[0]));
        if (flip) { q.appendChild(el('div', 'big', letter ? 'Which letter says "' + it.r + '"?' : it.e)); q.appendChild(el('div', 'tag', letter ? '' : 'Pick the ' + LANG[it.lang].name + ' for this')); }
        else { q.appendChild(el('div', 'big', face(it))); q.appendChild(el('div', 'tag', letter ? 'What sound is this?' : 'What does it mean?')); speak(sayOf(it), it.lang); q.appendChild(btn('🔊', function () { speak(sayOf(it), it.lang); })); }
        c.appendChild(q);
        choices(c, wrong3(it, flip, letter), ans, function (ok) {
          grade(it, ok);
          var gain = null, msg, bad = false;
          if (ok) {
            var m = 1 + step() * streak, ch = chips(it), g = ch * m;
            if (J.poly && last && last !== it.lang) g *= 1.5;
            if (J.under && cardVal(it) >= 16) g *= 1.5;
            g = Math.round(g); score += g; streak++; gain = { chips: ch };
            msg = '+' + g + '   ' + it.t + ' = ' + (letter ? it.r : it.e);
          } else {
            bad = true;
            if (shield) { shield = false; msg = 'Wrong. Safety net holds. It was "' + ans + '"'; } else { streak = 0; msg = 'Wrong. It was "' + ans + '"'; }
          }
          if (flip) speak(sayOf(it), it.lang);
          last = it.lang; plays--; hand[idx] = draw(hand); fl[idx] = boss || Math.random() < 0.4;
          var r = el('div', 'lgbtns');
          r.appendChild(btn('Continue', function () {
            if (score >= target) win(score, target); else if (plays <= 0) lose(score, target); else view(msg, gain, bad);
          }, 'go'));
          c.appendChild(el('p', 'ccmsg ccpop', msg));
          if (!letter && crib(it.t, it.lang)) c.appendChild(el('p', 'lgcrib', crib(it.t, it.lang)));
          c.appendChild(r);
        });
      }
      view('Round ' + (round + 1) + '. Go.');
    }
    function win(score, target) {
      round++; bump('cards', 1); addXp(15 + round * 5); setBest('cardRounds', round);
      c.textContent = '';
      c.appendChild(track());
      c.appendChild(el('div', 'lgeng', target ? 'Blind cleared: ' + score + ' vs ' + target : 'Boss beaten with ' + score + ' damage'));
      burst(24);
      c.appendChild(el('p', 'lgnote', 'Pick a joker. It stays for the rest of the run.'));
      var opts = shuffle(JOKERS.filter(function (j) { return !J[j.id]; })).slice(0, 3);
      if (!opts.length) { play(); return; }
      var g = el('div', 'ccpick');
      opts.forEach(function (j) { var b = el('button'); b.type = 'button'; b.appendChild(el('span', 'ji', j.ic)); var t = el('span'); t.appendChild(el('b', null, j.name)); t.appendChild(el('br')); t.appendChild(document.createTextNode(j.d)); b.appendChild(t); b.addEventListener('click', function () { J[j.id] = 1; mine.push(j); play(); }); g.appendChild(b); });
      c.appendChild(g);
    }
    function lose(score, target, title) {
      c.classList.remove('cc');
      endCard(c, title || 'Out of plays: ' + score + ' of ' + target + '.', 'You cleared ' + round + ' blind' + (round === 1 ? '' : 's') + (G.best.cardRounds ? '. Best run: ' + G.best.cardRounds : '') + '. Every answer still counted as revision.', function () { openGame(GAMES.filter(function (g) { return g.id === 'cards'; })[0]); });
    }
    intro();
  }

  /* 3. Fill the gap */
  var FORMS = [["j'ai", "tu as", "il a", "on a"], ["ai", "as", "a", "avons"], ["as", "ai", "a", "avez"], ["suis", "es", "est", "sommes"], ["es", "suis", "est", "êtes"], ["est", "suis", "es", "sont"], ["vais", "vas", "va", "allons"], ["va", "vais", "vont", "allons"], ["peux", "peut", "pouvons", "peuvent"], ["veux", "veut", "voulons", "veulent"], ["fais", "fait", "faisons", "font"], ["mon", "ma", "mes"], ["ma", "mon", "mes"], ["mes", "mon", "ma"], ["ton", "ta", "tes"], ["ta", "ton", "tes"], ["tes", "ton", "ta"], ["un", "une", "des"], ["une", "un", "des"], ["des", "un", "une"], ["le", "la", "les"], ["la", "le", "les"], ["les", "le", "la"], ["je", "tu", "nous", "ils"], ["tu", "je", "nous", "ils"], ["il", "je", "tu", "nous"], ["elle", "je", "tu", "nous"], ["c'est", "j'ai", "je suis", "ces"]];
  function formsOf(word) {
    var w = String(word).toLowerCase().replace(/’/g, "'"), row = FORMS.filter(function (r) { return r[0] === w; })[0];
    if (!row) return [];
    var cap = word.charAt(0) !== word.charAt(0).toLowerCase();
    return row.slice(1).map(function (v) { return cap ? v.charAt(0).toUpperCase() + v.slice(1) : v; });
  }
  function gapItems() { return all().filter(function (it) { return !isLetter(it) && it.ex && it.ex.w && it.ex.w.length >= 2 && it.ex.e; }); }
  function strip(w) { return String(w).replace(/^[¿¡«"(]+/, '').replace(/[\s,.!?;:»")]+$/, ''); }
  function gameGap(c) {
    var run = gRun, src = shuffle(gapItems()).slice(0, 8), i = 0, right = 0;
    function round() {
      if (!live(run)) return;
      if (i >= src.length) { bump('gap', right); addXp(right * 5); endCard(c, right + ' of ' + src.length + ' right.', 'The words come from sentences you\'ve learned, so this gets richer as you go.', function () { openGame(GAMES.filter(function (g) { return g.id === 'gap'; })[0]); }); return; }
      var it = src[i], w = it.ex.w, tw = norm(it.t).split(' ');
      var idx = w.map(function (x, j) { return j; }).filter(function (j) { var s = strip(w[j]); return s.length >= 2 && tw.indexOf(norm(s)) >= 0; });
      if (!idx.length) idx = w.map(function (x, j) { return j; }).filter(function (j) { return strip(w[j]).length >= 2; });
      var k = pick(idx.length ? idx : [0]), answer = strip(w[k]);
      var poolWords = [];
      all().concat(L.pool || []).forEach(function (x) { if (x.lang !== it.lang) return; if (x.ex && x.ex.w) x.ex.w.forEach(function (y) { poolWords.push(strip(y)); }); else if (!isLetter(x) && String(x.t).indexOf(' ') < 0) poolWords.push(strip(x.t)); });
      poolWords = poolWords.filter(function (y) { return y.length >= 2 && norm(y) !== norm(answer); });
      c.textContent = '';
      c.appendChild(el('span', 'lgstep', 'Sentence ' + (i + 1) + ' of ' + src.length));
      c.appendChild(el('span', 'lgchip ' + it.lang, LANG[it.lang].name + ' · Fill the gap'));
      var s = el('div', 'lggap');
      w.forEach(function (x, j) {
        if (j) s.appendChild(document.createTextNode(' '));
        if (j === k) { var tail = String(x).slice(strip(x).length + String(x).indexOf(strip(x))); s.appendChild(el('span', 'lgblank', '____')); if (tail) s.appendChild(document.createTextNode(tail)); }
        else s.appendChild(document.createTextNode(x));
      });
      c.appendChild(s);
      c.appendChild(el('p', 'lgnote', it.ex.e));
      var fb = el('p', 'lgfb');
      var kin = it.lang === 'fr' ? shuffle(formsOf(answer)).slice(0, 3) : [];
      choices(c, kin.concat(others(poolWords.filter(function (y) { return kin.map(norm).indexOf(norm(y)) < 0; }), answer, 3 - kin.length)).concat([answer]), answer, function (ok) {
        if (ok) right++;
        fb.textContent = (ok ? 'Right. ' : 'It\'s "' + answer + '". ') + it.ex.t + (it.ex.r ? ' (' + it.ex.r + ')' : '');
        speak(it.ex.t, it.lang);
        var r = el('div', 'lgbtns'); r.appendChild(btn('Next', function () { i++; round(); }, 'go')); c.appendChild(r);
      });
      c.appendChild(fb);
    }
    round();
  }

  /* 4. Hands-free */
  var wake = null;
  function grabWake() { try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { wake = w; }).catch(function () {}); } catch (e) {} }
  function releaseWake() { try { if (wake) wake.release(); } catch (e) {} wake = null; }
  function gameHands(c) {
    var run = gRun;
    var ls = ['fr', 'ru', 'zh'].filter(function (l) { return known(l).length >= 2; });
    c.appendChild(el('div', 'lgeng', 'Hands-free practice'));
    c.appendChild(el('p', 'lgnote', 'It says the English, gives you a few seconds to say it out loud, then says the answer twice, the second time slowly. About 10 phrases, 4 or 5 minutes. Keep the screen on and the page open. It sounds best in Chrome, with your phone\'s own voices.'));
    var r = el('div', 'lgbtns');
    if (ls.length > 1) r.appendChild(btn('Mix them', function () { go(ls); }, 'go'));
    ls.forEach(function (l, j) { r.appendChild(btn(LANG[l].name, function () { go([l]); }, ls.length === 1 && !j ? 'go' : '')); });
    c.appendChild(r);
    function go(langs) {
      var list = shuffle(all().filter(function (it) { return langs.indexOf(it.lang) >= 0 && !isLetter(it) && it.e; }))
        .sort(function (a, b) { return (a.box || 0) - (b.box || 0); }).slice(0, 10);
      list = shuffle(list);
      grabWake();
      c.textContent = '';
      var st = el('span', 'lgstep', ''), big = el('div', 'lgeng', ''), tgt = el('div', 'lgbig small', ''), rom = el('div', 'lgrom', ''), cue = el('p', 'lgnote', '');
      [st, big, tgt, rom, cue].forEach(function (x) { c.appendChild(x); });
      var ctr = el('div', 'lgbtns'), pb = btn('Pause', function () { run.paused = !run.paused; pb.textContent = run.paused ? 'Resume' : 'Pause'; if (run.paused) hush(); }, 'go');
      ctr.appendChild(pb); ctr.appendChild(btn('Skip', function () { run.skip = true; hush(); })); ctr.appendChild(btn('Stop', closeGame)); c.appendChild(ctr);
      function wait(ms) {
        return new Promise(function (res) { var spent = 0, last = Date.now(); (function tick() { var n = Date.now(); if (!run.paused) spent += n - last; last = n; if (!live(run) || run.skip || spent >= ms) return res(); setTimeout(tick, 100); })(); });
      }
      function held() { return new Promise(function (res) { (function tick() { if (!live(run) || !run.paused) return res(); setTimeout(tick, 200); })(); }); }
      var n = 0;
      (async function () {
        await speakP('Here we go.', 'en'); await wait(600);
        for (var j = 0; j < list.length; j++) {
          if (!live(run)) return;
          var it = list[j]; run.skip = false;
          st.textContent = 'Phrase ' + (j + 1) + ' of ' + list.length + ' · ' + LANG[it.lang].name;
          big.textContent = it.e; tgt.textContent = ''; rom.textContent = ''; cue.textContent = '';
          await held(); await speakP(it.e, 'en'); await held();
          if (!run.skip) { cue.textContent = 'Your turn. Say it in ' + LANG[it.lang].name + '.'; await wait(4500 + String(it.t).length * 60); }
          if (!live(run)) return;
          tgt.textContent = it.t; rom.textContent = it.r || ''; cue.textContent = '';
          if (!run.skip) { await held(); await speakP(sayOf(it), it.lang); await wait(1300); }
          if (!run.skip) { await held(); await speakP(sayOf(it), it.lang, { slow: true }); await wait(1800); }
          n++;
        }
        if (!live(run)) return;
        releaseWake(); bump('hands'); addXp(n * 3);
        await speakP('That\'s the lot. Well done.', 'en');
        if (live(run)) endCard(c, 'Done: ' + n + ' phrases.', 'Hands-free counts towards your weekly points too.', function () { openGame(GAMES[3]); });
      })();
    }
  }

  /* 5. Mini story */
  var SCENES = {
    fr: ['Sunday lunch with a French family', 'breakfast at grandma\'s', 'a phone call with a cousin about Christmas plans', 'buying bread and croissants at the bakery', 'a walk in the park on a cold day', 'watching football on TV together', 'getting ready for a family dinner', 'a rainy afternoon at home'],
    ru: ['meeting someone new', 'in a café', 'at the metro station', 'a phone call with a friend'],
    zh: ['ordering tea in a café', 'meeting someone new', 'buying fruit at a market']
  };
  var RGUIDE = { fr: 'an easy English-sounding guide with the stressed syllable in capitals, like bon-ZHOOR', ru: 'a simple transliteration with the stressed syllable in capitals, like spa-SEE-ba', zh: 'pinyin with tone marks' };
  function gameStory(c) {
    var run = gRun, ls = langsWith(5);
    c.appendChild(el('div', 'lgeng', 'Pick a language for today\'s story'));
    c.appendChild(el('p', 'lgnote', 'Claude writes a short scene using the words you know, with a handful of new ones. Each language gets one new story a day.'));
    var r = el('div', 'lgbtns'); ls.forEach(function (l, j) { r.appendChild(btn(LANG[l].name, function () { load(l); }, j ? '' : 'go')); }); c.appendChild(r);
    function load(lang) {
      c.textContent = ''; c.appendChild(el('p', 'lgnote', 'Getting today\'s story…'));
      var ref = db ? db.doc('langgames/story-' + lang) : null;
      (ref ? ref.get().then(read).catch(function () { return null; }) : Promise.resolve(null)).then(function (s) {
        if (!live(run)) return;
        if (s && s.date === today && s.story) show(lang, s.story); else writeStory(lang, ref);
      });
    }
    function writeStory(lang, ref) {
      c.textContent = '';
      var msg = el('p', 'lgnote', 'Writing your story… this can take up to a minute.'); c.appendChild(msg);
      c.appendChild(btn('Stop', closeGame));
      var dayN = Math.floor(Date.now() / 864e5), scene = SCENES[lang][dayN % SCENES[lang].length];
      var name = LANG[lang].name;
      var prompt = 'Write a very short graded-reader dialogue for Alex, an English-speaking beginner learning ' + name + '.\n'
        + 'Setting: ' + scene + '.\nWords and phrases he already knows: ' + (knownList(lang, 70) || 'very few') + '.\n'
        + 'Rules: 6 to 8 lines between two characters with ' + name + ' first names. Use mostly the known words plus at most 5 new, very common words. Each line under 12 words, present tense, natural and correct ' + name + '.'
        + (lang === 'fr' ? ' Family members use tu.' : '') + ' Every word must be spelled correctly with all accents' + (lang === 'ru' ? ' and in Cyrillic' : lang === 'zh' ? ' in simplified characters' : '') + '.\n'
        + 'Then 3 multiple-choice comprehension questions in English, 4 options each, one correct.\n'
        + 'Reply with only JSON: {"title": "short English title", "lines": [{"who": "name", "t": "line in ' + name + '", "r": "pronunciation as ' + RGUIDE[lang] + '", "e": "English translation"}], "new": [{"t": "new word", "r": "pronunciation", "e": "meaning"}], "questions": [{"q": "question", "o": ["a", "b", "c", "d"], "a": 0}]}';
      gCtl = new AbortController();
      sample.json(prompt, { signal: gCtl.signal, cache: false }).then(function (st) {
        gCtl = null;
        if (!live(run)) return;
        if (!st || !Array.isArray(st.lines) || !st.lines.length) throw { code: 'invalid_json' };
        if (ref) ref.set({ date: today, story: st }).catch(function () {});
        show(lang, st);
      }).catch(function (e) {
        gCtl = null; if (!live(run) || (e && e.code === 'cancelled')) return;
        c.textContent = ''; c.appendChild(el('p', 'lgnote', smsg(e)));
        var rr = el('div', 'lgbtns'); rr.appendChild(btn('Try again', function () { writeStory(lang, ref); }, 'go')); rr.appendChild(btn('Back to games', closeGame)); c.appendChild(rr);
      });
    }
    function show(lang, st) {
      c.textContent = '';
      c.appendChild(el('span', 'lgchip ' + lang, LANG[lang].name + ' · Story'));
      c.appendChild(el('div', 'lgeng', String(st.title || 'Today\'s story')));
      c.appendChild(el('p', 'lgnote', 'Tap a line to see the English. Play reads the whole scene.'));
      var who = []; st.lines.forEach(function (ln) { if (who.indexOf(String(ln.who)) < 0) who.push(String(ln.who)); });
      var VO = ['airy', 'rounded', 'glassy'], PI = [1.15, 0.85, 1];
      var rows = [];
      function voiceOf(ln) { var k = who.indexOf(String(ln.who)); return { voice: VO[k % 3], pitch: PI[k % 3] }; }
      st.lines.forEach(function (ln) {
        var row = el('div', 'lgline'), l = el('div');
        l.appendChild(el('span', 'lgwho', String(ln.who || '')));
        l.appendChild(el('div', 't', String(ln.t || '')));
        if (ln.r) l.appendChild(el('div', 's', String(ln.r)));
        var en = el('div', 'lgen', String(ln.e || '')); en.hidden = true; l.appendChild(en);
        l.addEventListener('click', function () { en.hidden = !en.hidden; });
        var p = el('button', 'lgplay', '▶'); p.type = 'button'; p.setAttribute('aria-label', 'Hear this line');
        p.addEventListener('click', function () { speakP(String(ln.t), lang, voiceOf(ln)); });
        row.appendChild(l); row.appendChild(p); c.appendChild(row); rows.push(row);
      });
      var ctr = el('div', 'lgbtns'), playing = false;
      var pa = btn('Play the scene', async function () {
        if (playing) { playing = false; hush(); pa.textContent = 'Play the scene'; return; }
        playing = true; pa.textContent = 'Stop';
        for (var j = 0; j < st.lines.length && playing && live(run); j++) {
          rows.forEach(function (x, m) { x.classList.toggle('on', m === j); });
          await speakP(String(st.lines[j].t), lang, voiceOf(st.lines[j]));
          await new Promise(function (r2) { setTimeout(r2, 350); });
        }
        rows.forEach(function (x) { x.classList.remove('on'); }); playing = false; pa.textContent = 'Play the scene';
      }, 'go');
      ctr.appendChild(pa); ctr.appendChild(btn('Show all English', function () { c.querySelectorAll('.lgen').forEach(function (x) { x.hidden = false; }); }));
      c.appendChild(ctr);
      var nw = Array.isArray(st.new) ? st.new.filter(function (x) { return x && x.t && x.e; }).slice(0, 5) : [];
      if (nw.length) {
        c.appendChild(el('h3', null, 'New words'));
        nw.forEach(function (x) { var row = el('div', 'lgrow'), l = el('div'); l.appendChild(el('div', 't', String(x.t))); l.appendChild(el('div', 's', (x.r ? x.r + ': ' : '') + x.e)); var p = el('button', 'lgplay', '▶'); p.type = 'button'; p.addEventListener('click', function () { speak(String(x.t), lang); }); row.appendChild(l); row.appendChild(p); c.appendChild(row); });
        var added = false, ab = btn('Add these to my words', function () {
          if (added) return; added = true;
          nw.forEach(function (x, j) { var id = 's-' + today.replace(/-/g, '') + '-' + lang + '-' + j; if (!items[id]) learn({ id: id, lang: lang, kind: 'word', t: String(x.t), r: String(x.r || ''), e: String(x.e), say: String(x.t), note: 'From the story "' + String(st.title || '') + '".', ex: null }, false); });
          ab.textContent = 'Added. They\'ll come back in reviews.'; ab.disabled = true; renderWords(); renderStats();
        });
        c.appendChild(ab);
      }
      var qs = Array.isArray(st.questions) ? st.questions.filter(function (q) { return q && q.q && Array.isArray(q.o) && q.o[q.a] != null; }) : [];
      var qb = btn('Questions', function () {
        qb.remove(); var right = 0, done = 0;
        qs.forEach(function (q) {
          c.appendChild(el('p', 'lgeng', String(q.q)));
          var ans = String(q.o[q.a]);
          choices(c, q.o.map(String), ans, function (ok) {
            done++; if (ok) right++;
            if (done === qs.length) { bump('story'); addXp(10 + right * 5); var e2 = endWrap(); c.appendChild(e2); }
          });
        });
        function endWrap() { var d = el('div'); d.appendChild(el('p', 'lgfb', right + ' of ' + qs.length + ' right. Nice reading.')); var rr = el('div', 'lgbtns'); rr.appendChild(btn('Back to games', closeGame, 'go')); d.appendChild(rr); return d; }
        if (!qs.length) { bump('story'); addXp(10); }
      }, 'go');
      c.appendChild(qb);
    }
  }

  /* 6. Talk to a character */
  var CHATS = [
    { lang: 'fr', who: 'Mamie', title: 'Breakfast at grandma\'s', blurb: 'A French grandma asks how you slept and what you\'d like to eat.', setup: 'You are Mamie, a warm, chatty French grandmother. Alex has stayed the night and you are having breakfast together in your kitchen. Use tu. Ask how he slept, what he would like to eat and drink, and what he is doing today.' },
    { lang: 'fr', who: 'Marc', title: 'Sunday lunch', blurb: 'An uncle at the family table: food, football and plans.', setup: 'You are Marc, a jolly French uncle at a big Sunday family lunch. Use tu. Offer food, ask if he likes it, chat about football and his plans for Christmas.' },
    { lang: 'fr', who: 'Le serveur', title: 'A café in Paris', blurb: 'Order a drink and something to eat. Polite vous.', setup: 'You are a friendly waiter in a Paris café. Use vous. Greet him, take his order for a drink and something to eat, and later bring the bill.' },
    { lang: 'ru', who: 'Маша', title: 'Say hello to Masha', blurb: 'A very simple first chat in Russian.', setup: 'You are Masha (Маша), a friendly young woman from Moscow, meeting Alex, a complete beginner. Use only very simple words like привет, как дела, хорошо, спасибо, да, нет, меня зовут, очень приятно, а ты. One short sentence per reply.' },
    { lang: 'zh', who: '服务员', title: 'Order tea in Beijing (taster)', blurb: 'A first go at Mandarin before the lessons start.', setup: 'You are a friendly waiter (服务员) in a Beijing tea house. Alex is a complete beginner. Use only very simple words like 你好, 谢谢, 茶, 水, 要, 不要, 多少钱, 一, 两. One short sentence per reply.' }
  ];
  function gameChat(c) {
    c.appendChild(el('div', 'lgeng', 'Who do you want to talk to?'));
    c.appendChild(el('p', 'lgnote', 'Type or tap Speak to answer. Tap a reply to see the English. Each message uses a little of your Claude usage.'));
    CHATS.forEach(function (s) {
      var t = el('div', 'lgtile'); t.appendChild(el('b', null, s.title)); t.appendChild(el('p', null, s.blurb));
      t.appendChild(el('span', 'lgchip ' + s.lang, LANG[s.lang].name)); t.appendChild(btn('Start', function () { chat(c, s); }, 'go'));
      c.appendChild(t);
    });
  }
  function chat(c, s) {
    var run = gRun, name = LANG[s.lang].name, turns = [], sent = 0, busy = false;
    var RULES = 'You are role-playing to help Alex, an English-speaking beginner, practise ' + name + '.\nScenario: ' + s.setup + '\n'
      + 'Words he knows: ' + (knownList(s.lang, 60) || 'almost none yet') + '.\n'
      + 'Rules: reply ONLY in ' + name + ', 1 or 2 short sentences, mostly words he knows, simple present tense, correct spelling' + (s.lang === 'fr' ? ' and accents' : '') + '. End each reply with an easy question or prompt so he knows what to say next. Stay in character and keep it kind and fun.\n'
      + 'If his last message has a mistake or is in English, still reply naturally, and in "fix" give the corrected ' + name + ' of what he meant plus a few words of English explanation; otherwise "fix" is "".\n'
      + 'Reply with only JSON: {"reply": "your line in ' + name + '", "r": "pronunciation as ' + RGUIDE[s.lang] + '", "en": "English translation of your line", "fix": "", "hint": "a short example answer he could give, in ' + name + '"}';
    c.textContent = '';
    c.appendChild(el('span', 'lgchip ' + s.lang, name + ' · ' + s.title));
    var log = el('div', 'lgchat'); c.appendChild(log);
    var status = el('p', 'lgnote', ''); c.appendChild(status);
    var hintEl = el('p', 'lghint', ''); hintEl.hidden = true; c.appendChild(hintEl);
    var row = el('div', 'lgsay'), inp = el('input'); inp.type = 'text'; inp.placeholder = 'Type in ' + name + ' (or English if stuck)'; inp.setAttribute('aria-label', 'Your reply');
    var send = btn('Send', function () { say(inp.value); }, 'go');
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') say(inp.value); });
    row.appendChild(inp); row.appendChild(send); c.appendChild(row);
    var tools = el('div', 'lgbtns');
    if (dict) { var mic = btn('Speak', function () { listenFree(mic, s.lang, status, function (txt) { inp.value = txt; say(txt); }); }); tools.appendChild(mic); }
    tools.appendChild(btn('Hint', function () { hintEl.hidden = false; }));
    tools.appendChild(btn('I\'m stuck', function () { say('(I don\'t know what to say. Please say that again more simply and give me two easy options.)', true); }));
    tools.appendChild(btn('Finish', finishChat));
    c.appendChild(tools);
    var last = null;
    function bubble(side, a, b2, b3) {
      var d = el('div', 'lgmsg ' + side);
      d.appendChild(el('div', 't', a));
      if (b2) d.appendChild(el('div', 's', b2));
      if (b3) { var en = el('div', 'lgen', b3); en.hidden = true; d.appendChild(en); d.addEventListener('click', function () { en.hidden = !en.hidden; }); }
      log.appendChild(d); d.scrollIntoView({ block: 'nearest' }); return d;
    }
    function ask() {
      busy = true; status.textContent = s.who + ' is thinking…'; send.disabled = true;
      var input = [{ role: 'user', content: RULES + '\n\nStart the conversation now with a greeting and a first easy question.' }].concat(turns.slice(-16));
      gCtl = new AbortController();
      return sample.json(input, { signal: gCtl.signal, cache: false, modelTier: 'quick' }).then(function (o) {
        gCtl = null; busy = false; send.disabled = false; status.textContent = '';
        if (!live(run)) return;
        if (!o || !o.reply) throw { code: 'invalid_json' };
        if (o.fix && last) last.appendChild(el('div', 'lgfix', 'Better: ' + String(o.fix)));
        var b = bubble('them', String(o.reply), o.r ? String(o.r) : '', o.en ? String(o.en) : '');
        var p = el('button', 'lgplay', '▶'); p.type = 'button'; p.setAttribute('aria-label', 'Hear it again'); p.addEventListener('click', function (e) { e.stopPropagation(); speak(String(o.reply), s.lang); }); b.appendChild(p);
        turns.push({ role: 'assistant', content: JSON.stringify(o) });
        hintEl.textContent = o.hint ? 'You could say: ' + String(o.hint) : ''; hintEl.hidden = true;
        speak(String(o.reply), s.lang);
        inp.focus();
      }).catch(function (e) {
        gCtl = null; busy = false; send.disabled = false;
        if (e && e.code === 'cancelled') return;
        status.textContent = smsg(e);
      });
    }
    function say(text, quiet) {
      text = String(text || '').trim(); if (!text || busy || !live(run)) return;
      inp.value = '';
      if (!quiet) { last = bubble('me', text); sent++; addXp(5); } else last = null;
      turns.push({ role: 'user', content: text });
      ask();
    }
    function finishChat() {
      if (busy) return;
      if (!sent) { closeGame(); return; }
      busy = true; status.textContent = 'Getting your feedback…';
      var input = [{ role: 'user', content: RULES }].concat(turns.slice(-16)).concat([{ role: 'user', content: 'The chat is over. Step out of character and, in English, give Alex short, encouraging feedback on his ' + name + '. Reply with only JSON: {"good": "one sentence on what went well", "tips": ["up to 3 short tips"], "words": [{"t": "useful word or phrase from the chat", "r": "pronunciation", "e": "meaning"}]} with up to 4 words.' }]);
      gCtl = new AbortController();
      sample.json(input, { signal: gCtl.signal, cache: false, modelTier: 'quick' }).then(function (f) {
        gCtl = null; busy = false;
        if (!live(run)) return;
        bump('chat'); addXp(20);
        c.textContent = '';
        c.appendChild(el('div', 'lgeng', 'Nice chat with ' + s.who + '.'));
        if (f && f.good) c.appendChild(el('p', 'lgnote', String(f.good)));
        (Array.isArray(f && f.tips) ? f.tips : []).slice(0, 3).forEach(function (t) { c.appendChild(el('p', 'lgrule', '• ' + String(t))); });
        var ws = (Array.isArray(f && f.words) ? f.words : []).filter(function (x) { return x && x.t && x.e; }).slice(0, 4);
        if (ws.length) {
          c.appendChild(el('h3', null, 'Worth learning'));
          ws.forEach(function (x) { var r2 = el('div', 'lgrow'), l = el('div'); l.appendChild(el('div', 't', String(x.t))); l.appendChild(el('div', 's', (x.r ? x.r + ': ' : '') + x.e)); var p = el('button', 'lgplay', '▶'); p.type = 'button'; p.addEventListener('click', function () { speak(String(x.t), s.lang); }); r2.appendChild(l); r2.appendChild(p); c.appendChild(r2); });
          var ab = btn('Add these to my words', function () {
            ws.forEach(function (x, j) { var id = 'c-' + today.replace(/-/g, '') + '-' + s.lang + '-' + Date.now().toString(36) + j; learn({ id: id, lang: s.lang, kind: 'word', t: String(x.t), r: String(x.r || ''), e: String(x.e), say: String(x.t), note: 'From your chat with ' + s.who + '.', ex: null }, false); });
            ab.textContent = 'Added.'; ab.disabled = true; renderWords(); renderStats();
          }, 'go');
          c.appendChild(ab);
        }
        var rr = el('div', 'lgbtns'); rr.appendChild(btn('Another chat', function () { openGame(GAMES[5]); })); rr.appendChild(btn('Back to games', closeGame)); c.appendChild(rr);
      }).catch(function (e) { gCtl = null; busy = false; if (e && e.code === 'cancelled') return; status.textContent = smsg(e); bump('chat'); });
    }
    ask();
  }

  render();
  if (!window.claude || typeof window.claude.use !== 'function') { loaded = true; render(); return; }
  window.claude.use('sample').then(function (s) { sample = s; if (!gRun) renderGames(); }).catch(function () {});
  window.claude.use('tts').then(function (t) { tts = t; envLine(); }).catch(function () {});
  window.claude.use('dictation').then(function (d) { if (d) { setupDict(d); if (!queue.length) renderStage(); } envLine(); }).catch(function () {});
  var timer = setTimeout(function () { if (!loaded) { loaded = true; render(); } }, 10000);
  window.claude.use('db').then(function (d) {
    db = d;
    if (!db) { clearTimeout(timer); loaded = true; render(); return; }
    return Promise.all([
      db.collection('langitems').get().then(function (snap) { snap.docs.forEach(function (doc) { var v = doc.data(); if (v) items[doc.id] = Object.assign({}, v, { id: doc.id }); }); }).catch(function () {}),
      db.doc('langstats/me').get().then(function (r) { stats = read(r) || {}; }).catch(function () {}),
      db.collection('langrules').get().then(function (snap) { snap.docs.forEach(function (doc) { var v = doc.data(); if (v) rules[doc.id] = Object.assign({}, v, { id: doc.id }); }); }).catch(function () {}),
      db.doc('langgames/me').get().then(function (r) { mergeG(read(r)); gLoaded = true; checkBadges(true); if (G.xp) saveG(); }).catch(function () { gLoaded = true; })
    ]).then(function () { clearTimeout(timer); loaded = true; if (!queue.length) render(); else { renderTeaser(); renderStats(); renderWords(); renderRules(); envLine(); } });
  }).catch(function () { clearTimeout(timer); loaded = true; render(); });
})();
/* Shrink long single-word labels (e.g. SOUTHVILLE) so they fit the left column instead of running into the text */
(function () {
  function fit() {
    Array.prototype.forEach.call(document.querySelectorAll('summary .when'), function (w) {
      w.style.fontSize = ''; w.style.overflowWrap = 'normal';
      var size = 13;
      while (w.scrollWidth > w.clientWidth && size > 8.5) { size -= 0.5; w.style.fontSize = size + 'px'; }
      w.style.overflowWrap = '';
    });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  fit(); window.addEventListener('resize', fit); window.addEventListener('hashchange', function () { setTimeout(fit, 50); }); document.addEventListener('toggle', function () { fit(); }, true);
  new MutationObserver(function (m) { if (m.some(function (x) { return x.addedNodes.length; })) fit(); }).observe(document.body, { childList: true, subtree: true });
})();
