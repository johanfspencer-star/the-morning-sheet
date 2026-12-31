/* Coming up: live month calendar for The Morning Sheet.
   Draws from the cal-data JSON block straight away, then swaps to live Google Calendar data
   through the mcp capability when the viewer allows it. Own file; the daily task never edits it. */
(function () {
  'use strict';
  var root = document.getElementById('cal');
  if (!root) return;

  var SERVER = 'Google Calendar';
  var SHARED = 'YOUR_CALENDAR_ID@group.calendar.google.com';
  var PRIMARY = 'you@example.com';
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MON3 = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var WHO = { alex: 'Alex', sam: 'Sam', both: 'Both', family: 'Family', other: 'Other' };

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(y, m, d) { return y + '-' + pad(m + 1) + '-' + pad(d); }
  function isoOf(dt) { return iso(dt.getFullYear(), dt.getMonth(), dt.getDate()); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return isoOf(d); }
  function diffDays(a, b) { var x = parse(a), y = parse(b); return Math.round((Date.UTC(y.getFullYear(), y.getMonth(), y.getDate()) - Date.UTC(x.getFullYear(), x.getMonth(), x.getDate())) / 864e5); }
  function nice(s) { var d = parse(s); return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; }
  function short(s) { var d = parse(s); return d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3); }

  function h(tag, props, kids) {
    var el = document.createElement(tag);
    if (props) for (var k in props) {
      if (k === 'class') el.className = props[k];
      else if (k === 'text') el.textContent = props[k];
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), props[k]);
      else if (k === 'style') el.setAttribute('style', props[k]);
      else el.setAttribute(k, props[k]);
    }
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }

  /* ---- who an event belongs to ---- */
  function whoOf(ev) {
    if (ev.who) { var w = String(ev.who).toLowerCase(); if (WHO[w]) return w; }
    var t = (ev.t || '').toLowerCase();
    if (/(alex\s*(&|and)\s*sam|sam\s*(&|and)\s*alex|holiday)/.test(t)) return 'both';
    if (/^sam/.test(t)) return 'sam';
    if (/^alex:/.test(t) || /^alex's birthday/.test(t) || /^my /.test(t)) return 'alex';
    if (/birthday|sister|dad|mum|mother|father|brother|nan|grand/.test(t)) return 'family';
    if (/^alex/.test(t)) return 'alex';
    return 'other';
  }

  /* ---- events from the saved JSON ---- */
  var state = { events: [], today: null, year: 0, month: 0, sel: null, status: { kind: 'saved', text: '' }, saved: [], live: false, busy: false, mcp: null, form: false };
  var tf = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  function londonParts(date) {
    var o = {};
    tf.formatToParts(date).forEach(function (p) { o[p.type] = p.value; });
    return { d: o.year + '-' + o.month + '-' + o.day, t: o.hour + ':' + o.minute };
  }
  state.today = londonParts(new Date()).d;

  function readSaved() {
    var el = document.getElementById('cal-data');
    var out = [];
    try {
      var j = JSON.parse(el.textContent);
      (j.events || []).forEach(function (e) {
        if (!e || !e.t || !e.s) return;
        out.push({ id: 's' + out.length, t: String(e.t), s: e.s, e: e.e || e.s, time: e.time || null, who: e.who || null, where: e.where || null });
      });
      state.savedOn = j.generated || null;
    } catch (err) { /* no saved data */ }
    return out;
  }

  /* ---- events from Google Calendar ---- */
  function fromGoogle(g, src) {
    if (!g || g.status === 'cancelled' || !g.start) return null;
    var title = g.summary || '(no title)';
    if (/^test from claude$/i.test(title)) return null;
    var s, e, time = null;
    if (g.start.date) {
      s = g.start.date;
      e = g.end && g.end.date ? addDays(g.end.date, -1) : s;
      if (e < s) e = s;
    } else if (g.start.dateTime) {
      var a = londonParts(new Date(g.start.dateTime));
      s = a.d; time = a.t;
      e = s;
      if (g.end && g.end.dateTime) {
        var b = londonParts(new Date(g.end.dateTime));
        e = b.d; if (b.t === '00:00' && e > s) e = addDays(e, -1);
      }
    } else return null;
    return { id: src + ':' + (g.id || title + s), t: title, s: s, e: e, time: time, who: null, where: g.location || null };
  }

  function dedupe(list) {
    var seen = {}, out = [];
    list.forEach(function (ev) {
      var k = ev.t.toLowerCase() + '|' + ev.s + '|' + ev.e;
      if (seen[k]) return; seen[k] = 1; out.push(ev);
    });
    return out;
  }

  function sortEv(list) {
    return list.slice().sort(function (a, b) {
      if (a.s !== b.s) return a.s < b.s ? -1 : 1;
      var la = diffDays(a.s, a.e), lb = diffDays(b.s, b.e);
      if (la !== lb) return lb - la;
      return (a.time || '') < (b.time || '') ? -1 : 1;
    });
  }

  /* ---- layout ---- */
  function lanesFor(list) {
    var ends = [], map = {};
    sortEv(list).forEach(function (ev) {
      var i = 0;
      while (i < ends.length && ends[i] >= ev.s) i++;
      ends[i] = ev.e; map[ev.id] = i;
    });
    return map;
  }

  function cellsFor(y, m) {
    var first = new Date(y, m, 1);
    var off = (first.getDay() + 6) % 7;
    var start = new Date(y, m, 1 - off);
    var last = new Date(y, m + 1, 0);
    var total = Math.ceil((off + last.getDate()) / 7) * 7;
    var out = [];
    for (var i = 0; i < total; i++) { var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i); out.push(isoOf(d)); }
    return out;
  }

  function eventsOn(day) {
    return sortEv(state.events.filter(function (e) { return e.s <= day && e.e >= day; }));
  }

  /* ---- render ---- */
  var shell = null, gridHost = null, titleEl = null, statusEl = null, dayHost = null, nextHost = null, formHost = null;

  function build() {
    root.textContent = '';
    titleEl = h('h3', { class: 'cal-title' });
    var prev = h('button', { class: 'cal-btn', type: 'button', 'aria-label': 'Previous month', text: '\u2039', onclick: function () { shift(-1); } });
    var next = h('button', { class: 'cal-btn', type: 'button', 'aria-label': 'Next month', text: '\u203a', onclick: function () { shift(1); } });
    var tod = h('button', { class: 'cal-btn', type: 'button', text: 'Today', onclick: function () { var t = parse(state.today); jump(t.getFullYear(), t.getMonth(), state.today); } });
    var add = h('button', { class: 'cal-btn go', type: 'button', text: '+ Add', onclick: function () { state.form = !state.form; renderForm(); } });
    root.appendChild(h('div', { class: 'cal-top' }, [titleEl, h('div', { class: 'cal-btns' }, [prev, tod, next, add])]));
    statusEl = h('div', { class: 'cal-status' });
    root.appendChild(statusEl);
    formHost = h('div');
    root.appendChild(formHost);
    var dow = h('div', { class: 'cal-dow' }, ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (x) { return h('span', { text: x }); }));
    gridHost = h('div', { class: 'cal-viewport' });
    var key = h('div', { class: 'cal-key' }, ['alex', 'sam', 'both', 'family'].map(function (k) { return h('span', null, [h('i', { class: 'c-' + k }), WHO[k]]); }));
    root.appendChild(h('div', { class: 'cal-wrap' }, [dow, gridHost, key]));
    dayHost = h('div');
    root.appendChild(dayHost);
    nextHost = h('div', { class: 'cal-next' });
    root.appendChild(nextHost);
    swipe(gridHost);
  }

  function renderGrid(dir) {
    var y = state.year, m = state.month;
    titleEl.textContent = MONTHS[m];
    titleEl.appendChild(h('small', { text: String(y) }));
    var cells = cellsFor(y, m);
    var inView = state.events.filter(function (e) { return e.e >= cells[0] && e.s <= cells[cells.length - 1]; });
    var lanes = lanesFor(inView);
    var grid = h('div', { class: 'cal-grid ' + (dir > 0 ? 'in-next' : dir < 0 ? 'in-prev' : 'in-fade') });
    cells.forEach(function (day, i) {
      var d = parse(day);
      var evs = inView.filter(function (e) { return e.s <= day && e.e >= day; });
      var cls = 'cal-cell';
      if (d.getMonth() !== m) cls += ' out';
      if (d.getDay() === 0 || d.getDay() === 6) cls += ' we';
      if (day === state.today) cls += ' today';
      if (day === state.sel) cls += ' sel';
      var lanesEl = h('div', { class: 'cal-lanes' });
      var hidden = 0;
      for (var L = 0; L < 3; L++) {
        var ev = null;
        for (var k = 0; k < evs.length; k++) if (lanes[evs[k].id] === L) { ev = evs[k]; break; }
        if (ev) {
          var c = 'cal-ln on c-' + whoOf(ev);
          var st = ev.s === day || d.getDay() === 1, en = ev.e === day || d.getDay() === 0;
          if (st) c += ' st'; if (en) c += ' en'; if (!st && !en) c += ' mid';
          lanesEl.appendChild(h('div', { class: c }));
        } else lanesEl.appendChild(h('div', { class: 'cal-ln' }));
      }
      evs.forEach(function (e) { if (lanes[e.id] >= 3) hidden++; });
      var label = nice(day) + (evs.length ? ', ' + evs.length + (evs.length === 1 ? ' event' : ' events') : '');
      var btn = h('button', { class: cls, type: 'button', 'aria-label': label, style: '--i:' + i, onclick: function () { pick(day); } }, [
        h('span', { class: 'n', text: String(d.getDate()) }), lanesEl, hidden ? h('span', { class: 'cal-more', text: '+' + hidden }) : null
      ]);
      grid.appendChild(btn);
    });
    gridHost.textContent = '';
    gridHost.appendChild(grid);
  }

  function renderDay() {
    dayHost.textContent = '';
    if (!state.sel) return;
    var evs = eventsOn(state.sel);
    var box = h('div', { class: 'cal-day' }, [h('h3', { text: dayLabel(state.sel) })]);
    if (!evs.length) box.appendChild(h('p', { class: 'cal-empty', text: 'Nothing on.' }));
    evs.forEach(function (ev) {
      var w = whoOf(ev);
      var when = ev.s === ev.e ? (ev.time ? 'At ' + ev.time : 'All day') : short(ev.s) + ' to ' + short(ev.e);
      var line = when + ' \u00b7 ' + WHO[w] + (ev.where ? ' \u00b7 ' + ev.where : '');
      box.appendChild(h('div', { class: 'cal-ev' }, [h('i', { class: 'c-' + w }), h('div', null, [h('b', { text: ev.t }), h('span', { text: line })])]));
    });
    dayHost.appendChild(box);
  }

  function dayLabel(day) {
    var n = diffDays(state.today, day);
    var base = nice(day);
    if (n === 0) return 'Today, ' + base;
    if (n === 1) return 'Tomorrow, ' + base;
    return base;
  }

  function rel(ev) {
    var a = diffDays(state.today, ev.s), b = diffDays(state.today, ev.e);
    if (a <= 0 && b >= 0) return a === 0 && ev.s === ev.e ? 'Today' : 'On now, until ' + short(ev.e);
    if (a === 1) return 'Tomorrow';
    if (a < 7) return DAYS[parse(ev.s).getDay()] + ', in ' + a + ' days';
    if (a < 14) return 'Next ' + DAYS[parse(ev.s).getDay()] + ', in ' + a + ' days';
    var wk = Math.round(a / 7);
    return 'In ' + a + ' days (about ' + wk + ' weeks)';
  }

  function renderNext() {
    nextHost.textContent = '';
    var up = sortEv(state.events.filter(function (e) { return e.e >= state.today; })).slice(0, 8);
    if (!up.length) { nextHost.appendChild(h('p', { class: 'cal-empty', text: 'The calendar is clear for now.' })); return; }
    nextHost.appendChild(h('h3', { text: 'Next up' }));
    up.forEach(function (ev, i) {
      var d = parse(ev.s < state.today ? state.today : ev.s);
      var w = whoOf(ev);
      var row = h('button', { class: 'cal-row', type: 'button', style: '--i:' + i, onclick: function () { jump(d.getFullYear(), d.getMonth(), isoOf(d)); gridHost.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, [
        h('div', { class: 'd' }, [String(d.getDate()), h('span', { text: MON3[d.getMonth()] })]),
        h('div', null, [h('b', { text: ev.t }), h('em', { text: rel(ev) + (ev.time ? ' \u00b7 ' + ev.time : '') })]),
        h('span', { class: 'pill c-' + w, text: WHO[w] })
      ]);
      nextHost.appendChild(row);
    });
  }

  function renderStatus() {
    var s = state.status;
    statusEl.className = 'cal-status ' + s.kind;
    statusEl.textContent = '';
    statusEl.appendChild(h('i'));
    statusEl.appendChild(h('span', { text: s.text }));
    if (s.action) statusEl.appendChild(h('button', { type: 'button', text: s.action, onclick: s.fn }));
  }

  function renderAll(dir) { renderGrid(dir || 0); renderDay(); renderNext(); renderStatus(); renderForm(); }

  /* ---- interaction ---- */
  function shift(n) {
    var d = new Date(state.year, state.month + n, 1);
    state.year = d.getFullYear(); state.month = d.getMonth();
    renderGrid(n);
  }
  function jump(y, m, day) {
    var dir = (y * 12 + m) > (state.year * 12 + state.month) ? 1 : (y * 12 + m) < (state.year * 12 + state.month) ? -1 : 0;
    state.year = y; state.month = m; state.sel = day;
    renderGrid(dir); renderDay();
  }
  function pick(day) {
    state.sel = day;
    var d = parse(day);
    if (d.getMonth() !== state.month) { jump(d.getFullYear(), d.getMonth(), day); return; }
    var cells = gridHost.querySelectorAll('.cal-cell');
    var all = cellsFor(state.year, state.month);
    for (var i = 0; i < cells.length; i++) { cells[i].classList.toggle('sel', all[i] === day); }
    renderDay();
  }
  function swipe(el) {
    var x0 = null, y0 = null;
    el.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) shift(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  /* ---- add event form ---- */
  function renderForm() {
    formHost.textContent = '';
    var box = h('div', { class: 'cal-add' + (state.form ? ' open' : '') });
    formHost.appendChild(box);
    if (!state.form) return;
    if (!state.mcp) {
      box.appendChild(h('p', { class: 'cal-empty', text: 'Adding events from here needs the Google Calendar link, which is not available in this view. Add it in Google Calendar and it shows up here.' }));
      return;
    }
    var title = h('input', { type: 'text', placeholder: 'Dinner at Sam\u2019s, Mum\u2019s birthday, MOT...', maxlength: '120', autocomplete: 'off' });
    var from = h('input', { type: 'date', value: state.sel || state.today });
    var to = h('input', { type: 'date', value: '' });
    var time = h('input', { type: 'time', value: '' });
    var who = h('select', null, [h('option', { value: '', text: 'Both of us' }), h('option', { value: 'Alex: ', text: 'Alex' }), h('option', { value: 'Sam: ', text: 'Sam' })]);
    var msg = h('span', { class: 'msg', text: 'Goes on the shared Sam and Alex calendar.' });
    var go = h('button', { class: 'cal-btn go', type: 'button', text: 'Add to calendar' });
    go.addEventListener('click', function () {
      var t = title.value.trim();
      if (!t) { msg.className = 'msg bad'; msg.textContent = 'Give it a title first.'; return; }
      if (!from.value) { msg.className = 'msg bad'; msg.textContent = 'Pick a date.'; return; }
      var last = to.value && to.value >= from.value ? to.value : from.value;
      var input = { calendarId: SHARED, summary: who.value + t };
      if (time.value) {
        var sd = from.value + 'T' + time.value + ':00';
        var hh = parseInt(time.value.slice(0, 2), 10), mm = time.value.slice(3, 5);
        var ed = hh >= 23 ? from.value + 'T23:59:00' : from.value + 'T' + pad(hh + 1) + ':' + mm + ':00';
        input.startTime = sd; input.endTime = ed;
      } else {
        input.allDay = true; input.startTime = from.value + 'T00:00:00'; input.endTime = addDays(last, 1) + 'T00:00:00';
      }
      go.disabled = true; msg.className = 'msg'; msg.textContent = 'Adding...';
      state.mcp.callTool(SERVER, 'create_event', input, { cache: false }).then(function () {
        msg.textContent = 'Added.';
        try { state.mcp.invalidate(SERVER, 'list_events').catch(function () {}); } catch (e) { /* ignore */ }
        state.form = false;
        loadLive(true).then(function () { jump(parse(from.value).getFullYear(), parse(from.value).getMonth(), from.value); });
      }, function (err) {
        go.disabled = false; msg.className = 'msg bad';
        msg.textContent = errText(err, 'add that');
      });
    });
    box.appendChild(h('label', null, ['Title', title]));
    box.appendChild(h('div', { class: 'two' }, [h('label', null, ['Date', from]), h('label', null, ['Until (optional)', to])]));
    box.appendChild(h('div', { class: 'two' }, [h('label', null, ['Time (blank = all day)', time]), h('label', null, ['Whose', who])]));
    box.appendChild(h('div', { class: 'acts' }, [go, msg]));
  }

  /* ---- live data ---- */
  function errText(err, what) {
    var c = err && err.code;
    if (c === 'approval_required' || c === 'consent_required' || c === 'not_in_manifest') return 'Google Calendar access was not allowed for this page, so I could not ' + what + '.';
    if (c === 'needs_reauth') return 'Google Calendar needs reconnecting in Claude settings under Connectors.';
    if (c === 'server_not_connected') return 'Google Calendar is not connected in Claude settings under Connectors.';
    if (c === 'selection_required') return 'There is more than one Google Calendar connector, pick one when asked.';
    if (c === 'blocked_by_policy') return 'Your organisation blocks that Google Calendar action.';
    if (c === 'tool_error') return 'Google Calendar said no: ' + String(err.message || '').slice(0, 120);
    return 'Could not ' + what + ' just now.';
  }

  function pull(calId, tag, start, end) {
    var all = [];
    function page(token, n) {
      var input = { calendarId: calId, startTime: start, endTime: end, orderBy: 'startTime', pageSize: 250, eventType: ['DEFAULT', 'BIRTHDAY', 'OUT_OF_OFFICE', 'FROM_GMAIL'] };
      if (token) input.pageToken = token;
      return state.mcp.callTool(SERVER, 'list_events', input, { cache: { staleTime: 60000, gcTime: 300000 } }).then(function (r) {
        var p = r && r.payload;
        if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { p = null; } }
        var evs = (p && p.events) || [];
        evs.forEach(function (g) { var e = fromGoogle(g, tag); if (e) all.push(e); });
        if (p && p.nextPageToken && n < 3) return page(p.nextPageToken, n + 1);
        return all;
      });
    }
    return page(null, 0);
  }

  function loadLive(force) {
    if (!state.mcp || state.busy) return Promise.resolve();
    state.busy = true;
    var t = parse(state.today);
    var a = new Date(t.getFullYear(), t.getMonth() - 1, 1), b = new Date(t.getFullYear(), t.getMonth() + 13, 1);
    var start = isoOf(a) + 'T00:00:00', end = isoOf(b) + 'T00:00:00';
    state.status = { kind: 'stale', text: 'Checking Google Calendar...' };
    renderStatus();
    return Promise.all([
      pull(SHARED, 'sh', start, end),
      pull(PRIMARY, 'pr', start, end).catch(function () { return []; })
    ]).then(function (res) {
      state.events = sortEv(dedupe(res[0].concat(res[1])));
      state.live = true;
      var now = londonParts(new Date());
      state.status = { kind: 'live', text: 'Live from Google Calendar, ' + now.t };
      state.busy = false;
      renderGrid(0); renderDay(); renderNext(); renderStatus();
    }, function (err) {
      state.busy = false;
      var saved = state.savedOn ? 'Showing the saved copy from ' + short(state.savedOn) + '. ' : 'Showing the saved copy. ';
      state.status = { kind: 'off', text: saved + errText(err, 'read the calendar'), action: 'Try again', fn: function () { loadLive(true); } };
      renderStatus();
    });
  }

  /* ---- start ---- */
  state.saved = readSaved();
  state.events = sortEv(state.saved.filter(function (e) { return e.e >= addDays(state.today, -40); }));
  var t0 = parse(state.today);
  state.year = t0.getFullYear(); state.month = t0.getMonth(); state.sel = state.today;
  state.status = { kind: 'saved', text: state.savedOn ? 'Saved copy from ' + short(state.savedOn) + ', connecting to Google Calendar...' : 'Saved copy, connecting to Google Calendar...' };
  build();
  renderAll(0);

  var claimed = window.claude && typeof window.claude.use === 'function';
  if (!claimed) {
    state.status = { kind: 'stale', text: state.savedOn ? 'Saved copy from ' + short(state.savedOn) : 'Saved copy' };
    renderStatus();
    return;
  }
  window.claude.use('mcp').then(function (mcp) {
    if (!mcp) {
      state.status = { kind: 'stale', text: state.savedOn ? 'Saved copy from ' + short(state.savedOn) + '. Live view works when the page is open in Claude.' : 'Saved copy. Live view works when the page is open in Claude.' };
      renderStatus(); renderForm();
      return;
    }
    state.mcp = mcp;
    renderForm();
    loadLive(false);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && state.live) loadLive(true); });
  }, function () {
    state.status = { kind: 'stale', text: 'Saved copy' };
    renderStatus();
  });
})();
