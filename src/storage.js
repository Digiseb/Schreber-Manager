/*!
 * Schreber-Manager – Speichern, Laden, Migration und JSON-Austausch
 * Copyright (c) 2026 Schreber-Manager Contributors
 * SPDX-License-Identifier: GPL-3.0-only
 */
(function (root) {
  'use strict';

  var Core = root.SM && root.SM.Core;
  if (!Core && typeof require === 'function') {
    Core = require('./core.js');
  }

  var FORMAT = 'parzellen-profi-save';
  var SAVE_VERSION = 1;
  var MAX_SAVES = 5;
  var MAX_NAME = 40;
  var SAVES_KEY = 'pp.saves.v1';
  var CURRENT_KEY = 'pp.current.v1';

  function nowIso(now) {
    return new Date(now).toISOString();
  }

  function makeId(now) {
    var stamp = Math.floor(now).toString(36);
    var rnd = Math.floor(Math.random() * 0x7fffffff).toString(36);
    return 's' + stamp + rnd;
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function isObject(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
  }

  function hasDuplicates(list, key) {
    var seen = {};
    for (var i = 0; i < list.length; i += 1) {
      var value = list[i][key];
      if (seen[value]) {
        return true;
      }
      seen[value] = true;
    }
    return false;
  }

  function migrateV0(raw) {
    var next = clone(raw);
    var state = isObject(next.state) ? clone(next.state) : {};
    if (state.budget === undefined && state.money !== undefined) {
      state.budget = state.money;
    }
    if (state.week === undefined && state.weekNo !== undefined) {
      state.week = state.weekNo;
    }
    if (state.supply === undefined) {
      state.supply = state.waterSupply === 'rain' ? 'rain' : 'tap';
    }
    if (typeof state.respectQuietHours === 'undefined') {
      state.respectQuietHours = state.quietHours !== false;
    }
    if (Array.isArray(state.grid)) {
      state.grid = state.grid.map(function (cell) {
        var copy = isObject(cell) ? clone(cell) : {};
        copy.kind = copy.kind || copy.type || (copy.isLodge ? 'lodge' : 'grass');
        copy.raised = Boolean(copy.raised || copy.isRaised);
        return copy;
      });
    }
    if (isObject(state.lodge) && typeof state.lodge.rotated === 'undefined') {
      state.lodge.rotated = Boolean(state.lodge.rotated90);
    }
    if (!isObject(state.lodge) || !state.lodge.kind) {
      throw new Error('importInvalid');
    }
    state.version = 1;
    next.state = state;
    next.version = 1;
    return next;
  }

  function migrateEnvelope(raw) {
    if (!isObject(raw) || raw.format !== FORMAT) {
      throw new Error('importInvalid');
    }
    var version = raw.version;
    if (typeof version !== 'number' || Math.floor(version) !== version || version < 0) {
      throw new Error('importInvalid');
    }
    if (version > SAVE_VERSION) {
      throw new Error('importVersion');
    }
    var next = raw;
    if (version === 0) {
      next = migrateV0(next);
    }
    if (next.version !== SAVE_VERSION) {
      throw new Error('importInvalid');
    }
    var state = Core.normalizeState(next.state);
    if (!state) {
      throw new Error('importInvalid');
    }
    var savedAt = typeof next.savedAt === 'string' && !isNaN(Date.parse(next.savedAt)) ? next.savedAt : nowIso(Date.now());
    var name = typeof next.name === 'string' ? next.name.trim().slice(0, MAX_NAME) : '';
    if (!name) {
      name = 'Import';
    }
    var id = typeof next.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(next.id) ? next.id : '';
    return {
      format: FORMAT,
      version: SAVE_VERSION,
      id: id,
      name: name,
      savedAt: savedAt,
      state: state
    };
  }

  function normalizeName(name, allowEmpty) {
    if (typeof name !== 'string') {
      return allowEmpty ? '' : null;
    }
    var trimmed = name.trim();
    if (trimmed.length === 0 || trimmed.length > MAX_NAME) {
      return allowEmpty ? '' : null;
    }
    return trimmed;
  }

  function createStore(backend, options) {
    var storage = backend;
    var opts = options || {};
    var clock = typeof opts.now === 'function' ? opts.now : function () { return Date.now(); };
    var randomId = typeof opts.makeId === 'function' ? opts.makeId : makeId;

    function safeGet(key) {
      try {
        if (!storage || typeof storage.getItem !== 'function') {
          return null;
        }
        return storage.getItem(key);
      } catch (err) {
        return null;
      }
    }

    function safeSet(key, value) {
      try {
        if (!storage || typeof storage.setItem !== 'function') {
          return false;
        }
        storage.setItem(key, value);
        return true;
      } catch (err) {
        return false;
      }
    }

    function readEnvelopes() {
      var text = safeGet(SAVES_KEY);
      if (!text) {
        return [];
      }
      var parsed;
      try {
        parsed = JSON.parse(text);
      } catch (err) {
        return [];
      }
      if (!Array.isArray(parsed)) {
        return [];
      }
      var result = [];
      var seenIds = {};
      for (var i = 0; i < parsed.length && result.length < MAX_SAVES; i += 1) {
        var env;
        try {
          env = migrateEnvelope(parsed[i]);
        } catch (err) {
          continue;
        }
        if (!env.id) {
          env.id = randomId(clock());
        }
        while (seenIds[env.id]) {
          env.id = randomId(clock());
        }
        seenIds[env.id] = true;
        result.push(env);
      }
      return result;
    }

    function writeEnvelopes(list) {
      if (list.length > MAX_SAVES) {
        return { ok: false, error: 'saveFull', max: MAX_SAVES };
      }
      if (hasDuplicates(list, 'id')) {
        return { ok: false, error: 'storage' };
      }
      var text;
      try {
        text = JSON.stringify(list);
      } catch (err) {
        return { ok: false, error: 'storage' };
      }
      if (!safeSet(SAVES_KEY, text)) {
        return { ok: false, error: 'storage' };
      }
      return { ok: true };
    }

    function summary(env) {
      return { id: env.id, name: env.name, savedAt: env.savedAt, week: env.state.week, year: env.state.year, finished: env.state.finished };
    }

    function listSaves() {
      return readEnvelopes().map(summary).sort(function (a, b) {
        return a.savedAt < b.savedAt ? 1 : (a.savedAt > b.savedAt ? -1 : 0);
      });
    }

    function saveGame(state, name) {
      var cleanName = normalizeName(name, false);
      if (cleanName === null) {
        return { ok: false, error: 'nameRequired', max: MAX_NAME };
      }
      var cleanState = Core.normalizeState(state);
      if (!cleanState) {
        return { ok: false, error: 'storage' };
      }
      var list = readEnvelopes();
      var stamp = nowIso(clock());
      var existingIndex = -1;
      for (var i = 0; i < list.length; i += 1) {
        if (list[i].name.toLowerCase() === cleanName.toLowerCase()) {
          existingIndex = i;
          break;
        }
      }
      var env;
      if (existingIndex >= 0) {
        env = { format: FORMAT, version: SAVE_VERSION, id: list[existingIndex].id, name: cleanName, savedAt: stamp, state: cleanState };
        list[existingIndex] = env;
      } else {
        if (list.length >= MAX_SAVES) {
          return { ok: false, error: 'saveFull', max: MAX_SAVES };
        }
        var id = randomId(clock());
        while (list.some(function (item) { return item.id === id; })) {
          id = randomId(clock());
        }
        env = { format: FORMAT, version: SAVE_VERSION, id: id, name: cleanName, savedAt: stamp, state: cleanState };
        list.push(env);
      }
      var written = writeEnvelopes(list);
      if (!written.ok) {
        return written;
      }
      return { ok: true, save: summary(env) };
    }

    function loadSave(id) {
      var list = readEnvelopes();
      for (var i = 0; i < list.length; i += 1) {
        if (list[i].id === id) {
          return { ok: true, save: summary(list[i]), state: clone(list[i].state) };
        }
      }
      return { ok: false, error: 'loadFailed' };
    }

    function deleteSave(id) {
      var list = readEnvelopes();
      var next = list.filter(function (item) { return item.id !== id; });
      if (next.length === list.length) {
        return { ok: false, error: 'loadFailed' };
      }
      var written = writeEnvelopes(next);
      if (!written.ok) {
        return written;
      }
      return { ok: true, removed: list.length - next.length };
    }

    function saveCurrent(state) {
      var cleanState = Core.normalizeState(state);
      if (!cleanState) {
        return { ok: false, error: 'storage' };
      }
      var env = { format: FORMAT, version: SAVE_VERSION, id: 'current', name: 'Autosave', savedAt: nowIso(clock()), state: cleanState };
      var ok = safeSet(CURRENT_KEY, JSON.stringify(env));
      return ok ? { ok: true } : { ok: false, error: 'storage' };
    }

    function loadCurrent() {
      var text = safeGet(CURRENT_KEY);
      if (!text) {
        return null;
      }
      try {
        var env = migrateEnvelope(JSON.parse(text));
        return env.state;
      } catch (err) {
        return null;
      }
    }

    function clearCurrent() {
      try {
        if (storage && typeof storage.removeItem === 'function') {
          storage.removeItem(CURRENT_KEY);
        }
      } catch (err) {
        // Nothing to clear.
      }
    }

    function importJson(text) {
      if (typeof text !== 'string' || text.length === 0) {
        return { ok: false, error: 'importRead' };
      }
      var parsed;
      try {
        parsed = JSON.parse(text);
      } catch (err) {
        return { ok: false, error: 'importRead' };
      }
      var env;
      try {
        env = migrateEnvelope(parsed);
      } catch (err) {
        var code = err && err.message === 'importVersion' ? 'importVersion' : 'importInvalid';
        return { ok: false, error: code };
      }
      var list = readEnvelopes();
      var stamp = nowIso(clock());
      var byId = -1;
      var byName = -1;
      for (var i = 0; i < list.length; i += 1) {
        if (env.id && list[i].id === env.id) {
          byId = i;
        }
        if (list[i].name.toLowerCase() === env.name.toLowerCase()) {
          byName = i;
        }
      }
      var target = byId >= 0 ? byId : byName;
      var id = target >= 0 ? list[target].id : (env.id || randomId(clock()));
      while (target < 0 && list.some(function (item) { return item.id === id; })) {
        id = randomId(clock());
      }
      var stored = { format: FORMAT, version: SAVE_VERSION, id: id, name: env.name, savedAt: stamp, state: env.state };
      if (target >= 0) {
        list[target] = stored;
      } else {
        if (list.length >= MAX_SAVES) {
          return { ok: false, error: 'saveFull', max: MAX_SAVES };
        }
        list.push(stored);
      }
      var written = writeEnvelopes(list);
      if (!written.ok) {
        return written;
      }
      return { ok: true, save: summary(stored), state: clone(env.state) };
    }

    function exportJson(state, name) {
      var cleanState = Core.normalizeState(state);
      if (!cleanState) {
        return { ok: false, error: 'storage' };
      }
      var cleanName = normalizeName(name, true) || 'Schreber-Manager';
      var env = {
        format: FORMAT,
        version: SAVE_VERSION,
        id: randomId(clock()),
        name: cleanName,
        savedAt: nowIso(clock()),
        state: cleanState
      };
      return { ok: true, text: JSON.stringify(env, null, 2), filename: 'schreber-manager-woche-' + cleanState.week + '.json' };
    }

    return {
      maxSaves: MAX_SAVES,
      maxNameLength: MAX_NAME,
      listSaves: listSaves,
      saveGame: saveGame,
      loadSave: loadSave,
      deleteSave: deleteSave,
      saveCurrent: saveCurrent,
      loadCurrent: loadCurrent,
      clearCurrent: clearCurrent,
      importJson: importJson,
      exportJson: exportJson
    };
  }

  var api = {
    FORMAT: FORMAT,
    SAVE_VERSION: SAVE_VERSION,
    MAX_SAVES: MAX_SAVES,
    MAX_NAME: MAX_NAME,
    SAVES_KEY: SAVES_KEY,
    CURRENT_KEY: CURRENT_KEY,
    migrateEnvelope: migrateEnvelope,
    normalizeName: normalizeName,
    createStore: createStore
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.SM = root.SM || {};
  root.SM.Storage = api;
})(typeof window !== 'undefined' ? window : globalThis);
