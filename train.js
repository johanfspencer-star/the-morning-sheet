/* Training Hub: skill trees, today's session, logging, progress.
   Data: db trainstate/me {mastered:{id:date}, focus:{tree:id}, goals:[ids], created}, train/s-<ts> {date, ts, name, tmpl, gym, items:[{id, sets:[n]}], note} */
(function () {
  if (!window.TR) return;
  var TR = window.TR, NODE = {}, TREE = {};
  TR.nodes.forEach(function (x) { NODE[x.id] = x; });
  TR.trees.forEach(function (x) { TREE[x.id] = x; });

  /* ---------- tiny helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dt(s) { return new Date(s + 'T12:00:00'); }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function today() { return iso(new Date()); }
  function addDays(s, n) { var d = dt(s); d.setDate(d.getDate() + n); return iso(d); }
  function diffDays(a, b) { return Math.round((dt(b) - dt(a)) / 86400000); }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function nice(s) { var d = dt(s); return DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; }
  function weekStart(s) { var d = dt(s), k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return iso(d); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }

  /* stick figures */
  function line(a, b, w, c, o) { return '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"' + (o ? ' opacity="' + o + '"' : '') + '/>'; }
  function poly(a, b, c, w, col, o) { return '<polyline points="' + a + ' ' + b + ' ' + c + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (o ? ' opacity="' + o + '"' : '') + '/>'; }
  function figure(key, col) {
    var P = TR.poses[key]; if (!P) return '';
    var ink = '#111', s = '<svg viewBox="0 0 120 80" aria-hidden="true" class="tr-fig">';
    (P.props || ['g']).forEach(function (pr) {
      if (pr === 'g') s += line([2, 73], [118, 73], 1.5, '#8a8a8a');
      else if (pr[0] === 'wall') s += '<rect x="' + pr[1] + '" y="0" width="6" height="73" fill="#bdbdb6"/>';
      else if (pr[0] === 'bench') s += '<rect x="' + pr[1] + '" y="' + pr[2] + '" width="' + (pr[3] - pr[1]) + '" height="4" fill="#8a8a8a"/>' + line([pr[1] + 3, pr[2] + 4], [pr[1] + 3, 73], 2, '#8a8a8a') + line([pr[3] - 3, pr[2] + 4], [pr[3] - 3, 73], 2, '#8a8a8a');
      else if (pr[0] === 'bar') s += line([pr[2], pr[1]], [pr[3], pr[1]], 3, '#8a8a8a') + line([pr[2], pr[1]], [pr[2], pr[1] - 6], 2, '#8a8a8a') + line([pr[3], pr[1]], [pr[3], pr[1] - 6], 2, '#8a8a8a');
      else if (pr[0] === 'post') s += line([pr[1], pr[2]], [pr[1], 73], 3, '#8a8a8a');
      else if (pr[0] === 'ptt') { var x = pr[1]; s += '<path d="M' + (x - 8) + ',73 L' + (x - 8) + ',' + P.w[1] + ' L' + (x + 8) + ',' + P.w[1] + ' L' + (x + 8) + ',73" fill="none" stroke="#8a8a8a" stroke-width="2.5" stroke-linejoin="round"/>'; }
      else if (pr[0] === 'box') s += '<rect x="' + pr[1] + '" y="' + pr[2] + '" width="' + (pr[3] - pr[1]) + '" height="' + (73 - pr[2]) + '" fill="#d7d7d0" stroke="#8a8a8a"/>';
    });
    if (P.k2) s += poly(P.p, P.k2, P.f2, 3, ink, 0.4);
    s += poly(P.p, P.k, P.f, 3.4, ink) + line(P.n, P.p, 3.8, ink) + poly(P.n, P.e, P.w, 3.2, ink);
    s += '<circle cx="' + P.h[0] + '" cy="' + P.h[1] + '" r="5" fill="#fff" stroke="' + ink + '" stroke-width="2.4"/><circle cx="' + P.w[0] + '" cy="' + P.w[1] + '" r="2.6" fill="' + (col || '#c8102e') + '"/></svg>';
    return s;
  }
  function frames(node) {
    var box = el('div', 'tr-frames'), col = TREE[node.tree].col;
    node.poses.forEach(function (k, i) {
      var f = el('figure', 'tr-frame'); f.innerHTML = figure(k, col);
      f.appendChild(el('figcaption', null, node.poses.length > 1 ? (i === 0 ? 'Start' : 'Finish') : 'Hold'));
      box.appendChild(f);
    });
    return box;
  }

  /* ---------- state ---------- */
  var db = null, loaded = false, S = null, sessions = [], saving = false, analysisDoc = null;
  function defaults() { var m = {}; TR.start.forEach(function (id) { m[id] = 'start'; }); return { v: 1, mastered: m, focus: {}, goals: TR.goalsDefault.slice(), created: today() }; }
  function st() { if (!S) S = defaults(); return S; }
  function isDone(id) { return !!st().mastered[id]; }
  function isAvail(nd) { return !isDone(nd.id) && nd.pre.every(isDone); }
  function status(nd) { return isDone(nd.id) ? 'done' : isAvail(nd) ? 'avail' : 'locked'; }
  function treeNodes(t) { return TR.nodes.filter(function (x) { return x.tree === t; }); }
  function ancestors(id, out) { out = out || {}; (NODE[id].pre || []).forEach(function (p) { if (!out[p]) { out[p] = 1; ancestors(p, out); } }); return out; }
  function descendants(id) { var out = {}; (function go(i) { TR.nodes.forEach(function (x) { if (x.pre.indexOf(i) >= 0 && !out[x.id]) { out[x.id] = 1; go(x.id); } }); })(id); return out; }
  function saveState() { if (!db) return Promise.resolve(); saving = true; return db.doc('trainstate/me').set(st()).then(function () { saving = false; }, function () { saving = false; toast('Could not save that. Try again.'); }); }

  /* ---------- session history helpers ---------- */
  function sorted() { return sessions.slice().sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); }); }
  function setsFor(id) { var out = []; sorted().forEach(function (s) { (s.items || []).forEach(function (it) { if (it.id === id && it.sets && it.sets.length) out.push({ date: s.date, ts: s.ts, sets: it.sets }); }); }); return out; }
  function lastSets(id) { var a = setsFor(id); return a.length ? a[a.length - 1] : null; }
  function bestSet(id) { var b = 0, d = ''; setsFor(id).forEach(function (r) { r.sets.forEach(function (v) { if (v > b) { b = v; d = r.date; } }); }); return b ? { v: b, date: d } : null; }
  function qualifies(nd, sets) { if (!sets || sets.length < 3) return false; var top = sets.slice().sort(function (a, b) { return b - a; }).slice(0, 3); return top[2] >= nd.tgt; }
  function readyList() { var out = []; TR.nodes.forEach(function (nd) { if (!isAvail(nd)) return; var l = lastSets(nd.id); if (l && qualifies(nd, l.sets)) out.push(nd); }); return out; }
  function lastTrained(tree) { var best = null; sessions.forEach(function (s) { (s.items || []).forEach(function (it) { var nd = NODE[it.id]; if (nd && nd.tree === tree && it.sets && it.sets.length && (!best || s.date > best)) best = s.date; }); }); return best; }
  function daysSince(tree) { var l = lastTrained(tree); return l ? Math.max(0, diffDays(l, today())) : 10; }
  function sessionDates() { var o = {}; sessions.forEach(function (s) { o[s.date] = 1; }); return o; }

  /* the exercise we'd use for a tree today */
  function working(tree, gym) {
    var nds = treeNodes(tree), f = st().focus[tree], pick = null;
    if (f && NODE[f] && isAvail(NODE[f]) && (gym || !NODE[f].gym)) return NODE[f];
    /* no focus set: rotate through what you can do now, longest untouched first, so new moves keep turning up */
    var best = ''; nds.forEach(function (x) { if (isAvail(x) && (gym || !x.gym)) { var ld = lastDate(x.id); if (!pick || ld < best) { pick = x; best = ld; } } });
    return pick;
  }
  /* a four week wave: three building weeks that get harder, then an easy week. Hard sets near failure are what grow muscle. */
  var WAVE = [
    { name: 'Settle in', last: 'Last set: stop with about 2 reps spare', text: 'Leave about 3 reps in the tank on the first sets and 2 on the last. Get the form tidy.' },
    { name: 'Push a bit', last: 'Last set: stop with 1 rep spare', text: 'Same moves, leave about 2 reps spare early on and 1 on the last set. Try to beat last week.' },
    { name: 'Go hard', last: 'Last set: max out, as many good reps as you can', text: 'Last set of each move is all out, as many clean reps as you can. This is the week that moves you up.' },
    { name: 'Easy week', last: '', text: 'Two easy sets of each move, nothing to failure, and stop early if you feel flat. Muscles grow while you recover.', deload: true }
  ];
  function wave() {
    var first = sorted()[0], k = 0;
    if (first && first.date) k = Math.max(0, Math.floor(diffDays(weekStart(first.date), weekStart(today())) / 7)) % 4;
    var w = WAVE[k]; return { k: k, name: w.name, last: w.last, text: w.text, deload: !!w.deload };
  }
  function targetText(nd) { if (nd.tree === 'flex') return '3 × ' + nd.tgt + 's' + (nd.each ? ', each side' : ''); var dl = wave().deload; return '2 × ' + nd.tgt + (nd.kind === 'hold' ? 's' : '') + (dl ? ', easy' : ' + max') + (nd.each ? ', each side' : ''); }
  function unit(nd) { return nd.kind === 'hold' ? 's' : ''; }

  /* ---------- suggestion ---------- */
  function soreOn() { return lsGet('tr-sore') === today(); }
  function suggest(gym) {
    var list = TR.tmpl.filter(function (t) { return gym ? true : !t.gym; }).map(function (t) {
      var items = [], gaps = [];
      t.trees.forEach(function (tr) { var nd = working(tr, gym); if (nd) { items.push(nd); gaps.push([tr, daysSince(tr)]); } });
      var avg = gaps.length ? gaps.reduce(function (a, g) { return a + Math.min(g[1], 10); }, 0) / gaps.length : 0;
      var score = avg + (gym && t.gym ? 4 : 0) - (t.light ? 1.5 : 0);
      if (soreOn()) score += t.soft ? 16 : t.light ? 6 : -3;
      gaps.sort(function (a, b) { return b[1] - a[1]; });
      return { t: t, items: items, score: score, gaps: gaps };
    }).filter(function (x) { return x.items.length; });
    list.sort(function (a, b) { return b.score - a.score; });
    return list;
  }
  function why(s) {
    if (!s.gaps.length) return '';
    var top = s.gaps.slice(0, 2).map(function (g) { return TREE[g[0]].name.toLowerCase(); });
    var days = s.gaps[0][1];
    if (days >= 10) return 'You haven\'t logged ' + top.join(' or ') + ' work yet, so this is a good place to begin.';
    if (days === 0) return 'A bit of everything you trained recently, nothing left stale.';
    return 'Your ' + top.join(' and ') + ' work is the longest untouched: ' + days + ' day' + (days === 1 ? '' : 's') + ' ago.';
  }

  /* ---------- session length ---------- */
  var LENLAB = { '10': '10 min', '30': '25 to 30 min', '45': '45 min', '60': '1 hour' };
  var lenSel = lsGet('tr-len') || '30'; if (!LENLAB[lenSel]) lenSel = '30';
  var AREA = { push: 'upper', dip: 'upper', hs: 'upper', pull: 'pull', row: 'pull', legs: 'lower', ptt: 'upper', hinge: 'lower', kit: 'lower', core: 'core', power: 'lower', flow: 'upper', grip: 'pull' };
  function big(len) { return len === '45' || len === '60'; }
  function lastDate(id) { var l = lastSets(id); return l ? l.date : ''; }
  /* mobility moves for today: ones you are still working on first, then the longest untrained */
  function mobPicks(n, gym) {
    var out = treeNodes('mob').filter(function (x) { return (isAvail(x) || isDone(x.id)) && (gym || !x.gym); });
    out.sort(function (a, b) { var pa = isAvail(a) ? 0 : 1, pb = isAvail(b) ? 0 : 1; if (pa !== pb) return pa - pb; var da = lastDate(a.id), db2 = lastDate(b.id); return da < db2 ? -1 : da > db2 ? 1 : 0; });
    var f = st().focus.mob; if (f && NODE[f]) { var k = out.indexOf(NODE[f]); if (k > 0) { out.splice(k, 1); out.unshift(NODE[f]); } }
    return out.slice(0, n);
  }
  /* the bread and butter move for an area: a plain push-up, pull-up, row and so on, rotating same-level variants */
  function okNode(id, gym) { var x = NODE[id]; return x && (isAvail(x) || isDone(id)) && (gym || !x.gym); }
  function staple(tree, gym) {
    var L = TR.staples && TR.staples[tree]; if (!L) return null;
    var pool = L.main.filter(function (id) { return okNode(id, gym); });
    if (!pool.length) pool = L.fb.filter(function (id) { return okNode(id, gym); });
    if (!pool.length) return null;
    var pick = pool[0], best = lastDate(pick);
    pool.forEach(function (id) { var d2 = lastDate(id); if (d2 < best) { pick = id; best = d2; } });
    return NODE[pick];
  }
  /* a second move from the same area for the longer sessions: something you can do, longest since you last did it */
  function accessory(tree, gym, used) {
    var c = treeNodes(tree).filter(function (x) { return okNode(x.id, gym) && !used[x.id]; });
    c.sort(function (a, b) { var da = lastDate(a.id), db2 = lastDate(b.id); return da < db2 ? -1 : da > db2 ? 1 : 0; });
    return c[0] || null;
  }
  /* unlocked moves you have never logged */
  function newMoves(len, gym, done) {
    var out = [];
    TR.trees.forEach(function (tr) { if (tr.id === 'mob') return; var c = treeNodes(tr.id).filter(function (x) { return isAvail(x) && (gym || !x.gym) && !lastSets(x.id) && !done.ids[x.id]; }); if (c.length) out.push({ nd: c[0], gap: daysSince(tr.id) }); });
    out.sort(function (a, b) { return b.gap - a.gap; });
    var items = out.slice(0, len === '60' ? 6 : len === '45' ? 5 : 3).map(function (o) { return o.nd; });
    return items.concat(mobPicks(99, gym).filter(function (x) { return !done.ids[x.id]; }).slice(0, big(len) ? 2 : 1));
  }
  /* finish every session with a few stretches, longest since you did them first */
  function flexPicks(n, gym, skip) {
    var c = treeNodes('flex').filter(function (x) { return okNode(x.id, gym) && !(skip && skip[x.id]); });
    c.sort(function (a, b) { var da = lastDate(a.id), db2 = lastDate(b.id); return da < db2 ? -1 : da > db2 ? 1 : 0; });
    return c.slice(0, n);
  }
  /* fit a template to the time you have */
  function fit(s, len, gym) {
    if (len === '10') return { name: 'Mobility flow', items: mobPicks(3, gym), min: LENLAB['10'] };
    var t = s.t, hasMob = t.trees.indexOf('mob') >= 0, order = {}, used = {};
    s.gaps.forEach(function (g, i) { order[g[0]] = i; });
    var must = (t.must || []).filter(function (tr) { return t.trees.indexOf(tr) >= 0; });
    var musts = [], rest = [];
    s.items.forEach(function (x) { if (x.tree === 'mob') return; (must.indexOf(x.tree) >= 0 ? musts : rest).push(x); });
    rest.sort(function (a, b) { return order[a.tree] - order[b.tree]; });
    /* staples first: the plain version of each key move is always in, next to the skill step */
    var core = [];
    musts.forEach(function (x) {
      core.push(x); used[x.id] = 1;
      var sp = staple(x.tree, gym); if (sp && !used[sp.id]) { core.push(sp); used[sp.id] = 1; }
    });
    var cap = len === '30' ? (hasMob ? 2 : 3) : 99, main = core.slice();
    if (len === '30' && main.length > 3) main = main.slice(0, 3);
    rest.forEach(function (x) { if (main.length < cap) { main.push(x); used[x.id] = 1; } });
    if (len === '60') {
      /* an hour: add a second move in the stalest areas, so there is more work, not just more rest */
      var extra = 0;
      s.gaps.forEach(function (g) { if (extra >= 2 || g[0] === 'mob') return; var ac = accessory(g[0], gym, used); if (ac) { main.push(ac); used[ac.id] = 1; extra++; } });
    }
    main.sort(function (a, b) { return t.trees.indexOf(a.tree) - t.trees.indexOf(b.tree); });
    var mob = mobPicks(len === '30' ? (hasMob ? 2 : 1) : len === '60' ? (hasMob ? 4 : 3) : (hasMob ? 3 : 2), gym);
    var items = hasMob ? mob.concat(main) : main.concat(mob);
    if (t.trees.indexOf('flex') < 0 && !t.soft) items = items.concat(flexPicks(len === '30' ? 1 : len === '45' ? 2 : 3, gym, used));
    return { name: t.name, items: items, min: LENLAB[len] };
  }
  /* what has already been trained today, so a second workout can steer round it */
  function doneToday() {
    var t = today(), o = { any: false, ids: {}, trees: {} };
    sessions.forEach(function (s) { if (s.date !== t || s.tmpl === 'T') return; (s.items || []).forEach(function (it) { var nd = NODE[it.id]; if (nd && it.sets && it.sets.length) { o.any = true; o.ids[it.id] = 1; o.trees[nd.tree] = 1; } }); });
    return o;
  }
  /* moves you have not done today, from the areas you have not worked first */
  function secondSession(len, gym, done) {
    var mob = mobPicks(99, gym).filter(function (x) { return !done.ids[x.id]; });
    if (len === '10') return mob.slice(0, 3);
    var fresh = [], spare = [];
    TR.trees.forEach(function (tr) {
      if (tr.id === 'mob') return;
      var nd = working(tr.id, gym); if (!nd || done.ids[nd.id]) return;
      (done.trees[tr.id] ? spare : fresh).push(nd);
    });
    function stale(a, b) { return daysSince(b.tree) - daysSince(a.tree); }
    fresh.sort(stale); spare.sort(stale);
    var main = fresh.slice(0, len === '60' ? 5 : len === '45' ? 4 : 3);
    while (main.length < 2 && spare.length) main.push(spare.shift());
    return main.concat(mob.slice(0, big(len) ? 2 : 1));
  }
  /* skills on the low parallettes: what you can try now, plus push, core and mobility if there is time */
  function pttSession(len, done) {
    var skills = treeNodes('ptt').filter(function (x) { return isAvail(x) && !done.ids[x.id]; });
    var f = st().focus.ptt; skills.sort(function (a, b) { return (b.id === f) - (a.id === f); });
    var items = skills.slice(0, big(len) ? 4 : 3);
    if (len === '10') return items;
    if (big(len)) ['push', 'core'].forEach(function (t) { var nd = working(t, false); if (nd && !done.ids[nd.id]) items.push(nd); });
    return items.concat(mobPicks(99, false).filter(function (x) { return !done.ids[x.id]; }).slice(0, big(len) ? 2 : 1));
  }
  function warmList(nds, len) {
    var W = TR.warmup, ids = W.base.slice(), seen = {}, areas = [];
    nds.forEach(function (nd) { var a = nd && AREA[nd.tree]; if (a && !seen[a]) { seen[a] = 1; areas.push(a); } });
    [0, 1].forEach(function (k) { areas.forEach(function (a) { if (W.areas[a][k]) ids.push(W.areas[a][k]); }); });
    return ids.slice(0, big(len) ? 7 : 5).map(function (id) { return TR.wu[id]; });
  }

  /* ---------- toast + rest timer ---------- */
  var toastTimer = null;
  function toast(msg) { var t = $('tr-toast'); if (!t) return; t.textContent = msg; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('on'); }, 3500); }
  var rest = { until: 0, int: null };
  function startRest(sec) {
    clearInterval(rest.int); rest.until = Date.now() + sec * 1000;
    var bar = $('tr-rest'); if (!bar) return; bar.classList.add('on');
    function tick() { var left = Math.max(0, Math.round((rest.until - Date.now()) / 1000)); bar.querySelector('b').textContent = Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2); if (!left) { clearInterval(rest.int); bar.classList.add('done'); bar.querySelector('span').textContent = 'Rest over'; try { navigator.vibrate && navigator.vibrate(200); } catch (e) {} } }
    bar.classList.remove('done'); bar.querySelector('span').textContent = 'Rest'; tick(); rest.int = setInterval(tick, 500);
  }
  function stopRest() { clearInterval(rest.int); var bar = $('tr-rest'); if (bar) bar.classList.remove('on'); }

  /* ---------- sound, countdown timer, clock, keep-awake ---------- */
  var actx = null;
  function unlockAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; } }
  function tone(freq, at, dur, vol) {
    if (!actx) return;
    try { var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + (at || 0); o.type = 'sine'; o.frequency.value = freq; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.05); } catch (e) {}
  }
  function buzz(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
  function sndTick() { tone(880, 0, 0.08, 0.2); }
  function sndGo() { tone(1175, 0, 0.35, 0.4); buzz(120); }
  function sndMark() { tone(988, 0, 0.12, 0.35); tone(988, 0.2, 0.12, 0.35); buzz([100, 80, 100]); }
  function sndEnd() { tone(784, 0, 0.25, 0.4); tone(784, 0.35, 0.25, 0.4); tone(1175, 0.7, 0.6, 0.45); buzz([250, 120, 250, 120, 400]); }

  var TM = { k: null, ph: [], i: 0, t0: 0, int: null, done: null };
  function tmRunning(k) { return !!TM.int && TM.k === k; }
  function tmClear() { clearInterval(TM.int); TM.int = null; TM.k = null; TM.ph = []; TM.done = null; }
  function holdPhases(secs, each, max, tgt) {
    var p = [{ kind: 'ready', name: 'Get ready', sec: 5 }];
    if (max) p.push({ kind: 'hold', name: 'Hold as long as you can', up: true, mark: tgt });
    else { p.push({ kind: 'hold', name: each ? 'Side 1' : 'Hold', sec: secs }); if (each) { p.push({ kind: 'swap', name: 'Switch sides', sec: 5 }); p.push({ kind: 'hold', name: 'Side 2', sec: secs }); } }
    return p;
  }
  function tmStart(k, phases, onDone) {
    unlockAudio(); tmClear(); TM.k = k; TM.ph = phases; TM.i = 0; TM.t0 = Date.now(); TM.done = onDone; TM.int = setInterval(tmTick, 200);
    renderAll(); tmTick();
  }
  function tmPaint() {
    var ph = TM.ph[TM.i]; if (!ph || !TM.k) return;
    var e = (Date.now() - TM.t0) / 1000, big = ph.up ? Math.floor(e) : Math.max(0, Math.ceil(ph.sec - e));
    var nodes = document.querySelectorAll('[data-tk="' + TM.k + '"]');
    for (var j = 0; j < nodes.length; j++) { var n = nodes[j]; n.className = 'tr-tdisp ' + ph.kind; n.querySelector('span').textContent = ph.name + (ph.mark ? ', target ' + ph.mark + 's' : ''); n.querySelector('b').textContent = big; }
  }
  function tmTick() {
    var ph = TM.ph[TM.i]; if (!ph) return;
    var e = (Date.now() - TM.t0) / 1000;
    if (ph.up) { if (ph.mark && !ph.hit && e >= ph.mark) { ph.hit = 1; sndMark(); } }
    else {
      var left = Math.ceil(ph.sec - e);
      if (left !== ph.last) { ph.last = left; if (left > 0 && left <= 3) sndTick(); }
      if (e >= ph.sec) {
        if (TM.i < TM.ph.length - 1) { (TM.ph[TM.i + 1].kind === 'hold' ? sndGo : sndMark)(); TM.i++; TM.t0 = Date.now(); }
        else { var cb = TM.done, held = ph.sec; tmClear(); sndEnd(); if (cb) cb(held); return; }
      }
    }
    tmPaint();
  }
  function tmStop() {
    var ph = TM.ph[TM.i], e = Math.floor((Date.now() - TM.t0) / 1000), cb = TM.done, held = 0;
    if (ph && ph.kind === 'hold') held = ph.up ? e : Math.min(e, ph.sec);
    tmClear(); renderAll(); if (cb && held > 0) cb(held);
  }
  function timerDisplay(key) {
    var d = el('div', 'tr-tdisp', null); d.setAttribute('data-tk', key);
    d.appendChild(el('span', null, '')); d.appendChild(el('b', null, ''));
    var stop = el('button', 'tr-tstop', 'Stop'); stop.type = 'button'; stop.addEventListener('click', tmStop); d.appendChild(stop);
    return d;
  }

  var clockInt = null;
  function fmtClock(sec) { var h = Math.floor(sec / 3600), mi = Math.floor(sec % 3600 / 60), ss = sec % 60; return (h ? h + ':' + ('0' + mi).slice(-2) : mi) + ':' + ('0' + ss).slice(-2); }
  function tickClock() { var c = $('tr-clock'); if (c && draft) c.textContent = fmtClock(Math.max(0, Math.floor((Date.now() - draft.ts) / 1000))); }
  function fmtDur(sec) { sec = Math.round(sec); if (sec < 60) return sec + 's'; var h = Math.floor(sec / 3600), mi = Math.floor(sec % 3600 / 60); return h ? h + 'h ' + mi + 'm' : mi + 'm'; }

  var wake = null;
  function keepAwake() { try { if (navigator.wakeLock && !wake) navigator.wakeLock.request('screen').then(function (w) { wake = w; w.addEventListener('release', function () { wake = null; }); }, function () {}); } catch (e) {} }
  function releaseAwake() { try { if (wake) wake.release(); } catch (e) {} wake = null; }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && draft) keepAwake(); });

  /* ---------- push-ups from workouts feed the daily push-up total ---------- */
  var puDays = {}, puLoaded = false, puQueue = [];
  function pushupReps(items) { return items.reduce(function (a, i) { return a + (TR.pushupIds.indexOf(i.id) >= 0 ? i.sets.reduce(function (x, y) { return x + y; }, 0) : 0); }, 0); }
  function addPushupsNow(day, n, wid) {
    var cur = puDays[day] ? JSON.parse(JSON.stringify(puDays[day])) : { date: day, done: 0, sets: [] };
    cur.sets = cur.sets || [];
    /* the same workout can never be counted twice */
    if (wid) { var dup = 0; cur.sets = cur.sets.filter(function (x) { if (x.w === wid) { dup += x.n; return false; } return true; }); cur.done = Math.max(0, (cur.done || 0) - dup); }
    cur.done = (cur.done || 0) + n; cur.date = day; cur.sets.push({ n: n, t: new Date().toISOString(), w: wid });
    puDays[day] = cur; return db.doc('pushups/d-' + day).set(cur);
  }
  function addPushups(day, n, wid) {
    if (!db || !(n > 0)) return;
    if (!puLoaded) { puQueue.push([day, n, wid]); return; }
    addPushupsNow(day, n, wid).catch(function () { toast('Saved the workout, but could not add the push-ups to your daily total.'); });
  }
  function removePushups(day, wid) {
    var cur = puDays[day]; if (!db || !puLoaded || !cur || !cur.sets) return;
    var gone = 0, keep = cur.sets.filter(function (x) { if (x.w === wid) { gone += x.n; return false; } return true; });
    if (!gone) return;
    cur = JSON.parse(JSON.stringify(cur)); cur.sets = keep; cur.done = Math.max(0, (cur.done || 0) - gone); puDays[day] = cur;
    db.doc('pushups/d-' + day).set(cur).catch(function () {});
  }
  function subscribePushups() {
    db.collection('pushups').onSnapshot(function (snap) {
      var o = {}; snap.docs.forEach(function (x) { if (/^d-\d{4}-\d\d-\d\d$/.test(x.id)) o[x.id.slice(2)] = x.data() || {}; });
      puDays = o; puLoaded = true;
      while (puQueue.length) { var q = puQueue.shift(); addPushupsNow(q[0], q[1], q[2]).catch(function () {}); }
    }, function () {});
  }

  /* ---------- video links: try the YouTube app on a phone ---------- */
  function openYT(q, web, e) {
    var ua = navigator.userAgent || '', android = /Android/i.test(ua), ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!android && !ios) return;
    e.preventDefault();
    var enc = encodeURIComponent(q);
    var app = android ? 'intent://www.youtube.com/results?search_query=' + enc + '#Intent;scheme=https;package=com.google.android.youtube;S.browser_fallback_url=' + encodeURIComponent(web) + ';end' : 'youtube://www.youtube.com/results?search_query=' + enc;
    var opened = false, onHide = function () { if (document.hidden) opened = true; };
    document.addEventListener('visibilitychange', onHide);
    try { window.open(app, '_blank'); } catch (err) {}
    setTimeout(function () { document.removeEventListener('visibilitychange', onHide); if (ios && !opened && !document.hidden) { try { window.open(web, '_blank'); } catch (err2) {} } }, 1500);
  }
  function watchLink(nd, cls) {
    var q = nd.name + (nd.id.charAt(0) === 'w' ? ' warm up exercise' : ' calisthenics tutorial'), web = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
    var a = el('a', cls, 'Watch it done'); a.href = web; a.target = '_blank'; a.rel = 'noopener';
    a.addEventListener('click', function (e) { openYT(q, web, e); });
    return a;
  }

  /* ---------- view skeleton ---------- */
  var view = el('div', 'page'); view.id = 'trainview'; view.setAttribute('aria-label', 'Training Hub');
  view.innerHTML = '<header class="trtop"><a class="back" href="#sheet">Back to the Morning Sheet</a><h1>The<br>Training Hub</h1><p>Mobility, calisthenics and a bit of gym weights. Pick how long you have and climb the skill trees one step at a time.</p></header>' +
    '<div class="jbstats" id="tr-stats"></div>' +
    '<nav class="trtabs" id="tr-tabs" role="tablist"><button type="button" role="tab" data-t="today">Today</button><button type="button" role="tab" data-t="trees">Skill trees</button><button type="button" role="tab" data-t="progress">Progress</button><button type="button" role="tab" data-t="totals">Totals</button></nav>' +
    '<div class="trmain" id="tr-main" aria-live="polite"></div>' +
    '<div class="tr-toast" id="tr-toast" role="status"></div>' +
    '<div class="tr-rest" id="tr-rest"><span>Rest</span><b>1:30</b><button type="button" id="tr-rest-skip">Skip</button></div>';
  document.body.appendChild(view);
  $('tr-rest-skip').addEventListener('click', stopRest);
  var runMenu = false, tab = lsGet('tr-tab') || 'today', treeSel = lsGet('tr-tree') || 'push', nodeSel = null, gymOn = lsGet('tr-gym') === '1', summary = null, chosenEx = null;
  var draft = null; try { draft = JSON.parse(lsGet('tr-draft') || 'null'); } catch (e) { draft = null; }
  if (draft && draft.date !== today() && diffDays(draft.date, today()) > 1) draft = null;
  var draftUpd = +(lsGet('tr-draft-upd') || 0) || 0, draftTimer = null, remoteDraft = null, remoteSeen = false, lastPushed = 0, finishing = false, cleaned = {};
  /* the draft lives in the browser and, a moment later, in the database, so a reload or a wiped browser cannot lose a workout */
  function pushDraft(now) {
    if (!db) return;
    clearTimeout(draftTimer);
    function go() {
      lastPushed = draftUpd;
      if (draft) db.doc('trainstate/draft').set({ d: JSON.stringify(draft), upd: draftUpd }).catch(function () {});
      else db.doc('trainstate/draft').delete().catch(function () {});
    }
    if (now) go(); else draftTimer = setTimeout(go, 500);
  }
  function saveDraft() { draftUpd = Date.now(); lsSet('tr-draft', draft ? JSON.stringify(draft) : null); lsSet('tr-draft-upd', String(draftUpd)); pushDraft(false); }
  document.addEventListener('visibilitychange', function () { if (document.hidden && lastPushed !== draftUpd) pushDraft(true); });
  window.addEventListener('pagehide', function () { if (lastPushed !== draftUpd) pushDraft(true); });
  /* called after data loads: bring back a saved workout, or back one up. Only ever acts on a newer copy, so it cannot ping-pong. */
  function reconcileDraft() {
    if (finishing) return;
    var r = remoteDraft, rd = null;
    if (r && r.d) { try { rd = JSON.parse(r.d); } catch (e) { rd = null; } }
    if (rd && sessions.some(function (x) { return x._id === 's-' + rd.ts; })) {
      if (db && !cleaned[rd.ts]) { cleaned[rd.ts] = 1; db.doc('trainstate/draft').delete().catch(function () {}); }
      rd = null;
    }
    if (rd && rd.date !== today() && diffDays(rd.date, today()) > 1) rd = null;
    if (rd && (r.upd || 0) > draftUpd) {
      var had = !!draft; draft = rd; draftUpd = r.upd || Date.now(); lastPushed = draftUpd; lsSet('tr-draft', JSON.stringify(draft)); lsSet('tr-draft-upd', String(draftUpd));
      keepAwake(); if (!had) toast('Your workout is back where you left it.');
    } else if (draft && !rd && remoteSeen && lastPushed !== draftUpd && !sessions.some(function (x) { return x._id === 's-' + draft.ts; })) { pushDraft(true); }
  }
  $('tr-tabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; lsSet('tr-tab', tab); summary = null; renderAll(); });

  function open() { return document.body.classList.contains('tr-on'); }
  function route() { var on = location.hash === '#train'; document.body.classList.toggle('tr-on', on); if (on) { window.scrollTo(0, 0); renderAll(); } }
  window.addEventListener('hashchange', route);

  /* ---------- stats strip (hub + main page) ---------- */
  function stats() {
    var t = today(), ws = weekStart(t), wk = 0, total = sessions.length, steps = 0;
    sessions.forEach(function (s) { if (s.date >= ws) wk++; });
    TR.nodes.forEach(function (nd) { var d = st().mastered[nd.id]; if (d && d !== 'start') steps++; });
    var pu = bestSet('u4');
    return { wk: wk, total: total, steps: steps, pu: pu ? pu.v : null };
  }
  function renderStats() {
    var s = stats(), h = $('tr-stats');
    if (h) h.innerHTML = '<div><b>' + s.wk + '/' + (TR.weekTarget || 4) + '</b><span>This week</span></div><div><b>' + s.total + '</b><span>Sessions</span></div><div><b>' + s.steps + '</b><span>Steps up</span></div><div><b>' + (s.pu == null ? '-' : s.pu) + '</b><span>Pull-up best</span></div>';
    var c = $('tr-card-stats');
    if (c) { c.innerHTML = '<div><b>' + s.wk + '/' + (TR.weekTarget || 4) + '</b><span>Workouts this week</span></div><div><b>' + s.total + '</b><span>Workouts so far</span></div><div><b>' + s.steps + '</b><span>Steps unlocked</span></div><div><b>' + (s.pu == null ? '-' : s.pu) + '</b><span>Pull-up best</span></div>'; }
    var b = $('tr-card-btn');
    if (b) { var rd = readyList().length; b.textContent = draft ? 'Workout in progress' : rd ? rd + ' ready to move up' : loaded ? 'Open' : '…'; }
  }

  /* ---------- exercise details block (how-to) ---------- */
  function howTo(nd, summaryText) {
    var d = el('details', 'tr-how'); d.appendChild(el('summary', null, summaryText || 'How to do it'));
    if (nd.poses && nd.poses.length) d.appendChild(frames(nd));
    d.appendChild(el('p', 'tr-what', nd.what));
    var ul = el('ul', 'tr-cues'); nd.cues.forEach(function (c) { ul.appendChild(el('li', null, c)); }); d.appendChild(ul);
    if (nd.kit) d.appendChild(el('p', 'tr-kit', 'You need: ' + nd.kit));
    d.appendChild(watchLink(nd, 'tr-watch'));
    return d;
  }

  /* ---------- TODAY ---------- */
  function seg(label, opts, cur, fn) {
    var wrap = el('div', 'tr-segwrap'); wrap.appendChild(el('span', 'tr-k', label));
    var row = el('div', 'tr-seg n' + opts.length);
    opts.forEach(function (o) {
      var b = el('button', cur === o[0] ? 'on' : ''); b.type = 'button'; b.setAttribute('aria-pressed', cur === o[0] ? 'true' : 'false');
      b.appendChild(el('b', null, o[1])); if (o[2]) b.appendChild(el('small', null, o[2]));
      b.addEventListener('click', function () { fn(o[0]); }); row.appendChild(b);
    });
    wrap.appendChild(row); return wrap;
  }
  function weekLine(m) {
    var s = stats(), tgt = TR.weekTarget || 4, box = el('div', 'tr-week'), dots = el('div', 'tr-dots');
    for (var i = 0; i < Math.max(tgt, s.wk); i++) { var d = el('i'); if (i < s.wk) d.className = 'on'; dots.appendChild(d); }
    box.appendChild(dots);
    box.appendChild(el('span', null, s.wk >= tgt ? s.wk + ' sessions this week. Target hit, anything more is a bonus.' : s.wk + ' of ' + tgt + ' sessions this week. A 10 minute flow counts.'));
    m.appendChild(box);
  }
  function renderToday(m) {
    if (summary) return renderSummary(m);
    if (draft) return renderRunner(m);
    var rd = readyList();
    if (rd.length) { var b = el('div', 'tr-ready'); b.appendChild(el('b', null, 'Ready to move up')); rd.forEach(function (nd) { var r = el('div', 'tr-ready-row'); r.appendChild(el('span', null, nd.name + ' (' + TREE[nd.tree].name + ')')); var bt = el('button', null, 'Move up'); bt.type = 'button'; bt.addEventListener('click', function () { promote(nd.id); }); r.appendChild(bt); b.appendChild(r); }); m.appendChild(b); }
    m.appendChild(seg('Where are you training?', [['0', 'At home', 'Parallettes and floor'], ['1', 'At the gym', 'Bars, bench, weights']], gymOn ? '1' : '0', function (v) { gymOn = v === '1'; lsSet('tr-gym', gymOn ? '1' : '0'); renderAll(); }));
    m.appendChild(seg('How long have you got?', [['10', '10 min', 'Flow'], ['30', '30 min', 'Short'], ['45', '45 min', 'Full'], ['60', '1 hour', 'Long']], lenSel, function (v) { lenSel = v; lsSet('tr-len', v); renderAll(); }));
    m.appendChild(seg('How does your body feel?', [['0', 'Fresh', 'Normal suggestions'], ['1', 'A bit sore', 'Gentle sessions first']], soreOn() ? '1' : '0', function (v) { lsSet('tr-sore', v === '1' ? today() : ''); renderAll(); }));
    weekLine(m);
    var wv = wave(), wb = el('div', 'tr-wave'); wb.appendChild(el('span', 'tr-k', 'Week ' + (wv.k + 1) + ' of 4: ' + wv.name)); wb.appendChild(el('p', null, wv.text));
    var wd = el('details', 'tr-how'); wd.appendChild(el('summary', null, 'Why it works this way'));
    wd.appendChild(el('p', 'tr-what', 'Muscle grows when you work sets close to failure and do enough of them across the week, roughly 10 to 20 hard sets for each area. Rep range matters less than people think, anything from about 5 to 30 works if the set is hard. Each session has the plain basics (push-ups, pull-ups, rows, squats) plus a harder step from the skill trees. Every fourth week is an easy week so you come back stronger.'));
    wb.appendChild(wd); m.appendChild(wb);
    var kd = el('details', 'tr-other'); kd.appendChild(el('summary', null, 'What the page thinks you have'));
    var kl = el('div', 'tr-kitlist'); [['Home', TR.kits.home], ['Gym', TR.kits.gym]].forEach(function (k) { var p = el('p'); p.appendChild(el('b', null, k[0] + ': ')); p.appendChild(document.createTextNode(k[1].join(', '))); kl.appendChild(p); });
    kl.appendChild(el('p', 'tr-note', 'Missing something? Ask Claude to add it and the sessions will use it.')); kd.appendChild(kl); m.appendChild(kd);
    var t = today(), dates = sessionDates(), cards = [];
    var done = doneToday();
    if (done.any) m.appendChild(el('p', 'tr-note', 'You\'ve already trained today. If you fancy another, these skip the moves you have done. A rest is fine too.'));
    else if (dates[addDays(t, -1)] && dates[addDays(t, -2)]) m.appendChild(el('p', 'tr-note', 'That is two days in a row. A rest day would help you progress, or keep it to the 10 minute flow.'));
    else if (dates[addDays(t, -1)]) m.appendChild(el('p', 'tr-note', 'You trained yesterday. A rest day is fine, or pick the 10 minute flow or something different.'));
    if (lenSel === '10') cards.push({ t: { id: 'F10', name: 'Mobility flow', line: 'Slow mobility moves, nothing heavy.' }, f: fit(null, '10', gymOn), s: null });
    else suggest(gymOn).forEach(function (s) { cards.push({ t: s.t, f: fit(s, lenSel, gymOn), s: s }); });
    if (done.any) {
      cards.forEach(function (c) { c.f.items = c.f.items.filter(function (x) { return !done.ids[x.id]; }); });
      var alt = gymOn ? secondSession(lenSel, gymOn, done) : pttSession(lenSel, done);
      var an = gymOn ? 'Something different' : 'Parallette skills';
      if (alt.length) cards.unshift({ t: { id: gymOn ? 'X' : 'PT', name: an, line: 'Fresh moves.' }, f: { name: an, items: alt, min: LENLAB[lenSel] }, s: null, second: true });
    } else if (!gymOn) cards.push({ t: { id: 'PT', name: 'Parallette skills', line: 'Holds and balances on the low bars.' }, f: { name: 'Parallette skills', items: pttSession(lenSel, done), min: LENLAB[lenSel] }, s: null });
    if (lenSel !== '10') { var nm = newMoves(lenSel, gymOn, done); if (nm.filter(function (x) { return x.tree !== 'mob'; }).length >= 2) cards.push({ t: { id: 'NEW', name: 'Try something new', line: 'Moves you have unlocked but never done.' }, f: { name: 'Try something new', items: nm, min: LENLAB[lenSel] }, s: null }); }
    cards = cards.filter(function (c) { return c.f.items.length; });
    if (!cards.length) { m.appendChild(el('p', 'tr-note', 'Nothing to suggest yet. Check the skill trees for a starting step.')); return; }
    var top = cards[0], card = el('div', 'tr-sugg');
    card.appendChild(el('span', 'tr-k', top.second ? 'Second workout today' : 'Suggested today'));
    card.appendChild(el('h3', null, top.f.name));
    card.appendChild(el('p', 'tr-why', top.t.id === 'PT' ? 'Holds and balances on your low parallettes, building towards the L-sit, elbow lever and planche.' : top.second ? 'Nothing you have already done today, and mostly areas you have not worked yet.' : top.s ? why(top.s) : 'Gentle enough for a rest day. Move slowly, breathe, and do a set or two of each.'));
    var ol = el('ol', 'tr-plan'); top.f.items.forEach(function (nd) { var li = el('li'); li.appendChild(el('i', null)); li.firstChild.style.background = TREE[nd.tree].col; li.appendChild(el('b', null, nd.name)); li.appendChild(el('span', null, targetText(nd))); ol.appendChild(li); }); card.appendChild(ol);
    card.appendChild(el('p', 'tr-meta', 'About ' + top.f.min + (top.t.light ? ', gentle on the body' : '') + (lenSel === '10' ? '' : wave().deload ? '. Easy week, stay well short of failure.' : '. ' + wave().last.replace('Last set: ', 'Last set of each move: ') + '.')));
    var go = el('button', 'tr-btn go', 'Start this session'); go.type = 'button'; go.addEventListener('click', function () { startSession(top.t, top.f.items, lenSel, top.f.name); }); card.appendChild(go);
    m.appendChild(card);
    var oth = cards.slice(1), dd = el('details', 'tr-other'); dd.appendChild(el('summary', null, 'Choose a different session'));
    oth.forEach(function (c) {
      var r = el('div', 'tr-orow'), tx = el('div'); tx.appendChild(el('b', null, c.f.name)); tx.appendChild(el('span', null, c.t.line + ' ' + c.f.items.map(function (x) { return x.name; }).join(', '))); r.appendChild(tx);
      var b2 = el('button', 'tr-btn', 'Start'); b2.type = 'button'; b2.addEventListener('click', function () { startSession(c.t, c.f.items, lenSel, c.f.name); }); r.appendChild(b2); dd.appendChild(r);
    });
    var fr = el('div', 'tr-orow'), tx2 = el('div'); tx2.appendChild(el('b', null, 'Free session')); tx2.appendChild(el('span', null, 'Start empty and add whatever you like.')); fr.appendChild(tx2);
    var b3 = el('button', 'tr-btn', 'Start'); b3.type = 'button'; b3.addEventListener('click', function () { startSession({ id: 'F', name: 'Free session', min: 30 }, [], '', ''); }); fr.appendChild(b3); dd.appendChild(fr);
    m.appendChild(dd);
    var last = sorted().slice(-3).reverse();
    if (last.length) { var lh = el('div', 'tr-last'); lh.appendChild(el('h3', null, 'Recent workouts')); last.forEach(function (s) { lh.appendChild(el('p', null, nice(s.date) + ': ' + (s.name || 'Workout') + ', ' + (s.items || []).reduce(function (a, i) { return a + (i.sets ? i.sets.length : 0); }, 0) + ' sets')); }); m.appendChild(lh); }
  }

  function startSession(t, items, len, name) {
    draft = { tmpl: t.id, name: name || t.name, date: today(), ts: Date.now(), gym: gymOn, len: len || '', items: items.map(function (nd) { return { id: nd.id, sets: [], cur: null }; }), warm: [], note: '' };
    runMenu = false; saveDraft(); keepAwake(); renderAll(); window.scrollTo(0, 0);
  }

  /* ---------- RUNNER ---------- */
  function defaultCur(it, nd) {
    if (it.sets.length) return it.sets[it.sets.length - 1];
    var l = lastSets(nd.id); if (l) return Math.min(l.sets[0], nd.tgt + 4);
    return nd.tgt;
  }
  function warmBlock(list) {
    if (!draft.warm || Array.isArray(draft.warm)) draft.warm = {};
    var w = el('details', 'tr-warm'); w.open = !list.some(function (x) { return draft.warm[x.id]; });
    var sum = el('summary');
    function paintSum() { var n = list.filter(function (x) { return draft.warm[x.id]; }).length; sum.textContent = 'Warm-up, about ' + Math.max(2, Math.round(list.length * 0.7)) + ' minutes (' + n + ' of ' + list.length + ' done)'; }
    paintSum(); w.appendChild(sum);
    list.forEach(function (nd) {
      var key = 'w-' + nd.id, row = el('div', 'tr-wrow' + (draft.warm[nd.id] ? ' done' : '')), top = el('div', 'tr-wtop');
      var lb = el('label'), cb = el('input'); cb.type = 'checkbox'; cb.checked = !!draft.warm[nd.id];
      cb.addEventListener('change', function () { draft.warm[nd.id] = cb.checked; row.classList.toggle('done', cb.checked); saveDraft(); paintSum(); });
      lb.appendChild(cb); var tx = el('span'); tx.appendChild(el('b', null, nd.name)); tx.appendChild(el('i', null, nd.show)); lb.appendChild(tx); top.appendChild(lb);
      if (nd.kind === 'hold' && !tmRunning(key)) { var go = el('button', 'tr-act', 'Go'); go.type = 'button'; go.addEventListener('click', function () { tmStart(key, holdPhases(nd.tgt, nd.each, false, nd.tgt), function () { draft.warm[nd.id] = true; saveDraft(); renderAll(); }); }); top.appendChild(go); }
      row.appendChild(top);
      if (tmRunning(key)) row.appendChild(timerDisplay(key));
      row.appendChild(howTo(nd, 'How to do it'));
      w.appendChild(row);
    });
    return w;
  }

  function renderRunner(m) {
    var head = el('div', 'tr-runhead'), hl = el('div', 'tr-runtitle');
    var mb = el('button', 'tr-menu', runMenu ? 'Hide menu' : 'Menu'); mb.type = 'button'; mb.setAttribute('aria-label', runMenu ? 'Hide the menu' : 'Open the menu: skill trees, progress, totals'); mb.addEventListener('click', function () { runMenu = !runMenu; renderAll(); window.scrollTo(0, 0); }); head.appendChild(mb);
    hl.appendChild(el('h3', null, draft.name)); hl.appendChild(el('span', null, nice(draft.date) + (draft.gym ? ', gym' : '') + (draft.len ? ', ' + LENLAB[draft.len] : ''))); head.appendChild(hl);
    var ck = el('div', 'tr-clock'), cb0 = el('b', null, '0:00'); cb0.id = 'tr-clock'; ck.appendChild(cb0); head.appendChild(ck); m.appendChild(head);
    clearInterval(clockInt); clockInt = setInterval(tickClock, 1000); tickClock();
    if (draft.len === '10' && draft.tmpl !== 'PT') m.appendChild(el('p', 'tr-note', 'No warm-up needed, the flow does that job. Go slowly and breathe. A set or two of each is plenty.'));
    else m.appendChild(warmBlock(warmList(draft.items.map(function (i) { return NODE[i.id]; }), draft.len)));
    draft.items.forEach(function (it, idx) { m.appendChild(exCard(it, idx)); });
    m.appendChild(addPicker());
    var nt = el('textarea'); nt.placeholder = 'How did it feel? (optional)'; nt.rows = 2; nt.value = draft.note || ''; nt.setAttribute('aria-label', 'Notes'); nt.addEventListener('input', function () { draft.note = nt.value; saveDraft(); }); m.appendChild(nt);
    var row = el('div', 'tr-finrow');
    var fin = el('button', 'tr-btn go', 'Finish workout'); fin.type = 'button'; fin.addEventListener('click', finish); row.appendChild(fin);
    var dis = el('button', 'tr-btn', 'Discard'); dis.type = 'button'; var armed = false; dis.addEventListener('click', function () { if (!armed) { armed = true; dis.textContent = 'Tap again to discard'; setTimeout(function () { armed = false; dis.textContent = 'Discard'; }, 3000); return; } draft = null; saveDraft(); stopRest(); tmClear(); releaseAwake(); renderAll(); }); row.appendChild(dis);
    m.appendChild(row);
  }

  /* add-an-exercise picker: search, or browse by area, every move in the app */
  var addOpen = false, addTree = '', addQ = '';
  function addPicker() {
    var add = el('details', 'tr-add'); add.open = addOpen; add.appendChild(el('summary', null, 'Add an exercise'));
    add.addEventListener('toggle', function () { addOpen = add.open; });
    var q = el('input', 'tr-q'); q.type = 'search'; q.placeholder = 'Search every move'; q.value = addQ; q.setAttribute('aria-label', 'Search exercises'); add.appendChild(q);
    var chips = el('div', 'tr-chips'); add.appendChild(chips);
    var list = el('div', 'tr-addlist'); add.appendChild(list);
    function inDraft(id) { return draft.items.some(function (i) { return i.id === id; }); }
    function row(nd) {
      var st2 = isDone(nd.id) ? 'Done' : isAvail(nd) ? '' : 'Locked';
      var r = el('div', 'tr-addrow' + (st2 === 'Locked' ? ' lock' : '')), tx = el('div'); tx.style.setProperty('--tc', TREE[nd.tree].col);
      var nm = el('b', null, nd.name); tx.appendChild(nm);
      var meta = TREE[nd.tree].name + (nd.gym ? ', gym' : '') + (st2 ? ', ' + st2.toLowerCase() : '') + ' · ' + targetText(nd);
      tx.appendChild(el('span', null, meta)); r.appendChild(tx);
      var bt = el('button', 'tr-btn', inDraft(nd.id) ? 'Again' : 'Add'); bt.type = 'button';
      bt.addEventListener('click', function () { draft.items.push({ id: nd.id, sets: [], cur: null }); saveDraft(); addOpen = true; if (st2 === 'Locked') toast('Not unlocked yet, but it is your call.'); renderAll(); });
      r.appendChild(bt); return r;
    }
    function paint() {
      chips.innerHTML = ''; list.innerHTML = '';
      var all = el('button', 'tr-chip2' + (!addTree ? ' on' : ''), 'Basics'); all.type = 'button'; all.addEventListener('click', function () { addTree = ''; paint(); }); chips.appendChild(all);
      TR.trees.forEach(function (tr) { var c = el('button', 'tr-chip2' + (addTree === tr.id ? ' on' : ''), tr.name); c.type = 'button'; c.style.setProperty('--tc', tr.col); c.addEventListener('click', function () { addTree = tr.id; addQ = ''; q.value = ''; paint(); }); chips.appendChild(c); });
      var nds, term = addQ.trim().toLowerCase();
      if (term) nds = TR.nodes.filter(function (x) { return x.name.toLowerCase().indexOf(term) >= 0 || TREE[x.tree].name.toLowerCase().indexOf(term) >= 0; });
      else if (addTree) nds = treeNodes(addTree);
      else { nds = []; Object.keys(TR.staples || {}).forEach(function (tr) { var sp = staple(tr, true); if (sp) nds.push(sp); }); TR.nodes.forEach(function (x) { if (x.tree === 'mob' && isAvail(x) && nds.length < 12) nds.push(x); }); }
      var rank = { '': 0, 'Done': 1, 'Locked': 2 };
      nds = nds.slice().sort(function (a, b) { var ra = rank[isDone(a.id) ? 'Done' : isAvail(a) ? '' : 'Locked'], rb = rank[isDone(b.id) ? 'Done' : isAvail(b) ? '' : 'Locked']; return ra - rb; });
      if (!nds.length) list.appendChild(el('p', 'tr-note', 'Nothing matches that.'));
      nds.forEach(function (x) { list.appendChild(row(x)); });
    }
    q.addEventListener('input', function () { addQ = q.value; if (addQ) addTree = ''; paint(); });
    paint(); return add;
  }

  function exCard(it, idx) {
    var nd = NODE[it.id], col = TREE[nd.tree].col, c = el('div', 'tr-ex'); c.style.setProperty('--tc', col);
    var key = it.id + '-' + idx, isHold = nd.kind === 'hold', nSet = it.sets.length, isMax = nSet === 2 && !wave().deload && nd.tree !== 'flex';
    var hd = el('div', 'tr-exhead'); var ti = el('div'); ti.appendChild(el('span', 'tr-chip', TREE[nd.tree].name)); ti.appendChild(el('h4', null, nd.name)); hd.appendChild(ti);
    var tg = el('div', 'tr-tgt'); tg.appendChild(el('b', null, targetText(nd))); var l = lastSets(nd.id); tg.appendChild(el('span', null, l ? 'Last: ' + l.sets.join(', ') + unit(nd) : 'First time')); hd.appendChild(tg); c.appendChild(hd);
    if (nSet) {
      var pills = el('div', 'tr-pills');
      it.sets.forEach(function (v, i) { var p = el('button', 'tr-pill' + (v >= nd.tgt ? ' hit' : ''), v + unit(nd)); p.type = 'button'; p.title = 'Tap to remove'; p.setAttribute('aria-label', 'Set ' + (i + 1) + ': ' + v + '. Tap to remove'); p.addEventListener('click', function () { it.sets.splice(i, 1); saveDraft(); renderAll(); }); pills.appendChild(p); });
      c.appendChild(pills);
    }
    if (isMax) c.appendChild(el('p', 'tr-maxnote', isHold ? 'Last set: hold as long as you can' : wave().last));
    else if (nSet === 2 && wave().deload && nd.tree !== 'flex') c.appendChild(el('p', 'tr-maxnote', 'Easy week: two sets is plenty. Add a third only if you feel great.'));
    var cur = it.cur != null ? it.cur : defaultCur(it, nd), step = isHold ? 5 : 1;
    if (tmRunning(key)) c.appendChild(timerDisplay(key));
    else {
      var sp = el('div', 'tr-step2' + (isHold ? ' n5' : '')); var mi = el('button', null, '−'), pl = el('button', null, '+'); mi.type = pl.type = 'button'; mi.setAttribute('aria-label', 'Less'); pl.setAttribute('aria-label', 'More');
      var inp = el('input'); inp.type = 'number'; inp.inputMode = 'numeric'; inp.min = 0; inp.max = 999; inp.value = cur; inp.setAttribute('aria-label', isHold ? 'Seconds' : 'Reps');
      function setCur(v) { v = Math.max(0, Math.min(999, Math.round(+v || 0))); inp.value = v; it.cur = v; saveDraft(); }
      mi.addEventListener('click', function () { setCur(+inp.value - step); }); pl.addEventListener('click', function () { setCur(+inp.value + step); }); inp.addEventListener('change', function () { setCur(inp.value); });
      sp.appendChild(mi); sp.appendChild(inp); sp.appendChild(pl);
      if (isHold) {
        var go = el('button', 'tr-act', isMax ? 'Go (max)' : 'Go'); go.type = 'button';
        go.addEventListener('click', function () { var secs = Math.max(1, Math.round(+inp.value || nd.tgt)); if (!isMax) it.cur = secs; tmStart(key, holdPhases(secs, nd.each, isMax, nd.tgt), function (held) { it.sets.push(held); saveDraft(); renderAll(); startRest(nd.tree === 'flex' ? 15 : draft && draft.len === '10' ? 20 : 60); }); });
        sp.appendChild(go);
      }
      var lg = el('button', 'tr-act' + (isHold ? ' alt' : ''), isHold ? 'Log' : 'Log set'); lg.type = 'button';
      lg.addEventListener('click', function () { var v = Math.round(+inp.value || 0); if (v <= 0) { toast('Enter a number above zero.'); return; } it.sets.push(v); it.cur = v; saveDraft(); renderAll(); startRest(draft.len === '10' ? 20 : isHold ? 60 : 90); });
      sp.appendChild(lg);
      c.appendChild(sp);
    }
    var hw = howTo(nd, 'How to do it, swap or remove');
    var ft = el('div', 'tr-exfoot');
    var sw = el('select'); sw.setAttribute('aria-label', 'Do a different step');
    var o0 = el('option', null, 'Swap step…'); o0.value = ''; sw.appendChild(o0);
    treeNodes(nd.tree).forEach(function (x) { if ((isAvail(x) || isDone(x.id)) && x.id !== nd.id) { var o = el('option', null, x.name + (isDone(x.id) ? ' (done)' : '')); o.value = x.id; sw.appendChild(o); } });
    sw.addEventListener('change', function () { if (sw.value) { draft.items[idx] = { id: sw.value, sets: [], cur: null }; saveDraft(); renderAll(); } });
    if (sw.children.length > 1) ft.appendChild(sw);
    var rm = el('button', 'tr-link', 'Remove'); rm.type = 'button'; rm.addEventListener('click', function () { draft.items.splice(idx, 1); saveDraft(); renderAll(); }); ft.appendChild(rm);
    hw.appendChild(ft); c.appendChild(hw);
    return c;
  }

  function finish() {
    if (finishing || !draft) return;
    var items = draft.items.filter(function (i) { return i.sets.length; }).map(function (i) { return { id: i.id, sets: i.sets.slice() }; });
    if (!items.length) { toast('Log at least one set first.'); return; }
    if (!db) { toast('Open this in Claude to save workouts.'); return; }
    var dur = Math.min(Math.floor((Date.now() - draft.ts) / 1000), 3 * 3600), pu = pushupReps(items), prev = {};
    items.forEach(function (i) { var b = bestSet(i.id); prev[i.id] = b ? b.v : 0; });
    var doc = { date: draft.date, ts: draft.ts, name: draft.name, tmpl: draft.tmpl, gym: !!draft.gym, items: items, dur: dur };
    if (draft.len) doc.len = draft.len;
    if (pu) doc.pu = pu;
    if (draft.note && draft.note.trim()) doc.note = draft.note.trim().slice(0, 500);
    var id = 's-' + draft.ts, day = draft.date; finishing = true;
    db.doc('train/' + id).set(doc).then(function () {
      finishing = false;
      sessions = sessions.filter(function (s) { return s._id !== id; }); doc._id = id; sessions.push(doc);
      if (pu) addPushups(day, pu, id);
      summary = { doc: doc, prev: prev, pu: pu }; draft = null; saveDraft(); stopRest(); tmClear(); releaseAwake(); renderAll(); window.scrollTo(0, 0);
    }, function () { finishing = false; toast('Could not save the workout. Your sets are still here, try again.'); });
  }

  function renderSummary(m) {
    var d = summary.doc, sec = el('div', 'tr-sum');
    sec.appendChild(el('span', 'tr-k', 'Workout saved'));
    sec.appendChild(el('h3', null, 'Nice one'));
    var tot = d.items.reduce(function (a, i) { return a + i.sets.length; }, 0);
    sec.appendChild(el('p', null, d.name + ': ' + d.items.length + ' exercise' + (d.items.length === 1 ? '' : 's') + ', ' + tot + ' set' + (tot === 1 ? '' : 's') + (d.dur ? ', ' + fmtDur(d.dur) : '') + '.'));
    if (summary.pu) sec.appendChild(el('p', 'tr-puadd', summary.pu + ' push-ups added to today\'s daily total.'));
    var ul = el('ul', 'tr-sumlist');
    d.items.forEach(function (it) { var nd = NODE[it.id]; var li = el('li'); var nm = el('b', null, nd.name); var pb = summary.prev ? summary.prev[it.id] : 0, mx = Math.max.apply(null, it.sets); if (pb && mx > pb) { nm.appendChild(el('em', 'tr-pb', ' new best')); } li.appendChild(nm); li.appendChild(el('span', null, it.sets.join(', ') + unit(nd))); ul.appendChild(li); });
    sec.appendChild(ul);
    var rd = d.items.filter(function (it) { var nd = NODE[it.id]; return isAvail(nd) && qualifies(nd, it.sets); });
    rd.forEach(function (it) { var nd = NODE[it.id], r = el('div', 'tr-ready-row big'); r.appendChild(el('span', null, 'You hit ' + nd.tgt + (nd.kind === 'hold' ? 's' : '') + ' on three sets of ' + nd.name + '. Move up?')); var bt = el('button', 'tr-btn go', 'Move up'); bt.type = 'button'; bt.addEventListener('click', function () { promote(nd.id); }); r.appendChild(bt); sec.appendChild(r); });
    var done = el('button', 'tr-btn', 'Done'); done.type = 'button'; done.addEventListener('click', function () { summary = null; renderAll(); }); sec.appendChild(done);
    m.appendChild(sec);
  }

  /* ---------- moving up ---------- */
  function promote(id) {
    var s = st(); s.mastered[id] = today();
    Object.keys(s.focus).forEach(function (t) { if (s.focus[t] === id) delete s.focus[t]; });
    var nxt = TR.nodes.filter(function (x) { return x.pre.indexOf(id) >= 0 && isAvail(x); });
    saveState().then(function () { toast(nxt.length ? 'Unlocked: ' + nxt.map(function (x) { return x.name; }).join(', ') : 'Tree finished. Impressive.'); });
    renderAll();
  }

  /* ---------- TREES ---------- */
  var XS = [62, 170, 278], RH = 100;
  function wrap(name) { var w = name.split(' '), l1 = '', l2 = ''; w.forEach(function (x) { if ((l1 + ' ' + x).trim().length <= 14 && !l2) l1 = (l1 + ' ' + x).trim(); else l2 = (l2 + ' ' + x).trim(); }); if (l2.length > 16) l2 = l2.slice(0, 15) + '…'; return [l1, l2]; }
  function readyMap() { var o = {}; readyList().forEach(function (n) { o[n.id] = 1; }); return o; }
  function treeSvg(tid) {
    var nds = treeNodes(tid), col = TREE[tid].col, maxr = 0; nds.forEach(function (x) { if (x.r > maxr) maxr = x.r; });
    var H = (maxr + 1) * RH + 6, rd = readyMap(), goals = st().goals || [], foc = st().focus[tid];
    var s = '<svg viewBox="0 0 340 ' + H + '" class="tr-tree" role="group" aria-label="' + TREE[tid].name + ' skill tree" style="--tc:' + col + '">';
    nds.forEach(function (x) {
      x.pre.forEach(function (p) {
        var a = NODE[p]; if (a.tree !== tid) return;
        var x1 = XS[a.c], y1 = 44 + a.r * RH + 26, x2 = XS[x.c], y2 = 44 + x.r * RH - 26, my = (y1 + y2) / 2, on = isDone(p);
        s += '<path d="M' + x1 + ',' + y1 + ' C' + x1 + ',' + my + ' ' + x2 + ',' + my + ' ' + x2 + ',' + y2 + '" class="tr-edge' + (on ? ' on' : '') + '"/>';
      });
    });
    nds.forEach(function (x) {
      var cx = XS[x.c], cy = 44 + x.r * RH, stt = status(x), lab = wrap(x.name), sel = nodeSel === x.id;
      s += '<g class="tr-node ' + stt + (rd[x.id] ? ' ready' : '') + (sel ? ' sel' : '') + (foc === x.id ? ' foc' : '') + '" data-id="' + x.id + '" tabindex="0" role="button" aria-label="' + x.name + ', ' + (stt === 'done' ? 'mastered' : stt === 'avail' ? 'available' : 'locked') + '">';
      if (stt === 'avail') s += '<circle cx="' + cx + '" cy="' + cy + '" r="31" class="tr-pulse"/>';
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="26" class="tr-disc"/>';
      if (stt === 'done') s += '<path d="M' + (cx - 10) + ',' + cy + ' l7,8 l13,-16" class="tr-tick"/>';
      else if (stt === 'locked') s += '<rect x="' + (cx - 8) + '" y="' + (cy - 3) + '" width="16" height="12" rx="2" class="tr-lock"/><path d="M' + (cx - 5) + ',' + (cy - 3) + ' v-4 a5,5 0 0 1 10,0 v4" class="tr-lockarc"/>';
      else s += '<text x="' + cx + '" y="' + (cy + 5) + '" class="tr-go">GO</text>';
      if (goals.indexOf(x.id) >= 0) s += '<text x="' + (cx + 22) + '" y="' + (cy - 18) + '" class="tr-star">★</text>';
      if (rd[x.id]) s += '<g class="tr-up"><circle cx="' + (cx - 22) + '" cy="' + (cy - 20) + '" r="9"/><path d="M' + (cx - 22) + ',' + (cy - 15) + ' v-10 m-4,4 l4,-4 l4,4"/></g>';
      s += '<text x="' + cx + '" y="' + (cy + 44) + '" class="tr-lab">' + lab[0] + '</text>';
      if (lab[1]) s += '<text x="' + cx + '" y="' + (cy + 56) + '" class="tr-lab">' + lab[1] + '</text>';
      s += '</g>';
    });
    return s + '</svg>';
  }
  function pathProgress(id) { var a = ancestors(id); a[id] = 1; var ids = Object.keys(a), done = ids.filter(isDone).length; var next = TR.nodes.filter(function (x) { return a[x.id] && isAvail(x); })[0]; return { done: done, total: ids.length, next: next }; }
  function dreams(m) {
    var goals = st().goals || []; if (!goals.length) return;
    var box = el('div', 'tr-dreams'); box.appendChild(el('h3', null, 'Dream skills'));
    goals.forEach(function (id) {
      var nd = NODE[id]; if (!nd) return; var pg = pathProgress(id), row = el('button', 'tr-dream'); row.type = 'button'; row.style.setProperty('--tc', TREE[nd.tree].col);
      row.appendChild(el('b', null, nd.name)); var bar = el('div', 'tr-bar'), fill = el('i'); fill.style.width = Math.round(100 * pg.done / pg.total) + '%'; bar.appendChild(fill); row.appendChild(bar);
      row.appendChild(el('span', null, pg.done >= pg.total ? 'Done' : (pg.total - pg.done) + ' step' + (pg.total - pg.done === 1 ? '' : 's') + ' to go' + (pg.next ? '. Next: ' + pg.next.name : '')));
      row.addEventListener('click', function () { treeSel = nd.tree; lsSet('tr-tree', treeSel); nodeSel = id; tab = 'trees'; lsSet('tr-tab', tab); renderAll(); });
      box.appendChild(row);
    });
    m.appendChild(box);
  }
  function renderTrees(m) {
    var tabs = el('div', 'tr-ttabs'); TR.trees.forEach(function (t) { var b = el('button', treeSel === t.id ? 'on' : '', t.name); b.type = 'button'; b.style.setProperty('--tc', t.col); b.addEventListener('click', function () { treeSel = t.id; lsSet('tr-tree', treeSel); nodeSel = null; renderAll(); }); tabs.appendChild(b); });
    var tw = el('div', 'tr-ttwrap'), bl = el('button', 'tr-tarr', '‹'), brr = el('button', 'tr-tarr', '›'); bl.type = brr.type = 'button'; bl.setAttribute('aria-label', 'Scroll left'); brr.setAttribute('aria-label', 'Scroll right');
    bl.addEventListener('click', function () { tabs.scrollBy({ left: -220, behavior: 'smooth' }); }); brr.addEventListener('click', function () { tabs.scrollBy({ left: 220, behavior: 'smooth' }); });
    tabs.addEventListener('wheel', function (e) { if (tabs.scrollWidth > tabs.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { tabs.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    tw.appendChild(bl); tw.appendChild(tabs); tw.appendChild(brr); m.appendChild(tw);
    var onb = tabs.querySelector('.on'); if (onb) setTimeout(function () { tabs.scrollLeft = Math.max(0, onb.offsetLeft - 60); }, 0);
    var T = TREE[treeSel], total = treeNodes(treeSel).length, dn = treeNodes(treeSel).filter(function (x) { return isDone(x.id); }).length;
    var panel = el('div', 'tr-panel'); panel.style.setProperty('--tc', T.col);
    var ph = el('div', 'tr-phead'); ph.appendChild(el('h3', null, T.name)); ph.appendChild(el('span', null, dn + ' of ' + total + ' steps')); panel.appendChild(ph); panel.appendChild(el('p', 'tr-blurb', T.blurb));
    var wrapEl = el('div', 'tr-treewrap'); wrapEl.innerHTML = treeSvg(treeSel); panel.appendChild(wrapEl);
    var key = el('p', 'tr-key'); key.innerHTML = '<i class="d"></i>Mastered <i class="a"></i>Available <i class="l"></i>Locked <i class="s">★</i>Goal'; panel.appendChild(key);
    m.appendChild(panel);
    wrapEl.addEventListener('click', function (e) { var g = e.target.closest('.tr-node'); if (g) { nodeSel = g.dataset.id; renderAll(); var sh = $('tr-sheet'); if (sh) sh.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } });
    wrapEl.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { var g = e.target.closest('.tr-node'); if (g) { e.preventDefault(); nodeSel = g.dataset.id; renderAll(); } } });
    if (nodeSel && NODE[nodeSel] && NODE[nodeSel].tree === treeSel) m.appendChild(nodeSheet(NODE[nodeSel]));
    else m.appendChild(el('p', 'tr-note', 'Tap a step to see how it is done, mark where you are, or set it as a goal. Your starting points are a guess: tap the step you are really at and press "I\'m here".'));
    dreams(m);
  }
  function nodeSheet(nd) {
    var sh = el('div', 'tr-sheet'); sh.id = 'tr-sheet'; sh.style.setProperty('--tc', TREE[nd.tree].col);
    var stt = status(nd);
    sh.appendChild(el('span', 'tr-chip', stt === 'done' ? 'Mastered' : stt === 'avail' ? 'Available' : 'Locked'));
    sh.appendChild(el('h3', null, nd.name));
    sh.appendChild(el('p', 'tr-target', 'Goal: ' + targetText(nd) + (nd.gym ? '. Gym only.' : '') + (nd.hint ? ' ' + nd.hint + '.' : '')));
    sh.appendChild(frames(nd)); sh.appendChild(el('p', 'tr-what', nd.what));
    var ul = el('ul', 'tr-cues'); nd.cues.forEach(function (c) { ul.appendChild(el('li', null, c)); }); sh.appendChild(ul);
    if (nd.kit) sh.appendChild(el('p', 'tr-kit', 'You need: ' + nd.kit));
    var b = bestSet(nd.id), l = lastSets(nd.id);
    if (b) sh.appendChild(el('p', 'tr-hist', 'Your best set: ' + b.v + unit(nd) + ' on ' + nice(b.date) + (l ? '. Last time: ' + l.sets.join(', ') + unit(nd) : '') + '.'));
    if (stt === 'locked') { var need = nd.pre.filter(function (p) { return !isDone(p); }).map(function (p) { return NODE[p].name; }); sh.appendChild(el('p', 'tr-need', 'Unlocks after: ' + need.join(' and ') + '.')); }
    var row = el('div', 'tr-sheetbtns');
    function btn(label, cls, fn) { var x = el('button', 'tr-btn ' + (cls || ''), label); x.type = 'button'; x.addEventListener('click', fn); row.appendChild(x); }
    if (stt === 'avail') {
      if (readyMap()[nd.id]) btn('Move up', 'go', function () { promote(nd.id); });
      btn(st().focus[nd.tree] === nd.id ? 'Training this one' : 'Train this step', '', function () { st().focus[nd.tree] = nd.id; saveState(); renderAll(); toast('Next sessions will use ' + nd.name + '.'); });
      btn('Mark mastered', '', function () { promote(nd.id); });
    }
    if (stt !== 'avail') btn('I\'m here', '', function () { setHere(nd.id); });
    else btn('I\'m here', '', function () { setHere(nd.id); });
    if (stt === 'done' && st().mastered[nd.id] !== 'start') btn('Undo mastered', '', function () { delete st().mastered[nd.id]; saveState(); renderAll(); });
    var goals = st().goals || [], isG = goals.indexOf(nd.id) >= 0;
    btn(isG ? 'Remove goal' : 'Make this a goal', '', function () { var g = (st().goals || []).slice(); var i = g.indexOf(nd.id); if (i >= 0) g.splice(i, 1); else g.push(nd.id); st().goals = g; saveState(); renderAll(); });
    row.appendChild(watchLink(nd, 'tr-btn'));
    sh.appendChild(row); return sh;
  }
  function setHere(id) {
    var s = st(), anc = ancestors(id), desc = descendants(id);
    Object.keys(anc).forEach(function (a) { if (!s.mastered[a]) s.mastered[a] = 'start'; });
    delete s.mastered[id]; Object.keys(desc).forEach(function (d) { delete s.mastered[d]; });
    s.focus[NODE[id].tree] = id; saveState(); renderAll(); toast('Set. You are working on ' + NODE[id].name + '.');
  }

  /* ---------- TOTALS ---------- */
  function renderTotals(m) {
    var real = sessions.filter(function (x) { return x.tmpl !== 'T'; }), T = {}, timeS = 0, withDur = 0, puW = 0, sets = 0, reps = 0, held = 0;
    real.forEach(function (s) {
      if (s.dur) { timeS += s.dur; withDur++; } if (s.pu) puW += s.pu;
      (s.items || []).forEach(function (it) {
        var nd = NODE[it.id]; if (!nd || !it.sets || !it.sets.length) return;
        var r = T[it.id] || (T[it.id] = { n: 0, sets: 0, ses: 0, last: '' });
        it.sets.forEach(function (v) { r.n += v; r.sets++; }); r.ses++; if (s.date > r.last) r.last = s.date;
      });
    });
    Object.keys(T).forEach(function (id) { var nd = NODE[id]; sets += T[id].sets; if (nd.kind === 'hold') held += T[id].n; else reps += T[id].n; });
    var puAll = Object.keys(puDays).reduce(function (a, k) { return a + (puDays[k].done || 0); }, 0);
    function grid(rows) { var g = el('div', 'tr-sgrid'); rows.forEach(function (x) { var d = el('div'); d.appendChild(el('b', null, x[0])); d.appendChild(el('span', null, x[1])); g.appendChild(d); }); return g; }
    m.appendChild(grid([[real.length, 'Workouts'], [withDur ? fmtDur(timeS) : '-', 'Time trained'], [sets, 'Sets'], [reps, 'Reps']]));
    m.appendChild(grid([[held ? fmtDur(held) : '-', 'Time held'], [puW, 'Push-ups in workouts'], [puAll, 'Push-ups all time'], [withDur ? fmtDur(timeS / withDur) : '-', 'Average workout']]));
    if (!real.length) { m.appendChild(el('p', 'tr-note', 'Log a workout and your totals for every exercise build up here.')); return; }
    TR.trees.forEach(function (tr) {
      var ids = treeNodes(tr.id).filter(function (x) { return T[x.id]; }).sort(function (a, b) { return T[b.id].n - T[a.id].n; });
      if (!ids.length) return;
      var tot = ids.reduce(function (a, x) { return a + (x.kind === 'hold' ? 0 : T[x.id].n); }, 0), th = ids.reduce(function (a, x) { return a + (x.kind === 'hold' ? T[x.id].n : 0); }, 0);
      var d = el('details', 'tr-more tr-tot'); d.open = true; d.style.setProperty('--tc', tr.col);
      d.appendChild(el('summary', null, tr.name + ': ' + (tot ? tot + ' reps' : '') + (tot && th ? ', ' : '') + (th ? fmtDur(th) + ' held' : '')));
      ids.forEach(function (nd) {
        var r = T[nd.id], b = bestSet(nd.id), row = el('div', 'tr-trow'); row.style.setProperty('--tc', tr.col);
        var left = el('div'); left.appendChild(el('b', null, nd.name + (nd.each ? ' (each side)' : '')));
        left.appendChild(el('span', null, r.sets + ' set' + (r.sets === 1 ? '' : 's') + ', best ' + (b ? b.v + unit(nd) : '-') + ', ' + r.ses + ' workout' + (r.ses === 1 ? '' : 's') + ', last ' + nice(r.last)));
        var right = el('div', 'n'); right.appendChild(el('b', null, nd.kind === 'hold' ? fmtDur(r.n) : r.n)); right.appendChild(el('span', null, nd.kind === 'hold' ? 'held' : 'reps'));
        row.appendChild(left); row.appendChild(right); d.appendChild(row);
      });
      m.appendChild(d);
    });
  }

  /* ---------- PROGRESS ---------- */
  function lineChart(pts, tgt, col, unitS) {
    var W = 340, H = 160, L = 30, R = 12, T = 14, B = 26, ymax = tgt || 1; pts.forEach(function (p) { if (p.y > ymax) ymax = p.y; }); ymax = Math.max(4, Math.ceil(ymax * 1.1 / 4) * 4);
    var n = pts.length, X = function (i) { return n === 1 ? (L + (W - L - R) / 2) : L + i * (W - L - R) / (n - 1); }, Y = function (v) { return T + (H - T - B) * (1 - v / ymax); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="tr-chart" role="img" aria-label="Best set over time">';
    for (var g = 0; g <= 4; g++) { var v = Math.round(ymax * g / 4), y = Y(v); s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" class="gl"/><text x="' + (L - 4) + '" y="' + (y + 3) + '" class="ax" text-anchor="end">' + v + '</text>'; }
    if (tgt) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(tgt) + '" y2="' + Y(tgt) + '" class="tg"/><text x="' + (W - R) + '" y="' + (Y(tgt) - 4) + '" class="ax" text-anchor="end">target ' + tgt + unitS + '</text>';
    if (n > 1) s += '<polyline fill="none" stroke="' + col + '" stroke-width="2.5" stroke-linejoin="round" points="' + pts.map(function (p, i) { return X(i) + ',' + Y(p.y); }).join(' ') + '"/>';
    pts.forEach(function (p, i) { s += '<circle cx="' + X(i) + '" cy="' + Y(p.y) + '" r="4" fill="' + col + '"/>'; });
    var last = pts[n - 1]; s += '<text x="' + X(n - 1) + '" y="' + (Y(last.y) - 8) + '" class="lb" text-anchor="' + (n > 1 ? 'end' : 'middle') + '">' + last.y + unitS + '</text>';
    s += '<text x="' + X(0) + '" y="' + (H - 8) + '" class="ax" text-anchor="' + (n > 1 ? 'start' : 'middle') + '">' + nice(pts[0].d) + '</text>';
    if (n > 1) s += '<text x="' + X(n - 1) + '" y="' + (H - 8) + '" class="ax" text-anchor="end">' + nice(last.d) + '</text>';
    return s + '</svg>';
  }
  function weekBars() {
    var t = today(), ws = weekStart(t), counts = [], labs = []; for (var i = 7; i >= 0; i--) { var w = addDays(ws, -7 * i); counts.push(0); labs.push(w); }
    sessions.forEach(function (s) { var w = weekStart(s.date), k = labs.indexOf(w); if (k >= 0) counts[k]++; });
    var tgtW = TR.weekTarget || 4, mx = Math.max(tgtW, Math.max.apply(null, counts)), W = 340, H = 120, bw = 28, gap = (W - 16 - bw * 8) / 7, s = '<svg viewBox="0 0 340 ' + H + '" class="tr-chart" role="img" aria-label="Workouts per week">';
    counts.forEach(function (c, i) { var x = 8 + i * (bw + gap), h = (H - 36) * c / mx; s += '<rect x="' + x + '" y="' + (H - 22 - h) + '" width="' + bw + '" height="' + Math.max(c ? 2 : 0, h) + '" rx="2" class="' + (i === 7 ? 'bar cur' : 'bar') + '"/><text x="' + (x + bw / 2) + '" y="' + (H - 22 - h - 4) + '" class="lb" text-anchor="middle">' + (c || '') + '</text><text x="' + (x + bw / 2) + '" y="' + (H - 8) + '" class="ax" text-anchor="middle">' + dt(labs[i]).getDate() + ' ' + MON[dt(labs[i]).getMonth()] + '</text>'; });
    var ty = H - 22 - (H - 36) * tgtW / mx; s += '<line x1="0" x2="340" y1="' + ty + '" y2="' + ty + '" class="tg"/><text x="2" y="' + (ty - 3) + '" class="ax" text-anchor="start">target ' + tgtW + '</text>';
    return s + '</svg>';
  }
  var chartId = lsGet('tr-chart') || 'u4';
  /* weekly coaching note: written into trainstate/analysis by a weekly Claude run, shown here */
  function analysisCard() {
    var c = el('div', 'tr-cbox tr-ana'); c.appendChild(el('h3', null, 'Weekly coaching note'));
    var a = analysisDoc;
    if (!a || !a.headline) { c.appendChild(el('p', 'tr-note', 'Claude writes this once a week: what is going well, what needs work and the best route to your goals. The first one lands on Sunday.')); return c; }
    c.appendChild(el('p', 'tr-ana-meta', 'Written ' + (a.updated ? nice(a.updated) : '') + (a.period ? ', covering ' + a.period : '')));
    c.appendChild(el('p', 'tr-ana-head', a.headline));
    if (a.summary) c.appendChild(el('p', null, a.summary));
    function block(title, arr, cls) { if (!arr || !arr.length) return; var h = el('h4', null, title); c.appendChild(h); var ul = el('ul', cls); arr.forEach(function (t) { ul.appendChild(el('li', null, String(t))); }); c.appendChild(ul); }
    block('Going well', a.going_well, 'tr-ana-good'); block('Needs work', a.needs_work, 'tr-ana-work');
    if (a.route && a.route.length) { c.appendChild(el('h4', null, 'Best route to your goals')); a.route.forEach(function (r) { var d = el('div', 'tr-ana-route'); d.appendChild(el('b', null, r.goal || '')); var ul = el('ul'); (r.steps || []).forEach(function (t) { ul.appendChild(el('li', null, String(t))); }); d.appendChild(ul); c.appendChild(d); }); }
    block('Changes to your sessions', a.changes, 'tr-ana-chg');
    if (a.next_check) c.appendChild(el('p', 'tr-ana-meta', 'Next check: ' + a.next_check));
    return c;
  }
  function renderProgress(m) {
    m.appendChild(analysisCard());
    var s = stats(), t = today(), last30 = sessions.filter(function (x) { return x.date >= addDays(t, -29); }).length, sets = sessions.reduce(function (a, x) { return a + (x.items || []).reduce(function (b, i) { return b + (i.sets ? i.sets.length : 0); }, 0); }, 0);
    var grid = el('div', 'tr-sgrid'); [[s.total, 'Workouts'], [last30, 'Last 30 days'], [sets, 'Sets logged'], [s.steps, 'Steps unlocked']].forEach(function (x) { var d = el('div'); d.appendChild(el('b', null, x[0])); d.appendChild(el('span', null, x[1])); grid.appendChild(d); }); m.appendChild(grid);
    var c1 = el('div', 'tr-cbox'); c1.appendChild(el('h3', null, 'Workouts per week')); var w1 = el('div'); w1.innerHTML = weekBars(); c1.appendChild(w1); m.appendChild(c1);
    var withData = TR.nodes.filter(function (nd) { return setsFor(nd.id).length; });
    var c2 = el('div', 'tr-cbox'); c2.appendChild(el('h3', null, 'Best set over time'));
    if (!withData.length) c2.appendChild(el('p', 'tr-note', 'Log a workout, or add a past result below, and your progress charts appear here.'));
    else {
      if (!withData.some(function (x) { return x.id === chartId; })) chartId = withData[0].id;
      var sel = el('select'); sel.setAttribute('aria-label', 'Exercise'); withData.forEach(function (nd) { var o = el('option', null, nd.name); o.value = nd.id; if (nd.id === chartId) o.selected = true; sel.appendChild(o); });
      sel.addEventListener('change', function () { chartId = sel.value; lsSet('tr-chart', chartId); renderAll(); }); c2.appendChild(sel);
      var nd = NODE[chartId], pts = setsFor(chartId).map(function (r) { return { d: r.date, y: Math.max.apply(null, r.sets) }; });
      var cw = el('div'); cw.innerHTML = lineChart(pts.slice(-20), nd.tgt, TREE[nd.tree].col, unit(nd)); c2.appendChild(cw);
      c2.appendChild(el('p', 'tr-hist', 'Best single set per workout. Target for this step: ' + targetText(nd) + '.'));
    }
    m.appendChild(c2);
    dreams(m);
    var ups = []; TR.nodes.forEach(function (nd) { var d = st().mastered[nd.id]; if (d && d !== 'start') ups.push([d, nd]); }); ups.sort(function (a, b) { return a[0] < b[0] ? 1 : -1; });
    var c3 = el('div', 'tr-cbox'); c3.appendChild(el('h3', null, 'Steps unlocked')); if (!ups.length) c3.appendChild(el('p', 'tr-note', 'Nothing yet. Hit the target on 3 sets, the last one a max set, to move up a step.')); else { var ul = el('ul', 'tr-tl'); ups.slice(0, 12).forEach(function (u) { var li = el('li'); li.style.setProperty('--tc', TREE[u[1].tree].col); li.appendChild(el('b', null, u[1].name)); li.appendChild(el('span', null, nice(u[0]))); ul.appendChild(li); }); c3.appendChild(ul); } m.appendChild(c3);
    /* add a past result */
    var bf = el('details', 'tr-more'); bf.appendChild(el('summary', null, 'Add a past result or max test'));
    var row = el('div', 'tr-form'); var sel2 = el('select'); sel2.setAttribute('aria-label', 'Exercise');
    TR.trees.forEach(function (tr) { var g = el('optgroup'); g.label = tr.name; treeNodes(tr.id).forEach(function (nd) { var o = el('option', null, nd.name); o.value = nd.id; g.appendChild(o); }); sel2.appendChild(g); });
    sel2.value = 'u4';
    var vi = el('input'); vi.type = 'number'; vi.inputMode = 'numeric'; vi.min = 1; vi.max = 999; vi.placeholder = 'Reps or seconds'; vi.setAttribute('aria-label', 'Reps or seconds');
    var di = el('input'); di.type = 'date'; di.value = t; di.setAttribute('aria-label', 'Date');
    var ab = el('button', 'tr-btn go', 'Save'); ab.type = 'button';
    ab.addEventListener('click', function () {
      var v = Math.round(+vi.value || 0); if (v < 1 || !di.value || !db) { toast(db ? 'Add a number and a date.' : 'Open this in Claude to save.'); return; }
      var ts = dt(di.value).getTime() + Math.floor(Math.random() * 1000), id = 's-' + ts, doc = { date: di.value, ts: ts, name: 'Max test', tmpl: 'T', items: [{ id: sel2.value, sets: [v] }] };
      db.doc('train/' + id).set(doc).then(function () { doc._id = id; sessions.push(doc); toast('Saved.'); vi.value = ''; renderAll(); }, function () { toast('Could not save that.'); });
    });
    row.appendChild(sel2); row.appendChild(vi); row.appendChild(di); row.appendChild(ab); bf.appendChild(row);
    bf.appendChild(el('p', 'tr-note', 'A single set. Use it to log your pull-up max, or something you did before you started tracking.')); m.appendChild(bf);
    /* history */
    var hist = el('details', 'tr-more'); hist.appendChild(el('summary', null, 'Workout history (' + sessions.length + ')'));
    sorted().slice().reverse().slice(0, 30).forEach(function (x) {
      var r = el('div', 'tr-hrow'), hd = el('div'); hd.appendChild(el('b', null, nice(x.date) + ', ' + (x.name || 'Workout') + (x.dur ? ', ' + fmtDur(x.dur) : '')));
      (x.items || []).forEach(function (i) { var nd = NODE[i.id]; if (nd) hd.appendChild(el('span', null, nd.name + ': ' + (i.sets || []).join(', ') + unit(nd))); });
      if (x.note) hd.appendChild(el('em', null, x.note)); r.appendChild(hd);
      var del = el('button', 'tr-link', 'Delete'), armed = false; del.type = 'button';
      del.addEventListener('click', function () { if (!armed) { armed = true; del.textContent = 'Sure?'; setTimeout(function () { armed = false; del.textContent = 'Delete'; }, 3000); return; } if (db && x._id) db.doc('train/' + x._id).delete().then(function () { sessions = sessions.filter(function (s) { return s !== x; }); if (x.pu) removePushups(x.date, x._id); renderAll(); }, function () { toast('Could not delete that.'); }); });
      r.appendChild(del); hist.appendChild(r);
    });
    m.appendChild(hist);
  }

  /* ---------- render ---------- */
  function renderAll() {
    clearInterval(clockInt);
    renderStats();
    if (!open()) return;
    var tabs = $('tr-tabs').children; for (var i = 0; i < tabs.length; i++) { var on = tabs[i].dataset.t === tab; tabs[i].classList.toggle('on', on); tabs[i].setAttribute('aria-selected', on ? 'true' : 'false'); }
    view.classList.toggle('tr-run', !!draft && !summary && tab === 'today' && !runMenu);
    var m = $('tr-main'); m.textContent = '';
    if (draft && !summary && tab !== 'today') { var bn = el('button', 'tr-backto', 'Workout in progress: back to it'); bn.type = 'button'; bn.addEventListener('click', function () { tab = 'today'; lsSet('tr-tab', 'today'); runMenu = false; renderAll(); window.scrollTo(0, 0); }); m.appendChild(bn); }
    if (!window.claude) { m.appendChild(el('p', 'tr-note', 'Open this page in Claude to log workouts and save progress.')); }
    if (!loaded && window.claude) m.appendChild(el('p', 'tr-note', 'Loading your training log…'));
    if (tab === 'today') renderToday(m); else if (tab === 'trees') renderTrees(m); else if (tab === 'totals') renderTotals(m); else renderProgress(m);
    if (TM.int) tmPaint();
  }

  /* ---------- main-page card ---------- */
  var puSec = $('pushups');
  if (puSec && !$('tr-card')) {
    var card = el('div', 'tr-card'); card.id = 'tr-card';
    card.innerHTML = '<h3>Calisthenics</h3><p>Mobility, parallettes, bodyweight and gym weights, with skill trees to climb.</p><div class="pu-stats" id="tr-card-stats"></div><a class="jobsbtn" href="#train"><b>Open the Training Hub</b><span id="tr-card-btn">Open</span></a>';
    puSec.appendChild(card);
  }

  /* ---------- data ---------- */
  renderStats(); route(); if (draft) keepAwake();
  if (!window.claude || typeof window.claude.use !== 'function') return;
  var timer = setTimeout(function () { if (!loaded) { loaded = true; renderAll(); toast('Could not load your training log.'); } }, 10000);
  window.claude.use('db').then(function (d) {
    if (!d) { clearTimeout(timer); return; }
    db = d; subscribePushups();
    db.collection('trainstate').onSnapshot(function (snap) {
      var me = null; remoteDraft = null; snap.docs.forEach(function (x) { if (x.id === 'me') me = copy(x.data() || {}); if (x.id === 'draft') remoteDraft = copy(x.data() || {}); if (x.id === 'analysis') analysisDoc = copy(x.data() || {}); });
      remoteSeen = true;
      if (me && !saving) { S = me; S.mastered = S.mastered || {}; S.focus = S.focus || {}; S.goals = S.goals || []; }
      else if (!me && !S && (!snap.metadata || !snap.metadata.fromCache)) { S = defaults(); db.doc('trainstate/me').set(S).catch(function () {}); }
      afterData();
    }, function () { afterData(); });
    db.collection('train').onSnapshot(function (snap) {
      sessions = snap.docs.map(function (x) { var v = copy(x.data() || {}); v._id = x.id; return v; }).filter(function (v) { return v.date && v.items; });
      clearTimeout(timer); loaded = true; afterData();
    }, function () { clearTimeout(timer); loaded = true; afterData(); toast('Could not load your training log.'); });
  }).catch(function () {});
  function afterData() {
    if (loaded) reconcileDraft();
    var a = document.activeElement;
    if (TM.int) { renderStats(); return; }
    if (open() && a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && $('tr-main').contains(a)) { renderStats(); return; }
    renderAll();
  }
})();
