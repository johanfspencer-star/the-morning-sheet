/* Climbing Log: sessions, climbs, attempts, grades, gyms and walls.
   Data: db climbstate/me {venues:[{id,name,walls:[{id,name,angle}],colours:[{name,hex,g}]}], last}, climbsess/s-<ts> {date, ts, venue, vname, dur, feel, climbs:[{id,ts,g,wall,col,tags,att,fails}]}
   att is a string of attempts in order: f = fell, s = sent. A send on the first go is a flash.
   Draft workouts live in the browser and in climbstate/draft, so a reload cannot lose them. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function today() { return iso(new Date()); }
  function dt(s) { return new Date(s + 'T12:00:00'); }
  function addDays(s, n) { var d = dt(s); d.setDate(d.getDate() + n); return iso(d); }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function nice(s) { var d = dt(s); return DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  /* ---------- the grade ladder: one numeric index, V grades with approximate Font ---------- */
  var LADDER = [['VB', '3'], ['V0', '4'], ['V1', '5'], ['V2', '5+'], ['V3', '6A'], ['V4', '6B'], ['V5', '6C'], ['V6', '7A'], ['V7', '7A+'], ['V8', '7B'], ['V9', '7C'], ['V10', '7C+']];
  function gl(i) { return LADDER[i] ? LADDER[i][0] : '?'; }
  var TAGS = [['Holds', ['crimpy', 'slopers', 'pinches', 'jugs', 'pockets']], ['Style', ['slab', 'overhang', 'roof', 'compression', 'dyno', 'mantle', 'heel hook', 'toe hook', 'technical', 'powerful', 'endurance']]];
  var FAILS = ['pumped', 'could not do the move', 'scared', 'wrong beta', 'slipped', 'other'];
  var ANGLES = ['slab', 'vertical', 'slight overhang', 'overhang', 'roof', 'cave'];

  /* a climb's outcome from its attempts */
  function outcome(c) { var a = c.att || ''; if (a.indexOf('s') < 0) return 'proj'; return a.charAt(0) === 's' ? 'flash' : 'send'; }
  function tries(c) { var a = c.att || '', i = a.indexOf('s'); return i < 0 ? a.length : i + 1; }
  var OUT = { flash: 'Flash', send: 'Sent', proj: 'Not yet' };

  /* ---------- state ---------- */
  var db = null, loaded = false, V = null, sessions = [], saving = false, remoteDraft = null, remoteSeen = false, lastPushed = 0, finishing = false, draftTimer = null, cleaned = {};
  function defaults() { return { v: 1, venues: [{ id: 'v-demo', name: 'Demo Gym', walls: [], colours: [] }], last: 'v-demo' }; }
  function me() { if (!V) V = defaults(); return V; }
  function venue(id) { var vs = me().venues, f = null; vs.forEach(function (x) { if (x.id === id) f = x; }); return f || vs[0]; }
  function saveMe() { if (!db) return; saving = true; db.doc('climbstate/me').set(me()).then(function () { saving = false; }, function () { saving = false; toast('Could not save that. Try again.'); }); }

  var draft = null; try { draft = JSON.parse(lsGet('cl-draft') || 'null'); } catch (e) { draft = null; }
  var draftUpd = +(lsGet('cl-draft-upd') || 0) || 0;
  if (draft && draft.date !== today() && dt(today()) - dt(draft.date) > 86400000 * 1.5) draft = null;
  var cur = null; try { cur = JSON.parse(lsGet('cl-cur') || 'null'); } catch (e) { cur = null; }
  function pushDraft(now) {
    if (!db) return; clearTimeout(draftTimer);
    function go() { lastPushed = draftUpd; if (draft) db.doc('climbstate/draft').set({ d: JSON.stringify({ s: draft, c: cur }), upd: draftUpd }).catch(function () {}); else db.doc('climbstate/draft').delete().catch(function () {}); }
    if (now) go(); else draftTimer = setTimeout(go, 500);
  }
  function saveDraft() { draftUpd = Date.now(); lsSet('cl-draft', draft ? JSON.stringify(draft) : null); lsSet('cl-cur', cur ? JSON.stringify(cur) : null); lsSet('cl-draft-upd', String(draftUpd)); pushDraft(false); }
  document.addEventListener('visibilitychange', function () { if (document.hidden && lastPushed !== draftUpd) pushDraft(true); });
  window.addEventListener('pagehide', function () { if (lastPushed !== draftUpd) pushDraft(true); });
  function reconcileDraft() {
    if (finishing) return;
    var r = remoteDraft, rd = null, rc = null;
    if (r && r.d) { try { var o = JSON.parse(r.d); rd = o.s; rc = o.c; } catch (e) { rd = null; } }
    if (rd && sessions.some(function (x) { return x._id === 's-' + rd.ts; })) { if (db && !cleaned[rd.ts]) { cleaned[rd.ts] = 1; db.doc('climbstate/draft').delete().catch(function () {}); } rd = null; }
    if (rd && (r.upd || 0) > draftUpd) { var had = !!draft; draft = rd; cur = rc; draftUpd = r.upd; lastPushed = draftUpd; lsSet('cl-draft', JSON.stringify(draft)); lsSet('cl-cur', cur ? JSON.stringify(cur) : null); lsSet('cl-draft-upd', String(draftUpd)); if (!had) toast('Your session is back where you left it.'); }
    else if (draft && !rd && remoteSeen && lastPushed !== draftUpd && !sessions.some(function (x) { return x._id === 's-' + draft.ts; })) pushDraft(true);
  }

  var wake = null;
  function keepAwake() { try { if (navigator.wakeLock && !wake) navigator.wakeLock.request('screen').then(function (w) { wake = w; w.addEventListener('release', function () { wake = null; }); }, function () {}); } catch (e) {} }
  function releaseAwake() { try { if (wake) wake.release(); } catch (e) {} wake = null; }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && draft) keepAwake(); });
  var toastT; function toast(msg) { var t = $('cl-toast'); if (!t) return; t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2600); }

  /* ---------- view skeleton ---------- */
  var view = el('div', 'page'); view.id = 'climbview'; view.setAttribute('aria-label', 'Climbing Log');
  view.innerHTML = '<header class="trtop"><a class="back" href="#sheet">Back to the Morning Sheet</a><h1>The<br>Climbing Log</h1><p>Log every climb, see what you flash and what beats you, and learn each wall.</p></header>' +
    '<div class="jbstats" id="cl-stats"></div>' +
    '<nav class="trtabs cl-tabs" id="cl-tabs" role="tablist"><button type="button" role="tab" data-t="log">Log</button><button type="button" role="tab" data-t="stats">Stats</button><button type="button" role="tab" data-t="gyms">Gyms</button></nav>' +
    '<div class="trmain" id="cl-main" aria-live="polite"></div><div class="tr-toast" id="cl-toast" role="status"></div>';
  document.body.appendChild(view);
  var tab = lsGet('cl-tab') || 'log', runMenu = false, addWall = '', addCol = '', addG = null, addTags = [], statVenue = '', clockInt = null;
  $('cl-tabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; lsSet('cl-tab', tab); runMenu = false; renderAll(); });
  function open() { return document.body.classList.contains('cl-on'); }
  function route() { var on = location.hash === '#climb'; document.body.classList.toggle('cl-on', on); if (on) { window.scrollTo(0, 0); renderAll(); } }
  window.addEventListener('hashchange', route);

  /* ---------- numbers ---------- */
  function allClimbs() { var out = []; sessions.forEach(function (s) { (s.climbs || []).forEach(function (c) { out.push({ c: c, s: s }); }); }); return out; }
  function monthStart() { return today().slice(0, 8) + '01'; }
  function hardest(list, o) { var b = -1; list.forEach(function (x) { if (outcome(x.c) === o || (o === 'send' && outcome(x.c) === 'flash')) b = Math.max(b, x.c.g); }); return b; }
  function renderStats() {
    var all = allClimbs(), ms = monthStart(), n = sessions.filter(function (s) { return s.date >= ms; }).length;
    var hf = hardest(all, 'flash'), hs = hardest(all, 'send'), sends = all.filter(function (x) { return outcome(x.c) !== 'proj'; }).length;
    var h = $('cl-stats'); if (h) h.innerHTML = '<div><b>' + n + '</b><span>Sessions this month</span></div><div><b>' + sends + '</b><span>Sends logged</span></div><div><b>' + (hf < 0 ? '-' : gl(hf)) + '</b><span>Hardest flash</span></div><div><b>' + (hs < 0 ? '-' : gl(hs)) + '</b><span>Hardest send</span></div>';
    var c = $('cl-card-stats'); if (c) c.innerHTML = '<div><b>' + n + '</b><span>Sessions this month</span></div><div><b>' + (hf < 0 ? '-' : gl(hf)) + '</b><span>Hardest flash</span></div><div><b>' + (hs < 0 ? '-' : gl(hs)) + '</b><span>Hardest send</span></div>';
    var b = $('cl-card-btn'); if (b) b.textContent = draft ? 'Session in progress' : loaded ? 'Open' : '…';
  }

  /* ---------- Example room map for the demo gym. Each wall: [type, x, y, w, h, where, label position] on a 960 x 960 canvas ---------- */
  var WT = { slab: ['Slab', '#bfe3b4'], slabover: ['Slab and overhang', '#d6e49e'], flat: ['Flat', '#e6e2d6'], flatish: ['Flat-ish', '#c3d6ea'], over: ['Overhang', '#f6c28e'], shelf: ['Shelf overhang', '#ec9f68'], compflat: ['Comp style flat', '#9fc0f0'], compsuper: ['Comp style super overhang', '#e57c7c'], cave: ['Cave', '#c8b2e6'], cavex: ['Cave, extra overhang', '#a384d6'], circuit: ['Circuit boards', '#8fd6cc'], moon: ['Moonboards', '#6fbfc9'] };
  var ROOMS = { 'v-demo': [{ id: 'r1', name: 'Room 1', w: 960, h: 960, walls: [
    ['circuit', 203, 24, 25, 132, 'Far top left'],
    ['circuit', 242, 25, 159, 29, 'Top edge, left'],
    ['slab', 203, 171, 25, 160, 'Left edge, upper'],
    ['flat', 203, 347, 25, 308, 'Left edge, middle'],
    ['flatish', 203, 667, 21, 260, 'Left edge, bottom'],
    ['moon', 440, 28, 310, 25, 'Top edge, right'],
    ['flat', 775, 28, 19, 144, 'Top right, upright'],
    ['over', 736, 187, 65, 20, 'Right side, small'],
    ['over', 748, 221, 51, 172, 'Right side, upper'],
    ['slabover', 301, 127, 216, 18, 'Above the cave'],
    ['slab', 301, 152, 20, 170, 'Left of the cave'],
    ['cave', 333, 154, 188, 168, 'The cave', [365, 184]],
    ['cavex', 388, 222, 105, 96, 'Back of the cave'],
    ['flat', 292, 405, 62, 24, 'Left block, top'],
    ['shelf', 290, 436, 26, 224, 'Left block, outer side'],
    ['flat', 329, 442, 27, 189, 'Left block, inner side'],
    ['flat', 291, 671, 25, 135, 'Left block, lower outer'],
    ['shelf', 332, 645, 24, 160, 'Left block, lower inner'],
    ['flat', 372, 774, 298, 29, 'Bottom, upper row'],
    ['compsuper', 290, 820, 389, 28, 'Bottom edge'],
    ['flat', 411, 397, 16, 49, 'Right block, top left'],
    ['flat', 433, 394, 243, 19, 'Right block, top'],
    ['shelf', 433, 424, 182, 18, 'Right block, under the top'],
    ['shelf', 622, 419, 17, 210, 'Right block, left side'],
    ['flat', 650, 421, 30, 201, 'Right block, right side'],
    ['flat', 625, 636, 52, 21, 'Right block, bottom'],
    ['flat', 770, 468, 32, 125, 'Right edge, upper'],
    ['over', 770, 607, 34, 126, 'Right edge, middle'],
    ['compflat', 766, 746, 40, 191, 'Right edge, bottom']
  ] }] };
  var WCACHE = {};
  function roomWalls(v) {
    if (WCACHE[v.id]) return WCACHE[v.id]; var out = [];
    (ROOMS[v.id] || []).forEach(function (r) { r.walls.forEach(function (a, i) { var t = WT[a[0]]; out.push({ id: r.id + '-' + (i + 1), n: i + 1, rid: r.id, room: r.name, type: a[0], x: a[1], y: a[2], w: a[3], h: a[4], where: a[5], lp: a[6] || null, angle: t[0], name: r.name + ' · ' + (i + 1) + ' ' + t[0] }); }); });
    return (WCACHE[v.id] = out);
  }
  function allWalls(v) { return (v.walls || []).concat(roomWalls(v)); }
  function wallById(v, id) { var f = null; if (id) allWalls(v).forEach(function (w) { if (w.id === id) f = w; }); return f; }
  var PALETTE = [{ name: 'Red', hex: '#e5384f' }, { name: 'Orange', hex: '#f08a24' }, { name: 'Yellow', hex: '#c9a400' }, { name: 'Green', hex: '#19a85c' }, { name: 'Light blue', hex: '#5ec0f2' }, { name: 'Dark blue', hex: '#1e3fa8' }, { name: 'Purple', hex: '#8a4fd0' }, { name: 'Pink', hex: '#e0559f' }, { name: 'Black', hex: '#222222' }, { name: 'White', hex: '#8f8f86' }];
  var FAR = [[10, 'Off the floor'], [25, 'A quarter up'], [50, 'Halfway'], [75, 'Nearly there'], [90, 'Last move']];
  function farTxt(v) { var t = ''; FAR.forEach(function (a) { if (v >= a[0]) t = a[1].toLowerCase(); }); return t; }
  var ZOOMS = [1, 1.8, 2.6], mapZoomI = 0, mapRoom = 0, mapSc = { x: 0, y: 0 }, hmMetric = 'n', hmWall = '';
  var HM = [['n', 'Climbs'], ['f', 'Flash rate'], ['s', 'Send rate'], ['h', 'Hardest send']];

  function roomBox(v, rm) { var x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; roomWalls(v).forEach(function (w) { if (w.rid !== rm.id) return; x0 = Math.min(x0, w.x); y0 = Math.min(y0, w.y); x1 = Math.max(x1, w.x + w.w); y1 = Math.max(y1, w.y + w.h); }); return [x0 - 14, y0 - 14, x1 - x0 + 28, y1 - y0 + 28]; }
  var NS = 'http://www.w3.org/2000/svg';
  function sv(tag, a) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); return e; }
  /* the tappable room: o.sel = picked wall id, o.style(w) = {fill, dash}, o.tap(w), o.hl = fill the picked wall yellow */
  function mapBox(v, rm, o) {
    var box = el('div', 'cl-map'), bar = el('div', 'cl-mapbar'); bar.appendChild(el('span', null, rm.name));
    var zo = el('button', 'tr-link', 'Smaller'), zi = el('button', 'tr-link', 'Bigger'); zo.type = 'button'; zi.type = 'button'; zo.disabled = mapZoomI <= 0; zi.disabled = mapZoomI >= ZOOMS.length - 1;
    zo.addEventListener('click', function () { mapZoomI = Math.max(0, mapZoomI - 1); renderAll(); }); zi.addEventListener('click', function () { mapZoomI = Math.min(ZOOMS.length - 1, mapZoomI + 1); renderAll(); });
    bar.appendChild(zo); bar.appendChild(zi); box.appendChild(bar);
    var sc = el('div', 'cl-mapscroll'), s = sv('svg', { viewBox: roomBox(v, rm).join(' '), 'class': 'cl-svg', role: 'group', 'aria-label': rm.name + ' map' }); s.style.width = (100 * ZOOMS[mapZoomI]) + '%';
    var ws = roomWalls(v).filter(function (w) { return w.rid === rm.id; }).sort(function (a, b) { return b.w * b.h - a.w * a.h; });
    var isOn = o.isSel || function (w) { return o.sel === w.id; };
    var order = ws.filter(function (w) { return !isOn(w); }).concat(ws.filter(isOn));
    order.forEach(function (w) {
      var st = o.style(w), on = isOn(w), g = sv('g', { 'class': 'cl-w' + (on ? ' sel' : ''), tabindex: '0', role: 'button', 'aria-label': 'Wall ' + w.n + ', ' + w.angle + (on ? ', picked' : '') });
      g.appendChild(sv('rect', { x: w.x - 5, y: w.y - 5, width: w.w + 10, height: w.h + 10, fill: 'transparent' }));
      g.appendChild(sv('rect', { x: w.x, y: w.y, width: w.w, height: w.h, rx: 3, fill: on && o.hl ? (o.hlc || '#ffcc33') : st.fill, stroke: w.type === 'cavex' ? '#e5384f' : '#111', 'stroke-width': on ? 7 : 2.5, 'stroke-dasharray': w.type === 'cavex' ? '7 5' : (st.dash || 'none') }));
      if (o.badge && o.badge(w)) g.appendChild(sv('circle', { cx: w.x + 3, cy: w.y + 3, r: 11, fill: '#2f7fe0', stroke: '#fff', 'stroke-width': 3 }));
      var fs = Math.max(14, Math.min(22, Math.min(w.w, w.h))), lp = w.lp || [w.x + w.w / 2, w.y + w.h / 2];
      var tx = sv('text', { x: lp[0], y: lp[1], 'font-size': fs, 'text-anchor': 'middle', 'dominant-baseline': 'central' }); tx.textContent = w.n; g.appendChild(tx);
      g.addEventListener('click', function () { o.tap(w); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.tap(w); } });
      s.appendChild(g);
    });
    sc.appendChild(s); box.appendChild(sc);
    sc.addEventListener('scroll', function () { mapSc.x = sc.scrollLeft; mapSc.y = sc.scrollTop; });
    setTimeout(function () { sc.scrollLeft = mapSc.x; sc.scrollTop = mapSc.y; }, 0);
    return box;
  }
  function legend(v) {
    var d = el('div', 'cl-legend'), seen = {};
    roomWalls(v).forEach(function (w) { if (seen[w.type]) return; seen[w.type] = 1; var sp = el('span'), i = el('i'); i.style.background = WT[w.type][1]; sp.appendChild(i); sp.appendChild(document.createTextNode(WT[w.type][0])); d.appendChild(sp); });
    return d;
  }
  function mapPicker(v) {
    var rooms = ROOMS[v.id], rm = rooms[Math.min(mapRoom, rooms.length - 1)], w = wallById(v, addWall), box = el('div', 'cl-pick');
    box.appendChild(el('p', 'cl-lab', resetMode ? 'Tap every wall the gym has reset' : 'Wall: tap where you are'));
    if (rooms.length > 1) box.appendChild(chipRow(rooms.map(function (r, i) { return { v: i, t: r.name }; }), mapRoom, function (i) { mapRoom = i; renderAll(); }));
    box.appendChild(mapBox(v, rm, {
      sel: addWall, hl: true, hlc: resetMode ? '#7fd3ff' : '#ffcc33', isSel: resetMode ? function (x) { return resetSel.indexOf(x.id) >= 0; } : null,
      badge: function (x) { return isFresh(x.id); }, style: function (x) { return { fill: WT[x.type][1] }; },
      tap: function (x) { if (resetMode) { var k = resetSel.indexOf(x.id); if (k >= 0) resetSel.splice(k, 1); else resetSel.push(x.id); } else addWall = addWall === x.id ? '' : x.id; renderAll(); }
    }));
    var info = el('div', 'cl-wallinfo');
    if (resetMode) {
      info.appendChild(el('b', null, resetSel.length + ' wall' + (resetSel.length === 1 ? '' : 's') + ' picked'));
      info.appendChild(el('span', null, 'Fresh walls start with a clean slate for matching, and your old climbs stay in the stats.'));
      var row = el('div', 'tr-finrow'), ok = el('button', 'tr-btn go', 'Mark as fresh'); ok.type = 'button'; ok.disabled = !resetSel.length;
      ok.addEventListener('click', function () { var n = resetSel.length; doReset(resetSel); resetSel = []; resetMode = false; toast(n + ' wall' + (n === 1 ? '' : 's') + ' marked as fresh.'); renderAll(); });
      var no = el('button', 'tr-btn', 'Cancel'); no.type = 'button'; no.addEventListener('click', function () { resetMode = false; resetSel = []; renderAll(); });
      row.appendChild(ok); row.appendChild(no); info.appendChild(row);
    } else if (w) { info.appendChild(el('b', null, 'Wall ' + w.n + ' · ' + w.angle + (isFresh(w.id) ? ' · fresh set' : ''))); info.appendChild(el('span', null, w.room + ', ' + w.where)); } else info.appendChild(el('span', null, 'No wall picked. Tap one on the map, or skip it if you are not sure.'));
    box.appendChild(info); box.appendChild(legend(v));
    if (!resetMode) {
      var ch = el('button', 'tr-link', 'Gym changed some walls? Mark several as fresh'); ch.type = 'button'; ch.addEventListener('click', function () { resetMode = true; resetSel = []; addWall = ''; renderAll(); }); box.appendChild(ch);
      var ls = el('details', 'tr-more'); ls.appendChild(el('summary', null, 'Pick from a list instead'));
      var sel = el('select'); sel.setAttribute('aria-label', 'Wall'); var o0 = el('option', null, 'Not sure'); o0.value = ''; sel.appendChild(o0);
      roomWalls(v).forEach(function (x) { var op = el('option', null, x.n + ' · ' + x.angle + ' (' + x.where + ')'); op.value = x.id; sel.appendChild(op); });
      sel.value = addWall; sel.addEventListener('change', function () { addWall = sel.value; renderAll(); }); ls.appendChild(sel); box.appendChild(ls);
    }
    return box;
  }

  /* ---------- room map as a heat map in Stats ---------- */
  function wallStat(list, id) {
    var o = { n: 0, f: 0, s: 0, goes: 0, h: -1, far: [], fails: {}, notes: [] };
    list.forEach(function (x) { var c = x.c; if (c.wall !== id) return; var oc = outcome(c); o.n++; o.goes += tries(c); if (oc === 'flash') o.f++; if (oc !== 'proj') { o.s++; o.h = Math.max(o.h, c.g); } else if (c.far) o.far.push(c.far); (c.fails || []).forEach(function (r) { o.fails[r] = (o.fails[r] || 0) + 1; }); if (c.note) o.notes.push({ d: x.s.date, t: c.note }); });
    return o;
  }
  function heat(t) { t = Math.max(0, Math.min(1, t)); var a = [240, 238, 228], b = [22, 160, 90]; return 'rgb(' + a.map(function (x, i) { return Math.round(x + (b[i] - x) * t); }).join(',') + ')'; }
  function hmVal(o, mx, mh) { if (!o.n) return null; if (hmMetric === 'n') return o.n / mx; if (hmMetric === 'f') return o.f / o.n; if (hmMetric === 's') return o.s / o.n; return o.h < 0 ? null : (o.h + 1) / (mh + 1); }
  function heatCard(v, list) {
    if (!list.length) return null;
    var rooms = ROOMS[v.id], rm = rooms[Math.min(mapRoom, rooms.length - 1)], ws = roomWalls(v), st = {}, mx = 1, mh = 0;
    ws.forEach(function (w) { st[w.id] = wallStat(list, w.id); mx = Math.max(mx, st[w.id].n); mh = Math.max(mh, st[w.id].h); });
    var c = el('div', 'tr-cbox'), tried = ws.filter(function (w) { return st[w.id].n; }).length; c.appendChild(el('h3', null, v.name + ' room map'));
    c.appendChild(el('p', 'tr-note', 'Walls tried: ' + tried + ' of ' + ws.length + '. Darker green means more. Dashed walls have nothing yet. Tap a wall for its story.'));
    c.appendChild(chipRow(HM.map(function (h) { return { v: h[0], t: h[1] }; }), hmMetric, function (k) { hmMetric = k; renderAll(); }));
    if (rooms.length > 1) c.appendChild(chipRow(rooms.map(function (r, i) { return { v: i, t: r.name }; }), mapRoom, function (i) { mapRoom = i; renderAll(); }));
    c.appendChild(mapBox(v, rm, { sel: hmWall, style: function (w) { var x = hmVal(st[w.id], mx, mh); return x == null ? { fill: '#f7f6f0', dash: '6 5' } : { fill: heat(x) }; }, tap: function (w) { hmWall = hmWall === w.id ? '' : w.id; renderAll(); } }));
    var gr = el('div', 'cl-gradrow'); gr.appendChild(el('span', null, 'Less')); gr.appendChild(el('div', 'cl-grad')); gr.appendChild(el('span', null, 'More')); c.appendChild(gr);
    var w = wallById(v, hmWall), d = el('div', 'cl-wallinfo');
    if (w) {
      var o = st[w.id]; d.appendChild(el('b', null, 'Wall ' + w.n + ' · ' + w.angle));
      if (!o.n) d.appendChild(el('span', null, 'Nothing logged here yet.'));
      else {
        var lines = [o.n + ' climb' + (o.n === 1 ? '' : 's') + ', ' + o.goes + ' go' + (o.goes === 1 ? '' : 's') + ' in total', 'Flashed ' + o.f + ', sent ' + o.s + ' (' + pct(o.s, o.n) + ')', o.h >= 0 ? 'Hardest send: ' + gl(o.h) : 'No sends here yet'];
        if (o.far.length) lines.push('When you do not send it you usually get ' + farTxt(o.far.reduce(function (a, b) { return a + b; }, 0) / o.far.length));
        var fr = Object.keys(o.fails).sort(function (a, b) { return o.fails[b] - o.fails[a]; })[0]; if (fr) lines.push('Most common fall: ' + fr);
        lines.forEach(function (t) { d.appendChild(el('span', null, t)); });
        if (o.notes.length) { var ln = o.notes.sort(function (a, b) { return a.d < b.d ? -1 : 1; })[o.notes.length - 1]; d.appendChild(el('span', null, 'Latest note (' + nice(ln.d) + '): ' + ln.t)); }
      }
    } else d.appendChild(el('span', null, 'No wall picked.'));
    c.appendChild(d);
    var q = ws.filter(function (x) { return st[x.id].n >= 3; }).sort(function (a, b) { return st[b.id].s / st[b.id].n - st[a.id].s / st[a.id].n || st[b.id].n - st[a.id].n; });
    var lab = function (x) { return 'wall ' + x.n + ', ' + x.angle.toLowerCase() + ' (' + st[x.id].s + ' of ' + st[x.id].n + ' sent)'; };
    if (q.length) { c.appendChild(el('p', null, 'Friendliest wall so far: ' + lab(q[0]))); if (q.length > 1) c.appendChild(el('p', null, 'Toughest wall so far: ' + lab(q[q.length - 1]))); }
    else c.appendChild(el('p', 'tr-note', 'Once a wall has three or more climbs, your friendliest and toughest walls show up here.'));
    return c;
  }

  /* ---------- have I done this one before? A problem is a wall plus a hold colour ---------- */
  function pastClimbs() {
    var out = allClimbs().map(function (x) { return { c: x.c, d: x.s.date, ts: x.c.ts || 0 }; });
    if (draft) draft.climbs.forEach(function (c) { out.push({ c: c, d: draft.date, ts: c.ts || 0 }); });
    return out;
  }
  /* the gym resets walls now and then: a reset wall only matches climbs logged after the reset */
  var resetMode = false, resetSel = [];
  function resets() { var m = me(); return m.resets || (m.resets = {}); }
  function resetTs(id) { return resets()[id] || 0; }
  function isFresh(id) { return resetTs(id) && Date.now() - resetTs(id) < 14 * 86400000; }
  function doReset(ids) { var t = Date.now(); ids.forEach(function (id) { resets()[id] = t; }); saveMe(); }
  function probs(wallId) {
    var map = {}, list = [], rt = resetTs(wallId); list.old = 0;
    if (!wallId) return list;
    pastClimbs().forEach(function (x) {
      var c = x.c; if (c.wall !== wallId) return; if (x.ts < rt) { list.old++; return; }
      var k = c.col || '', oc = outcome(c);
      var p = map[k]; if (!p) { p = map[k] = { col: k, hex: c.hex || '', g: c.g, v: 0, s: 0, f: 0, goes: 0, far: 0, last: '' }; list.push(p); }
      p.v++; p.goes += tries(c); if (oc === 'flash') p.f++; if (oc !== 'proj') p.s++; else if (c.far) p.far = Math.max(p.far, c.far);
      if (x.d >= p.last) { p.last = x.d; p.g = c.g; if (c.hex) p.hex = c.hex; }
    });
    return list.sort(function (a, b) { return a.last < b.last ? 1 : -1; });
  }
  function probText(p) {
    var t = p.s ? 'Sent ' + p.s + ' of ' + p.v + ' visit' + (p.v === 1 ? '' : 's') + (p.f ? ', flashed ' + p.f : '') : 'Not sent yet: ' + p.v + ' visit' + (p.v === 1 ? '' : 's') + ', ' + p.goes + ' go' + (p.goes === 1 ? '' : 's') + (p.far ? ', best ' + farTxt(p.far) : '');
    return t + ' · last ' + (p.last === today() ? 'today' : nice(p.last));
  }
  function wallHistory(v) {
    var w = wallById(v, addWall), ps = probs(addWall), rt = resetTs(addWall), box = el('div', 'cl-hist');
    box.appendChild(el('p', 'cl-lab', 'Wall ' + (w ? w.n : '') + ' so far'));
    if (rt) box.appendChild(el('p', 'tr-note', 'Reset on ' + nice(iso(new Date(rt))) + '. ' + (ps.old ? ps.old + ' older climb' + (ps.old === 1 ? ' is' : 's are') + ' kept in your stats but not matched here.' : '')));
    if (!ps.length) box.appendChild(el('p', 'tr-note', rt ? 'Nothing logged on the new set yet. Everything here is new to you.' : 'Nothing logged on this wall yet. Everything here is new to you.'));
    else {
      box.appendChild(el('p', 'tr-note', 'Tap one to pick the same colour and grade again.'));
      ps.forEach(function (p) {
        var b = el('button', 'cl-prob ' + (p.s ? 'sent' : 'proj') + (addCol === p.col ? ' on' : '')); b.type = 'button';
        var g = el('b', 'cl-g', gl(p.g)); if (p.hex) g.style.borderColor = p.hex; b.appendChild(g);
        var tx = el('div'); tx.appendChild(el('b', null, (p.col || 'No colour') + ' ' + gl(p.g))); tx.appendChild(el('span', null, probText(p))); b.appendChild(tx);
        b.addEventListener('click', function () { addCol = p.col; addG = p.g; renderAll(); }); box.appendChild(b);
      });
    }
    var row = el('div', 'tr-finrow'), rb = el('button', 'tr-btn', 'Fresh wall: gym reset it'); rb.type = 'button'; var armed = false;
    rb.addEventListener('click', function () { if (!armed) { armed = true; rb.textContent = 'Tap again to confirm'; setTimeout(function () { armed = false; rb.textContent = 'Fresh wall: gym reset it'; }, 3000); return; } doReset([addWall]); addCol = ''; addG = null; toast('Wall ' + (w ? w.n : '') + ' marked as fresh.'); renderAll(); });
    row.appendChild(rb);
    if (rt) { var ub = el('button', 'tr-btn', 'Undo reset'); ub.type = 'button'; ub.addEventListener('click', function () { delete resets()[addWall]; saveMe(); renderAll(); }); row.appendChild(ub); }
    box.appendChild(row);
    return box;
  }

  /* ---------- LOG tab ---------- */
  function chipRow(items, sel, fn, multi) {
    var row = el('div', 'tr-chips');
    items.forEach(function (it) {
      var on = multi ? sel.indexOf(it.v) >= 0 : sel === it.v, b = el('button', 'tr-chip2' + (on ? ' on' : ''), it.t); b.type = 'button'; if (it.col) b.style.setProperty('--tc', it.col); b.addEventListener('click', function () { fn(it.v); }); row.appendChild(b);
    });
    return row;
  }
  function renderLog(m) {
    if (draft) return renderSession(m);
    var vs = me().venues;
    var box = el('div', 'cl-card'); box.appendChild(el('span', 'tr-k', 'Where are you climbing?'));
    var cv = me().last || vs[0].id;
    box.appendChild(chipRow(vs.map(function (v) { return { v: v.id, t: v.name }; }), cv, function (id) { me().last = id; saveMe(); renderAll(); }));
    var go = el('button', 'tr-btn go', 'Start session'); go.type = 'button'; go.addEventListener('click', function () { var v = venue(cv); draft = { date: today(), ts: Date.now(), venue: v.id, vname: v.name, climbs: [] }; cur = null; addWall = ''; addCol = ''; addG = null; addTags = []; runMenu = false; saveDraft(); keepAwake(); renderAll(); window.scrollTo(0, 0); }); box.appendChild(go);
    m.appendChild(box);
    var last = sessions.slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }).slice(0, 5);
    if (last.length) { var lh = el('div', 'tr-last'); lh.appendChild(el('h3', null, 'Recent sessions')); last.forEach(function (s) { var cl = s.climbs || [], f = cl.filter(function (c) { return outcome(c) === 'flash'; }).length, sn = cl.filter(function (c) { return outcome(c) !== 'proj'; }).length; lh.appendChild(el('p', null, nice(s.date) + ', ' + (s.vname || 'Climbing') + ': ' + cl.length + ' climbs, ' + sn + ' sent, ' + f + ' flashed')); }); m.appendChild(lh); }
    else m.appendChild(el('p', 'tr-note', 'No sessions yet. Set up your gyms and walls on the Gyms tab, then start one here.'));
  }
  function fmtClock(s) { return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function renderSession(m) {
    var v = venue(draft.venue), head = el('div', 'tr-runhead'), tl = el('div', 'tr-runtitle');
    var mb = el('button', 'tr-menu', runMenu ? 'Hide menu' : 'Menu'); mb.type = 'button'; mb.addEventListener('click', function () { runMenu = !runMenu; renderAll(); window.scrollTo(0, 0); }); head.appendChild(mb);
    tl.appendChild(el('h3', null, draft.vname || v.name)); tl.appendChild(el('span', null, nice(draft.date) + ', ' + draft.climbs.length + ' climb' + (draft.climbs.length === 1 ? '' : 's'))); head.appendChild(tl);
    var ck = el('div', 'tr-clock'), cb = el('b', null, '0:00'); cb.id = 'cl-clock'; ck.appendChild(cb); head.appendChild(ck); m.appendChild(head);
    clearInterval(clockInt); clockInt = setInterval(tick, 1000); tick();
    if (cur) m.appendChild(climbCard(v)); else m.appendChild(addForm(v));
    if (draft.climbs.length) {
      var lst = el('div', 'cl-list'); lst.appendChild(el('h3', null, 'This session'));
      draft.climbs.slice().reverse().forEach(function (c, ri) {
        var idx = draft.climbs.length - 1 - ri, o = outcome(c), r = el('div', 'cl-row ' + o);
        var gb = el('b', 'cl-g', gl(c.g)); if (c.hex) gb.style.borderColor = c.hex; r.appendChild(gb);
        var tx = el('div'); tx.appendChild(el('b', null, OUT[o] + (o === 'send' ? ' on go ' + tries(c) : o === 'proj' ? ', ' + tries(c) + ' go' + (tries(c) === 1 ? '' : 's') + (c.far ? ', best: ' + farTxt(c.far) : '') : ''))); tx.appendChild(el('span', null, [c.wallName, c.col, (c.tags || []).join(', '), c.note ? 'Note: ' + c.note.slice(0, 50) : ''].filter(Boolean).join(' · ') || 'No wall set')); r.appendChild(tx);
        var again = el('button', 'tr-link', 'Again'); again.type = 'button'; again.addEventListener('click', function () { cur = { g: c.g, wall: c.wall, wallName: c.wallName, angle: c.angle || '', col: c.col, hex: c.hex, tags: (c.tags || []).slice(), att: '', fails: [], far: 0, note: '' }; saveDraft(); renderAll(); window.scrollTo(0, 0); }); r.appendChild(again);
        var del = el('button', 'tr-link', 'Remove'); del.type = 'button'; del.addEventListener('click', function () { draft.climbs.splice(idx, 1); saveDraft(); renderAll(); }); r.appendChild(del);
        lst.appendChild(r);
      });
      m.appendChild(lst);
    }
    var row = el('div', 'tr-finrow');
    var fin = el('button', 'tr-btn go', 'Finish session'); fin.type = 'button'; fin.addEventListener('click', finish); row.appendChild(fin);
    var dis = el('button', 'tr-btn', 'Discard'); dis.type = 'button'; var armed = false;
    dis.addEventListener('click', function () { if (!armed) { armed = true; dis.textContent = 'Tap again to discard'; setTimeout(function () { armed = false; dis.textContent = 'Discard'; }, 3000); return; } draft = null; cur = null; saveDraft(); releaseAwake(); renderAll(); });
    row.appendChild(dis); m.appendChild(row);
  }
  function tick() { var c = $('cl-clock'); if (c && draft) c.textContent = fmtClock(Math.max(0, Math.floor((Date.now() - draft.ts) / 1000))); }
  function addForm(v) {
    var f = el('div', 'cl-card'); f.appendChild(el('span', 'tr-k', 'Next climb'));
    if (resetMode && ROOMS[v.id]) { f.appendChild(mapPicker(v)); return f; }
    if (ROOMS[v.id]) f.appendChild(mapPicker(v));
    else if (v.walls.length) { f.appendChild(el('p', 'cl-lab', 'Wall')); f.appendChild(chipRow([{ v: '', t: 'Not sure' }].concat(v.walls.map(function (w) { return { v: w.id, t: w.name }; })), addWall, function (id) { addWall = id; renderAll(); })); }
    if (addWall) f.appendChild(wallHistory(v));
    var cols = v.colours.length ? v.colours : PALETTE;
    f.appendChild(el('p', 'cl-lab', 'Colour of the problem')); f.appendChild(chipRow(cols.map(function (c) { return { v: c.name, t: c.name, col: c.hex }; }), addCol, function (n) { if (addCol === n) { addCol = ''; renderAll(); return; } addCol = n; var c = cols.filter(function (x) { return x.name === n; })[0]; if (c && c.g != null) addG = c.g; renderAll(); }));
    f.appendChild(el('p', 'cl-lab', 'Grade'));
    var grid = el('div', 'cl-grid'); LADDER.forEach(function (g, i) { var b = el('button', 'cl-gb' + (addG === i ? ' on' : ''), g[0]); b.type = 'button'; b.addEventListener('click', function () { addG = i; renderAll(); }); grid.appendChild(b); }); f.appendChild(grid);
    var tg = el('details', 'tr-more'); tg.appendChild(el('summary', null, 'Style tags (optional)'));
    TAGS.forEach(function (g) { tg.appendChild(chipRow(g[1].map(function (t) { return { v: t, t: t }; }), addTags, function (t) { var k = addTags.indexOf(t); if (k >= 0) addTags.splice(k, 1); else addTags.push(t); renderAll(); }, true)); });
    if (addTags.length) tg.open = true; f.appendChild(tg);
    var go = el('button', 'tr-btn go', addG == null ? 'Pick a grade first' : 'Start ' + gl(addG) + (wallById(v, addWall) ? ' on wall ' + wallById(v, addWall).n : '')); go.type = 'button'; go.disabled = addG == null;
    go.addEventListener('click', function () {
      var w = wallById(v, addWall), c = cols.filter(function (x) { return x.name === addCol; })[0];
      cur = { g: addG, wall: addWall, wallName: w ? w.name : '', angle: w ? w.angle : '', col: c ? c.name : '', hex: c ? c.hex : '', tags: addTags.slice(), att: '', fails: [], far: 0, note: '' }; addTags = []; saveDraft(); renderAll(); window.scrollTo(0, 0);
    });
    f.appendChild(go); return f;
  }
  function saveCur() { if (cur.att) { if (cur.att.indexOf('s') >= 0) cur.far = 100; cur.id = uid(); cur.ts = Date.now(); draft.climbs.push(cur); } cur = null; addCol = ''; addG = null; saveDraft(); renderAll(); window.scrollTo(0, 0); }
  function climbCard(v) {
    var c = el('div', 'cl-card cl-cur'); c.appendChild(el('span', 'tr-k', 'On the wall'));
    var h = el('div', 'cl-curhead'); var gb = el('b', 'cl-g big', gl(cur.g)); if (cur.hex) gb.style.borderColor = cur.hex; h.appendChild(gb);
    var tx = el('div'); tx.appendChild(el('b', null, [cur.wallName, cur.col].filter(Boolean).join(' · ') || 'No wall set')); tx.appendChild(el('span', null, (cur.att ? 'Go ' + cur.att.length + ': ' + cur.att.split('').map(function (x) { return x === 'f' ? 'fell' : 'sent'; }).join(', ') : 'No goes yet') + (cur.tags.length ? ' · ' + cur.tags.join(', ') : ''))); h.appendChild(tx); c.appendChild(h);
    if (cur.wall) { var pr = probs(cur.wall).filter(function (x) { return x.col === (cur.col || ''); })[0]; c.appendChild(el('p', 'cl-before ' + (pr ? (pr.s ? 'sent' : 'proj') : ''), pr ? 'Before: ' + probText(pr) : 'First time you have logged this one.')); }
    var sent = cur.att.indexOf('s') >= 0;
    if (!sent) {
      var bs = el('div', 'cl-big2');
      var fell = el('button', 'cl-fell', 'Fell'); fell.type = 'button'; fell.addEventListener('click', function () { cur.att += 'f'; saveDraft(); renderAll(); });
      var snt = el('button', 'cl-sent', cur.att ? 'Sent' : 'Flash'); snt.type = 'button'; snt.addEventListener('click', function () { cur.att += 's'; saveCur(); });
      bs.appendChild(fell); bs.appendChild(snt); c.appendChild(bs);
    }
    if (cur.att.slice(-1) === 'f') { c.appendChild(el('p', 'cl-lab', 'Why did you fall? (optional)')); c.appendChild(chipRow(FAILS.map(function (t) { return { v: t, t: t }; }), cur.fails, function (t) { var k = cur.fails.indexOf(t); if (k >= 0) cur.fails.splice(k, 1); else cur.fails.push(t); saveDraft(); renderAll(); }, true)); }
    if (cur.att.indexOf('f') >= 0 && !sent) { c.appendChild(el('p', 'cl-lab', 'How far did you get? (best go)')); c.appendChild(chipRow(FAR.map(function (a) { return { v: a[0], t: a[1] }; }), cur.far || 0, function (x) { cur.far = x; saveDraft(); renderAll(); })); }
    c.appendChild(el('p', 'cl-lab', 'Notes (optional)'));
    var nt = el('textarea', 'cl-note'); nt.rows = 2; nt.placeholder = 'Beta, holds, what went wrong, how it felt'; nt.value = cur.note || ''; nt.setAttribute('aria-label', 'Notes'); nt.addEventListener('input', function () { cur.note = nt.value; saveDraft(); }); c.appendChild(nt);
    var ft = el('div', 'tr-exfoot');
    var und = el('button', 'tr-link', 'Undo last go'); und.type = 'button'; und.addEventListener('click', function () { cur.att = cur.att.slice(0, -1); saveDraft(); renderAll(); }); if (cur.att) ft.appendChild(und);
    var dn = el('button', 'tr-btn', cur.att ? 'Done, not sent' : 'Cancel'); dn.type = 'button'; dn.addEventListener('click', saveCur); ft.appendChild(dn);
    c.appendChild(ft); return c;
  }
  function finish() {
    if (cur && cur.att) saveCurQuiet();
    if (!draft.climbs.length) { toast('Log at least one climb first.'); return; }
    if (!db) { toast('Open this in Claude to save sessions.'); return; }
    var doc = { date: draft.date, ts: draft.ts, venue: draft.venue, vname: draft.vname, dur: Math.min(Math.floor((Date.now() - draft.ts) / 1000), 5 * 3600), climbs: draft.climbs }, id = 's-' + draft.ts; finishing = true;
    db.doc('climbsess/' + id).set(doc).then(function () {
      finishing = false; doc._id = id; sessions = sessions.filter(function (x) { return x._id !== id; }); sessions.push(doc);
      draft = null; cur = null; saveDraft(); releaseAwake(); clearInterval(clockInt); toast('Session saved. Nice one.'); tab = 'stats'; lsSet('cl-tab', tab); renderAll(); window.scrollTo(0, 0);
    }, function () { finishing = false; toast('Could not save the session. It is still here, try again.'); });
  }
  function saveCurQuiet() { if (cur.att.indexOf('s') >= 0) cur.far = 100; cur.id = uid(); cur.ts = Date.now(); draft.climbs.push(cur); cur = null; }

  /* ---------- STATS tab ---------- */
  function pct(a, b) { return b ? Math.round(100 * a / b) + '%' : '-'; }
  function bars(rows, col) {
    var mx = Math.max.apply(null, rows.map(function (r) { return r.v; }).concat([1])), box = el('div', 'cl-bars');
    rows.forEach(function (r) { var d = el('div', 'cl-bar'); d.appendChild(el('span', null, r.k)); var t = el('i'); var f = el('u'); f.style.width = Math.max(2, 100 * r.v / mx) + '%'; f.style.background = r.col || col; t.appendChild(f); d.appendChild(t); d.appendChild(el('em', null, r.t || String(r.v))); box.appendChild(d); });
    return box;
  }
  function renderStatsTab(m) {
    var all = allClimbs();
    if (!all.length) { m.appendChild(el('p', 'tr-note', 'Log a session and your grade pyramid, flash rate and weak spots show up here.')); return; }
    var vs = me().venues; var vsel = el('div'); vsel.appendChild(chipRow([{ v: '', t: 'All gyms' }].concat(vs.map(function (x) { return { v: x.id, t: x.name }; })), statVenue, function (id) { statVenue = id; renderAll(); })); m.appendChild(vsel);
    if (statVenue) all = all.filter(function (x) { return x.s.venue === statVenue; });
    if (!all.length) { m.appendChild(el('p', 'tr-note', 'Nothing logged at this gym yet.')); return; }
    Object.keys(ROOMS).forEach(function (vid) { if (statVenue && statVenue !== vid) return; var hc = heatCard(venue(vid), all.filter(function (x) { return x.s.venue === vid; })); if (hc) m.appendChild(hc); });
    var c1 = el('div', 'tr-cbox'); c1.appendChild(el('h3', null, 'Grade pyramid')); var rows = [];
    for (var g = 0; g < LADDER.length; g++) { var at = all.filter(function (x) { return x.c.g === g; }); if (!at.length) continue; var fl = at.filter(function (x) { return outcome(x.c) === 'flash'; }).length, sn = at.filter(function (x) { return outcome(x.c) === 'send'; }).length; rows.push({ k: gl(g), v: fl + sn, t: fl + ' flash, ' + sn + ' sent, ' + (at.length - fl - sn) + ' not yet', col: '#3ccf8e' }); }
    c1.appendChild(bars(rows, '#3ccf8e')); c1.appendChild(el('p', 'tr-hist', 'Climbs sent at each grade. The wider the base, the more room to push the top.')); m.appendChild(c1);
    var c2 = el('div', 'tr-cbox'); c2.appendChild(el('h3', null, 'Flash and send rate by grade')); var t = el('table', 'cl-tab'); var th = el('tr'); ['Grade', 'Climbs', 'Flash', 'Send'].forEach(function (x) { th.appendChild(el('th', null, x)); }); t.appendChild(th);
    for (var g2 = 0; g2 < LADDER.length; g2++) { var at2 = all.filter(function (x) { return x.c.g === g2; }); if (!at2.length) continue; var f2 = at2.filter(function (x) { return outcome(x.c) === 'flash'; }).length, s2 = at2.filter(function (x) { return outcome(x.c) !== 'proj'; }).length; var tr = el('tr'); [gl(g2) + ' (' + LADDER[g2][1] + ')', at2.length, pct(f2, at2.length), pct(s2, at2.length)].forEach(function (x) { tr.appendChild(el('td', null, String(x))); }); t.appendChild(tr); }
    c2.appendChild(t); c2.appendChild(el('p', 'tr-hist', 'Your real limit is the grade where the send rate drops under about 50%. Font grades are approximate.')); m.appendChild(c2);
    var fails = {}; var nf = 0; all.forEach(function (x) { (x.c.fails || []).forEach(function (r) { fails[r] = (fails[r] || 0) + 1; nf++; }); });
    if (nf) { var c3 = el('div', 'tr-cbox'); c3.appendChild(el('h3', null, 'Why you fall')); c3.appendChild(bars(Object.keys(fails).sort(function (a, b) { return fails[b] - fails[a]; }).map(function (k) { return { k: k, v: fails[k], col: '#e5384f' }; }), '#e5384f')); m.appendChild(c3); }
    function groupTable(title, keyFn, hint) {
      var map = {}; all.forEach(function (x) { keyFn(x).forEach(function (k) { if (!k) return; var o = map[k] || (map[k] = { n: 0, f: 0, s: 0 }); o.n++; var oc = outcome(x.c); if (oc === 'flash') o.f++; if (oc !== 'proj') o.s++; }); });
      var keys = Object.keys(map); if (!keys.length) return;
      keys.sort(function (a, b) { return map[b].n - map[a].n; });
      var c = el('div', 'tr-cbox'); c.appendChild(el('h3', null, title)); var tb = el('table', 'cl-tab'), h = el('tr'); ['', 'Climbs', 'Flash', 'Send'].forEach(function (x) { h.appendChild(el('th', null, x)); }); tb.appendChild(h);
      keys.forEach(function (k) { var o = map[k], r = el('tr'); [k, o.n, pct(o.f, o.n), pct(o.s, o.n)].forEach(function (x) { r.appendChild(el('td', null, String(x))); }); tb.appendChild(r); });
      c.appendChild(tb); if (hint) c.appendChild(el('p', 'tr-hist', hint)); m.appendChild(c);
    }
    groupTable('By wall', function (x) { return [x.c.wallName ? (x.s.vname || '') + ': ' + x.c.wallName : '']; }, 'Walls where you send much less than elsewhere are worth a closer look.');
    groupTable('By wall angle', function (x) { return [x.c.angle || '']; }, 'Which angles you flash and which ones beat you.');
    groupTable('By style', function (x) { return x.c.tags || []; }, 'Send rate by tag. Low numbers here are your weak spots.');
    var c4 = el('div', 'tr-cbox'); c4.appendChild(el('h3', null, 'Sessions')); sessions.slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }).slice(0, 12).forEach(function (s) {
      var cl = s.climbs || [], p = el('p'); p.textContent = nice(s.date) + ', ' + (s.vname || '') + ': ' + cl.length + ' climbs' + (s.dur ? ', ' + Math.round(s.dur / 60) + ' min' : ''); c4.appendChild(p);
    }); m.appendChild(c4);
  }

  /* ---------- GYMS tab ---------- */
  function renderGyms(m) {
    m.appendChild(el('p', 'tr-note', 'Add the walls and colour circuits for each gym. Then logging a climb is two taps, and the stats can tell you which walls and angles suit you.'));
    me().venues.forEach(function (v) {
      var c = el('div', 'tr-cbox'); c.appendChild(el('h3', null, v.name));
      c.appendChild(el('p', 'cl-lab', 'Walls'));
      if (ROOMS[v.id]) c.appendChild(el('p', 'tr-note', roomWalls(v).length + ' walls from your room map are built in, each with its type. Add extra ones here if you need to.'));
      if (!v.walls.length && !ROOMS[v.id]) c.appendChild(el('p', 'tr-note', 'No walls yet.'));
      v.walls.forEach(function (w, i) { var r = el('div', 'cl-row'); var tx = el('div'); tx.appendChild(el('b', null, w.name)); tx.appendChild(el('span', null, w.angle || '')); r.appendChild(tx); var d = el('button', 'tr-link', 'Remove'); d.type = 'button'; d.addEventListener('click', function () { v.walls.splice(i, 1); saveMe(); renderAll(); }); r.appendChild(d); c.appendChild(r); });
      var wn = el('input'); wn.placeholder = 'Wall name, e.g. Main cave'; wn.setAttribute('aria-label', 'Wall name'); var wa = el('select'); wa.setAttribute('aria-label', 'Wall angle'); ANGLES.forEach(function (a) { var o = el('option', null, a); o.value = a; wa.appendChild(o); }); wa.value = 'vertical';
      var wb = el('button', 'tr-btn', 'Add wall'); wb.type = 'button'; wb.addEventListener('click', function () { var n = wn.value.trim(); if (!n) { toast('Give the wall a name.'); return; } v.walls.push({ id: 'w-' + uid(), name: n, angle: wa.value }); saveMe(); renderAll(); });
      var f1 = el('div', 'tr-form'); f1.appendChild(wn); f1.appendChild(wa); f1.appendChild(wb); c.appendChild(f1);
      c.appendChild(el('p', 'cl-lab', 'Colour circuit'));
      if (!v.colours.length) c.appendChild(el('p', 'tr-note', 'Optional. If the gym grades by colour, add each colour and the V grade it roughly matches.'));
      v.colours.forEach(function (k, i) { var r = el('div', 'cl-row'); var sw = el('b', 'cl-g', gl(k.g)); sw.style.borderColor = k.hex; r.appendChild(sw); var tx = el('div'); tx.appendChild(el('b', null, k.name)); tx.appendChild(el('span', null, 'about ' + gl(k.g))); r.appendChild(tx); var d = el('button', 'tr-link', 'Remove'); d.type = 'button'; d.addEventListener('click', function () { v.colours.splice(i, 1); saveMe(); renderAll(); }); r.appendChild(d); c.appendChild(r); });
      var cn = el('input'); cn.placeholder = 'Colour, e.g. Blue'; cn.setAttribute('aria-label', 'Colour name'); var ch = el('input'); ch.type = 'color'; ch.value = '#3fa2f6'; ch.setAttribute('aria-label', 'Colour'); var cg = el('select'); cg.setAttribute('aria-label', 'Roughly this grade'); LADDER.forEach(function (g, i) { var o = el('option', null, g[0]); o.value = i; cg.appendChild(o); }); cg.value = 2;
      var cb2 = el('button', 'tr-btn', 'Add colour'); cb2.type = 'button'; cb2.addEventListener('click', function () { var n = cn.value.trim(); if (!n) { toast('Give the colour a name.'); return; } v.colours.push({ name: n, hex: ch.value, g: +cg.value }); saveMe(); renderAll(); });
      var f2 = el('div', 'tr-form'); f2.appendChild(cn); f2.appendChild(ch); f2.appendChild(cg); f2.appendChild(cb2); c.appendChild(f2);
      m.appendChild(c);
    });
    var nv = el('div', 'tr-cbox'); nv.appendChild(el('h3', null, 'Add a gym or crag')); var vn = el('input'); vn.placeholder = 'Name'; vn.setAttribute('aria-label', 'Gym name'); var vb = el('button', 'tr-btn', 'Add'); vb.type = 'button'; vb.addEventListener('click', function () { var n = vn.value.trim(); if (!n) return; me().venues.push({ id: 'v-' + uid(), name: n, walls: [], colours: [] }); saveMe(); renderAll(); });
    var f3 = el('div', 'tr-form'); f3.appendChild(vn); f3.appendChild(vb); nv.appendChild(f3); m.appendChild(nv);
  }

  /* ---------- render ---------- */
  function renderAll() {
    clearInterval(clockInt); renderStats(); if (!open()) return;
    var tabs = $('cl-tabs').children; for (var i = 0; i < tabs.length; i++) { var on = tabs[i].dataset.t === tab; tabs[i].classList.toggle('on', on); tabs[i].setAttribute('aria-selected', on ? 'true' : 'false'); }
    view.classList.toggle('tr-run', !!draft && tab === 'log' && !runMenu);
    var m = $('cl-main'); m.textContent = '';
    if (draft && tab !== 'log') { var bn = el('button', 'tr-backto', 'Session in progress: back to it'); bn.type = 'button'; bn.addEventListener('click', function () { tab = 'log'; lsSet('cl-tab', tab); runMenu = false; renderAll(); window.scrollTo(0, 0); }); m.appendChild(bn); }
    if (!window.claude) m.appendChild(el('p', 'tr-note', 'Open this page in Claude to log climbs and save them.'));
    if (!loaded && window.claude) m.appendChild(el('p', 'tr-note', 'Loading your climbing log…'));
    if (tab === 'log') renderLog(m); else if (tab === 'stats') renderStatsTab(m); else renderGyms(m);
  }

  /* ---------- main-page card ---------- */
  var puSec = $('pushups');
  if (puSec && !$('cl-card')) {
    var card = el('div', 'tr-card'); card.id = 'cl-card';
    card.innerHTML = '<h3>Climbing</h3><p>Log climbs, flashes and falls, map your gyms, and see what you are good at.</p><div class="pu-stats" id="cl-card-stats"></div><a class="jobsbtn" href="#climb"><b>Open the Climbing Log</b><span id="cl-card-btn">Open</span></a>';
    puSec.appendChild(card);
  }

  /* ---------- data ---------- */
  renderStats(); route(); if (draft) keepAwake();
  if (!window.claude || typeof window.claude.use !== 'function') return;
  var timer = setTimeout(function () { if (!loaded) { loaded = true; renderAll(); toast('Could not load your climbing log.'); } }, 10000);
  window.claude.use('db').then(function (d) {
    if (!d) { clearTimeout(timer); return; }
    db = d;
    d.collection('climbstate').onSnapshot(function (snap) {
      var mine = null; remoteDraft = null; snap.docs.forEach(function (x) { if (x.id === 'me') mine = copy(x.data() || {}); if (x.id === 'draft') remoteDraft = copy(x.data() || {}); });
      remoteSeen = true;
      if (mine && !saving) { V = mine; V.venues = V.venues || []; if (!V.venues.length) V.venues = defaults().venues; }
      else if (!mine && !V && (!snap.metadata || !snap.metadata.fromCache)) { V = defaults(); db.doc('climbstate/me').set(V).catch(function () {}); }
      afterData();
    }, function () { afterData(); });
    d.collection('climbsess').onSnapshot(function (snap) {
      sessions = snap.docs.map(function (x) { var v = copy(x.data() || {}); v._id = x.id; return v; }).filter(function (v) { return v.date; });
      clearTimeout(timer); loaded = true; afterData();
    }, function () { clearTimeout(timer); loaded = true; afterData(); toast('Could not load your climbing log.'); });
  }).catch(function () {});
  function afterData() {
    if (loaded) reconcileDraft();
    var a = document.activeElement;
    if (open() && a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && $('cl-main').contains(a)) { renderStats(); return; }
    renderAll();
  }
})();
