/* Almacén en el dispositivo (IndexedDB): la voz grabada y los proyectos guardados. Todo con promesas. */
(function (root) {
  'use strict';
  var DB = 'nave', VER = 1, db = null;

  function open() {
    if (db) return Promise.resolve(db);
    return new Promise(function (res, rej) {
      if (!root.indexedDB) return rej(new Error('sin IndexedDB'));
      var r = indexedDB.open(DB, VER);
      r.onupgradeneeded = function () {
        var d = r.result;
        if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
        if (!d.objectStoreNames.contains('projects')) d.createObjectStore('projects', { keyPath: 'name' });
      };
      r.onsuccess = function () { db = r.result; res(db); };
      r.onerror = function () { rej(r.error); };
    });
  }

  function tx(store, mode, fn) {
    return open().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(store, mode), s = t.objectStore(store), out;
        var r = fn(s);
        if (r) r.onsuccess = function () { out = r.result; };
        t.oncomplete = function () { res(out); };
        t.onerror = function () { rej(t.error); };
        t.onabort = function () { rej(t.error); };
      });
    });
  }

  root.NaveStore = {
    get: function (k) { return tx('kv', 'readonly', function (s) { return s.get(k); }); },
    set: function (k, v) { return tx('kv', 'readwrite', function (s) { return s.put(v, k); }); },
    del: function (k) { return tx('kv', 'readwrite', function (s) { return s.delete(k); }); },
    projects: function () { return tx('projects', 'readonly', function (s) { return s.getAll(); }); },
    saveProject: function (p) { return tx('projects', 'readwrite', function (s) { return s.put(p); }); },
    deleteProject: function (name) { return tx('projects', 'readwrite', function (s) { return s.delete(name); }); }
  };
})(window);
