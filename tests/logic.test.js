/*
 * Parzellen-Profi – Tests der Spiellogik (ohne DOM)
 * Copyright (c) 2026 Parzellen-Profi Contributors
 * SPDX-License-Identifier: GPL-3.0-only
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/core.js');

function newGame(overrides) {
  return C.createGame(Object.assign({
    seed: 42,
    supply: 'tap',
    lodgeKind: 'medium',
    lodgeX: 4,
    lodgeY: 2,
    rotated: false
  }, overrides || {}));
}

function grassCells(state) {
  const result = [];
  for (let i = 0; i < C.CELL_COUNT; i += 1) {
    if (state.grid[i].kind === 'grass') {
      result.push(i);
    }
  }
  return result;
}

test('Parzelle, Budget und Laube starten wie beschrieben', () => {
  const tap = newGame();
  assert.equal(tap.grid.length, C.CELL_COUNT);
  assert.equal(C.PARCEL_AREA, 384);
  assert.equal(C.CELL_AREA, 1);
  assert.equal(C.START_WEEK, 10);
  assert.equal(C.END_WEEK, 52);
  assert.equal(tap.budget, 655);
  assert.equal(tap.week, 10);
  assert.equal(tap.grid[C.idxOf(4, 2)].kind, 'lodge');
  assert.equal(tap.grid[C.idxOf(7, 5)].kind, 'lodge');
  assert.equal(tap.grid[C.idxOf(8, 2)].kind, 'grass');
  assert.ok(tap.lodge.area <= C.MAX_LODGE_AREA);

  const rain = newGame({ supply: 'rain' });
  assert.equal(rain.budget, 700);
  assert.equal(rain.water.capacity, 0);
});

test('Laubentypen halten 24 m² ein und Platzierung wird geprüft', () => {
  for (const kind of Object.keys(C.LODGES)) {
    const dims = C.lodgeDims(kind, false);
    assert.ok(dims.w * dims.h * C.CELL_AREA <= 24);
    assert.equal(C.LODGES[kind].area, dims.w * dims.h * C.CELL_AREA);
  }
  assert.deepEqual(C.lodgeDims('small', false), { w: 4, h: 2 });
  assert.deepEqual(C.lodgeDims('medium', false), { w: 4, h: 4 });
  assert.deepEqual(C.lodgeDims('large', false), { w: 6, h: 4 });
  assert.equal(C.canPlaceLodge('large', 18, 12, false), true);
  assert.equal(C.canPlaceLodge('large', 19, 12, false), false);
  assert.equal(C.canPlaceLodge('large', 12, 10, true), true);
  assert.equal(C.canPlaceLodge('large', 12, 11, true), false);
  assert.equal(C.canPlaceLodge('small', -1, 0, false), false);
  const game = newGame({ lodgeKind: 'large', lodgeX: 18, lodgeY: 12, rotated: false });
  assert.equal(game.lodge.area, 24);
  assert.equal(game.grid[C.idxOf(23, 15)].kind, 'lodge');
});

test('Laube wirft Schatten nach Norden und Osten, nicht nach Süden', () => {
  const state = newGame();
  const shade = C.computeShade(state);
  assert.equal(shade[C.idxOf(4, 1)], 2);
  assert.equal(shade[C.idxOf(4, 0)], 2);
  assert.equal(shade[C.idxOf(8, 2)], 2);
  assert.equal(shade[C.idxOf(10, 2)], 1);
  assert.equal(shade[C.idxOf(12, 2)], 0);
  assert.equal(shade[C.idxOf(9, 4)], 2);
  assert.equal(shade[C.idxOf(14, 4)], 0);
  assert.equal(shade[C.idxOf(4, 6)], 0);
  assert.equal(shade[C.idxOf(0, 0)], 0);
});

test('Beet bauen, Radieschen anbauen, wachsen lassen und ernten', () => {
  const state = newGame();
  const idx = C.idxOf(0, 4);
  let res = C.buildBed(state, idx, false);
  assert.equal(res.ok, true);
  assert.equal(state.budget, 652);
  assert.equal(state.grid[idx].kind, 'bed');
  assert.equal(state.grid[idx].raised, false);

  res = C.plantCrop(state, idx, 'radish', 'direct');
  assert.equal(res.ok, true);
  assert.equal(res.warning, null);
  assert.equal(state.grid[idx].crop, 'radish');

  for (let guard = 0; guard < 10 && !C.isHarvestable(state, idx); guard += 1) {
    C.advanceWeek(state);
  }
  assert.equal(C.isHarvestable(state, idx), true);

  res = C.harvest(state, idx);
  assert.equal(res.ok, true);
  assert.equal(res.crop, 'radish');
  assert.ok(res.units >= 0.25);
  assert.ok(Math.abs(res.points - res.units * 2) < 1e-9);
  assert.equal(state.stats.harvestValue, res.points);
  assert.equal(state.stats.harvests, 1);
  assert.equal(state.grid[idx].crop, null);
  assert.equal(state.grid[idx].lastFamily, 'root');
  assert.equal(state.grid[idx].kind, 'bed');
  assert.equal(C.harvest(state, idx).ok, false);
});

test('Anbauzeiten und Anbauweisen werden geprüft', () => {
  const state = newGame();
  assert.equal(C.isInWindow('radish', 10), true);
  assert.equal(C.isInWindow('radish', 9), false);
  assert.equal(C.isInWindow('carrot', 10), false);
  assert.equal(C.isInWindow('carrot', 12), true);
  assert.equal(C.isInWindow('spinach', 36), true);
  assert.equal(C.isInWindow('spinach', 25), false);

  const early = C.idxOf(0, 4);
  C.buildBed(state, early, false);
  assert.equal(C.plantCrop(state, early, 'carrot', 'direct').error, 'outOfSeason');
  assert.equal(C.plantCrop(state, early, 'radish', 'seedling').error, 'methodNotAllowed');

  state.week = 12;
  state.weather = C.weatherFor(state.seed, 12);
  assert.equal(C.plantCrop(state, early, 'radish', 'seedling').error, 'methodNotAllowed');
  const carrot = C.idxOf(8, 4);
  C.buildBed(state, carrot, false);
  assert.equal(C.plantCrop(state, carrot, 'carrot', 'mixed').error, 'methodNeedsNeighbor');

  const neighbor = C.idxOf(9, 4);
  C.buildBed(state, neighbor, false);
  assert.equal(C.plantCrop(state, neighbor, 'lettuce', 'direct').ok, true);
  assert.ok(C.availableMethods(state, carrot, 'carrot').indexOf('mixed') >= 0);
  assert.equal(C.plantCrop(state, carrot, 'carrot', 'mixed').ok, true);

  const noDirect = C.idxOf(0, 5);
  C.buildBed(state, noDirect, false);
  state.week = 18;
  state.weather = C.weatherFor(state.seed, 18);
  assert.equal(C.plantCrop(state, noDirect, 'tomato', 'direct').error, 'methodNotAllowed');
  assert.equal(C.plantCrop(state, noDirect, 'tomato', 'seedling').ok, true);
});

test('Fruchtwechsel-Warnung und Bodenfruchtbarkeit wirken', () => {
  const state = newGame();
  const idx = C.idxOf(0, 4);
  C.buildBed(state, idx, false);
  C.plantCrop(state, idx, 'radish', 'direct');
  for (let guard = 0; guard < 10 && !C.isHarvestable(state, idx); guard += 1) {
    C.advanceWeek(state);
  }
  C.harvest(state, idx);
  assert.equal(state.grid[idx].lastFamily, 'root');
  if (state.week <= 36) {
    const again = C.plantCrop(state, idx, 'radish', 'direct');
    assert.equal(again.ok, true);
    assert.equal(again.warning, 'rotation');
  }

  const potatoBed = C.idxOf(1, 4);
  C.buildBed(state, potatoBed, false);
  assert.equal(state.grid[potatoBed].fertility, 3);
  state.week = 12;
  state.weather = C.weatherFor(state.seed, 12);
  C.plantCrop(state, potatoBed, 'potato', 'direct');
  for (let guard = 0; guard < 30 && !C.isHarvestable(state, potatoBed); guard += 1) {
    C.advanceWeek(state);
  }
  if (C.isHarvestable(state, potatoBed)) {
    C.harvest(state, potatoBed);
    assert.equal(state.grid[potatoBed].fertility, 2);
  }
});

test('Hochbeet, Kompost, Gründüngung und Obstbaum', () => {
  const state = newGame({ budget: 600 });
  const raised = C.idxOf(0, 4);
  let res = C.buildBed(state, raised, true);
  assert.equal(res.ok, true);
  assert.equal(state.grid[raised].raised, true);

  const compostAt = C.idxOf(8, 4);
  res = C.buildStructure(state, compostAt, 'compost');
  assert.equal(res.ok, true);
  assert.equal(C.buildStructure(state, C.idxOf(14, 4), 'compost').error, 'oneCompostOnly');
  state.compost = 2;
  res = C.applyCompost(state, raised);
  assert.equal(res.ok, true);
  assert.equal(state.grid[raised].fertility, 4);
  assert.equal(state.compost, 1);
  state.grid[raised].fertility = 5;
  assert.equal(C.applyCompost(state, raised).error, 'fertilityMax');

  const green = C.idxOf(1, 4);
  C.buildBed(state, green, false);
  res = C.sowGreenManure(state, green);
  assert.equal(res.ok, true);
  assert.equal(state.grid[green].method, 'green_manure');
  for (let guard = 0; guard < 15 && state.grid[green].growth < 8; guard += 1) {
    C.advanceWeek(state);
  }
  assert.ok(state.grid[green].growth >= 8);
  res = C.harvest(state, green);
  assert.equal(res.ok, true);
  assert.equal(res.kind, 'dugIn');
  assert.equal(state.grid[green].fertility, 5);
  assert.equal(state.grid[green].lastFamily, 'green_manure');

  const tree = C.idxOf(12, 4);
  res = C.buildStructure(state, tree, 'tree_apple');
  assert.equal(res.ok, true);
  state.week = 40;
  res = C.harvest(state, tree);
  assert.equal(res.ok, true);
  assert.equal(res.kind, 'treeHarvest');
  assert.equal(res.units, 14);
  assert.equal(res.points, 28);
  assert.equal(C.harvest(state, tree).error, 'notHarvestable');
});

test('Wasseranschluss berechnet Kosten, Regenwasser braucht Speicher', () => {
  const tap = newGame();
  const bed = C.idxOf(0, 4);
  C.buildBed(tap, bed, false);
  C.plantCrop(tap, bed, 'radish', 'direct');
  const before = tap.budget;
  const week = C.advanceWeek(tap);
  assert.ok(tap.water.used > 0);
  assert.ok(week.waterCost > 0);
  assert.ok(tap.budget < before);
  assert.equal(tap.water.cost > 0, true);

  const rain = newGame({ supply: 'rain' });
  C.buildBed(rain, bed, false);
  C.plantCrop(rain, bed, 'radish', 'direct');
  const result = C.advanceWeek(rain);
  assert.ok(result.shortageCells.indexOf(bed) >= 0);
  assert.equal(rain.grid[bed].growth, 0);
  assert.ok(rain.grid[bed].health <= 85);
  assert.equal(rain.stats.waterShortageWeeks, 1);
  assert.equal(rain.stats.quietViolations, 0);

  const storage = C.buildStructure(rain, C.idxOf(8, 4), 'water_tank');
  assert.equal(storage.ok, true);
  assert.equal(rain.water.capacity, 1000);
  assert.equal(C.buildStructure(newGame(), C.idxOf(8, 4), 'water_tank').error, 'rainOnly');
  let collected = 0;
  for (let i = 0; i < 12; i += 1) {
    const step = C.advanceWeek(rain);
    collected += step.rainCollected;
  }
  assert.ok(collected > 0);
  assert.ok(rain.water.stored <= 1000);
  assert.ok(rain.water.stored > 0);
});

test('Vereinsregeln: Anbaufläche und Heckenhöhe, Regelbrüche sind nicht baubar', () => {
  const state = newGame();
  state.budget = 5000;
  let rules = C.inspectRules(state);
  assert.ok(rules.issues.some((i) => i.code === 'productive'));
  assert.equal(rules.compliance, 12);

  const hedge = C.idxOf(0, 0);
  assert.equal(C.buildStructure(state, hedge, 'hedge_tall').error, 'structureNotAllowed');
  assert.equal(state.grid[hedge].kind, 'grass');

  // Alte Stände mit zu hoher Hecke werden gemeldet und lassen sich zurücknehmen.
  assert.equal(C.buildStructure(state, hedge, 'hedge_low').ok, true);
  state.grid[hedge].structure = 'hedge_tall';
  state.grid[C.idxOf(1, 0)].structure = 'hedge_tall';
  state.grid[C.idxOf(0, 1)].structure = 'hedge_tall';
  state.grid[C.idxOf(1, 1)].structure = 'hedge_tall';
  rules = C.inspectRules(state);
  assert.ok(rules.issues.some((i) => i.code === 'hedge' && i.count === 1));
  assert.equal(rules.compliance, 8);

  assert.equal(C.MIN_PRODUCTIVE_CELLS, 128);
  assert.equal(C.MIN_PRODUCTIVE_PERCENT, 33.3);
  const cells = grassCells(state);
  for (let i = 0; i < 127; i += 1) {
    assert.equal(C.buildBed(state, cells[i], false).ok, true);
  }
  rules = C.inspectRules(state);
  const under = rules.issues.find((i) => i.code === 'productive');
  assert.ok(under);
  assert.equal(under.percent, 33.1);
  assert.equal(under.need, 33.3);
  assert.equal(rules.productive, 127);
  assert.equal(rules.productivePercent, 33.1);
  assert.equal(rules.compliance, 8);
  assert.equal(C.buildBed(state, cells[127], false).ok, true);
  rules = C.inspectRules(state);
  assert.ok(!rules.issues.some((i) => i.code === 'productive'));
  assert.equal(rules.productive, 128);
  assert.equal(rules.productivePercent, 33.3);
  assert.equal(rules.compliance, 16);

  assert.equal(C.trimHedge(state, hedge).ok, true);
  assert.equal(state.grid[hedge].structure, 'hedge_low');
  rules = C.inspectRules(state);
  assert.ok(!rules.issues.some((i) => i.code === 'hedge'));
  assert.equal(rules.compliance, 20);
});

test('Lärmzeiten: Bauen, Räumen und Mähen nur 8–13 und 15–20 Uhr, kein Rabatt für Regelbruch', () => {
  const state = newGame();
  assert.equal(state.clock.hour, C.DAY_START_HOUR);
  assert.equal(C.isNoisyTime(state), true);
  assert.equal(C.noisyCost(state, 3), 3);
  const idx = C.idxOf(0, 0);

  state.clock.hour = 13;
  assert.equal(C.isNoisyTime(state), false);
  assert.equal(C.buildBed(state, idx, false).error, 'noisyHours');
  assert.equal(C.buildStructure(state, C.idxOf(0, 4), 'bench').error, 'noisyHours');
  state.clock.hour = 14;
  assert.equal(C.buildStructure(state, C.idxOf(0, 4), 'bench').error, 'noisyHours');
  state.clock.hour = 15;
  assert.equal(C.isNoisyTime(state), true);
  assert.equal(C.buildBed(state, idx, false).ok, true);
  state.clock.hour = 20;
  assert.equal(C.isNoisyTime(state), false);
  assert.equal(C.buildBed(state, C.idxOf(1, 0), false).error, 'noisyHours');
  assert.equal(C.clearCell(state, idx).error, 'noisyHours');
  state.clock.hour = 8;
  assert.equal(C.buildBed(state, C.idxOf(1, 0), false).ok, true);
  assert.equal(C.setQuietMode(state, false).respectQuietHours, true);
  assert.equal(state.stats.quietViolations, 0);

  assert.equal(C.buildBed(state, idx, false).error, 'notGrass');
  assert.equal(C.buildStructure(state, C.idxOf(0, 4), 'unknown').error, 'noStructure');
  assert.equal(C.plantCrop(state, idx, 'radish', 'direct').ok, true);
  assert.equal(C.plantCrop(state, idx, 'radish', 'direct').error, 'bedOccupied');
  const poor = newGame();
  poor.budget = 0;
  assert.equal(C.buildBed(poor, C.idxOf(0, 4), false).error, 'noMoney');
  assert.equal(C.applyCompost(poor, C.idxOf(0, 4)).error, 'notBed');
});

test('Gewächshaus: höchstens eines, verlängert das Anbauffenster der Nachbarfelder und beschleunigt Wachstum', () => {
  const state = newGame();
  const gh = C.idxOf(6, 8);
  assert.equal(C.buildStructure(state, gh, 'greenhouse').ok, true);
  assert.equal(C.buildStructure(state, C.idxOf(12, 8), 'greenhouse').error, 'oneGreenhouseOnly');
  assert.equal(C.nextToGreenhouse(state, C.idxOf(6, 10)), true);
  assert.equal(C.nextToGreenhouse(state, C.idxOf(0, 4)), false);
  const bed = C.idxOf(6, 10);
  const far = C.idxOf(0, 4);
  assert.equal(C.buildBed(state, bed, false).ok, true);
  assert.equal(C.buildBed(state, far, false).ok, true);

  // Karotten: Fenster Woche 12–28, mit Gewächshaus schon ab Woche 10.
  assert.equal(state.week, 10);
  assert.equal(C.isInWindow('carrot', 10), false);
  assert.equal(C.isInWindowAt(state, far, 'carrot'), false);
  assert.equal(C.isInWindowAt(state, bed, 'carrot'), true);
  assert.equal(C.plantCrop(state, far, 'carrot', 'direct').error, 'outOfSeason');
  assert.equal(C.plantCrop(state, bed, 'carrot', 'direct').ok, true);
  // Am Ende des Fensters: Woche 30 mit Gewächshaus, ohne nicht.
  state.week = 30;
  assert.equal(C.isInWindowAt(state, bed, 'carrot'), true);
  assert.equal(C.isInWindowAt(state, far, 'carrot'), false);

  const grow = newGame();
  assert.equal(C.buildStructure(grow, gh, 'greenhouse').ok, true);
  assert.equal(C.buildBed(grow, bed, false).ok, true);
  assert.equal(C.buildBed(grow, far, false).ok, true);
  assert.equal(C.plantCrop(grow, bed, 'radish', 'direct').ok, true);
  assert.equal(C.plantCrop(grow, far, 'radish', 'direct').ok, true);
  C.advanceWeek(grow);
  assert.ok(grow.grid[bed].growth > grow.grid[far].growth);
});

test('Wochenablauf, Bericht und Zufallsereignisse sind stabil', () => {
  const state = newGame();
  C.buildBed(state, C.idxOf(0, 4), false);
  C.buildBed(state, C.idxOf(1, 4), false);
  C.plantCrop(state, C.idxOf(0, 4), 'radish', 'direct');
  C.plantCrop(state, C.idxOf(1, 4), 'spinach', 'direct');
  const report = C.advanceWeek(state);
  assert.equal(report.ok, true);
  assert.equal(report.finished, false);
  assert.equal(report.resolvedWeek, 10);
  assert.equal(report.newWeek, 11);
  assert.equal(state.week, 11);
  assert.ok(Array.isArray(report.events));
  assert.ok(report.events.every((e) => typeof e.code === 'string'));
  assert.ok(state.history.length === 1);
  assert.equal(state.history[0].week, 10);
});

test('Eine vollständige Saison ist spielbar und mit guter Pflege gewinnbar', () => {
  const state = newGame();
  const picked = grassCells(state).filter((i) => C.rowOf(i) >= 4).slice(0, 124);
  assert.equal(picked.length, 124);
  for (const idx of picked) {
    assert.equal(C.buildBed(state, idx, false).ok, true);
  }
  const tree = grassCells(state).find((i) => C.rowOf(i) === 1 && C.colOf(i) === 1);
  if (tree !== undefined) {
    assert.equal(C.buildStructure(state, tree, 'tree_apple').ok, true);
  }
  const order = ['radish', 'spinach', 'lettuce', 'carrot', 'bush_bean', 'zucchini', 'herbs', 'marigold', 'pea', 'onion', 'kohlrabi', 'potato', 'tomato', 'cucumber', 'pumpkin'];
  let guard = 0;
  let lastReport = null;
  while (!state.finished && guard < 60) {
    guard += 1;
    for (const idx of picked) {
      if (state.grid[idx].crop && C.isHarvestable(state, idx)) {
        assert.equal(C.harvest(state, idx).ok, true);
      }
    }
    for (const idx of picked) {
      if (state.grid[idx].crop || state.grid[idx].method) {
        continue;
      }
      for (const cropId of order) {
        if (!C.isInWindow(cropId, state.week)) {
          continue;
        }
        const methods = C.availableMethods(state, idx, cropId);
        const method = ['direct', 'seedling', 'rows', 'mulch', 'squarefoot', 'mixed'].find((m) => methods.indexOf(m) >= 0);
        if (!method) {
          continue;
        }
        const planted = C.plantCrop(state, idx, cropId, method);
        if (planted.ok || planted.error === 'noMoney') {
          break;
        }
      }
    }
    lastReport = C.advanceWeek(state);
    assert.equal(lastReport.ok, true);
  }
  assert.equal(state.finished, true);
  assert.equal(state.week, 52);
  assert.equal(lastReport.finished, true);
  assert.equal(state.history.length, 43);
  assert.ok(state.result);
  assert.ok(state.result.total >= 70, 'Gesamtpunktzahl zu niedrig: ' + state.result.total);
  assert.equal(state.result.rank, 1);
  assert.equal(state.result.verdict, 'win');
  assert.equal(state.result.prize, 120);
  assert.ok(state.result.harvest > 0);
  assert.ok(state.result.care > 0);
  assert.equal(state.result.compliance, 20);
  assert.equal(C.advanceWeek(state).error, 'finished');
  assert.equal(C.buildBed(state, C.idxOf(0, 0), false).error, 'finished');
});

test('Tagesrunde beginnt um 8 Uhr, läuft bis 24:00 und wartet auf die nächste Runde', () => {
  const state = newGame();
  assert.deepEqual(state.clock, { day: 1, hour: C.DAY_START_HOUR, minute: 0, running: true, speed: C.DEFAULT_SPEED });
  assert.deepEqual(C.CLOCK_SPEEDS, [1, 5, 15, 60]);
  assert.equal(C.DAY_MINUTES, 1440);
  assert.equal(C.isRoundOpen(state), true);
  // Slowest speed: 1 second = 1 game minute.
  assert.equal(C.setClockSpeed(state, 1).speed, 1);
  let step = C.tickClock(state);
  assert.equal(step.ok, true);
  assert.equal(step.ended, false);
  assert.equal(state.clock.hour, 8);
  assert.equal(state.clock.minute, 1);
  for (let i = 0; i < 59; i += 1) {
    C.tickClock(state);
  }
  assert.equal(state.clock.hour, 9);
  assert.equal(state.clock.minute, 0);
  // Fastest speed: 1 second = 1 game hour.
  assert.equal(C.setClockSpeed(state, 60).speed, 60);
  C.tickClock(state);
  assert.equal(state.clock.hour, 10);
  assert.equal(state.clock.minute, 0);
  assert.equal(C.tickClock(state).ended, false);
  assert.equal(C.setClockSpeed(state, 15).speed, 15);
  for (let i = 0; i < 48; i += 1) {
    C.tickClock(state);
  }
  assert.equal(state.clock.hour, 23);
  assert.equal(state.clock.minute, 0);
  assert.equal(C.setClockSpeed(state, 60).speed, 60);
  const last = C.tickClock(state);
  assert.equal(last.ended, true);
  assert.equal(state.clock.hour, 24);
  assert.equal(state.clock.minute, 0);
  assert.equal(state.clock.running, false);
  assert.equal(C.isRoundOpen(state), false);
  assert.equal(C.tickClock(state).alreadyEnded, true);
  assert.equal(state.clock.hour, 24);
  assert.equal(C.setClockSpeed(state, 4).error, 'roundClosed');
  assert.equal(C.startNextRound(state).day, 2);
  assert.equal(state.clock.hour, C.DAY_START_HOUR);
  assert.equal(state.clock.minute, 0);
  assert.equal(state.clock.day, 2);
  assert.equal(state.clock.running, true);
  assert.equal(C.startNextRound(state).error, 'roundRunning');
  assert.equal(C.pauseClock(state).running, false);
  assert.equal(C.setClockSpeed(state, 60).speed, 60);
  assert.equal(state.clock.running, true);
  assert.equal(C.setClockSpeed(state, 8).speed, C.DEFAULT_SPEED);
  assert.equal(C.setClockSpeed(state, 99).speed, C.DEFAULT_SPEED);
});

test('Nach Tag 7 löst die nächste Runde die Woche auf, nach Woche 52 die Saison', () => {
  const state = newGame();
  C.buildBed(state, C.idxOf(0, 4), false);
  C.plantCrop(state, C.idxOf(0, 4), 'radish', 'direct');
  state.clock.day = C.DAYS_PER_WEEK;
  state.clock.hour = 24;
  state.clock.running = false;
  let res = C.startNextRound(state);
  assert.equal(res.ok, true);
  assert.equal(res.weekResolved, true);
  assert.equal(res.day, 1);
  assert.equal(res.hour, C.DAY_START_HOUR);
  assert.equal(state.week, 11);
  assert.equal(state.clock.day, 1);
  assert.equal(state.clock.hour, C.DAY_START_HOUR);
  assert.equal(state.clock.running, true);
  assert.equal(res.report.resolvedWeek, 10);
  assert.equal(state.history.length, 1);

  const full = newGame();
  let guard = 0;
  while (!full.finished && guard < 60) {
    guard += 1;
    full.clock.day = C.DAYS_PER_WEEK;
    full.clock.hour = 24;
    full.clock.running = false;
    const step = C.startNextRound(full);
    assert.equal(step.ok, true);
    assert.equal(step.weekResolved, true);
  }
  assert.equal(full.finished, true);
  assert.equal(full.week, 52);
  assert.equal(full.history.length, 43);
  assert.ok(full.result);
  assert.equal(C.startNextRound(full).error, 'finished');
});

test('Sonnenstand, Lichtphasen und Schatten folgen der Tageszeit', () => {
  const state = newGame();
  const sunrise = C.sunInfo(state, 6);
  assert.equal(sunrise.phase, 'sunrise');
  assert.equal(sunrise.sunrise, 6);
  assert.equal(sunrise.sunset, 20);
  assert.equal(sunrise.daylight, true);
  assert.equal(C.sunInfo(state, 9).phase, 'morning');
  const noon = C.sunInfo(state, 13);
  assert.equal(noon.phase, 'midday');
  assert.equal(noon.elevation, 1);
  assert.equal(noon.light, 1);
  assert.equal(C.sunInfo(state, 19).phase, 'afternoon');
  assert.equal(C.sunInfo(state, 20).phase, 'sunset');
  const night = C.sunInfo(state, 23);
  assert.equal(night.phase, 'night');
  assert.equal(night.daylight, false);
  assert.equal(night.light, 0);
  assert.equal(C.sunInfo(state, 13).sunX > C.sunInfo(state, 9).sunX, true);

  const morningShade = C.computeShade(state, 8);
  assert.ok(morningShade[C.idxOf(3, 2)] > 0, 'Morgen: Schatten fällt nach Westen');
  assert.equal(morningShade[C.idxOf(9, 2)], 0, 'Morgen: östlich der Laube ist frei');
  const noonShade = C.computeShade(state, 13);
  assert.equal(noonShade[C.idxOf(4, 1)], 2, 'Mittag: Schatten fällt nach Norden');
  assert.equal(noonShade[C.idxOf(4, 0)], 2, 'Mittag: Schatten reicht zwei Kacheln nach Norden');
  assert.equal(noonShade[C.idxOf(10, 2)], 0);
  assert.equal(noonShade[C.idxOf(1, 2)], 0);
  assert.ok(noonShade[C.idxOf(3, 2)] <= 1 && noonShade[C.idxOf(9, 2)] <= 1, 'Mittag: nur leichte Eckschatten an den Seiten');
  const eveningShade = C.computeShade(state, 19);
  assert.ok(eveningShade[C.idxOf(8, 2)] > 0, 'Abend: Schatten fällt nach Osten');
  assert.equal(eveningShade[C.idxOf(3, 2)], 0, 'Abend: westlich der Laube ist frei');
  const nightShade = C.computeShade(state, 23);
  assert.equal(nightShade.every((value) => value === 0), true, 'Nachts gibt es keinen Sonnenschatten');

  const winter = newGame();
  winter.week = 50;
  assert.equal(C.sunInfo(winter, 8).phase, 'sunrise');
  assert.equal(C.sunInfo(winter, 17).phase, 'sunset');
  assert.equal(C.sunInfo(winter, 7).phase, 'night');
  const summer = newGame();
  summer.week = 24;
  assert.equal(C.sunInfo(summer, 5).phase, 'sunrise');
  assert.equal(C.sunInfo(summer, 21).phase, 'sunset');
});

test('Normalisieren ergänzt die Tagesuhr für alte Stände und begrenzt sie', () => {
  const state = newGame();
  state.clock = { day: 4, hour: 17, minute: 30, running: true, speed: 60 };
  const raw = JSON.parse(JSON.stringify(state));
  const kept = C.normalizeState(raw);
  assert.deepEqual(kept.clock, { day: 4, hour: 17, minute: 30, running: true, speed: 60 });
  const old = JSON.parse(JSON.stringify(raw));
  delete old.clock;
  const migrated = C.normalizeState(old);
  assert.deepEqual(migrated.clock, { day: 1, hour: C.DAY_START_HOUR, minute: 0, running: false, speed: C.DEFAULT_SPEED });
  const legacy = JSON.parse(JSON.stringify(raw));
  legacy.clock = { day: 4, hour: 17, running: true, speed: 8 };
  const legacyFixed = C.normalizeState(legacy);
  assert.deepEqual(legacyFixed.clock, { day: 4, hour: 17, minute: 0, running: true, speed: C.DEFAULT_SPEED });
  const odd = JSON.parse(JSON.stringify(raw));
  odd.clock = { day: 99, hour: -5, minute: 99, running: 'yes', speed: 7 };
  const fixed = C.normalizeState(odd);
  assert.deepEqual(fixed.clock, { day: C.DAYS_PER_WEEK, hour: 0, minute: 59, running: true, speed: C.DEFAULT_SPEED });
});

test('Normalisieren stellt gültige Stände wieder her und lehnt Unsinn ab', () => {
  const state = newGame({ supply: 'rain' });
  C.buildBed(state, C.idxOf(0, 4), false);
  C.buildStructure(state, C.idxOf(8, 4), 'rain_barrel');
  state.budget = 123.456;
  state.water.stored = 5000;
  const raw = JSON.parse(JSON.stringify(state));
  const normalized = C.normalizeState(raw);
  assert.ok(normalized);
  assert.equal(normalized.week, 10);
  assert.equal(normalized.budget, 123.46);
  assert.equal(normalized.grid[C.idxOf(0, 4)].kind, 'bed');
  assert.equal(normalized.water.capacity, 300);
  assert.equal(normalized.water.stored, 300);
  assert.equal(C.normalizeState(null), null);
  assert.equal(C.normalizeState({}), null);
  assert.equal(C.normalizeState(Object.assign({}, raw, { grid: raw.grid.slice(0, 3) })), null);
  assert.equal(C.normalizeState(Object.assign({}, raw, { version: 2 })), null);
  assert.equal(C.normalizeState(Object.assign({}, raw, { supply: 'spring' })), null);
  assert.equal(C.normalizeState(Object.assign({}, raw, { lodge: { kind: 'large', x: 20, y: 14, rotated: false } })), null);
});

test('Regentonne passt nur direkt an den Regenabfluss der Laube', () => {
  const state = newGame({ supply: 'rain' });
  const pipe = C.idxOf(7, 5);
  assert.equal(C.downpipeCell(state), pipe);
  assert.equal(C.rainBarrelSpot(state, C.idxOf(8, 4)), true);
  assert.equal(C.rainBarrelSpot(state, C.idxOf(8, 5)), true);
  assert.equal(C.rainBarrelSpot(state, C.idxOf(6, 6)), true);
  assert.equal(C.rainBarrelSpot(state, C.idxOf(7, 6)), true);
  assert.equal(C.rainBarrelSpot(state, C.idxOf(12, 4)), false);
  assert.equal(C.rainBarrelSpot(state, C.idxOf(0, 0)), false);
  assert.equal(C.buildStructure(state, C.idxOf(12, 4), 'rain_barrel').error, 'rainBarrelDownpipe');
  assert.equal(state.grid[C.idxOf(12, 4)].kind, 'grass');
  assert.equal(C.buildStructure(state, C.idxOf(8, 4), 'rain_barrel').ok, true);
  assert.equal(state.water.capacity, 300);
  assert.equal(C.rainBarrelSpot(state, C.idxOf(8, 4)), false);
  assert.equal(C.buildStructure(state, C.idxOf(8, 4), 'rain_barrel').error, 'notGrass');
  assert.equal(C.buildStructure(state, C.idxOf(6, 6), 'rain_barrel').ok, true);
  assert.equal(state.water.capacity, 600);
  assert.equal(C.countStructures(state, 'rain_barrel'), 2);

  assert.equal(C.buildStructure(state, C.idxOf(12, 4), 'water_tank').ok, true);
  assert.equal(C.countStructures(state, 'water_tank'), 1);

  const tap = newGame({ supply: 'tap' });
  assert.equal(C.rainBarrelSpot(tap, C.idxOf(8, 4)), false);
  assert.equal(C.buildStructure(tap, C.idxOf(8, 4), 'rain_barrel').error, 'rainOnly');
  assert.equal(C.buildStructure(tap, C.idxOf(12, 4), 'water_tank').error, 'rainOnly');

  const smallTurned = newGame({ supply: 'rain', lodgeKind: 'small', rotated: true, lodgeX: 4, lodgeY: 2 });
  assert.deepEqual(C.lodgeDims('small', true), { w: 2, h: 4 });
  assert.equal(C.downpipeCell(smallTurned), C.idxOf(5, 5));
  assert.equal(C.rainBarrelSpot(smallTurned, C.idxOf(4, 6)), true);
  assert.equal(C.rainBarrelSpot(smallTurned, C.idxOf(6, 4)), true);
  assert.equal(C.rainBarrelSpot(smallTurned, C.idxOf(6, 0)), false);
  assert.equal(C.buildStructure(smallTurned, C.idxOf(6, 4), 'rain_barrel').ok, true);
});

test('Feinkacheln: Strukturen belegen 2 × 2 Kacheln und alte 12 × 8-Stände werden umgestellt', () => {
  const state = newGame({ supply: 'rain' });
  const anchor = C.idxOf(8, 4);
  assert.equal(C.buildStructure(state, anchor, 'rain_barrel').ok, true);
  for (const idx of [C.idxOf(8, 4), C.idxOf(9, 4), C.idxOf(8, 5), C.idxOf(9, 5)]) {
    assert.equal(state.grid[idx].kind, 'structure');
    assert.equal(state.grid[idx].structureAnchor, anchor);
  }
  assert.equal(C.buildStructure(state, C.idxOf(11, 4), 'compost').ok, true);
  const blocked = C.idxOf(10, 4);
  assert.equal(C.buildStructure(state, blocked, 'bench').error, 'noSpace');
  assert.equal(C.canPlaceStructure(state, blocked), false);
  assert.equal(C.clearCell(state, C.idxOf(9, 5)).ok, true);
  assert.equal(state.grid[anchor].kind, 'grass');
  assert.equal(state.grid[C.idxOf(9, 5)].kind, 'grass');

  const full = newGame();
  const oldGrid = [];
  for (let i = 0; i < C.LEGACY_CELL_COUNT; i += 1) {
    oldGrid.push({ kind: 'grass', raised: false, crop: null, method: null, growth: 0, health: 100, stress: 0, lastFamily: null, fertility: 3, structure: null, harvested: false });
  }
  oldGrid[0].kind = 'bed';
  oldGrid[0].crop = 'radish';
  oldGrid[0].method = 'direct';
  oldGrid[0].growth = 3;
  oldGrid[2].kind = 'structure';
  oldGrid[2].structure = 'water_tank';
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 12; c += 1) {
      if (c >= 4 && c < 6 && r >= 2 && r < 4) {
        oldGrid[r * 12 + c] = { kind: 'lodge' };
      }
    }
  }
  const raw = {
    version: 1,
    seed: 42,
    week: 15,
    budget: 500,
    supply: 'rain',
    lodge: { kind: 'medium', x: 4, y: 2, rotated: false },
    grid: oldGrid,
    water: { stored: 0, capacity: 0, used: 0, cost: 0 },
    stats: { harvestValue: 0, harvestUnits: 0, harvests: 0, waterShortageWeeks: 0, quietViolations: 0, praise: 0, healthSum: 0, healthSamples: 0, plantedWeeks: 0, bedWeeks: 0 }
  };
  const migrated = C.normalizeState(raw);
  assert.ok(migrated);
  assert.equal(migrated.grid.length, C.CELL_COUNT);
  for (let r = 4; r < 8; r += 1) {
    for (let c = 8; c < 12; c += 1) {
      assert.equal(migrated.grid[C.idxOf(c, r)].kind, 'lodge');
    }
  }
  assert.equal(migrated.grid[C.idxOf(0, 0)].kind, 'bed');
  assert.equal(migrated.grid[C.idxOf(0, 0)].crop, 'radish');
  assert.equal(migrated.grid[C.idxOf(1, 1)].kind, 'bed');
  assert.equal(migrated.grid[C.idxOf(1, 1)].crop, 'radish');
  const tankAnchor = C.idxOf(4, 0);
  assert.equal(migrated.grid[tankAnchor].kind, 'structure');
  assert.equal(migrated.grid[C.idxOf(5, 1)].structureAnchor, tankAnchor);
  assert.equal(migrated.water.capacity, 1000);
});

test('Gründecke: Blumenwiese lockt Insekten an, Vögel folgen, Rasen mähen gibt Kompost', () => {
  const state = newGame();
  const meadow = C.idxOf(0, 0);
  const lawn = C.idxOf(1, 0);
  const start = state.budget;
  assert.equal(C.sowCover(state, meadow, 'meadow').ok, true);
  assert.equal(C.sowCover(state, lawn, 'lawn').ok, true);
  assert.equal(state.budget, Math.round((start - C.MEADOW_COST - C.LAWN_COST) * 100) / 100);
  assert.equal(C.sowCover(state, meadow, 'meadow').error, 'coverOccupied');
  assert.equal(C.buildBed(state, meadow, false).error, 'coverOccupied');

  state.week = 37;
  assert.equal(C.sowCover(state, C.idxOf(2, 0), 'meadow').error, 'outOfSeason');
  assert.equal(C.sowCover(state, C.idxOf(2, 0), 'lawn').ok, true);
  assert.equal(C.clearCover(state, C.idxOf(2, 0)).ok, true);
  state.week = 10;

  C.advanceWeek(state);
  assert.equal(state.grid[meadow].coverAge, 1);
  assert.equal(state.garden.insects, 0);
  C.advanceWeek(state);
  assert.equal(state.grid[meadow].coverAge, 2);
  assert.equal(state.grid[lawn].coverAge, 2);
  assert.equal(state.garden.insects, C.MEADOW_INSECTS);
  assert.equal(state.garden.birds, C.MEADOW_INSECTS * 0.5);

  assert.equal(C.mowLawn(state, meadow).error, 'notLawn');
  assert.equal(C.mowLawn(state, lawn).compostAdded, 0);
  assert.equal(state.grid[lawn].coverAge, 0);
  assert.equal(C.mowLawn(state, lawn).error, 'notGrown');
  C.advanceWeek(state);
  C.advanceWeek(state);
  assert.equal(C.buildStructure(state, C.idxOf(10, 0), 'compost').ok, true);
  const mown = C.mowLawn(state, lawn);
  assert.equal(mown.ok, true);
  assert.equal(mown.compostAdded, 1);
  assert.equal(state.compost, 1);
  assert.equal(state.grid[lawn].coverAge, 0);

  assert.equal(C.clearCover(state, meadow).ok, true);
  assert.equal(state.grid[meadow].cover, null);
  assert.equal(C.clearCover(state, meadow).error, 'noCover');
  C.advanceWeek(state);
  assert.equal(state.garden.insects, 0);
});

test('Gartenkreislauf: Laub, Holz, Häckselgut, Mulch und Kompost', () => {
  const state = newGame();
  const treeAt = C.idxOf(10, 0);
  const bedA = C.idxOf(0, 0);
  const bedB = C.idxOf(1, 0);
  const bedC = C.idxOf(2, 0);
  assert.equal(C.buildStructure(state, treeAt, 'tree_apple').ok, true);
  assert.equal(C.pruneTree(state, treeAt).error, 'pruneSeason');
  state.week = 46;
  const woodRes = C.pruneTree(state, treeAt);
  assert.equal(woodRes.ok, true);
  assert.equal(woodRes.wood, C.PRUNE_WOOD);
  assert.equal(state.materials.wood, C.PRUNE_WOOD);
  assert.equal(C.pruneTree(state, treeAt).error, 'alreadyPruned');

  assert.equal(C.chipWood(state).ok, true);
  assert.equal(state.materials.wood, C.PRUNE_WOOD - 1);
  assert.equal(state.materials.chips, C.CHIPS_PER_WOOD);

  const beforeWood = state.budget;
  const woodBed = C.buildBed(state, bedA, false, 'wood');
  assert.equal(woodBed.ok, true);
  assert.equal(woodBed.material, 'wood');
  assert.equal(woodBed.cost, C.bedBaseCost(false, 'wood'));
  assert.ok(woodBed.cost < C.BED_FLAT_COST);
  assert.equal(state.materials.wood, C.PRUNE_WOOD - 2);
  assert.equal(state.budget, Math.round((beforeWood - woodBed.cost) * 100) / 100);

  const chipsBed = C.buildBed(state, bedB, true, 'chips');
  assert.equal(chipsBed.ok, true);
  assert.equal(chipsBed.cost, C.bedBaseCost(true, 'chips'));
  assert.ok(chipsBed.cost < C.BED_RAISED_COST);
  assert.equal(state.materials.chips, 0);
  state.materials.wood = 0;
  assert.equal(C.buildBed(state, bedC, false, 'chips').error, 'chipsRaisedOnly');
  assert.equal(C.buildBed(state, bedC, true, 'chips').error, 'noChips');
  assert.equal(C.buildBed(state, bedC, true, 'wood').error, 'noWood');
  assert.equal(C.buildBed(state, bedC, false, 'wood').error, 'noWood');

  const report = C.advanceWeek(state);
  assert.equal(report.leavesGained, C.LEAVES_PER_TREE_WEEK);
  assert.equal(state.materials.leaves, C.LEAVES_PER_TREE_WEEK);

  state.week = 15;
  assert.equal(C.buildBed(state, bedC, false, null).ok, true);
  assert.equal(C.plantCrop(state, bedA, 'radish', 'direct').ok, true);
  assert.equal(C.plantCrop(state, bedC, 'radish', 'direct').ok, true);
  assert.equal(C.mulchBed(state, bedA).ok, true);
  assert.equal(state.materials.leaves, C.LEAVES_PER_TREE_WEEK - 1);
  assert.equal(C.mulchBed(state, bedA).error, 'alreadyMulched');
  const weather = { type: 'sunny', rain: 0 };
  assert.ok(C.waterNeedFor(state, bedA, weather, null) < C.waterNeedFor(state, bedC, weather, null));

  state.materials.leaves = C.LEAVES_PER_COMPOST;
  assert.equal(C.compostLeaves(state).error, 'noCompostPlace');
  assert.equal(C.buildStructure(state, C.idxOf(14, 0), 'compost').ok, true);
  const composted = C.compostLeaves(state);
  assert.equal(composted.ok, true);
  assert.equal(composted.compost, 1);
  assert.equal(state.compost, 1);
  assert.equal(state.materials.leaves, 0);
  assert.equal(C.compostLeaves(state).error, 'noLeaves');
  state.compost = C.MAX_COMPOST;
  state.materials.leaves = C.LEAVES_PER_COMPOST;
  assert.equal(C.compostLeaves(state).error, 'compostFull');
});

test('Gartenkreislauf: Vögel geben Gestaltungspunkte und halten Schnecken fern', () => {
  const state = newGame();
  assert.equal(C.buildStructure(state, C.idxOf(10, 0), 'tree_apple').ok, true);
  assert.equal(C.buildStructure(state, C.idxOf(14, 0), 'tree_shade').ok, true);
  for (let c = 0; c < 6; c += 1) {
    assert.equal(C.sowCover(state, C.idxOf(c, 12), 'meadow').ok, true);
  }
  C.advanceWeek(state);
  C.advanceWeek(state);
  assert.equal(state.garden.insects, 6);
  assert.equal(state.garden.birds, 6);
  assert.equal(C.designRaw(state), 9);
  assert.equal(C.scoreState(state).design, 9);

  let found = false;
  for (let seed = 1; seed <= 80 && !found; seed += 1) {
    const game = newGame({ seed: seed });
    C.buildStructure(game, C.idxOf(10, 0), 'tree_apple');
    C.buildStructure(game, C.idxOf(14, 0), 'tree_shade');
    for (let c = 0; c < 10; c += 1) {
      C.sowCover(game, C.idxOf(c, 12), 'meadow');
    }
    C.advanceWeek(game);
    C.advanceWeek(game);
    const bed = C.idxOf(0, 0);
    C.buildBed(game, bed, false);
    C.plantCrop(game, bed, 'radish', 'direct');
    assert.ok(game.garden.birds >= C.SNAIL_BIRDS);
    const weekReport = C.advanceWeek(game);
    for (const ev of weekReport.events) {
      if (ev.code === 'snail_birds' || ev.code === 'snail_mitigated' || ev.code === 'snail_damage') {
        assert.equal(ev.code, 'snail_birds');
        found = true;
      }
    }
  }
  assert.equal(found, true, 'kein Schneckenereignis gefunden');
});

test('Normalisieren ergänzt Material und Gartenkreislauf für alte Stände', () => {
  const fresh = newGame();
  const raw = JSON.parse(JSON.stringify(fresh));
  delete raw.materials;
  delete raw.garden;
  const plain = C.normalizeState(raw);
  assert.deepEqual(plain.materials, { leaves: 0, wood: 0, chips: 0 });
  assert.deepEqual(plain.garden, { insects: 0, birds: 0 });

  const state = newGame();
  const meadow = C.idxOf(0, 0);
  const treeAt = C.idxOf(10, 0);
  C.sowCover(state, meadow, 'meadow');
  state.grid[meadow].coverAge = 3;
  state.materials.leaves = 5;
  state.materials.chips = 3;
  C.buildStructure(state, treeAt, 'tree_apple');
  state.week = 46;
  C.pruneTree(state, treeAt);
  const loaded = C.normalizeState(JSON.parse(JSON.stringify(state)));
  assert.equal(loaded.grid[meadow].cover, 'meadow');
  assert.equal(loaded.grid[meadow].coverAge, 3);
  assert.equal(loaded.grid[treeAt].pruned, true);
  assert.equal(loaded.materials.leaves, 5);
  assert.equal(loaded.materials.chips, 3);
  assert.equal(loaded.materials.wood, C.PRUNE_WOOD);
  assert.equal(loaded.garden.insects, C.MEADOW_INSECTS);
  assert.equal(loaded.garden.birds, C.MEADOW_INSECTS * 0.5 + C.TREE_BIRDS);

  const broken = JSON.parse(JSON.stringify(state));
  broken.grid[meadow].cover = 'jungle';
  broken.materials = { leaves: -5, wood: 'x', chips: 9999 };
  const fixed = C.normalizeState(broken);
  assert.equal(fixed.grid[meadow].cover, null);
  assert.deepEqual(fixed.materials, { leaves: 0, wood: 0, chips: C.MAX_MATERIAL });
});

test('Medaillen: Ertrag, Ökologie und Autarkie werden am Saisonende vergeben', () => {
  const empty = newGame();
  empty.week = C.END_WEEK;
  C.advanceWeek(empty);
  assert.equal(empty.finished, true);
  assert.deepEqual(empty.result.medals.map((m) => m.id), ['yield', 'eco', 'autarky']);
  assert.equal(empty.result.medals.every((m) => m.earned === false), true);
  assert.equal(C.autarkyRaw(empty), 0);

  const onlyYield = newGame();
  onlyYield.stats.harvestValue = 280;
  onlyYield.week = C.END_WEEK;
  C.advanceWeek(onlyYield);
  assert.equal(onlyYield.result.medals.find((m) => m.id === 'yield').earned, true);
  assert.equal(onlyYield.result.medals.find((m) => m.id === 'eco').earned, false);
  assert.equal(onlyYield.result.medals.find((m) => m.id === 'autarky').earned, false);

  // Zähler werden durch echte Aktionen gefüllt
  const counts = newGame();
  counts.materials.wood = 2;
  counts.materials.chips = 2;
  assert.equal(C.buildBed(counts, C.idxOf(0, 0), false, 'wood').ok, true);
  assert.equal(counts.stats.woodBeds, 1);
  assert.equal(C.buildBed(counts, C.idxOf(1, 0), true, 'chips').ok, true);
  assert.equal(counts.stats.chipBeds, 1);
  counts.materials.leaves = 6;
  assert.equal(C.mulchBed(counts, C.idxOf(0, 0)).ok, true);
  assert.equal(counts.stats.mulchedBeds, 1);
  counts.compost = 2;
  assert.equal(C.applyCompost(counts, C.idxOf(0, 0)).ok, true);
  assert.equal(counts.stats.compostApplied, 1);
  assert.equal(C.buildStructure(counts, C.idxOf(4, 0), 'compost').ok, true);
  counts.materials.leaves = C.LEAVES_PER_COMPOST;
  assert.equal(C.compostLeaves(counts).ok, true);
  assert.equal(counts.stats.leavesComposted, 1);
  assert.equal(C.autarkyRaw(counts), 6);
  counts.week = 12;
  assert.equal(C.sowCover(counts, C.idxOf(6, 0), 'lawn').ok, true);
  assert.equal(C.mowLawn(counts, C.idxOf(6, 0)).error, 'notGrown');
  counts.grid[C.idxOf(6, 0)].coverAge = 2;
  assert.equal(C.mowLawn(counts, C.idxOf(6, 0)).ok, true);
  assert.equal(counts.stats.mowings, 1);

  // Bestwerte: Regenwasser, Kompost, Holz, Häcksel, Laubmulch, Laubkompost, Wiese und Bäume
  const state = newGame({ supply: 'rain' });
  assert.equal(C.buildStructure(state, C.idxOf(10, 0), 'tree_apple').ok, true);
  assert.equal(C.buildStructure(state, C.idxOf(14, 0), 'tree_shade').ok, true);
  for (let c = 0; c < 12; c += 1) {
    assert.equal(C.sowCover(state, C.idxOf(c, 12), 'meadow').ok, true);
  }
  C.advanceWeek(state);
  C.advanceWeek(state);
  assert.equal(state.garden.insects, 12);
  assert.equal(state.garden.birds, 9);
  state.stats.compostApplied = 3;
  state.stats.woodBeds = 1;
  state.stats.chipBeds = 1;
  state.stats.mulchedBeds = 1;
  state.stats.leavesComposted = 1;
  assert.equal(C.autarkyRaw(state), 10);
  state.stats.harvestValue = 300;
  state.week = C.END_WEEK;
  const report = C.advanceWeek(state);
  assert.equal(report.finished, true);
  const medal = {};
  for (const m of state.result.medals) {
    medal[m.id] = m;
  }
  assert.equal(medal.yield.earned, true);
  assert.equal(medal.yield.value, 40);
  assert.equal(medal.yield.target, C.YIELD_MEDAL_TARGET);
  assert.equal(medal.eco.earned, true);
  assert.equal(medal.eco.value, 21);
  assert.equal(medal.eco.target, C.ECO_MEDAL_TARGET);
  assert.equal(medal.autarky.earned, true);
  assert.equal(medal.autarky.value, 10);
  assert.equal(medal.autarky.target, C.AUTARKY_TARGET);

  // Alte Ergebnisstände ohne Medaillen werden beim Laden ergänzt
  const saved = JSON.parse(JSON.stringify(state));
  delete saved.result.medals;
  const loaded = C.normalizeState(saved);
  assert.equal(loaded.result.medals.length, 3);
  const loadedMedal = {};
  for (const m of loaded.result.medals) {
    loadedMedal[m.id] = m;
  }
  assert.equal(loadedMedal.yield.value, 40);
  assert.equal(loadedMedal.yield.earned, true);
  assert.equal(loadedMedal.eco.value, 21);
  assert.equal(loadedMedal.eco.earned, true);
  assert.equal(loadedMedal.autarky.value, 10);
  assert.equal(loadedMedal.autarky.earned, true);
});

test('Saatgut: Ernten liefern Saatgut, eigenes Saatgut senkt die Anbaukosten', () => {
  const state = newGame();
  const idx = C.idxOf(0, 4);
  assert.equal(C.buildBed(state, idx, false).ok, true);
  assert.equal(C.seedCount(state, 'radish'), 0);
  assert.equal(C.totalSeeds(state), 0);
  assert.equal(C.usesOwnSeed(state, 'radish', 'direct'), false);
  assert.equal(C.plantCostFor(state, 'radish', 'direct'), 0.75);
  const budgetBefore = state.budget;
  const first = C.plantCrop(state, idx, 'radish', 'direct');
  assert.equal(first.ok, true);
  assert.equal(first.ownSeed, false);
  assert.equal(first.cost, 0.75);
  assert.equal(state.budget, Math.round((budgetBefore - 0.75) * 100) / 100);
  assert.equal(state.stats.seedsBought, 1);
  assert.equal(state.stats.seedsUsed, 0);
  assert.equal(C.buildBed(state, C.idxOf(1, 4), false).ok, true);
  assert.equal(C.sowGreenManure(state, C.idxOf(1, 4)).ok, true);
  assert.equal(state.seeds.green_manure, undefined);
  state.grid[idx].growth = C.CROPS.radish.growWeeks;
  const harvested = C.harvest(state, idx);
  assert.equal(harvested.ok, true);
  assert.equal(harvested.seeds, 2);
  assert.equal(harvested.seedStock, 2);
  assert.equal(C.seedCount(state, 'radish'), 2);
  assert.equal(C.totalSeeds(state), 2);
  assert.equal(state.stats.seedsSaved, 2);
  assert.equal(C.usesOwnSeed(state, 'radish', 'direct'), true);
  assert.equal(C.plantCostFor(state, 'radish', 'direct'), 0.35);
  assert.equal(C.plantCostFor(state, 'radish', 'seedling'), 0.75);
  const budgetAfter = state.budget;
  const second = C.plantCrop(state, idx, 'radish', 'direct');
  assert.equal(second.ok, true);
  assert.equal(second.ownSeed, true);
  assert.equal(second.cost, 0.35);
  assert.equal(state.budget, Math.round((budgetAfter - 0.35) * 100) / 100);
  assert.equal(C.seedCount(state, 'radish'), 1);
  assert.equal(state.stats.seedsUsed, 1);

  // Saatgutlager ist je Kultur auf 20 begrenzt
  const capped = newGame();
  capped.seeds.carrot = C.MAX_SEEDS_PER_CROP - 1;
  const bed = C.idxOf(2, 4);
  assert.equal(C.buildBed(capped, bed, false).ok, true);
  capped.grid[bed].crop = 'carrot';
  capped.grid[bed].method = 'direct';
  capped.grid[bed].growth = C.CROPS.carrot.growWeeks;
  const capHarvest = C.harvest(capped, bed);
  assert.equal(capHarvest.ok, true);
  assert.equal(capHarvest.seeds, 1);
  assert.equal(C.seedCount(capped, 'carrot'), C.MAX_SEEDS_PER_CROP);
  capped.grid[bed].crop = 'carrot';
  capped.grid[bed].method = 'direct';
  capped.grid[bed].growth = C.CROPS.carrot.growWeeks;
  const capHarvest2 = C.harvest(capped, bed);
  assert.equal(capHarvest2.seeds, 0);
  assert.equal(C.seedCount(capped, 'carrot'), C.MAX_SEEDS_PER_CROP);

  // Alte Stände und Ergebnisstände werden ergänzt und bereinigt
  const saved = JSON.parse(JSON.stringify(state));
  saved.seeds = { radish: 7, carrot: 999, unknown: 3 };
  delete saved.stats.seedsSaved;
  delete saved.stats.seedsUsed;
  delete saved.stats.seedsBought;
  const loaded = C.normalizeState(saved);
  assert.equal(loaded.seeds.radish, 7);
  assert.equal(loaded.seeds.carrot, C.MAX_SEEDS_PER_CROP);
  assert.equal(loaded.seeds.unknown, undefined);
  assert.equal(loaded.stats.seedsSaved, 0);
  assert.equal(loaded.stats.seedsUsed, 0);
  assert.equal(loaded.stats.seedsBought, 0);
  const old = JSON.parse(JSON.stringify(state));
  delete old.seeds;
  const oldLoaded = C.normalizeState(old);
  assert.deepEqual(oldLoaded.seeds, {});

  const finished = newGame();
  finished.seeds = { radish: 3 };
  finished.stats.seedsSaved = 5;
  finished.stats.seedsUsed = 2;
  finished.stats.seedsBought = 4;
  finished.stats.harvests = 2;
  finished.stats.harvestValue = 10;
  finished.stats.harvestUnits = 6;
  finished.week = C.END_WEEK;
  C.advanceWeek(finished);
  assert.equal(finished.result.stats.seedsSaved, 5);
  assert.equal(finished.result.stats.seedsUsed, 2);
  assert.equal(finished.result.stats.seedsBought, 4);
  assert.equal(finished.result.stats.harvests, 2);
  assert.equal(finished.result.stats.seedStock, 3);
  const reloaded = C.normalizeState(JSON.parse(JSON.stringify(finished)));
  assert.equal(reloaded.result.stats.seedStock, 3);
  assert.equal(reloaded.result.stats.seedsSaved, 5);
  assert.equal(reloaded.seeds.radish, 3);
});

test('Pflanzenzustand: Steckling, Wachstum, Frucht klein und groß, reif, vertrocknet', () => {
  const state = newGame();
  const idx = C.idxOf(0, 4);
  C.buildBed(state, idx, false);
  C.plantCrop(state, idx, 'radish', 'direct');
  const cell = state.grid[idx];
  const stages = [
    [0, 'seedling'],
    [1, 'growing'],
    [2.4, 'fruiting'],
    [3.4, 'filling'],
    [4, 'ripe']
  ];
  for (const [growth, stage] of stages) {
    cell.growth = growth;
    assert.equal(C.plantStage(state, idx), stage);
  }
  cell.growth = 2;
  cell.method = 'direct';
  const shade = new Array(C.CELL_COUNT).fill(0);
  let status = C.plantStatus(state, idx, shade);
  assert.equal(status.stage, 'growing');
  assert.equal(status.level, 'none');
  assert.ok(status.waterNeed > 0);
  assert.equal(status.waterNeed, C.waterNeedFor(state, idx, state.weather, shade));

  // Orange warnings: low health, one dry week, low fertility for heavy feeders, shade.
  cell.health = 50;
  status = C.plantStatus(state, idx, shade);
  assert.equal(status.level, 'warning');
  assert.deepEqual(status.alerts.map((a) => a.code), ['health']);
  cell.health = 100;
  cell.stress = 1;
  status = C.plantStatus(state, idx, shade);
  assert.equal(status.level, 'warning');
  assert.deepEqual(status.alerts.map((a) => a.code), ['drought']);
  cell.stress = 0;
  cell.crop = 'tomato';
  cell.fertility = 2;
  status = C.plantStatus(state, idx, shade);
  assert.equal(status.level, 'warning');
  assert.deepEqual(status.alerts.map((a) => a.code), ['nutrients']);
  cell.fertility = 3;
  const shaded = shade.slice();
  shaded[idx] = 1;
  status = C.plantStatus(state, idx, shaded);
  assert.equal(status.level, 'warning');
  assert.deepEqual(status.alerts.map((a) => a.code), ['light']);

  // Red problems: bad health, two dry weeks, empty soil for heavy feeders.
  cell.health = 30;
  status = C.plantStatus(state, idx, shade);
  assert.equal(status.level, 'problem');
  assert.deepEqual(status.alerts[0], { code: 'health', level: 'problem' });
  cell.health = 100;
  cell.stress = 2;
  status = C.plantStatus(state, idx, shade);
  assert.equal(status.level, 'problem');
  assert.deepEqual(status.alerts[0], { code: 'drought', level: 'problem' });
  cell.stress = 0;
  cell.fertility = 1;
  status = C.plantStatus(state, idx, shade);
  assert.equal(status.level, 'problem');
  assert.deepEqual(status.alerts[0], { code: 'nutrients', level: 'problem' });
  assert.equal(C.plantStatus(state, C.idxOf(1, 4), shade), null);
});

test('Vertrocknete Pflanze bleibt sichtbar, bis sie geräumt wird', () => {
  const state = newGame();
  const idx = C.idxOf(0, 4);
  C.buildBed(state, idx, false);
  C.plantCrop(state, idx, 'radish', 'direct');
  const cell = state.grid[idx];
  // No water in the rain store: every dry week costs 15 health.
  state.supply = 'rain';
  let guard = 0;
  while (!cell.withered && guard < 20 && !state.finished) {
    state.water.stored = 0;
    C.advanceWeek(state);
    guard += 1;
  }
  assert.equal(cell.withered, true);
  assert.equal(cell.crop, 'radish');
  assert.equal(cell.health, 0);
  assert.equal(C.plantStage(state, idx), 'withered');
  assert.equal(C.isHarvestable(state, idx), false);
  assert.equal(C.harvest(state, idx).error, 'notHarvestable');
  assert.equal(C.plantCrop(state, idx, 'lettuce', 'direct').error, 'bedOccupied');
  const status = C.plantStatus(state, idx, new Array(C.CELL_COUNT).fill(0));
  assert.equal(status.level, 'problem');
  assert.deepEqual(status.alerts.map((a) => a.code), ['withered']);
  assert.equal(status.waterNeed, 0);
  const growthBefore = cell.growth;
  state.water.stored = 0;
  C.advanceWeek(state);
  assert.equal(state.grid[idx].growth, growthBefore);
  assert.equal(state.grid[idx].withered, true);
  assert.equal(state.grid[idx].stress, 0);

  // Save/load keeps the withered plant.
  const loaded = C.normalizeState(JSON.parse(JSON.stringify(state)), {});
  assert.equal(loaded.grid[idx].withered, true);

  // Removing clears the bed with the skeleton; a new bed can be planted.
  const cleared = C.clearCell(state, idx);
  assert.equal(cleared.ok, true);
  assert.equal(state.grid[idx].kind, 'grass');
  assert.equal(state.grid[idx].withered, false);
  assert.equal(state.grid[idx].crop, null);
  assert.equal(C.buildBed(state, idx, false).ok, true);
  assert.equal(C.plantCrop(state, idx, 'radish', 'direct').ok, true);
});
