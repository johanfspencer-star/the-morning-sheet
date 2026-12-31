/* Optional: lets the Sheet run outside Claude, for local demos.
   The page was built to run as a Claude artifact, where window.claude.use('db') gives each module a small
   document database. This file fakes that with localStorage. It supports doc(path).get/set/update/delete,
   collection(name).add/get/onSnapshot. Other capabilities (tts, dictation, mcp, sample) are not provided,
   so features that need them quietly switch off.
   Load it before app.js. If window.claude already exists (running inside Claude), it does nothing. */
(function () {
  if (window.claude) return;
  var KEY = 'morning-sheet-demo-db', data = {}, subs = {};
  try { data = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { data = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }
  function clone(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }
  function snap(col) {
    var docs = Object.keys(data).filter(function (p) { return p.indexOf(col + '/') === 0 && p.split('/').length === 2; }).map(function (p) { return mkSnap(p); });
    return { docs: docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false }, forEach: function (f) { docs.forEach(f); } };
  }
  function mkSnap(p) { var v = data[p]; return { id: p.split('/').pop(), exists: v !== undefined, data: function () { return clone(v); } }; }
  function notify(p) { var col = p.split('/')[0]; (subs[col] || []).forEach(function (cb) { setTimeout(function () { cb(snap(col)); }, 0); }); }
  function ref(p) {
    return {
      id: p.split('/').pop(), path: p,
      get: function () { return Promise.resolve(mkSnap(p)); },
      set: function (v) { data[p] = clone(v); save(); notify(p); return Promise.resolve(); },
      update: function (v) { if (data[p] === undefined) return Promise.reject(new Error('not found')); data[p] = Object.assign({}, data[p], clone(v)); save(); notify(p); return Promise.resolve(); },
      delete: function () { delete data[p]; save(); notify(p); return Promise.resolve(); }
    };
  }
  var db = {
    doc: ref,
    collection: function (col) {
      return {
        add: function (v) { var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); return ref(col + '/' + id).set(v).then(function () { return ref(col + '/' + id); }); },
        get: function () { return Promise.resolve(snap(col)); },
        onSnapshot: function (cb) { (subs[col] = subs[col] || []).push(cb); setTimeout(function () { cb(snap(col)); }, 0); return function () {}; }
      };
    }
  };
  window.claude = { use: function (cap) { return cap === 'db' ? Promise.resolve(db) : Promise.reject(new Error(cap + ' is not available outside Claude')); } };
})();
