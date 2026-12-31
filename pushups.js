/* Push-up tracker: daily target that rises each month, missed reps carry into the next day.
   Data: db pushups/config {start, base, step} and pushups/d-YYYY-MM-DD {date, done, sets:[{n,t}]} */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var root = $('pu'); if (!root) return;
  var db = null, cfg = { start: '', base: 20, step: 5 }, days = {}, maxes = {}, loaded = false, view = null;
  var BLUE = '#1a4fa0', RED = '#c8102e', RULE = '#d4d4d0', GREY = '#4a4a4a';
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dt(s) { return new Date(s + 'T12:00:00'); }
  function add(s, n) { var d = dt(s); d.setDate(d.getDate() + n); return iso(d); }
  function today() { return iso(new Date()); }
  function nice(s) { var d = dt(s); return DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; }
  function monthKey(s) { return s.slice(0, 7); }
  function monthsBetween(a, b) { return (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7)); }
  function daysIn(mk) { var y = +mk.slice(0, 4), m = +mk.slice(5, 7); return new Date(y, m, 0).getDate(); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function done(s) { return (days[s] && +days[s].done) || 0; }
  function start() { return cfg.start || today(); }
  function base(s) { if (s < start()) return 0; return Math.max(0, (+cfg.base || 0) + (+cfg.step || 0) * monthsBetween(start(), s)); }

  /* Walk every day from the start: expected, done, target (base + what's owed), running totals */
  function series(upTo) {
    var out = [], ce = 0, ca = 0, s = start(), t = today();
    if (upTo < s) return out;
    for (var d = s; d <= upTo; d = add(d, 1)) {
      var b = base(d), past = d <= t, tgt = past ? Math.max(0, b + ce - ca) : b, a = past ? done(d) : null;
      ce += b; if (past) ca += a;
      out.push({ d: d, base: b, target: tgt, done: a, cumExp: ce, cumAct: past ? ca : null, met: past && a >= tgt && (d < t || a >= tgt) });
    }
    return out;
  }

  function stats() {
    var t = today(), all = series(t), T = all[all.length - 1] || { target: base(t), done: 0 };
    var yest = all.length > 1 ? all[all.length - 2] : null;
    var owed = yest ? Math.max(0, yest.cumExp - yest.cumAct) : 0, ahead = yest ? Math.max(0, yest.cumAct - yest.cumExp) : 0;
    var streak = 0;
    for (var i = all.length - 1; i >= 0; i--) {
      var r = all[i];
      if (r.cumAct >= r.cumExp) streak++;
      else if (r.d === t) continue;
      else break;
    }
    var mk = monthKey(t), mrows = all.filter(function (r) { return monthKey(r.d) === mk; });
    var mDone = mrows.reduce(function (k, r) { return k + (r.done || 0); }, 0);
    var mPlan = 0; for (var k = 1; k <= daysIn(mk); k++) mPlan += base(mk + '-' + ('0' + k).slice(-2));
    var best = 0; all.forEach(function (r) { if ((r.done || 0) > best) best = r.done; });
    var total = all.reduce(function (k, r) { return k + (r.done || 0); }, 0);
    return { t: T, owed: owed, ahead: ahead, streak: streak, mDone: mDone, mPlan: mPlan, best: best, total: total };
  }

  /* ---------- saving ---------- */
  var busy = false;
  function save(day, n, mode) {
    if (!db || busy) return;
    var cur = days[day] ? Object.assign({}, days[day]) : { date: day, done: 0, sets: [] };
    cur.sets = (cur.sets || []).slice();
    if (mode === 'set') { cur.done = Math.max(0, n); cur.sets.push({ n: n, t: new Date().toISOString(), set: true }); }
    else if (mode === 'undo') { var last = cur.sets.pop(); if (!last || last.set) return; cur.done = Math.max(0, (cur.done || 0) - last.n); }
    else { cur.done = (cur.done || 0) + n; cur.sets.push({ n: n, t: new Date().toISOString() }); }
    cur.date = day;
    days[day] = cur; render();
    busy = true;
    db.doc('pushups/d-' + day).set(cur).then(function () { busy = false; }, function () { busy = false; msg('Couldn\'t save that one. Try again in a moment.'); });
  }
  function saveCfg(c) {
    cfg = Object.assign({}, cfg, c); render();
    if (db) db.doc('pushups/config').set(cfg).catch(function () { msg('Couldn\'t save the settings.'); });
  }
  function msg(s) { var m = $('pu-msg'); if (m) m.textContent = s; }

  /* ---------- charts (inline SVG, numbers only) ---------- */
  var W = 520, H = 200, PL = 34, PR = 10, PT = 12, PB = 24;
  function axis(maxY, n) {
    var step = maxY <= 50 ? 10 : maxY <= 120 ? 20 : maxY <= 300 ? 50 : maxY <= 600 ? 100 : 200;
    var top = Math.max(step, Math.ceil(maxY / step) * step), s = '';
    for (var v = 0; v <= top; v += step) {
      var y = PT + (H - PT - PB) * (1 - v / top);
      s += '<line x1="' + PL + '" x2="' + (W - PR) + '" y1="' + y + '" y2="' + y + '" stroke="' + RULE + '" stroke-width="1"/>';
      s += '<text x="' + (PL - 6) + '" y="' + (y + 4) + '" text-anchor="end" class="pu-ax">' + v + '</text>';
    }
    return { top: top, s: s };
  }
  function xticks(rows, xOf) {
    var s = '';
    rows.forEach(function (r, i) {
      var dd = +r.d.slice(8);
      if (dd === 1 || dd % 7 === 0 || i === rows.length - 1 && rows.length < 8) s += '<text x="' + xOf(i) + '" y="' + (H - 6) + '" text-anchor="middle" class="pu-ax">' + dd + '</text>';
    });
    return s;
  }
  function monthRows(mk) {
    var first = mk + '-01', last = mk + '-' + ('0' + daysIn(mk)).slice(-2);
    var all = series(last);
    var prevExp = 0, prevAct = 0;
    all.forEach(function (r) { if (r.d < first) { prevExp = r.cumExp; prevAct = r.cumAct || 0; } });
    return all.filter(function (r) { return r.d >= first; }).map(function (r) {
      return Object.assign({}, r, { mExp: r.cumExp - prevExp, mAct: r.cumAct == null ? null : r.cumAct - prevAct, carryIn: prevExp - prevAct });
    });
  }
  function cumChart(rows) {
    if (!rows.length) return '';
    var carry = Math.max(0, rows[0].carryIn);
    var maxY = 0; rows.forEach(function (r) { maxY = Math.max(maxY, r.mExp + carry, r.mAct || 0); });
    var a = axis(maxY), iw = (W - PL - PR) / Math.max(1, rows.length - 1);
    var xOf = function (i) { return PL + i * iw; }, yOf = function (v) { return PT + (H - PT - PB) * (1 - v / a.top); };
    var pe = '', pa = '', lastA = -1;
    rows.forEach(function (r, i) {
      pe += (i ? 'L' : 'M') + xOf(i).toFixed(1) + ' ' + yOf(r.mExp + carry).toFixed(1);
      if (r.mAct != null) { pa += (pa ? 'L' : 'M') + xOf(i).toFixed(1) + ' ' + yOf(r.mAct).toFixed(1); lastA = i; }
    });
    var s = a.s + xticks(rows, xOf);
    s += '<path d="' + pe + '" fill="none" stroke="' + BLUE + '" stroke-width="2" stroke-dasharray="5 4"/>';
    if (pa) s += '<path d="' + pa + '" fill="none" stroke="' + RED + '" stroke-width="2.5" stroke-linejoin="round"/>';
    if (lastA >= 0) {
      var r = rows[lastA];
      s += '<circle cx="' + xOf(lastA) + '" cy="' + yOf(r.mAct) + '" r="4.5" fill="' + RED + '" stroke="#fff" stroke-width="2"/>';
    }
    var le = rows[rows.length - 1];
    s += '<text x="' + (W - PR) + '" y="' + (yOf(le.mExp + carry) - 7) + '" text-anchor="end" class="pu-lab" fill="' + BLUE + '">Plan ' + (le.mExp + carry) + '</text>';
    s += '<line id="pu-cx" x1="0" x2="0" y1="' + PT + '" y2="' + (H - PB) + '" stroke="' + GREY + '" stroke-width="1" visibility="hidden"/>';
    return { svg: s, iw: iw, n: rows.length };
  }
  function barChart(rows) {
    if (!rows.length) return '';
    var maxY = 0; rows.forEach(function (r) { maxY = Math.max(maxY, r.target, r.done || 0); });
    var a = axis(Math.max(maxY, 10)), slot = (W - PL - PR) / rows.length, bw = Math.max(3, Math.min(14, slot - 2));
    var xOf = function (i) { return PL + slot * i + slot / 2; }, yOf = function (v) { return PT + (H - PT - PB) * (1 - v / a.top); };
    var base0 = yOf(0), s = a.s + xticks(rows, xOf), t = today();
    rows.forEach(function (r, i) {
      var x = xOf(i);
      if (r.done != null && r.done > 0) {
        var y = yOf(r.done), h = Math.max(1, base0 - y), rad = Math.min(4, bw / 2, h);
        var col = r.done >= r.target ? RED : '#e88a98';
        s += '<path d="M' + (x - bw / 2) + ' ' + base0 + 'V' + (y + rad) + 'Q' + (x - bw / 2) + ' ' + y + ' ' + (x - bw / 2 + rad) + ' ' + y + 'H' + (x + bw / 2 - rad) + 'Q' + (x + bw / 2) + ' ' + y + ' ' + (x + bw / 2) + ' ' + (y + rad) + 'V' + base0 + 'Z" fill="' + col + '"/>';
      } else if (r.done === 0 && r.d < t && r.base > 0) {
        s += '<text x="' + x + '" y="' + (base0 - 4) + '" text-anchor="middle" class="pu-miss">×</text>';
      }
      if (r.base > 0) s += '<line x1="' + (x - bw / 2 - 2) + '" x2="' + (x + bw / 2 + 2) + '" y1="' + yOf(r.target) + '" y2="' + yOf(r.target) + '" stroke="' + BLUE + '" stroke-width="2"/>';
      if (r.d === t) s += '<rect x="' + (x - slot / 2) + '" y="' + PT + '" width="' + slot + '" height="' + (base0 - PT) + '" fill="' + BLUE + '" opacity="0.07"/>';
    });
    return { svg: s, slot: slot, n: rows.length };
  }
  function readout(rows, r) {
    if (!r) return '';
    var t = today();
    if (r.d > t) return nice(r.d) + ': plan ' + r.base + '.';
    var line = nice(r.d) + ': ' + (r.done || 0) + ' done, target ' + r.target;
    if (r.target > r.base) line += ' (' + r.base + ' + ' + (r.target - r.base) + ' carried)';
    line += r.d === t ? '.' : (r.done >= r.target ? '. Hit it.' : '. ' + (r.target - (r.done || 0)) + ' carried on.');
    return line;
  }
  function wire(svg, rows, info, mode) {
    var out = svg.parentNode.querySelector('.pu-read');
    var pick = function (ev) {
      var b = svg.getBoundingClientRect(), x = (ev.clientX - b.left) * W / b.width;
      var i = mode === 'bar' ? Math.floor((x - PL) / info.slot) : Math.round((x - PL) / info.iw);
      i = Math.max(0, Math.min(rows.length - 1, i));
      out.textContent = readout(rows, rows[i]);
      if (mode === 'line') { var c = svg.querySelector('#pu-cx'); if (c) { var cx = PL + i * info.iw; c.setAttribute('x1', cx); c.setAttribute('x2', cx); c.setAttribute('visibility', 'visible'); } }
    };
    svg.addEventListener('pointermove', pick); svg.addEventListener('pointerdown', pick);
    svg.addEventListener('pointerleave', function () { var c = svg.querySelector('#pu-cx'); if (c) c.setAttribute('visibility', 'hidden'); });
  }
  function chartBox(title, legend, built, rows, mode, desc) {
    var box = el('div', 'pu-chart');
    var h = el('div', 'pu-chead'); h.appendChild(el('b', null, title));
    var lg = el('span', 'pu-legend');
    legend.forEach(function (l) { var k = el('span', null); var sw = el('i', 'pu-sw ' + l[0]); k.appendChild(sw); k.appendChild(document.createTextNode(l[1])); lg.appendChild(k); });
    h.appendChild(lg); box.appendChild(h);
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', desc);
    svg.innerHTML = built.svg; box.appendChild(svg);
    box.appendChild(el('p', 'pu-read', 'Tap the chart for a day.'));
    wire(svg, rows, built, mode);
    return box;
  }

  /* ---------- render ---------- */
  function render() {
    var t = today(), S = stats();
    var head = $('pu-sub'); if (head) head.textContent = MON[dt(t).getMonth()] + ': ' + base(t) + ' a day';
    var tg = S.t.target, dn = S.t.done || 0, left = Math.max(0, tg - dn);
    $('pu-target').textContent = loaded ? left : '…';
    $('pu-target-lab').textContent = !loaded ? 'Loading…' : left ? 'to go today' : 'done today';
    var note = !loaded ? '' : dn + ' of ' + tg + ' done.';
    if (loaded && S.owed) note += ' Includes ' + S.owed + ' carried over from earlier days.';
    if (loaded && S.ahead) note += ' You were ' + S.ahead + ' ahead, so today is lighter.';
    if (loaded && dn > tg) note += ' ' + (dn - tg) + ' banked for tomorrow.';
    $('pu-note').textContent = note;
    var pct = tg ? Math.min(100, Math.round(dn / tg * 100)) : 100;
    $('pu-bar').style.width = pct + '%';
    $('pu-today').classList.toggle('done', loaded && dn >= tg);
    var set = function (id, v) { var e = $(id); if (e) e.textContent = v; };
    set('pu-s-month', S.mDone); set('pu-s-plan', 'of ' + S.mPlan + ' this month');
    set('pu-s-streak', S.streak); set('pu-s-best', S.best); set('pu-s-total', S.total);
    var u = $('pu-undo'), cur = days[t]; if (u) u.disabled = !(cur && cur.sets && cur.sets.length && !cur.sets[cur.sets.length - 1].set);
    var cs = $('pu-start'), cb = $('pu-base'), cst = $('pu-step');
    if (cs && document.activeElement !== cs) cs.value = start();
    if (cb && document.activeElement !== cb) cb.value = cfg.base;
    if (cst && document.activeElement !== cst) cst.value = cfg.step;
    var pd = $('pu-pday'); if (pd) { pd.max = t; pd.min = start(); if (!pd.value) pd.value = add(t, -1) < start() ? t : add(t, -1); }
    renderCharts(); renderMax(); renderMs(S);
  }
  function renderCharts() {
    var box = $('pu-charts'); if (!box) return;
    var mk = view || monthKey(today());
    box.textContent = '';
    var nav = el('div', 'pu-mnav');
    var prev = el('button', null, '‹'), next = el('button', null, '›'), lab = el('b', null, MON[+mk.slice(5) - 1] + ' ' + mk.slice(0, 4));
    prev.type = next.type = 'button'; prev.setAttribute('aria-label', 'Previous month'); next.setAttribute('aria-label', 'Next month');
    prev.disabled = mk <= monthKey(start()); next.disabled = mk >= monthKey(today());
    prev.onclick = function () { var d = dt(mk + '-15'); d.setMonth(d.getMonth() - 1); view = iso(d).slice(0, 7); renderCharts(); };
    next.onclick = function () { var d = dt(mk + '-15'); d.setMonth(d.getMonth() + 1); view = iso(d).slice(0, 7); renderCharts(); };
    nav.appendChild(prev); nav.appendChild(lab); nav.appendChild(next); box.appendChild(nav);
    var rows = monthRows(mk);
    if (!rows.length) { box.appendChild(el('p', 'lede', 'Nothing to chart yet.')); return; }
    box.appendChild(heatmap(rows, mk));
    box.appendChild(chartBox('Running total', [['act', 'Done'], ['exp', 'Plan (incl. carry)']], cumChart(rows), rows, 'line', 'Running total of push-ups done this month against the plan'));
    box.appendChild(chartBox('Day by day', [['act', 'Done'], ['tgt', 'Target'], ['miss', 'Missed']], barChart(rows), rows, 'bar', 'Push-ups done each day against that day\'s target'));
    var tbl = el('details', 'pu-table'); tbl.appendChild(el('summary', null, 'Show as a table'));
    var tb = el('table'), hr = el('tr'); ['Day', 'Plan', 'Target', 'Done'].forEach(function (x) { hr.appendChild(el('th', null, x)); }); tb.appendChild(hr);
    rows.filter(function (r) { return r.d <= today(); }).slice().reverse().forEach(function (r) {
      var tr = el('tr'); [nice(r.d), r.base, r.target, r.done || 0].forEach(function (x) { tr.appendChild(el('td', null, String(x))); });
      if ((r.done || 0) < r.target && r.d < today()) tr.className = 'short';
      tb.appendChild(tr);
    });
    tbl.appendChild(tb); box.appendChild(tbl);
  }


  /* ---------- max test, heatmap, milestones (added 7 Dec) ---------- */
  function boom() { if (window.sheetBurst) window.sheetBurst(); }
  function maxList() { return Object.keys(maxes).sort().map(function (k) { return { d: k, n: +maxes[k].reps || 0 }; }); }
  function saveMax() {
    var n = Math.round(+$('pu-mn').value), t = today();
    if (!(n > 0) || n > 500) { msg('Type how many you managed in one go.'); return; }
    var prevBest = maxList().reduce(function (k, m) { return Math.max(k, m.n); }, 0);
    maxes[t] = { date: t, reps: n }; $('pu-mn').value = '';
    if (db) db.doc('pushups/max-' + t).set({ date: t, reps: n }).catch(function () { msg('Couldn\'t save the test.'); });
    save(t, n);
    msg(n > prevBest && prevBest ? 'New max: ' + n + ', up ' + (n - prevBest) + '. Added to today too.' : 'Saved ' + n + '. Added to today\'s total too.');
    if (n > prevBest) boom();
  }
  function renderMax() {
    var box = $('pu-max'); if (!box) return;
    box.textContent = '';
    var ms = maxList(), last = ms[ms.length - 1], t = today();
    var dueIn = last ? 14 - Math.round((dt(t) - dt(last.d)) / 864e5) : 0;
    var h = el('div', 'pu-chead'); h.appendChild(el('b', null, 'Max test'));
    h.appendChild(el('span', 'pu-due' + (dueIn <= 0 ? ' on' : ''), last && last.d === t ? 'Done today' : dueIn <= 0 ? 'Due today' : 'Next in ' + dueIn + ' day' + (dueIn === 1 ? '' : 's')));
    box.appendChild(h);
    box.appendChild(el('p', 'lede', 'Every two weeks: as many as you can in one go, good form, no rests. It\'s the clearest sign you\'re getting stronger.'));
    if (ms.length) {
      var row = el('div', 'pu-maxes'), top = ms.reduce(function (k, m) { return Math.max(k, m.n); }, 1);
      ms.slice(-8).forEach(function (m, i, a) {
        var c = el('div'), bar = el('i'); bar.style.height = Math.max(6, Math.round(m.n / top * 70)) + 'px';
        c.appendChild(el('b', null, String(m.n))); c.appendChild(bar);
        var prev = i ? a[i - 1].n : null; c.appendChild(el('small', null, nice(m.d).slice(4) + (prev != null ? (m.n >= prev ? ' +' : ' ') + (m.n - prev) : '')));
        row.appendChild(c);
      });
      box.appendChild(row);
    }
    if (!(last && last.d === t)) {
      var r = el('div', 'pu-row'), inp = el('input'); inp.id = 'pu-mn'; inp.type = 'number'; inp.setAttribute('inputmode', 'numeric'); inp.min = 1; inp.max = 500; inp.placeholder = 'Reps in one go'; inp.setAttribute('aria-label', 'Max reps in one go');
      var b = el('button', 'primary', 'Save test'); b.type = 'button'; b.addEventListener('click', saveMax);
      r.appendChild(inp); r.appendChild(b); box.appendChild(r);
    }
  }
  function heatmap(rows, mk) {
    var box = el('div', 'pu-chart'), h = el('div', 'pu-chead'); h.appendChild(el('b', null, 'Calendar'));
    var lg = el('span', 'pu-legend');
    [['h0', 'Missed'], ['h1', 'Some'], ['h2', 'Hit'], ['h3', 'Beat it']].forEach(function (l) { var k = el('span'); k.appendChild(el('i', 'pu-hk ' + l[0])); k.appendChild(document.createTextNode(l[1])); lg.appendChild(k); });
    h.appendChild(lg); box.appendChild(h);
    var g = el('div', 'pu-heat'), t = today();
    ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach(function (d) { g.appendChild(el('span', 'pu-dow', d)); });
    var lead = (dt(mk + '-01').getDay() + 6) % 7; for (var i = 0; i < lead; i++) g.appendChild(el('span', 'pu-blank'));
    var byD = {}; rows.forEach(function (r) { byD[r.d] = r; });
    for (var k = 1; k <= daysIn(mk); k++) {
      var d = mk + '-' + ('0' + k).slice(-2), r = byD[d], c = el('span', 'pu-cell', String(k)), cls = 'fut';
      if (r && d <= t && r.base > 0) { var dn = r.done || 0; cls = dn === 0 ? (d < t ? 'h0' : 'tod') : dn < r.target ? 'h1' : dn > r.target ? 'h3' : 'h2'; c.title = nice(d) + ': ' + dn + ' of ' + r.target; }
      else if (d < start()) cls = 'pre';
      c.className = 'pu-cell ' + cls + (d === t ? ' today' : '') + (maxes[d] ? ' max' : '');
      g.appendChild(c);
    }
    box.appendChild(g);
    box.appendChild(el('p', 'pu-read', maxList().length ? 'A star marks a max test day.' : ''));
    return box;
  }
  var MS = [
    ['first', '💪', 'First day logged', function (S) { return S.total > 0; }],
    ['t100', '💯', '100 total', function (S) { return S.total >= 100; }],
    ['t500', '🥉', '500 total', function (S) { return S.total >= 500; }],
    ['t1000', '🥈', '1,000 total', function (S) { return S.total >= 1000; }],
    ['t2500', '🥇', '2,500 total', function (S) { return S.total >= 2500; }],
    ['t5000', '🏆', '5,000 total', function (S) { return S.total >= 5000; }],
    ['t10000', '👑', '10,000 total', function (S) { return S.total >= 10000; }],
    ['d50', '🔥', '50 in a day', function (S) { return S.best >= 50; }],
    ['d100', '🚀', '100 in a day', function (S) { return S.best >= 100; }],
    ['s7', '📅', 'A week on track', function (S) { return S.streak >= 7; }],
    ['s30', '🗓️', 'A month on track', function (S) { return S.streak >= 30; }],
    ['m30', '⭐', '30 in one go', function (S) { return S.max >= 30; }],
    ['m50', '🌟', '50 in one go', function (S) { return S.max >= 50; }]
  ];
  function renderMs(S) {
    var box = $('pu-ms'); if (!box || !loaded) return;
    S.max = maxList().reduce(function (k, m) { return Math.max(k, m.n); }, 0);
    var seen = {}; try { seen = JSON.parse(localStorage.getItem('pu-ms') || '{}'); } catch (e) {}
    var got = MS.filter(function (m) { return m[3](S); }), fresh = got.filter(function (m) { return !seen[m[0]]; });
    box.textContent = '';
    var h = el('div', 'pu-chead'); h.appendChild(el('b', null, 'Milestones')); h.appendChild(el('span', 'pu-legend', got.length + ' of ' + MS.length)); box.appendChild(h);
    var row = el('div', 'pu-ms');
    MS.forEach(function (m) { var on = got.indexOf(m) >= 0, c = el('span', 'pu-badge' + (on ? ' on' : '') + (fresh.indexOf(m) >= 0 ? ' fresh' : '')); c.appendChild(el('i', null, on ? m[1] : '🔒')); c.appendChild(document.createTextNode(m[2])); row.appendChild(c); });
    box.appendChild(row);
    if (fresh.length) { fresh.forEach(function (m) { seen[m[0]] = 1; }); try { localStorage.setItem('pu-ms', JSON.stringify(seen)); } catch (e) {} if (S.total > 0) { boom(); msg('Milestone: ' + fresh.map(function (m) { return m[2]; }).join(', ') + '!'); } }
  }
  (function mount() {
    var st = root.querySelector('.pu-stats');
    var mx = el('div', 'pu-box'); mx.id = 'pu-max'; st.parentNode.insertBefore(mx, st.nextSibling);
    var ch = $('pu-charts'), ms = el('div', 'pu-box'); ms.id = 'pu-ms'; ch.parentNode.insertBefore(ms, ch.nextSibling);
  })();

  /* ---------- controls ---------- */
  Array.prototype.forEach.call(root.querySelectorAll('[data-add]'), function (b) {
    b.addEventListener('click', function () { save(today(), +b.getAttribute('data-add')); msg(''); });
  });
  $('pu-addc').addEventListener('click', function () {
    var n = Math.round(+$('pu-n').value); if (!(n > 0) || n > 1000) { msg('Type a number of push-ups first.'); return; }
    save(today(), n); $('pu-n').value = ''; msg('');
  });
  $('pu-undo').addEventListener('click', function () { save(today(), 0, 'undo'); });
  $('pu-psave').addEventListener('click', function () {
    var d = $('pu-pday').value, n = Math.round(+$('pu-pn').value);
    if (!d || d > today() || d < start()) { msg('Pick a day between your start date and today.'); return; }
    if (!(n >= 0) || n > 2000 || $('pu-pn').value === '') { msg('Type how many you did that day.'); return; }
    save(d, n, 'set'); $('pu-pn').value = ''; msg('Saved ' + n + ' for ' + nice(d) + '.');
  });
  $('pu-csave').addEventListener('click', function () {
    var s = $('pu-start').value, b = Math.round(+$('pu-base').value), st = Math.round(+$('pu-step').value);
    if (!s || !(b >= 0) || !(st >= 0)) { msg('Check the settings.'); return; }
    saveCfg({ start: s, base: b, step: st }); msg('Settings saved.');
  });

  render();
  if (!window.claude || typeof window.claude.use !== 'function') { $('pu-target-lab').textContent = 'Open in Claude to log'; return; }
  var timer = setTimeout(function () { if (!loaded) { loaded = true; render(); msg('Couldn\'t load your log right now.'); } }, 10000);
  window.claude.use('db').then(function (d) {
    if (!d) { clearTimeout(timer); $('pu-target-lab').textContent = 'Sign in to log'; return; }
    db = d;
    db.collection('pushups').onSnapshot(function (snap) {
      var nd = {}, nc = null, nm = {};
      snap.docs.forEach(function (x) { var v = x.data() || {}; if (x.id === 'config') nc = v; else if (/^max-\d{4}-\d\d-\d\d$/.test(x.id)) nm[x.id.slice(4)] = v; else if (/^d-\d{4}-\d\d-\d\d$/.test(x.id)) nd[x.id.slice(2)] = v; });
      if (nc) cfg = Object.assign({ base: 20, step: 5 }, nc);
      if (!busy) days = nd; maxes = nm;
      clearTimeout(timer); loaded = true; render();
      if (!nc && !cfg.start && (!snap.metadata || !snap.metadata.fromCache)) saveCfg({ start: today() });
    }, function () { clearTimeout(timer); loaded = true; render(); msg('Couldn\'t load your log right now.'); });
  }).catch(function () {});
})();

/* Training Hub loader: pulls in the calisthenics page (train.css, train-data.js, train.js) */
(function () {
  var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'train.css'; document.head.appendChild(l);
  var a = document.createElement('script'); a.src = 'train-data.js';
  a.onload = function () { var b = document.createElement('script'); b.src = 'train.js'; document.body.appendChild(b); };
  document.body.appendChild(a);
})();
