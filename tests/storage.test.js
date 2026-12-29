/*
 * Schreber-Manager – Tests für Spielstände, JSON-Austausch und Migration
 * Copyright (c) 2026 Schreber-Manager Contributors
 * SPDX-License-Identifier: GPL-3.0-only
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/core.js');
const S = require('../src/storage.js');

function memoryBackend() {
  const data = {};
  return {
    data,
    getItem(key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null; },
    setItem(key, value) { data[key] = String(value); },
    removeItem(key) { delete data[key]; }
  };
}

function makeStore(backend) {
  let counter = 0;
  let clock = 1766550000000;
  return S.createStore(backend || memoryBackend(), {
    now() { clock += 1000; return clock; },
    makeId() { counter += 1; return 'id' + counter; }
  });
}

function game(seed) {
  const state = C.createGame({ seed: seed || 42, supply: 'tap', lodgeKind: 'medium', lodgeX: 4, lodgeY: 2, rotated: false });
  state.tools = C.starterTools('new');
  return state;
}

test('Speichern, Laden und Löschen mit festem Limit und ohne Doppelungen', () => {
  const store = makeStore();
  assert.deepEqual(store.listSaves(), []);
  const state = game();
  C.buildBed(state, C.idxOf(0, 4), false);

  let res = store.saveGame(state, 'Mein Garten');
  assert.equal(res.ok, true);
  assert.equal(res.save.name, 'Mein Garten');
  assert.equal(store.listSaves().length, 1);

  res = store.saveGame(state, '  mein garten  ');
  assert.equal(res.ok, true);
  assert.equal(store.listSaves().length, 1, 'Gleicher Name darf keinen zweiten Eintrag anlegen');
  assert.equal(store.listSaves()[0].name, 'mein garten');

  res = store.saveGame(state, '');
  assert.equal(res.ok, false);
  assert.equal(res.error, 'nameRequired');
  res = store.saveGame(state, 'x'.repeat(41));
  assert.equal(res.ok, false);
  assert.equal(res.error, 'nameRequired');

  for (const name of ['Zwei', 'Drei', 'Vier', 'Fünf']) {
    res = store.saveGame(state, name);
    assert.equal(res.ok, true);
  }
  assert.equal(store.listSaves().length, S.MAX_SAVES);
  res = store.saveGame(state, 'Sechs');
  assert.equal(res.ok, false);
  assert.equal(res.error, 'saveFull');
  assert.equal(res.max, S.MAX_SAVES);

  const saves = store.listSaves();
  const loaded = store.loadSave(saves[0].id);
  assert.equal(loaded.ok, true);
  assert.equal(loaded.state.week, state.week);
  assert.equal(loaded.state.grid[C.idxOf(0, 4)].kind, 'bed');

  const deleted = store.deleteSave(saves[0].id);
  assert.equal(deleted.ok, true);
  assert.equal(store.listSaves().length, 4);
  assert.equal(store.loadSave(saves[0].id).ok, false);
});

test('Automatisches Speichern und Laden im Browser', () => {
  const backend = memoryBackend();
  const store = makeStore(backend);
  assert.equal(store.loadCurrent(), null);
  const state = game(7);
  assert.equal(store.saveCurrent(state).ok, true);
  const loaded = store.loadCurrent();
  assert.ok(loaded);
  assert.equal(loaded.seed, state.seed);
  assert.equal(loaded.week, state.week);
  store.clearCurrent();
  assert.equal(store.loadCurrent(), null);

  backend.data[S.CURRENT_KEY] = '{kaputt';
  assert.equal(store.loadCurrent(), null);
  backend.data[S.SAVES_KEY] = 'kein json';
  assert.deepEqual(store.listSaves(), []);
});

test('Kaputter oder gesperrter Speicher blockiert das Spiel nicht', () => {
  const broken = {
    getItem() { throw new Error('gesperrt'); },
    setItem() { throw new Error('voll'); },
    removeItem() { throw new Error('gesperrt'); }
  };
  const store = makeStore(broken);
  assert.deepEqual(store.listSaves(), []);
  assert.equal(store.loadCurrent(), null);
  const saved = store.saveGame(game(), 'Test');
  assert.equal(saved.ok, false);
  assert.equal(saved.error, 'storage');
  assert.equal(store.saveCurrent(game()).ok, false);
});

test('Export und Import als JSON, inklusive Prüfung und Ersetzen', () => {
  const store = makeStore();
  const state = game(11);
  state.seeds.radish = 1;
  C.buildBed(state, C.idxOf(0, 4), false);
  C.plantCrop(state, C.idxOf(0, 4), 'radish', 'direct');
  const exported = store.exportJson(state, 'Export');
  assert.equal(exported.ok, true);
  assert.match(exported.filename, /^schreber-manager-woche-10\.json$/);
  const parsed = JSON.parse(exported.text);
  assert.equal(parsed.format, S.FORMAT);
  assert.equal(parsed.version, S.SAVE_VERSION);
  assert.equal(parsed.state.grid[C.idxOf(0, 4)].crop, 'radish');

  const target = makeStore();
  let res = target.importJson(exported.text);
  assert.equal(res.ok, true);
  assert.equal(res.state.grid[C.idxOf(0, 4)].crop, 'radish');
  assert.equal(target.listSaves().length, 1);

  res = target.importJson(exported.text);
  assert.equal(res.ok, true);
  assert.equal(target.listSaves().length, 1, 'Gleiche Datei darf keinen doppelten Eintrag anlegen');

  const renamed = JSON.parse(exported.text);
  renamed.name = 'Kopie';
  res = target.importJson(JSON.stringify(renamed));
  assert.equal(res.ok, true);
  assert.equal(target.listSaves().length, 1, 'Gleiche ID ersetzt den vorhandenen Eintrag');

  const otherId = JSON.parse(exported.text);
  otherId.id = 'andere-id';
  otherId.name = 'Kopie';
  res = target.importJson(JSON.stringify(otherId));
  assert.equal(res.ok, true);
  assert.equal(target.listSaves().length, 1, 'Gleicher Name ersetzt den vorhandenen Eintrag');

  const bad = target.importJson('{nicht json');
  assert.equal(bad.ok, false);
  assert.equal(bad.error, 'importRead');
  assert.equal(target.importJson('{}').error, 'importInvalid');
  assert.equal(target.importJson('[]').error, 'importInvalid');

  const wrongFormat = JSON.parse(exported.text);
  wrongFormat.format = 'anderes-spiel';
  assert.equal(target.importJson(JSON.stringify(wrongFormat)).error, 'importInvalid');

  const newer = JSON.parse(exported.text);
  newer.version = 99;
  assert.equal(target.importJson(JSON.stringify(newer)).error, 'importVersion');

  const brokenGrid = JSON.parse(exported.text);
  brokenGrid.state.grid = brokenGrid.state.grid.slice(0, 4);
  assert.equal(target.importJson(JSON.stringify(brokenGrid)).error, 'importInvalid');

  const brokenState = JSON.parse(exported.text);
  brokenState.state = null;
  assert.equal(target.importJson(JSON.stringify(brokenState)).error, 'importInvalid');
});

test('Import respektiert das Limit von fünf Ständen', () => {
  const store = makeStore();
  const state = game();
  for (const name of ['Eins', 'Zwei', 'Drei', 'Vier', 'Fünf']) {
    assert.equal(store.saveGame(state, name).ok, true);
  }
  const exported = store.exportJson(state, 'Extra');
  const res = store.importJson(exported.text);
  assert.equal(res.ok, false);
  assert.equal(res.error, 'saveFull');
  assert.equal(store.listSaves().length, 5);
});

test('Alte Stände der Version 0 werden beim Laden umgestellt', () => {
  const modern = game(5);
  const legacyState = {
    seed: modern.seed,
    weekNo: 20,
    money: 512.5,
    waterSupply: 'tap',
    lodge: { kind: modern.lodge.kind, x: modern.lodge.x, y: modern.lodge.y, rotated: modern.lodge.rotated },
    grid: modern.grid.map((cell) => {
      const copy = JSON.parse(JSON.stringify(cell));
      copy.type = copy.kind;
      delete copy.kind;
      return copy;
    })
  };
  const legacy = { format: S.FORMAT, version: 0, name: 'Alter Stand', savedAt: '2026-01-02T03:04:05.000Z', state: legacyState };
  const store = makeStore();
  const res = store.importJson(JSON.stringify(legacy));
  assert.equal(res.ok, true);
  assert.equal(res.state.week, 20);
  assert.equal(res.state.budget, 512.5);
  assert.equal(res.state.supply, 'tap');
  assert.equal(res.state.grid[C.idxOf(4, 2)].kind, 'lodge');
  assert.equal(store.listSaves()[0].name, 'Alter Stand');

  const envelope = S.migrateEnvelope(legacy);
  assert.equal(envelope.version, S.SAVE_VERSION);
  assert.equal(envelope.state.week, 20);
  assert.throws(() => S.migrateEnvelope({ format: S.FORMAT, version: 9, state: legacyState }), /importVersion/);
});
