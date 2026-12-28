/*
 * Schreber-Manager – Tests der Spiellogik (ohne DOM)
 * Copyright (c) 2026 Schreber-Manager Contributors
 * SPDX-License-Identifier: GPL-3.0-only
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/core.js');

function newGame(overrides) {
  const state = C.createGame(Object.assign({
    seed: 42,
    supply: 'tap',
    lodgeKind: 'medium',
    lodgeX: 4,
    lodgeY: 2,
    rotated: false
  }, overrides || {}));
  // Most logic tests cover garden rules, not the tool shop.
  state.tools = C.starterTools('new');
  return state;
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
  assert.equal(res.cost, 0);
  assert.equal(state.budget, 655);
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
  assert.equal(C.buildStructure(newGame(), C.idxOf(8, 4), 'water_tank').ok, true);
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

test('Ruhezeiten: Leise Arbeiten auch in der Mittagsruhe, Lärmarbeiten nur 8–13 und 15–20 Uhr', () => {
  const state = newGame();
  assert.equal(state.clock.hour, C.DAY_START_HOUR);
  assert.equal(C.isNoisyTime(state), true);
  assert.equal(C.isWorkTime(state), true);
  assert.equal(C.noisyCost(state, 3), 3);
  const idx = C.idxOf(0, 0);

  // Mittagsruhe 13-15 Uhr: bauen, pflanzen und gießen sind erlaubt, Motorarbeit nicht.
  state.clock.hour = 13;
  assert.equal(C.isNoisyTime(state), false);
  assert.equal(C.isWorkTime(state), true);
  assert.equal(C.buildBed(state, idx, false).ok, true);
  assert.equal(C.buildStructure(state, C.idxOf(10, 4), 'bench').ok, true);
  assert.equal(C.trimHedge(state, C.idxOf(0, 4)).error, 'noisyHours');
  assert.equal(C.mowLawn(state, C.idxOf(0, 4)).error, 'noisyHours');
  assert.equal(C.chipWood(state).error, 'noisyHours');
  assert.equal(C.plantCrop(state, idx, 'radish', 'direct').ok, true);
  assert.equal(C.waterBedByHand(state, idx).ok, true);
  state.clock.hour = 14;
  assert.equal(C.buildBed(state, C.idxOf(1, 4), false).ok, true);
  state.clock.hour = 15;
  assert.equal(C.isNoisyTime(state), true);
  assert.equal(C.isWorkTime(state), true);
  assert.equal(C.buildBed(state, idx, false).error, 'notGrass');

  // Nachtruhe 20-8 Uhr: keine Arbeiten.
  state.clock.hour = 20;
  assert.equal(C.isNoisyTime(state), false);
  assert.equal(C.isWorkTime(state), false);
  assert.equal(C.buildBed(state, C.idxOf(2, 4), false).error, 'restHours');
  assert.equal(C.clearCell(state, idx).error, 'restHours');
  assert.equal(C.plantCrop(state, C.idxOf(1, 4), 'radish', 'direct').error, 'restHours');
  assert.equal(C.sowCover(state, C.idxOf(2, 4), 'meadow').error, 'restHours');
  state.clock.hour = 7;
  assert.equal(C.isWorkTime(state), false);
  assert.equal(C.buildBed(state, C.idxOf(0, 0), false).error, 'restHours');
  state.clock.hour = 8;
  assert.equal(C.isWorkTime(state), true);
  assert.equal(C.buildBed(state, C.idxOf(3, 4), false).ok, true);
  assert.equal(C.setQuietMode(state, false).respectQuietHours, true);
  assert.equal(state.stats.quietViolations, 0);

  assert.equal(C.buildStructure(state, C.idxOf(0, 6), 'unknown').error, 'noStructure');
  assert.equal(C.plantCrop(state, idx, 'radish', 'direct').error, 'bedOccupied');
  const poor = newGame();
  poor.budget = 0;
  const freeBed = C.buildBed(poor, C.idxOf(0, 4), false);
  assert.equal(freeBed.ok, true);
  assert.equal(freeBed.cost, 0);
  assert.equal(poor.budget, 0);
  assert.equal(C.buildBed(poor, C.idxOf(1, 4), true).error, 'noMoney');
  assert.equal(C.applyCompost(poor, C.idxOf(0, 5)).error, 'notBed');
});

test('Gewächshaus: höchstens eines, verlängert das Anbauffenster der Nachbarfelder und beschleunigt Wachstum', () => {
  const state = newGame();
  const gh = C.idxOf(6, 8);
  assert.equal(C.buildStructure(state, gh, 'greenhouse').ok, true);
  assert.equal(C.buildStructure(state, C.idxOf(12, 8), 'greenhouse').error, 'oneGreenhouseOnly');
  assert.equal(C.nextToGreenhouse(state, C.idxOf(6, 9)), true);
  assert.equal(C.nextToGreenhouse(state, C.idxOf(6, 10)), false);
  assert.equal(C.nextToGreenhouse(state, C.idxOf(0, 4)), false);
  const bed = C.idxOf(6, 9);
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

test('Gewächshaus: 1 bis 10 m² Kachel für Kachel, nur angrenzend erweitern, Räumen entfernt Kacheln einzeln', () => {
  const state = newGame();
  const gh = C.idxOf(6, 8);
  const startBudget = state.budget;
  assert.equal(C.STRUCTURES.greenhouse.cost, 15);
  assert.equal(C.STRUCTURES.greenhouse.tileCost, 15);
  assert.equal(C.STRUCTURES.greenhouse.removeCost, 5);
  assert.equal(C.STRUCTURES.greenhouse.maxTiles, 10);
  assert.equal(C.buildStructure(state, gh, 'greenhouse').ok, true);
  assert.equal(state.budget, startBudget - 15);
  assert.equal(C.greenhouseSize(state), 1);
  assert.equal(state.grid[gh].kind, 'bed');
  assert.equal(state.grid[gh].greenhouse, true);
  assert.equal(state.grid[gh].raised, true);
  assert.equal(state.grid[gh].structure, 'greenhouse');
  assert.equal(state.grid[gh].structureAnchor, gh);
  assert.equal(C.countStructures(state, 'greenhouse'), 1);

  // Nur ein Gewächshaus: ein zweites lässt sich nicht bauen.
  assert.equal(C.buildStructure(state, C.idxOf(12, 8), 'greenhouse').error, 'oneGreenhouseOnly');
  // Erweitern nur an einer angrenzenden Kachel, nicht diagonal und nicht weiter weg.
  assert.equal(C.extendGreenhouse(state, C.idxOf(9, 8)).error, 'greenhouseNotAdjacent');
  assert.equal(C.extendGreenhouse(state, C.idxOf(7, 9)).error, 'greenhouseNotAdjacent');
  assert.equal(C.canExtendGreenhouse(state, C.idxOf(7, 9)), false);
  assert.equal(C.canExtendGreenhouse(state, C.idxOf(7, 8)), true);

  // Eine Kachel = 1 m²; Erweitern kostet 15 € pro Kachel.
  const ext = C.extendGreenhouse(state, gh + 1);
  assert.equal(ext.ok, true);
  assert.equal(ext.cost, 15);
  assert.equal(ext.size, 2);
  assert.equal(state.budget, startBudget - 30);
  assert.equal(state.grid[gh + 1].kind, 'bed');
  assert.equal(state.grid[gh + 1].greenhouse, true);
  assert.equal(state.grid[gh + 1].raised, true);
  assert.equal(state.grid[gh + 1].structureAnchor, gh);
  assert.equal(C.nextToGreenhouse(state, gh + 1), true);
  assert.equal(C.countStructures(state, 'greenhouse'), 1);

  // Bis 10 m² erweitern, eine 11. Kachel wird abgelehnt.
  for (let c = 8; c <= 15; c += 1) {
    const r = C.extendGreenhouse(state, C.idxOf(c, 8));
    assert.equal(r.ok, true);
    assert.equal(r.size, c - 5);
  }
  assert.equal(C.greenhouseSize(state), 10);
  assert.equal(C.countStructures(state, 'greenhouse'), 1);
  assert.equal(C.canExtendGreenhouse(state, C.idxOf(16, 8)), false);
  assert.equal(C.extendGreenhouse(state, C.idxOf(16, 8)).error, 'greenhouseMax');
  assert.equal(C.greenhouseSize(state), 10);
  assert.equal(state.budget, startBudget - 150);

  // Bepflanzte Kachel räumen entfernt nur die Pflanze (2 €), das Haus bleibt.
  state.week = 16;
  assert.equal(C.plantCrop(state, gh + 1, 'tomato', 'seedling').ok, true);
  const budgetCrop = state.budget;
  const clearedCrop = C.clearCell(state, gh + 1);
  assert.equal(clearedCrop.ok, true);
  assert.equal(clearedCrop.cost, C.BED_CLEAR_COST);
  assert.equal(state.budget, Math.round((budgetCrop - C.BED_CLEAR_COST) * 100) / 100);
  assert.equal(state.grid[gh + 1].kind, 'bed');
  assert.equal(state.grid[gh + 1].greenhouse, true);
  assert.equal(state.grid[gh + 1].crop, null);
  assert.equal(C.greenhouseSize(state), 10);

  // Leere Kachel räumen entfernt genau diese Kachel (5 €); der Anker wandert nach.
  const budgetTile = state.budget;
  const removedAnchor = C.clearCell(state, gh);
  assert.equal(removedAnchor.ok, true);
  assert.equal(removedAnchor.removed, 'greenhouse');
  assert.equal(removedAnchor.cost, 5);
  assert.equal(state.budget, Math.round((budgetTile - 5) * 100) / 100);
  assert.equal(state.grid[gh].kind, 'grass');
  assert.equal(state.grid[gh].greenhouse, false);
  assert.equal(C.greenhouseSize(state), 9);
  assert.equal(state.grid[gh + 1].structureAnchor, gh + 1);
  assert.equal(state.grid[gh + 9].structureAnchor, gh + 1);
  assert.equal(C.countStructures(state, 'greenhouse'), 1);

  // Die letzte Kachel entfernt das Gewächshaus ganz.
  for (let k = 1; k <= 8; k += 1) {
    assert.equal(C.clearCell(state, gh + k).ok, true);
  }
  assert.equal(C.greenhouseSize(state), 1);
  const last = C.clearCell(state, gh + 9);
  assert.equal(last.ok, true);
  assert.equal(last.cost, 5);
  assert.equal(C.greenhouseSize(state), 0);
  assert.equal(C.countStructures(state, 'greenhouse'), 0);
  assert.equal(C.nextToGreenhouse(state, gh + 9), false);
});

test('Gewächshaus: Regen zählt nicht, Sonne bringt Wachstum und mehr Wasserbedarf', () => {
  const aff = C.greenhouseAffinity;
  assert.ok(aff('tomato').grow > 1 && aff('tomato').yield > 1);
  assert.ok(aff('cucumber').grow > 1);
  assert.ok(aff('herbs').grow > 1);
  assert.ok(aff('bush_bean').grow > 1);
  assert.ok(aff('marigold').grow > 1);
  assert.ok(aff('radish').grow < 1 && aff('radish').yield < 1);
  assert.ok(aff('lettuce').grow < 1);
  assert.equal(aff('carrot').grow, 1);
  assert.equal(aff('carrot').yield, 1);

  const state = newGame();
  const gh = C.idxOf(6, 8);
  const outside = C.idxOf(0, 10);
  assert.equal(C.buildStructure(state, gh, 'greenhouse').ok, true);
  assert.equal(C.buildBed(state, outside, true).ok, true);
  state.week = 16;
  assert.equal(C.plantCrop(state, gh, 'tomato', 'seedling').ok, true);
  assert.equal(C.plantCrop(state, outside, 'tomato', 'seedling').ok, true);

  state.weather = { type: 'rain', rain: 12, temp: 15, sunHours: 4 };
  const ghRain = C.waterNeedFor(state, gh);
  const outRain = C.waterNeedFor(state, outside);
  state.weather = { type: 'cloudy', rain: 0, temp: 15, sunHours: 4 };
  const ghCloudy = C.waterNeedFor(state, gh);
  const outCloudy = C.waterNeedFor(state, outside);
  assert.equal(ghRain, ghCloudy);
  assert.ok(outRain < outCloudy);
  state.weather = { type: 'sunny', rain: 0, temp: 22, sunHours: 12 };
  const ghSunny = C.waterNeedFor(state, gh);
  const outSunny = C.waterNeedFor(state, outside);
  assert.ok(ghSunny > ghCloudy);
  assert.ok(ghSunny > outSunny);

  // Wachstum: innen im Regen wie bei Bewölkung, in der Sonne schneller.
  function grownInside(cropId, methodId, weatherType, week) {
    const s = newGame();
    assert.equal(C.buildStructure(s, gh, 'greenhouse').ok, true);
    s.week = week;
    s.weather = { type: weatherType, rain: weatherType === 'rain' ? 12 : 0, temp: 22, sunHours: weatherType === 'sunny' ? 12 : 4 };
    assert.equal(C.plantCrop(s, gh, cropId, methodId).ok, true);
    s.grid[gh].manualWater = s.week;
    C.advanceWeek(s);
    return s.grid[gh];
  }
  const tomatoSun = grownInside('tomato', 'seedling', 'sunny', 16);
  const tomatoCloudy = grownInside('tomato', 'seedling', 'cloudy', 16);
  const tomatoRain = grownInside('tomato', 'seedling', 'rain', 16);
  assert.ok(tomatoSun.growth > tomatoCloudy.growth);
  assert.equal(tomatoRain.growth, tomatoCloudy.growth);
  // Kühle Kultur wächst im Gewächshaus langsamer als im Hochbeet draußen.
  function grownRaised(cropId, methodId, weatherType, week) {
    const s = newGame();
    const outside = C.idxOf(0, 10);
    assert.equal(C.buildBed(s, outside, true).ok, true);
    s.week = week;
    s.weather = { type: weatherType, rain: weatherType === 'rain' ? 12 : 0, temp: 22, sunHours: weatherType === 'sunny' ? 12 : 4 };
    assert.equal(C.plantCrop(s, outside, cropId, methodId).ok, true);
    s.grid[outside].manualWater = s.week;
    C.advanceWeek(s);
    return s.grid[outside];
  }
  const radishRain = grownInside('radish', 'direct', 'rain', 16);
  const radishOutsideRain = grownRaised('radish', 'direct', 'rain', 16);
  assert.ok(radishRain.growth < radishOutsideRain.growth);

  // Ertrag: Tomate profitiert, Radieschen verliert.
  const yields = newGame();
  const far = C.idxOf(0, 10);
  assert.equal(C.buildStructure(yields, gh, 'greenhouse').ok, true);
  assert.equal(C.buildBed(yields, far, true).ok, true);
  yields.week = 16;
  assert.equal(C.plantCrop(yields, gh, 'tomato', 'seedling').ok, true);
  assert.equal(C.plantCrop(yields, far, 'tomato', 'seedling').ok, true);
  assert.ok(C.computeYield(yields, gh) > C.computeYield(yields, far));
  const cool = newGame();
  assert.equal(C.buildStructure(cool, gh, 'greenhouse').ok, true);
  assert.equal(C.buildBed(cool, far, true).ok, true);
  cool.week = 16;
  assert.equal(C.plantCrop(cool, gh, 'radish', 'direct').ok, true);
  assert.equal(C.plantCrop(cool, far, 'radish', 'direct').ok, true);
  assert.ok(C.computeYield(cool, gh) < C.computeYield(cool, far));
});

test('Gewächshaus: alte Spielstände mit Struktur-Kacheln werden zu bepflanzbaren Beeten', () => {
  const old = newGame();
  const gh = C.idxOf(6, 8);
  const parts = [gh, gh + 1, gh + C.COLS, gh + C.COLS + 1];
  for (const p of parts) {
    old.grid[p].kind = 'structure';
    old.grid[p].structure = 'greenhouse';
    old.grid[p].structureAnchor = gh;
  }
  const loaded = C.normalizeState(JSON.parse(JSON.stringify(old)));
  for (const p of parts) {
    assert.equal(loaded.grid[p].kind, 'bed');
    assert.equal(loaded.grid[p].greenhouse, true);
    assert.equal(loaded.grid[p].raised, true);
    assert.equal(loaded.grid[p].structureAnchor, gh);
  }
  assert.equal(C.countStructures(loaded, 'greenhouse'), 1);
  assert.equal(C.nextToGreenhouse(loaded, gh), true);

  // Ein unvollständiger alter Block bleibt als kleines Gewächshaus erhalten.
  const broken = JSON.parse(JSON.stringify(old));
  broken.grid[parts[1]].kind = 'grass';
  broken.grid[parts[1]].structure = null;
  broken.grid[parts[1]].structureAnchor = null;
  const repaired = C.normalizeState(broken);
  assert.equal(repaired.grid[gh].kind, 'bed');
  assert.equal(repaired.grid[gh].greenhouse, true);
  assert.equal(C.greenhouseSize(repaired), 3);
  assert.equal(C.countStructures(repaired, 'greenhouse'), 1);

  // Mehr als 10 Kacheln werden beim Laden auf 10 gekürzt und neu verankert.
  const many = newGame();
  const start = C.idxOf(2, 8);
  for (let c = 0; c < 12; c += 1) {
    const p = start + c;
    many.grid[p].kind = 'bed';
    many.grid[p].raised = true;
    many.grid[p].greenhouse = true;
    many.grid[p].structure = 'greenhouse';
    many.grid[p].structureAnchor = start;
  }
  const capped = C.normalizeState(JSON.parse(JSON.stringify(many)));
  assert.equal(C.greenhouseSize(capped), 10);
  assert.equal(C.countStructures(capped, 'greenhouse'), 1);
  assert.equal(capped.grid[start + 9].greenhouse, true);
  assert.equal(capped.grid[start + 9].structureAnchor, start);
  assert.equal(capped.grid[start + 10].kind, 'grass');
  assert.equal(capped.grid[start + 11].kind, 'grass');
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

test('Uhr läuft in Echtzeit, mit Minute, Stunde oder Tag pro Sekunde und pausiert; Aktionen nur beim Laufen', () => {
  const state = newGame();
  assert.deepEqual(state.clock, { day: 1, hour: C.DAY_START_HOUR, minute: 0, second: 0, running: true, speed: C.DEFAULT_SPEED });
  assert.deepEqual(C.CLOCK_SPEEDS, [C.SPEED_REALTIME, C.SPEED_MINUTE, C.SPEED_HOUR, C.SPEED_DAY]);
  assert.equal(C.SPEED_REALTIME, 1);
  assert.equal(C.SPEED_MINUTE, 60);
  assert.equal(C.SPEED_HOUR, 3600);
  assert.equal(C.SPEED_DAY, 86400);
  assert.equal(C.speedTextKey(C.SPEED_REALTIME), 'sun.speedRealtime');
  assert.equal(C.speedTextKey(C.SPEED_MINUTE), 'sun.speedMinute');
  assert.equal(C.speedTextKey(C.SPEED_HOUR), 'sun.speedHour');
  assert.equal(C.speedTextKey(C.SPEED_DAY), 'sun.speedDay');
  assert.equal(C.DAY_SECONDS, 86400);
  assert.equal(C.DAY_MINUTES, 1440);
  assert.equal(C.isGameRunning(state), true);
  assert.equal(C.buildBed(state, C.idxOf(0, 4), false).ok, true);

  assert.equal(C.pauseClock(state).running, false);
  assert.equal(C.isGameRunning(state), false);
  assert.equal(C.buildBed(state, C.idxOf(1, 4), false).error, 'paused');
  assert.equal(C.plantCrop(state, C.idxOf(0, 4), 'radish', 'direct').error, 'paused');
  assert.equal(C.chipWood(state).error, 'paused');
  assert.equal(C.tickClock(state).error, 'paused');

  // Real time: 1 real second = 1 game second.
  assert.equal(C.setClockSpeed(state, C.SPEED_REALTIME).speed, 1);
  let step = C.tickClock(state);
  assert.equal(step.ok, true);
  assert.equal(step.dayEnded, false);
  assert.equal(state.clock.hour, 8);
  assert.equal(state.clock.minute, 0);
  assert.equal(state.clock.second, 1);
  for (let i = 0; i < 59; i += 1) {
    C.tickClock(state);
  }
  assert.equal(state.clock.hour, 8);
  assert.equal(state.clock.minute, 1);
  assert.equal(state.clock.second, 0);

  // One day per second: 1 real second = 24 game hours.
  assert.equal(C.setClockSpeed(state, C.SPEED_DAY).speed, C.SPEED_DAY);
  const dayStep = C.tickClock(state);
  assert.equal(dayStep.dayEnded, true);
  assert.equal(dayStep.weekResolved, false);
  assert.equal(state.clock.day, 2);
  assert.equal(state.clock.hour, 8);
  assert.equal(state.clock.minute, 1);
  assert.equal(state.clock.second, 0);

  // One game minute per real second.
  assert.equal(C.setClockSpeed(state, C.SPEED_MINUTE).speed, 60);
  const minuteStep = C.tickClock(state);
  assert.equal(minuteStep.dayEnded, false);
  assert.equal(state.clock.hour, 8);
  assert.equal(state.clock.minute, 2);
  assert.equal(state.clock.second, 0);

  // One game hour per real second.
  assert.equal(C.setClockSpeed(state, C.SPEED_HOUR).speed, 3600);
  const hourStep = C.tickClock(state);
  assert.equal(hourStep.dayEnded, false);
  assert.equal(state.clock.hour, 9);
  assert.equal(state.clock.minute, 2);
  assert.equal(state.clock.second, 0);

  assert.equal(C.setClockSpeed(state, 99).speed, C.DEFAULT_SPEED);
  assert.equal(C.buildBed(state, C.idxOf(1, 4), false).ok, true);
});

test('Nach Tag 7 löst der Uhrlauf die Woche auf, nach Woche 52 die Saison', () => {
  const state = newGame();
  C.buildBed(state, C.idxOf(0, 4), false);
  C.plantCrop(state, C.idxOf(0, 4), 'radish', 'direct');
  state.clock.day = C.DAYS_PER_WEEK;
  state.clock.hour = 23;
  state.clock.minute = 59;
  state.clock.second = 59;
  C.setClockSpeed(state, 1);
  let res = C.tickClock(state);
  assert.equal(res.ok, true);
  assert.equal(res.weekResolved, true);
  assert.equal(res.day, 1);
  assert.equal(res.hour, 0);
  assert.equal(state.week, 11);
  assert.equal(state.clock.day, 1);
  assert.equal(state.clock.hour, 0);
  assert.equal(state.clock.minute, 0);
  assert.equal(state.clock.second, 0);
  assert.equal(state.clock.running, true);
  assert.equal(res.report.resolvedWeek, 10);
  assert.equal(state.history.length, 1);

  const fast = newGame();
  C.setClockSpeed(fast, C.SPEED_DAY);
  for (let i = 0; i < 6; i += 1) {
    const step = C.tickClock(fast);
    assert.equal(step.dayEnded, true);
    assert.equal(step.weekResolved, false);
  }
  assert.equal(fast.clock.day, C.DAYS_PER_WEEK);
  assert.equal(fast.clock.hour, C.DAY_START_HOUR);
  const weekTick = C.tickClock(fast);
  assert.equal(weekTick.weekResolved, true);
  assert.equal(fast.week, 11);
  assert.equal(fast.clock.day, 1);
  assert.equal(fast.clock.hour, C.DAY_START_HOUR);

  const full = newGame();
  let guard = 0;
  while (!full.finished && guard < 60) {
    guard += 1;
    full.clock.day = C.DAYS_PER_WEEK;
    full.clock.hour = 23;
    full.clock.minute = 59;
    full.clock.second = 59;
    C.setClockSpeed(full, 1);
    const step = C.tickClock(full);
    assert.equal(step.ok, true);
    assert.equal(step.weekResolved, true);
  }
  assert.equal(full.finished, true);
  assert.equal(full.week, 52);
  assert.equal(full.history.length, 43);
  assert.ok(full.result);
  assert.equal(full.clock.running, false);
  assert.equal(C.tickClock(full).error, 'finished');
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
  state.clock = { day: 4, hour: 17, minute: 30, second: 15, running: true, speed: C.SPEED_DAY };
  const raw = JSON.parse(JSON.stringify(state));
  const kept = C.normalizeState(raw);
  assert.deepEqual(kept.clock, { day: 4, hour: 17, minute: 30, second: 15, running: true, speed: C.SPEED_DAY });
  const old = JSON.parse(JSON.stringify(raw));
  delete old.clock;
  const migrated = C.normalizeState(old);
  assert.deepEqual(migrated.clock, { day: 1, hour: C.DAY_START_HOUR, minute: 0, second: 0, running: false, speed: C.DEFAULT_SPEED });
  const legacy = JSON.parse(JSON.stringify(raw));
  legacy.clock = { day: 4, hour: 17, running: true, speed: 15 };
  const legacyFixed = C.normalizeState(legacy);
  assert.deepEqual(legacyFixed.clock, { day: 4, hour: 17, minute: 0, second: 0, running: true, speed: C.DEFAULT_SPEED });
  const odd = JSON.parse(JSON.stringify(raw));
  odd.clock = { day: 99, hour: -5, minute: 99, running: 'yes', speed: 7 };
  const fixed = C.normalizeState(odd);
  assert.deepEqual(fixed.clock, { day: C.DAYS_PER_WEEK, hour: 0, minute: 59, second: 0, running: true, speed: C.DEFAULT_SPEED });
  const closed = JSON.parse(JSON.stringify(raw));
  closed.clock = { day: 7, hour: 24, minute: 0, running: false, speed: 30 };
  const closedFixed = C.normalizeState(closed);
  assert.deepEqual(closedFixed.clock, { day: C.DAYS_PER_WEEK, hour: 23, minute: 0, second: 0, running: false, speed: C.DEFAULT_SPEED });
  const minuteRaw = JSON.parse(JSON.stringify(raw));
  minuteRaw.clock.speed = C.SPEED_MINUTE;
  assert.equal(C.normalizeState(minuteRaw).clock.speed, 60);
  const hourRaw = JSON.parse(JSON.stringify(raw));
  hourRaw.clock.speed = C.SPEED_HOUR;
  assert.equal(C.normalizeState(hourRaw).clock.speed, 3600);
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
  assert.equal(C.rainBarrelSpot(tap, C.idxOf(8, 4)), true);
  assert.equal(C.buildStructure(tap, C.idxOf(8, 4), 'rain_barrel').ok, true);
  assert.equal(tap.water.capacity, 300);
  assert.equal(C.buildStructure(tap, C.idxOf(12, 4), 'water_tank').ok, true);
  assert.equal(tap.water.capacity, 1300);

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
  assert.equal(C.BED_FLAT_COST, 0);
  assert.equal(woodBed.cost, 0);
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

test('Pflanzenmarkt: Saatgut kaufen, Lager füllen und auf dem Beet anpflanzen', () => {
  const state = newGame();
  assert.equal(C.seedPrice('radish'), 0.4);
  assert.equal(C.seedPrice('carrot'), 0.4);
  assert.equal(C.seedPrice('tomato'), 1.5);
  assert.equal(C.seedPrice('unknown'), 0);
  C.pauseClock(state);
  assert.equal(C.buySeed(state, 'radish').error, 'paused');
  C.setClockSpeed(state, C.SPEED_REALTIME);
  const before = state.budget;
  const bought = C.buySeed(state, 'radish');
  assert.equal(bought.ok, true);
  assert.equal(bought.kind, 'seed');
  assert.equal(bought.cost, 0.4);
  assert.equal(bought.count, 1);
  assert.equal(C.seedCount(state, 'radish'), 1);
  assert.equal(state.budget, Math.round((before - 0.4) * 100) / 100);
  assert.equal(state.stats.seedsBought, 1);
  const bed = C.idxOf(0, 4);
  assert.equal(C.buildBed(state, bed, false).ok, true);
  const planted = C.plantCrop(state, bed, 'radish', 'direct');
  assert.equal(planted.ok, true);
  assert.equal(planted.ownSeed, true);
  assert.equal(planted.cost, 0.35);
  assert.equal(C.seedCount(state, 'radish'), 0);
  assert.equal(state.stats.seedsUsed, 1);
  assert.equal(state.stats.seedsBought, 1);
  const tomato = C.buySeed(state, 'tomato');
  assert.equal(tomato.ok, true);
  assert.equal(tomato.cost, 1.5);
  assert.equal(C.seedCount(state, 'tomato'), 1);
  state.seeds.tomato = C.seedCapacity(state);
  assert.equal(C.buySeed(state, 'tomato').error, 'seedStorageFull');
  assert.equal(C.buySeed(state, 'unknown').error, 'noCrop');
  state.budget = 0;
  state.seeds.tomato = 0;
  assert.equal(C.buySeed(state, 'tomato').error, 'noMoney');
});

test('Kleinanzeigen: Angebote sind zufällig, deterministisch und wechseln pro Woche', () => {
  const a = C.generateClassifieds(42, 10);
  const b = C.generateClassifieds(42, 10);
  assert.deepEqual(a, b);
  assert.equal(a.week, 10);
  assert.ok(a.listings.length >= 3 && a.listings.length <= 6);
  const tools = a.listings.filter(l => l.type === 'tool');
  const plants = a.listings.filter(l => l.type === 'plant');
  assert.ok(tools.length >= 2);
  assert.ok(plants.length >= 1);
  for (const l of tools) {
    assert.ok(C.TOOLS[l.tool]);
    assert.ok(l.condition >= 5 && l.condition <= 70);
    assert.ok(l.price >= 1 && l.price < C.TOOLS[l.tool].newCost);
    assert.equal(l.sold, false);
  }
  for (const l of plants) {
    assert.equal(C.CROPS[l.crop].special, true);
    assert.ok(l.quantity >= 1 && l.quantity <= 2);
    assert.ok(l.price > 0);
  }
  assert.deepEqual(Object.keys(C.CROPS).filter(id => C.CROPS[id].special).sort(), ['chili', 'physalis']);
  assert.equal(C.seedPrice('physalis'), 1.2);
  assert.equal(C.seedPrice('radish'), 0.4);
  const nextWeek = C.generateClassifieds(42, 11);
  assert.notDeepEqual(nextWeek.listings, a.listings);
  assert.equal(nextWeek.week, 11);
  const fresh = newGame();
  assert.deepEqual(fresh.classifieds, C.generateClassifieds(42, 10));
  const startBudget = fresh.budget;
  assert.equal(C.buySeed(fresh, 'physalis').error, 'noCrop');
  const beforeWeek = fresh.classifieds;
  C.advanceWeek(fresh);
  assert.equal(fresh.week, 11);
  assert.equal(fresh.classifieds.week, 11);
  assert.notDeepEqual(fresh.classifieds, beforeWeek);
  assert.equal(fresh.budget >= startBudget, true);
});

test('Kleinanzeigen kaufen: Gerät als Ersatz oder Erstausstattung, Spezialpflanze ins Saatgut', () => {
  const state = newGame();
  C.pauseClock(state);
  const paused = C.buyClassified(state, state.classifieds.listings[0].id);
  assert.equal(paused.error, 'paused');
  C.setClockSpeed(state, C.SPEED_REALTIME);
  const toolListing = state.classifieds.listings.find(l => l.type === 'tool');
  const budgetBefore = state.budget;
  const toolBuy = C.buyClassified(state, toolListing.id);
  assert.equal(toolBuy.ok, true);
  assert.equal(toolBuy.kind, 'classifiedTool');
  assert.equal(toolBuy.duplicate, true);
  assert.equal(toolBuy.tool, toolListing.tool);
  assert.equal(toolBuy.condition, toolListing.condition);
  assert.equal(toolBuy.cost, toolListing.price);
  assert.equal(state.budget, Math.round((budgetBefore - toolListing.price) * 100) / 100);
  assert.equal(state.spares.length, 1);
  assert.deepEqual(state.spares[0], { id: toolListing.tool, condition: toolListing.condition });
  assert.equal(toolListing.sold, true);
  assert.equal(C.buyClassified(state, toolListing.id).error, 'listingGone');

  // Ohne freien Stellplatz lehnt der Kauf ab.
  const small = newGame({ lodgeKind: 'small' });
  C.setClockSpeed(small, C.SPEED_REALTIME);
  const smallListing = small.classifieds.listings.find(l => l.type === 'tool');
  assert.equal(C.buyClassified(small, smallListing.id).error, 'noLodgeSpace');

  // Spezialpflanze kaufen und im Beet anziehen.
  const plantState = newGame();
  C.setClockSpeed(plantState, C.SPEED_REALTIME);
  plantState.week = 17;
  plantState.classifieds = C.generateClassifieds(plantState.seed, 17);
  const plantListing = plantState.classifieds.listings.find(l => l.type === 'plant');
  const plantBudget = plantState.budget;
  const plantBuy = C.buyClassified(plantState, plantListing.id);
  assert.equal(plantBuy.ok, true);
  assert.equal(plantBuy.kind, 'classifiedPlant');
  assert.equal(plantBuy.crop, plantListing.crop);
  assert.equal(plantBuy.count, plantListing.quantity);
  assert.equal(C.seedCount(plantState, plantListing.crop), plantListing.quantity);
  assert.equal(plantState.stats.seedsBought, plantListing.quantity);
  assert.equal(plantState.budget, Math.round((plantBudget - plantListing.price) * 100) / 100);
  assert.equal(plantListing.sold, true);
  const bed = C.idxOf(0, 4);
  assert.equal(C.buildBed(plantState, bed, false).ok, true);
  const planted = C.plantCrop(plantState, bed, plantListing.crop, 'seedling');
  assert.equal(planted.ok, true);
  assert.equal(planted.ownSeed, true);
  assert.equal(C.seedCount(plantState, plantListing.crop), plantListing.quantity - 1);

  // Volles Saatgutlager und fehlendes Geld.
  const full = newGame();
  C.setClockSpeed(full, C.SPEED_REALTIME);
  full.week = 17;
  full.classifieds = C.generateClassifieds(full.seed, 17);
  const fullListing = full.classifieds.listings.find(l => l.type === 'plant');
  full.seeds[fullListing.crop] = C.seedCapacity(full);
  assert.equal(C.buyClassified(full, fullListing.id).error, 'seedStorageFull');
  const poor = newGame();
  C.setClockSpeed(poor, C.SPEED_REALTIME);
  poor.budget = 0;
  const poorListing = poor.classifieds.listings.find(l => l.type === 'tool');
  assert.equal(C.buyClassified(poor, poorListing.id).error, 'noMoney');
});

test('Kleinanzeigen verkaufen: Geräte, Ersatzgeräte, Saatgut und Ernte bringen Geld', () => {
  const state = newGame();
  assert.equal(C.harvest(state, C.idxOf(0, 4)).ok, false);
  let budget = state.budget;
  const spadePrice = C.toolSalePrice('spade', 100, 'new');
  assert.ok(spadePrice > 0);
  const soldSpade = C.sellTool(state, 'spade', null);
  assert.equal(soldSpade.ok, true);
  assert.equal(soldSpade.kind, 'soldTool');
  assert.equal(soldSpade.cost, spadePrice);
  assert.equal(state.budget, Math.round((budget + spadePrice) * 100) / 100);
  assert.equal(state.tools.spade.owned, false);
  assert.equal(C.sellTool(state, 'spade', null).error, 'nothingToSell');

  state.spares.push({ id: 'rake', condition: 20 });
  budget = state.budget;
  const sparePrice = C.toolSalePrice('rake', 20, 'used');
  const soldSpare = C.sellTool(state, null, 0);
  assert.equal(soldSpare.ok, true);
  assert.equal(soldSpare.cost, sparePrice);
  assert.equal(state.budget, Math.round((budget + sparePrice) * 100) / 100);
  assert.equal(state.spares.length, 0);
  assert.equal(C.sellTool(state, null, 0).error, 'nothingToSell');

  state.seeds.radish = 2;
  budget = state.budget;
  const seedPrice = C.seedSellPrice('radish');
  const soldSeed = C.sellSeed(state, 'radish');
  assert.equal(soldSeed.ok, true);
  assert.equal(soldSeed.cost, seedPrice);
  assert.equal(soldSeed.count, 1);
  assert.equal(C.seedCount(state, 'radish'), 1);
  assert.equal(state.budget, Math.round((budget + seedPrice) * 100) / 100);
  assert.equal(C.sellSeed(state, 'radish').ok, true);
  assert.equal(C.sellSeed(state, 'radish').error, 'nothingToSell');

  // Ernte landet im Lager und lässt sich verkaufen.
  state.tools.spade = { owned: true, condition: 100, quality: 'new', broken: false };
  state.tools.rake = { owned: true, condition: 100, quality: 'new', broken: false };
  const bed = C.idxOf(0, 4);
  assert.equal(C.buildBed(state, bed, false).ok, true);
  assert.equal(C.plantCrop(state, bed, 'radish', 'direct').ok, true);
  state.grid[bed].growth = C.CROPS.radish.growWeeks;
  const harvested = C.harvest(state, bed);
  assert.equal(harvested.ok, true);
  const units = harvested.units;
  assert.equal(state.produce.radish, units);
  budget = state.budget;
  const produceSale = C.sellProduce(state, 'radish');
  assert.equal(produceSale.ok, true);
  assert.equal(produceSale.units, units);
  assert.equal(produceSale.cost, Math.round(C.producePrice('radish') * units * 100) / 100);
  assert.equal(state.budget, Math.round((budget + produceSale.cost) * 100) / 100);
  assert.equal(state.produce.radish, undefined);
  assert.equal(C.sellProduce(state, 'radish').error, 'nothingToSell');

  // Pause sperrt auch Verkäufe.
  C.pauseClock(state);
  assert.equal(C.sellTool(state, 'rake', null).error, 'paused');

  // Speichern erhält Angebote, Ersatzgeräte und Erntelager; alte Stände werden ergänzt.
  state.spares.push({ id: 'saw', condition: 55 });
  state.produce.carrot = 3.5;
  const saved = JSON.parse(JSON.stringify(state));
  const loaded = C.normalizeState(saved);
  assert.deepEqual(loaded.classifieds, saved.classifieds);
  assert.deepEqual(loaded.spares, saved.spares);
  assert.equal(loaded.produce.carrot, 3.5);
  const old = JSON.parse(JSON.stringify(state));
  delete old.classifieds;
  delete old.spares;
  delete old.produce;
  const oldLoaded = C.normalizeState(old);
  assert.equal(oldLoaded.classifieds.week, oldLoaded.week);
  assert.ok(oldLoaded.classifieds.listings.length >= 3);
  assert.deepEqual(oldLoaded.spares, []);
  assert.deepEqual(oldLoaded.produce, {});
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
  const sunnyWeather = state.weather;
  let profile = C.fieldLight(state);
  let status = C.plantStatus(state, idx, profile);
  assert.equal(status.stage, 'growing');
  assert.equal(status.level, 'none');
  assert.ok(status.waterNeed > 0);
  assert.equal(status.waterNeed, C.waterNeedFor(state, idx, state.weather, profile));

  // Orange warnings: low health, one dry week, low fertility for heavy feeders, light.
  cell.health = 50;
  status = C.plantStatus(state, idx, profile);
  assert.equal(status.level, 'warning');
  assert.deepEqual(status.alerts.map((a) => a.code), ['health']);
  cell.health = 100;
  cell.stress = 1;
  status = C.plantStatus(state, idx, profile);
  assert.equal(status.level, 'warning');
  assert.deepEqual(status.alerts.map((a) => a.code), ['drought']);
  cell.stress = 0;
  cell.crop = 'tomato';
  cell.fertility = 2;
  status = C.plantStatus(state, idx, profile);
  assert.equal(status.level, 'warning');
  assert.deepEqual(status.alerts.map((a) => a.code), ['nutrients']);
  cell.fertility = 3;
  state.weather = { type: 'rain', rain: 10, temp: 15, sunHours: 2.5, daylightHours: 14 };
  profile = C.fieldLight(state);
  status = C.plantStatus(state, idx, profile);
  assert.equal(status.level, 'warning');
  assert.deepEqual(status.alerts.map((a) => a.code), ['lightLow']);
  state.weather = sunnyWeather;
  profile = C.fieldLight(state);

  // Red problems: bad health, two dry weeks, empty soil for heavy feeders.
  cell.health = 30;
  status = C.plantStatus(state, idx, profile);
  assert.equal(status.level, 'problem');
  assert.deepEqual(status.alerts[0], { code: 'health', level: 'problem' });
  cell.health = 100;
  cell.stress = 2;
  status = C.plantStatus(state, idx, profile);
  assert.equal(status.level, 'problem');
  assert.deepEqual(status.alerts[0], { code: 'drought', level: 'problem' });
  cell.stress = 0;
  cell.fertility = 1;
  status = C.plantStatus(state, idx, profile);
  assert.equal(status.level, 'problem');
  assert.deepEqual(status.alerts[0], { code: 'nutrients', level: 'problem' });
  assert.equal(C.plantStatus(state, C.idxOf(1, 4), profile), null);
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
  const status = C.plantStatus(state, idx, C.fieldLight(state));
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

test('Wetter liefert Sonnenstunden und Tageslicht je Jahreszeit', () => {
  const state = newGame();
  assert.equal(state.weather.daylightHours, 14);
  assert.ok(state.weather.sunHours > 0 && state.weather.sunHours <= 14);
  const seen = {};
  for (let week = C.START_WEEK; week <= C.END_WEEK; week += 1) {
    const w = C.weatherFor(state.seed, week);
    const season = C.seasonForWeek(week);
    const daylight = C.SUN_TIMES[season].set - C.SUN_TIMES[season].rise;
    assert.equal(w.daylightHours, daylight);
    assert.ok(w.sunHours >= 0 && w.sunHours <= daylight, 'Sonnenstunden außerhalb des Tageslichts');
    seen[w.type] = true;
  }
  for (const type of Object.keys(C.WEATHER)) {
    assert.equal(seen[type], true, 'Wetterlage fehlt in einer Saison: ' + type);
  }
  const sunny = C.weatherFor(state.seed, 10);
  state.weather = { type: 'sunny', rain: 0, temp: 22, sunHours: sunny.sunHours, daylightHours: 14 };
  const cloudy = Object.assign({}, state.weather, { sunHours: 4 });
  assert.ok(C.lightQuality('sun', sunny.sunHours / 14) > C.lightQuality('sun', cloudy.sunHours / 14));
  assert.ok(C.lightQuality('shade', cloudy.sunHours / 14) > C.lightQuality('shade', sunny.sunHours / 14));
});

test('Lichtwarnungen folgen demselben Lichtfaktor wie Gesundheit und Bericht', () => {
  const state = newGame();
  state.week = 12;
  state.weather = { type: 'sunny', rain: 0, temp: 22, sunHours: 11.5, daylightHours: 14 };
  let profile = C.fieldLight(state);
  let darkIdx = -1;
  for (let i = 0; i < state.grid.length; i += 1) {
    if (state.grid[i].kind === 'grass' && (darkIdx < 0 || profile.shadeRatio[i] > profile.shadeRatio[darkIdx])) {
      darkIdx = i;
    }
  }
  const open = C.idxOf(10, 7);
  assert.equal(C.buildBed(state, darkIdx, false).ok, true);
  assert.equal(C.plantCrop(state, darkIdx, 'carrot', 'direct').ok, true);
  assert.equal(C.buildBed(state, open, false).ok, true);
  assert.equal(C.plantCrop(state, open, 'lettuce', 'direct').ok, true);
  profile = C.fieldLight(state);

  const darkLight = C.fieldLightAt(state, darkIdx, profile);
  const openLight = C.fieldLightAt(state, open, profile);
  assert.equal(darkLight.alert, 'lightLow');
  assert.equal(openLight.alert, 'lightHigh');
  assert.deepEqual(C.plantStatus(state, darkIdx, profile).alerts.map((a) => a.code), ['lightLow']);
  assert.deepEqual(C.plantStatus(state, open, profile).alerts.map((a) => a.code), ['lightHigh']);

  state.water.stored = 1000;
  const report = C.advanceWeek(state);
  assert.ok(report.events.some((e) => e.code === 'light_low' && e.count === 1));
  assert.ok(report.events.some((e) => e.code === 'light_high' && e.count === 1));
});

test('Feldlicht: Schattenanteil über den Tag und Sonnenstunden je Feld', () => {
  const state = newGame();
  state.weather = { type: 'sunny', rain: 0, temp: 22, sunHours: 11.5, daylightHours: 14 };
  const profile = C.fieldLight(state);
  const open = C.idxOf(10, 7);
  const nearLodge = C.idxOf(5, 1);
  assert.equal(profile.daylightHours, 14);
  assert.equal(profile.sunHours, 11.5);
  assert.ok(profile.shadeRatio[nearLodge] > 0.6, 'nördlich der Laube muss viel Schatten liegen');
  assert.ok(profile.shadeRatio[open] < 0.05, 'offenes Feld im Süden liegt fast voll in der Sonne');
  const lit = C.fieldLightAt(state, open, profile);
  const shaded = C.fieldLightAt(state, nearLodge, profile);
  assert.equal(lit.shadeRatio, 0);
  assert.equal(lit.sunHours, 11.5);
  assert.equal(shaded.shadeLevel, 'heavy');
  assert.ok(shaded.sunHours < lit.sunHours / 2);
  assert.ok(shaded.lightShare < lit.lightShare);

  state.week = 24;
  const summer = C.fieldLight(state);
  assert.equal(summer.daylightHours, 16, 'im Sommer ist das Tageslicht länger');
  state.week = 50;
  assert.equal(C.fieldLight(state).daylightHours, 9, 'im Winter ist das Tageslicht kürzer');
});

test('Lichttypen: Sonne, Mischlicht und Schatten bewerten Ertrag und Wachstum verschieden', () => {
  assert.equal(C.CROPS.tomato.light, 'sun');
  assert.equal(C.CROPS.radish.light, 'partial');
  assert.equal(C.CROPS.lettuce.light, 'shade');
  assert.equal(C.CROPS.spinach.light, 'shade');
  for (const share of [0.1, 0.3, 0.5, 0.8]) {
    const values = C.LIGHT_PROFILES.map((light) => C.lightQuality(light, share));
    for (const value of values) {
      assert.ok(value >= 0.45 && value <= 1);
    }
  }
  assert.equal(C.lightQuality('sun', 0.7), 1);
  assert.ok(C.lightQuality('sun', 0.25) < C.lightQuality('sun', 0.55));
  assert.equal(C.lightQuality('shade', 0.3), 1);
  assert.ok(C.lightQuality('shade', 0.8) < C.lightQuality('shade', 0.5));
  assert.equal(C.lightQuality('partial', 0.48), 1);
  assert.ok(C.lightQuality('partial', 0.45) > C.lightQuality('shade', 0.45));

  const state = newGame();
  state.weather = { type: 'sunny', rain: 0, temp: 22, sunHours: 11.5, daylightHours: 14 };
  const open = C.idxOf(10, 7);
  const shade = C.idxOf(5, 1);
  for (const idx of [open, shade]) {
    assert.equal(C.buildBed(state, idx, false).ok, true);
  }
  function plantedYield(crop, idx) {
    const cell = state.grid[idx];
    cell.crop = crop;
    cell.method = 'direct';
    cell.growth = C.CROPS[crop].growWeeks;
    const value = C.computeYield(state, idx);
    cell.crop = null;
    cell.method = null;
    cell.growth = 0;
    return value;
  }
  assert.ok(plantedYield('tomato', open) > plantedYield('tomato', shade));
  assert.ok(plantedYield('lettuce', shade) > plantedYield('lettuce', open));
  assert.ok(plantedYield('radish', shade) >= plantedYield('radish', open));
});

test('Teilwassergabe bremst Wachstum und senkt Gesundheit anteilig', () => {
  const open = C.idxOf(0, 6);
  function prepare(supply) {
    const state = newGame({ supply: supply });
    state.weather = { type: 'sunny', rain: 0, temp: 22, sunHours: 11.5, daylightHours: 14 };
    assert.equal(C.buildBed(state, open, false).ok, true);
    assert.equal(C.plantCrop(state, open, 'radish', 'direct').ok, true);
    return state;
  }
  const partial = prepare('rain');
  const full = prepare('rain');
  const need = C.waterNeedFor(partial, open, partial.weather, C.fieldLight(partial));
  partial.water.stored = Math.round(need * 50) / 100;
  full.water.stored = 100;
  const partialReport = C.advanceWeek(partial);
  const fullReport = C.advanceWeek(full);
  assert.ok(partial.grid[open].growth > 0, 'halbe Wassergabe lässt die Pflanze noch wachsen');
  assert.ok(partial.grid[open].growth < full.grid[open].growth / 2, 'halbe Wassergabe bremst deutlich');
  assert.ok(partial.grid[open].health < 100 && partial.grid[open].health > 85);
  assert.equal(full.grid[open].health, 100);
  assert.ok(partialReport.shortageCells.indexOf(open) >= 0);
  assert.equal(fullReport.shortageCells.length, 0);
  assert.equal(partial.grid[open].stress, 1);

  const dry = prepare('rain');
  dry.water.stored = 0;
  C.advanceWeek(dry);
  assert.equal(dry.grid[open].growth, 0);
  assert.ok(dry.grid[open].health <= 85);
});

test('Hitze schadet Kopfsalat in der Sonne mehr als im Schatten und erscheint im Bericht', () => {
  const open = C.idxOf(10, 7);
  const shade = C.idxOf(5, 1);
  function prepare(idx) {
    const state = newGame();
    state.week = 12;
    state.weather = { type: 'heat', rain: 0, temp: 32, sunHours: 12, daylightHours: 14 };
    assert.equal(C.buildBed(state, idx, false).ok, true);
    assert.equal(C.plantCrop(state, idx, 'lettuce', 'direct').ok, true);
    return state;
  }
  const sunny = prepare(open);
  const shaded = prepare(shade);
  const sunnyReport = C.advanceWeek(sunny);
  const shadeReport = C.advanceWeek(shaded);
  assert.ok(sunny.grid[open].health < shaded.grid[shade].health, 'Sonne und Hitze zusammen schaden mehr');
  assert.ok(sunnyReport.events.some((e) => e.code === 'heat_stress' && e.count === 1));
  assert.ok(sunnyReport.events.some((e) => e.code === 'light_high' && e.count === 1));
  assert.ok(shadeReport.events.some((e) => e.code === 'heat_stress' && e.amount > 0));
  assert.equal(shadeReport.events.some((e) => e.code === 'light_high'), false);
  assert.ok(sunnyReport.resolvedWeather.sunHours === 12);
  assert.equal(sunnyReport.resolvedWeather.daylightHours, 14);
  assert.equal(sunny.history[0].sunHours, 12);
  assert.ok(shadeReport.leavesGained === 0);
});

test('Alte Stände ohne Sonnenstunden und Schattenprofil werden ergänzt', () => {
  const fresh = newGame();
  const raw = JSON.parse(JSON.stringify(fresh));
  delete raw.weather.sunHours;
  delete raw.weather.daylightHours;
  raw.history = [{ week: 10, weather: 'sunny', events: [], shortageCount: 0, harvestValue: 0 }];
  const loaded = C.normalizeState(raw);
  assert.ok(loaded.weather.sunHours > 0);
  assert.equal(loaded.weather.daylightHours, 14);
  assert.equal(loaded.history[0].sunHours, loaded.weather.sunHours);
  assert.ok(loaded.weather.sunHours <= loaded.weather.daylightHours);
  assert.ok(Array.isArray(C.fieldLight(loaded).shadeRatio));
  assert.equal(C.fieldLight(loaded).shadeRatio.length, C.CELL_COUNT);
});

test('Budget-Voreinstellungen und eigenes Budget werden angewendet und begrenzt', () => {
  assert.equal(C.BUDGET_PERIOD_WEEKS, 4);
  assert.deepEqual(C.budgetPlanFor('saving'), { preset: 'saving', start: 350, monthly: 40 });
  assert.deepEqual(C.budgetPlanFor('hobby'), { preset: 'hobby', start: 700, monthly: 100 });
  assert.deepEqual(C.budgetPlanFor('rich'), { preset: 'rich', start: 1600, monthly: 250 });
  assert.deepEqual(C.budgetPlanFor('unbekannt'), { preset: 'hobby', start: 700, monthly: 100 });
  assert.deepEqual(C.budgetPlanFor('custom', 1234, 321), { preset: 'custom', start: 1234, monthly: 321 });
  assert.deepEqual(C.budgetPlanFor('custom', -50, 99999), { preset: 'custom', start: 0, monthly: 1000 });
  assert.deepEqual(C.budgetPlanFor('custom', 99999, -5), { preset: 'custom', start: 5000, monthly: 0 });

  const saving = newGame({ supply: 'rain', budgetPreset: 'saving' });
  const rich = newGame({ supply: 'rain', budgetPreset: 'rich' });
  const custom = newGame({ supply: 'rain', budgetPreset: 'custom', startBudget: 1234, monthlyBudget: 321 });
  const hobby = newGame();
  assert.equal(saving.budget, 350);
  assert.equal(saving.budgetPlan.preset, 'saving');
  assert.equal(rich.budget, 1600);
  assert.equal(rich.budgetPlan.monthly, 250);
  assert.equal(custom.budget, 1234);
  assert.equal(custom.budgetPlan.monthly, 321);
  assert.equal(hobby.budget, 655);
  assert.equal(hobby.budgetPlan.preset, 'hobby');
});

test('Monatszuschuss wird alle 4 Wochen gezahlt und im Bericht ausgewiesen', () => {
  const state = newGame({ seed: 1, supply: 'rain', budgetPreset: 'saving' });
  for (let i = 0; i < 3; i += 1) {
    const report = C.advanceWeek(state);
    assert.equal(report.monthlyGrant, 0);
  }
  assert.equal(state.week, 13);
  assert.equal(state.budget, 350);
  const fourth = C.advanceWeek(state);
  assert.equal(state.week, 14);
  assert.equal(fourth.monthlyGrant, 40);
  assert.equal(state.budget, 390);
  let secondGrant = 0;
  for (let i = 0; i < 4; i += 1) {
    secondGrant = C.advanceWeek(state).monthlyGrant;
  }
  assert.equal(state.week, 18);
  assert.equal(secondGrant, 40);
  assert.ok(state.budget >= 430);
});

test('Normalisieren ergänzt Budgetplan und Modus für alte Stände', () => {
  const raw = JSON.parse(JSON.stringify(newGame()));
  delete raw.budgetPlan;
  delete raw.startWeek;
  delete raw.mode;
  delete raw.campaign;
  const loaded = C.normalizeState(raw);
  assert.equal(loaded.startWeek, C.START_WEEK);
  assert.equal(loaded.mode, 'free');
  assert.equal(loaded.campaign, null);
  assert.deepEqual(loaded.budgetPlan, { preset: 'hobby', start: 700, monthly: 100 });
});

test('Kampagnenstart liefert Szenarien mit Budget, Zielen und Startwerten', () => {
  assert.deepEqual(C.CAMPAIGN_IDS, ['tutorial', 'rescue', 'optimal', 'rebuild', 'drought']);
  assert.equal(C.createCampaignGame('unbekannt'), null);
  const tutorial = C.createCampaignGame('tutorial');
  assert.equal(tutorial.mode, 'campaign');
  assert.equal(tutorial.campaign.id, 'tutorial');
  assert.equal(tutorial.week, 10);
  assert.equal(tutorial.startWeek, 10);
  assert.equal(tutorial.budget, 480);
  assert.deepEqual(C.campaignStatus(tutorial).goals.map((g) => g.key), ['beds', 'harvests']);

  const optimal = C.createCampaignGame('optimal');
  assert.equal(optimal.supply, 'rain');
  assert.equal(optimal.water.stored, 500);
  assert.equal(optimal.water.capacity, 1300);
  assert.equal(C.campaignMetrics(optimal).alive, 18);
  assert.equal(C.campaignMetrics(optimal).beds, 18);

  const drought = C.createCampaignGame('drought');
  assert.equal(drought.water.stored, 600);
  assert.equal(drought.water.capacity, 1600);
  assert.equal(C.campaignStatus(drought).goals.length, 3);
});

test('Tutorial: Beet, Radieschen, Woche und Ernte schließen das Szenario ab', () => {
  const state = C.createCampaignGame('tutorial');
  let idx = 0;
  while (state.grid[idx].kind !== 'grass') {
    idx += 1;
  }
  assert.equal(C.buildBed(state, idx, false).ok, true);
  assert.equal(C.plantCrop(state, idx, 'radish', 'direct').ok, true);
  for (let w = 0; w < 5; w += 1) {
    C.advanceWeek(state);
  }
  assert.equal(state.week, 15);
  assert.equal(state.finished, false);
  assert.equal(C.isHarvestable(state, idx), true);
  assert.equal(C.harvest(state, idx).ok, true);
  const report = C.advanceWeek(state);
  assert.equal(state.finished, true);
  assert.equal(report.finished, true);
  assert.equal(state.result.campaign.id, 'tutorial');
  assert.equal(state.result.campaign.success, true);
  assert.ok(state.result.campaign.goals.every((g) => g.done));
  assert.equal(C.campaignStatus(state).done, true);
});

test('Verwilderten Garten und Reihenhausgarten kann man in der Frist schaffen', () => {
  const rescue = C.createCampaignGame('rescue');
  for (let i = 0; i < C.CELL_COUNT; i += 1) {
    const cell = rescue.grid[i];
    if (cell.kind === 'structure' && cell.structure === 'hedge_tall' && cell.structureAnchor === i) {
      assert.equal(C.trimHedge(rescue, i).ok, true);
    }
  }
  for (let i = 0; i < C.CELL_COUNT; i += 1) {
    if (rescue.grid[i].kind === 'grass' && rescue.grid[i].cover) {
      assert.equal(C.clearCover(rescue, i).ok, true);
    }
  }
  for (let i = 0; i < C.CELL_COUNT; i += 1) {
    if (rescue.grid[i].kind === 'grass') {
      C.buildBed(rescue, i, false);
    }
  }
  assert.equal(C.campaignStatus(rescue).complete, true);
  C.advanceWeek(rescue);
  assert.equal(rescue.finished, true);
  assert.equal(rescue.result.campaign.success, true);

  const rebuild = C.createCampaignGame('rebuild');
  for (let i = 0; i < C.CELL_COUNT; i += 1) {
    const cell = rebuild.grid[i];
    if (cell.kind === 'structure' && cell.structure === 'hedge_tall' && cell.structureAnchor === i) {
      assert.equal(C.trimHedge(rebuild, i).ok, true);
    }
  }
  for (const [x, y] of [[2, 4], [18, 4]]) {
    for (let dy = 0; dy < 2; dy += 1) {
      for (let dx = 0; dx < 2; dx += 1) {
        const j = C.idxOf(x + dx, y + dy);
        if (rebuild.grid[j].kind === 'grass' && rebuild.grid[j].cover) {
          C.clearCover(rebuild, j);
        }
      }
    }
    assert.equal(C.buildStructure(rebuild, C.idxOf(x, y), 'flowerbed').ok, true);
  }
  for (let i = 0; i < C.CELL_COUNT; i += 1) {
    if (rebuild.grid[i].kind === 'grass' && !rebuild.grid[i].cover) {
      C.buildBed(rebuild, i, false);
    }
  }
  assert.equal(C.campaignStatus(rebuild).complete, true);
  C.advanceWeek(rebuild);
  assert.equal(rebuild.finished, true);
  assert.equal(rebuild.result.campaign.success, true);
});

test('Szenario-Frist beendet nicht erfüllte Ziele als Fehlschlag', () => {
  const state = C.createCampaignGame('rescue');
  while (!state.finished) {
    C.advanceWeek(state);
  }
  assert.equal(state.week, 26);
  assert.equal(state.result.campaign.id, 'rescue');
  assert.equal(state.result.campaign.success, false);
  assert.equal(state.result.campaign.goals.find((g) => g.key === 'tallHedges').done, false);
  const loaded = C.normalizeState(JSON.parse(JSON.stringify(state)));
  assert.equal(loaded.campaign.done, true);
  assert.equal(loaded.campaign.success, false);
  assert.equal(loaded.result.campaign.id, 'rescue');
  assert.equal(loaded.finished, true);
});

test('Wege aus verschiedenen Materialien und die Drittel-Regel', () => {
  const state = newGame();
  state.budget = 5000;
  assert.equal(C.buildPath(state, C.idxOf(0, 0), 'concrete').ok, true);
  assert.equal(state.grid[C.idxOf(0, 0)].kind, 'path');
  assert.equal(state.grid[C.idxOf(0, 0)].path, 'concrete');
  assert.equal(C.buildBed(state, C.idxOf(0, 0), false).error, 'notGrass');
  assert.equal(C.buildPath(state, C.idxOf(0, 0), 'gravel').error, 'notGrass');
  assert.equal(C.buildPath(state, C.idxOf(0, 1), 'slabs').ok, true);
  assert.equal(C.buildPath(state, C.idxOf(0, 2), 'gravel').ok, true);
  let shares = C.areaShares(state);
  assert.equal(shares.sealed, 16 + 2);
  assert.equal(shares.leisure, 1);
  assert.equal(shares.growing, 0);
  assert.equal(C.clearCell(state, C.idxOf(0, 0)).ok, true);
  assert.equal(C.areaShares(state).sealed, 16 + 1);

  const sealed = newGame();
  sealed.budget = 10000;
  for (const idx of grassCells(sealed)) {
    if (C.areaShares(sealed).sealed >= C.MAX_SEALED_CELLS) {
      break;
    }
    assert.equal(C.buildPath(sealed, idx, 'concrete').ok, true);
  }
  assert.equal(C.areaShares(sealed).sealed, C.MAX_SEALED_CELLS);
  const freeSealed = grassCells(sealed).find((i) => sealed.grid[i].kind === 'grass');
  assert.equal(C.buildPath(sealed, freeSealed, 'slabs').error, 'sealedLimit');
  assert.equal(C.buildPath(sealed, freeSealed, 'gravel').ok, true);

  const leisure = newGame();
  leisure.budget = 1000;
  const cells = grassCells(leisure);
  for (let i = 0; i < C.MAX_LEISURE_CELLS; i += 1) {
    leisure.grid[cells[i]].cover = 'lawn';
  }
  assert.equal(C.areaShares(leisure).leisure, C.MAX_LEISURE_CELLS);
  const freeLeisure = cells.find((i) => !leisure.grid[i].cover);
  assert.equal(C.buildPath(leisure, freeLeisure, 'gravel').error, 'leisureLimit');
  assert.equal(C.buildStructure(leisure, freeLeisure, 'bench').error, 'leisureLimit');
  assert.equal(C.sowCover(leisure, freeLeisure, 'meadow').error, 'leisureLimit');
});

test('Gießen von Hand zieht Wasser ab und deckt die Woche', () => {
  const state = newGame();
  state.budget = 1000;
  const bed = C.idxOf(0, 4);
  assert.equal(C.buildBed(state, bed, false).ok, true);
  assert.equal(C.plantCrop(state, bed, 'radish', 'direct').ok, true);
  const need = C.waterNeedFor(state, bed, state.weather, C.fieldLight(state));
  const beforeBudget = state.budget;
  const res = C.waterBedByHand(state, bed);
  assert.equal(res.ok, true);
  assert.equal(res.kind, 'watered');
  assert.equal(res.liters, need);
  assert.ok(res.fromTap > 0);
  assert.ok(state.water.used > 0);
  assert.ok(state.budget < beforeBudget);
  assert.equal(state.grid[bed].manualWater, state.week);
  assert.equal(C.waterBedByHand(state, bed).error, 'alreadyWatered');
  const usedBefore = state.water.used;
  const costBefore = state.water.cost;
  const week = C.advanceWeek(state);
  assert.equal(week.waterCost, 0);
  assert.equal(state.water.used, usedBefore);
  assert.equal(state.water.cost, costBefore);
  assert.ok(state.grid[bed].growth > 0);

  const rain = newGame({ supply: 'rain' });
  C.buildBed(rain, bed, false);
  C.plantCrop(rain, bed, 'radish', 'direct');
  assert.equal(C.waterBedByHand(rain, bed).error, 'noWater');
});

test('Bewässerungsnetz: Schlauch und Rohr von der Quelle zum Rasensprenger', () => {
  const state = newGame();
  state.budget = 5000;
  assert.equal(C.buildStructure(state, C.idxOf(11, 2), 'sprinkler').error, 'sprinklerNeedsWater');
  assert.equal(C.buildIrrigation(state, C.idxOf(0, 0), 'hose').error, 'noWaterConnection');
  assert.equal(C.buildIrrigation(state, C.idxOf(8, 2), 'hose').ok, true);
  assert.equal(C.irrigationConnected(state, C.idxOf(8, 2)), true);
  assert.equal(C.buildIrrigation(state, C.idxOf(9, 2), 'pipe').ok, true);
  assert.equal(C.buildIrrigation(state, C.idxOf(10, 2), 'hose').ok, true);
  const spr = C.idxOf(11, 2);
  assert.equal(C.buildStructure(state, spr, 'sprinkler').ok, true);
  assert.equal(C.sprinklerConnected(state, spr), true);
  const near = C.idxOf(10, 5);
  const far = C.idxOf(0, 10);
  assert.equal(C.buildBed(state, near, false).ok, true);
  assert.equal(C.buildBed(state, far, false).ok, true);
  assert.equal(C.isIrrigated(state, near), true);
  assert.equal(C.isIrrigated(state, far), false);
  assert.equal(C.plantCrop(state, near, 'radish', 'direct').ok, true);
  assert.equal(C.plantCrop(state, far, 'radish', 'direct').ok, true);
  assert.equal(C.waterBedByHand(state, near).error, 'alreadyWatered');
  const nearNeed = C.waterNeedFor(state, near, state.weather, C.fieldLight(state));
  const farNeed = C.waterNeedFor(state, far, state.weather, C.fieldLight(state));
  const week = C.advanceWeek(state);
  assert.ok(state.water.used > 0);
  assert.ok(state.water.used < Math.round((nearNeed + farNeed) * 100) / 100 + 0.02);
  assert.ok(week.waterCost > 0);

  assert.equal(C.irrigationConnected(state, C.idxOf(10, 2)), true);
  assert.equal(C.clearCell(state, C.idxOf(9, 2)).ok, true);
  assert.equal(C.irrigationConnected(state, C.idxOf(10, 2)), false);
  assert.equal(C.sprinklerConnected(state, spr), false);
  assert.equal(C.isIrrigated(state, near), false);
  const loaded = C.normalizeState(JSON.parse(JSON.stringify(state)));
  assert.equal(loaded.grid[C.idxOf(8, 2)].kind, 'irrigation');
  assert.equal(loaded.grid[C.idxOf(8, 2)].irrigation, 'hose');
  assert.equal(loaded.grid[spr].structure, 'sprinkler');
});

test('Wasseranschluss mit Regentonne nutzt Regen zuerst', () => {
  const state = newGame();
  state.budget = 1000;
  assert.equal(C.buildStructure(state, C.idxOf(8, 4), 'rain_barrel').ok, true);
  assert.equal(state.water.capacity, 300);
  const bed = C.idxOf(0, 4);
  assert.equal(C.buildBed(state, bed, false).ok, true);
  assert.equal(C.plantCrop(state, bed, 'radish', 'direct').ok, true);
  state.water.stored = 100;
  const beforeBudget = state.budget;
  const week = C.advanceWeek(state);
  assert.equal(week.waterCost, 0);
  assert.equal(state.water.used, 0);
  assert.ok(state.water.stored < 100);
  assert.equal(state.budget, beforeBudget);
  let collected = 0;
  for (let i = 0; i < 20; i += 1) {
    collected += C.advanceWeek(state).rainCollected;
  }
  assert.ok(collected > 0);
  const raw = JSON.parse(JSON.stringify(state));
  raw.water.stored = 200;
  raw.water.capacity = 300;
  const loaded = C.normalizeState(raw);
  assert.equal(loaded.water.stored, 200);

  const rules = C.inspectRules(newGame());
  assert.equal(rules.areas.sealed, 16);
  assert.equal(rules.areas.growing, 0);
  assert.ok(!rules.issues.some((i) => i.code === 'sealed' || i.code === 'leisure'));
});



test('Werkzeuge: Flachbeet gratis, Kauf nötig, gebraucht günstiger und kürzer haltbar, Verschleiß und Bruch', () => {
  const fresh = C.createGame({ seed: 42, supply: 'tap', lodgeKind: 'medium', lodgeX: 4, lodgeY: 2, rotated: false });
  for (const id of Object.keys(C.TOOLS)) {
    assert.equal(fresh.tools[id].owned, false);
    assert.ok(C.TOOLS[id].usedCost < C.TOOLS[id].newCost);
  }
  fresh.clock.hour = 15;
  const bedA = C.idxOf(0, 4);
  const bedB = C.idxOf(1, 4);

  let res = C.buildBed(fresh, bedA, false);
  assert.equal(res.error, 'toolMissing');
  assert.equal(res.tool, 'spade');
  assert.equal(fresh.grid[bedA].kind, 'grass');

  const beforeBuy = fresh.budget;
  const buySpade = C.buyTool(fresh, 'spade', 'used');
  assert.equal(buySpade.ok, true);
  assert.equal(buySpade.kind, 'tool');
  assert.equal(buySpade.cost, C.TOOLS.spade.usedCost);
  assert.equal(fresh.tools.spade.quality, 'used');
  assert.equal(fresh.tools.spade.condition, C.USED_TOOL_CONDITION);
  assert.equal(fresh.budget, Math.round((beforeBuy - buySpade.cost) * 100) / 100);
  assert.equal(C.buyTool(fresh, 'spade', 'new').error, 'toolAlreadyOwned');

  const beforeBed = fresh.budget;
  res = C.buildBed(fresh, bedA, false);
  assert.equal(res.ok, true);
  assert.equal(res.cost, 0);
  assert.equal(fresh.budget, beforeBed);
  assert.equal(fresh.tools.spade.condition, Math.round((C.USED_TOOL_CONDITION - C.TOOLS.spade.wear) * 100) / 100);

  res = C.buildBed(fresh, bedB, true);
  assert.equal(res.error, 'toolMissing');
  assert.equal(res.tool, 'wheelbarrow');
  assert.equal(C.buyTool(fresh, 'wheelbarrow', 'new').ok, true);
  res = C.buildBed(fresh, bedB, true);
  assert.equal(res.ok, true);
  assert.equal(res.cost, C.BED_RAISED_COST);
  assert.equal(fresh.tools.wheelbarrow.condition, Math.round((100 - C.TOOLS.wheelbarrow.wear) * 100) / 100);

  res = C.plantCrop(fresh, bedA, 'radish', 'direct');
  assert.equal(res.error, 'toolMissing');
  assert.equal(res.tool, 'rake');
  assert.equal(C.buyTool(fresh, 'rake', 'used').ok, true);
  res = C.plantCrop(fresh, bedA, 'radish', 'direct');
  assert.equal(res.ok, true);
  assert.equal(fresh.tools.rake.condition, Math.round((C.USED_TOOL_CONDITION - C.TOOLS.rake.wear) * 100) / 100);

  fresh.tools.rake.condition = 0.1;
  res = C.plantCrop(fresh, bedB, 'radish', 'direct');
  assert.equal(res.ok, true);
  assert.equal(res.toolBroke, 'rake');
  assert.equal(fresh.tools.rake.owned, false);
  assert.equal(fresh.tools.rake.broken, true);
  res = C.sowCover(fresh, C.idxOf(0, 6), 'meadow');
  assert.equal(res.error, 'toolBroken');
  assert.equal(res.tool, 'rake');

  fresh.tools.wheelbarrow.condition = 1;
  const beforeReplace = fresh.budget;
  assert.equal(C.buyTool(fresh, 'rake', 'used').ok, true);
  assert.equal(fresh.tools.rake.condition, C.USED_TOOL_CONDITION);
  assert.ok(fresh.budget < beforeReplace);

  const life = function (quality) {
    const s = C.createGame({ seed: 42, supply: 'tap', lodgeKind: 'medium', lodgeX: 4, lodgeY: 2, rotated: false });
    if (quality === 'new') {
      s.tools = C.starterTools('new');
    } else {
      s.clock.hour = 15;
      assert.equal(C.buyTool(s, 'saw', 'used').ok, true);
    }
    let uses = 0;
    while (s.tools.saw.owned && uses < 500) {
      s.materials.wood = 30;
      s.materials.chips = 0;
      const r = C.chipWood(s);
      assert.equal(r.ok, true);
      assert.equal(s.tools.saw.owned, r.toolBroke ? false : true);
      uses += 1;
    }
    assert.equal(s.tools.saw.broken, true);
    return uses;
  };
  const newUses = life('new');
  const usedUses = life('used');
  assert.equal(newUses, Math.ceil(100 / C.TOOLS.saw.wear));
  assert.equal(usedUses, Math.ceil(C.USED_TOOL_CONDITION / C.TOOLS.saw.wear));
  assert.ok(newUses > usedUses * 2);
  assert.ok(newUses >= 60);
});

function placeCrop(state, idx, crop, method, health) {
  if (state.grid[idx].kind !== 'bed') {
    assert.equal(C.buildBed(state, idx, false).ok, true);
  }
  state.grid[idx].crop = crop;
  state.grid[idx].method = method || 'direct';
  state.grid[idx].growth = 2;
  state.grid[idx].health = health === undefined ? 100 : health;
}

function setCalmWeather(state, type, temp) {
  state.weather = Object.assign({}, state.weather, { type: type || 'sunny', temp: temp === undefined ? 20 : temp, rain: 0 });
}

test('Beetabdeckung: Netz und Plane auflegen, wechseln und entfernen', () => {
  const state = newGame();
  const idx = C.idxOf(0, 0);
  assert.equal(C.applyBedCover(state, idx, 'net').error, 'notBed');
  assert.equal(C.buildBed(state, idx, false).ok, true);
  assert.equal(C.removeBedCover(state, idx).error, 'noBedCover');
  const before = state.budget;
  const net = C.applyBedCover(state, idx, 'net');
  assert.equal(net.ok, true);
  assert.equal(net.cover, 'net');
  assert.equal(net.cost, C.BED_COVERS.net.cost);
  assert.equal(state.grid[idx].bedCover, 'net');
  assert.equal(state.budget, Math.round((before - C.BED_COVERS.net.cost) * 100) / 100);
  assert.equal(C.applyBedCover(state, idx, 'net').error, 'alreadyCovered');
  assert.equal(C.applyBedCover(state, idx, 'tarp').ok, true);
  assert.equal(state.grid[idx].bedCover, 'tarp');
  const removed = C.removeBedCover(state, idx);
  assert.equal(removed.ok, true);
  assert.equal(removed.cost, 0);
  assert.equal(state.grid[idx].bedCover, null);
  state.clock.hour = 22;
  assert.equal(C.applyBedCover(state, idx, 'net').error, 'restHours');
  state.clock.hour = 12;
  assert.equal(C.applyBedCover(state, idx, 'unknown').error, 'notBed');
});

test('Schutzplane hält Regen ab und schützt vor Kälte', () => {
  const state = newGame();
  const idx = C.idxOf(0, 0);
  assert.equal(C.buildBed(state, idx, false).ok, true);
  placeCrop(state, idx, 'radish', 'direct', 100);
  const rain = { type: 'rain', rain: 12, temp: 14 };
  const sunny = { type: 'sunny', rain: 0, temp: 22 };
  const openRainNeed = C.waterNeedFor(state, idx, rain, null);
  assert.ok(openRainNeed < C.waterNeedFor(state, idx, sunny, null));
  assert.equal(C.applyBedCover(state, idx, 'tarp').ok, true);
  const tarpRainNeed = C.waterNeedFor(state, idx, rain, null);
  assert.equal(tarpRainNeed, C.waterNeedFor(state, idx, sunny, null));
  assert.ok(tarpRainNeed > openRainNeed);

  const open = newGame({ seed: 42 });
  const covered = newGame({ seed: 42 });
  placeCrop(open, C.idxOf(0, 0), 'tomato', 'seedling', 100);
  placeCrop(covered, C.idxOf(0, 0), 'tomato', 'seedling', 100);
  assert.equal(C.applyBedCover(covered, C.idxOf(0, 0), 'tarp').ok, true);
  open.week = 20;
  covered.week = 20;
  setCalmWeather(open, 'sunny', 5);
  setCalmWeather(covered, 'sunny', 5);
  const openReport = C.advanceWeek(open);
  const coveredReport = C.advanceWeek(covered);
  assert.ok(openReport.events.some((ev) => ev.code === 'cold_stress' && ev.cells.includes('A1')));
  assert.equal(coveredReport.events.some((ev) => ev.code === 'cold_stress'), false);
  assert.ok(covered.grid[C.idxOf(0, 0)].health > open.grid[C.idxOf(0, 0)].health);
});

test('Schutzplane schützt vor Sturmschäden', () => {
  let found = false;
  for (let seed = 1; seed <= 120 && !found; seed += 1) {
    const open = newGame({ seed: seed });
    const covered = newGame({ seed: seed });
    placeCrop(open, C.idxOf(0, 0), 'radish', 'direct', 100);
    placeCrop(covered, C.idxOf(0, 0), 'radish', 'direct', 100);
    assert.equal(C.applyBedCover(covered, C.idxOf(0, 0), 'tarp').ok, true);
    open.week = 20;
    covered.week = 20;
    setCalmWeather(open, 'storm', 16);
    setCalmWeather(covered, 'storm', 16);
    const openReport = C.advanceWeek(open);
    const coveredReport = C.advanceWeek(covered);
    if (openReport.events.some((ev) => ev.code === 'storm_damage')) {
      assert.equal(coveredReport.events.some((ev) => ev.code === 'storm_damage'), false);
      found = true;
    }
  }
  assert.equal(found, true, 'kein Sturmereignis gefunden');
});

test('Schutznetz hält Kohlschädlinge vom Kohl fern', () => {
  let found = false;
  for (let seed = 1; seed <= 300 && !found; seed += 1) {
    const netted = newGame({ seed: seed });
    const open = newGame({ seed: seed });
    placeCrop(netted, C.idxOf(0, 0), 'kohlrabi', 'seedling', 100);
    placeCrop(open, C.idxOf(0, 0), 'kohlrabi', 'seedling', 100);
    assert.equal(C.applyBedCover(netted, C.idxOf(0, 0), 'net').ok, true);
    netted.week = 20;
    open.week = 20;
    setCalmWeather(netted);
    setCalmWeather(open);
    const nettedReport = C.advanceWeek(netted);
    const openReport = C.advanceWeek(open);
    if (nettedReport.events.some((ev) => ev.code === 'pest_net')) {
      assert.equal(nettedReport.events.some((ev) => ev.code === 'pest_cabbage'), false);
      assert.ok(openReport.events.some((ev) => ev.code === 'pest_cabbage'));
      assert.equal(netted.grid[C.idxOf(0, 0)].health, 100);
      assert.equal(open.grid[C.idxOf(0, 0)].health, 100 - 12);
      found = true;
    }
  }
  assert.equal(found, true, 'kein Kohlschädlingsereignis gefunden');
});

test('Schneckeninvasion: Schaden, Absammeln, Schneckenkorn und Schutzplane', () => {
  let invaded = null;
  for (let seed = 1; seed <= 300 && !invaded; seed += 1) {
    const state = newGame({ seed: seed });
    placeCrop(state, C.idxOf(0, 0), 'radish', 'direct', 100);
    state.week = 20;
    setCalmWeather(state);
    const report = C.advanceWeek(state);
    if (report.events.some((ev) => ev.code === 'snail_invasion')) {
      assert.equal(state.snails, C.SNAIL_INVASION_WEEKS);
      invaded = state;
    }
  }
  assert.ok(invaded, 'kein Seed mit Schneckeninvasion gefunden');
  setCalmWeather(invaded);
  const before = invaded.grid[C.idxOf(0, 0)].health;
  const damageReport = C.advanceWeek(invaded);
  const damage = damageReport.events.find((ev) => ev.code === 'snails_damage');
  assert.ok(damage);
  assert.equal(damage.count, 1);
  assert.equal(damage.amount, 12);
  assert.ok(invaded.grid[C.idxOf(0, 0)].health <= before - 12);
  assert.equal(invaded.snails, 1);

  const collected = C.collectSnails(invaded);
  assert.equal(collected.ok, true);
  assert.equal(collected.remaining, 0);
  assert.equal(C.collectSnails(invaded).error, 'noSnails');
  assert.equal(C.spreadSlugPellets(invaded).error, 'noSnails');
  invaded.snails = 2;
  const budgetBefore = invaded.budget;
  const pellets = C.spreadSlugPellets(invaded);
  assert.equal(pellets.ok, true);
  assert.equal(pellets.cost, C.SLUG_PELLETS_COST);
  assert.equal(invaded.snails, 0);
  assert.equal(invaded.budget, Math.round((budgetBefore - C.SLUG_PELLETS_COST) * 100) / 100);

  const covered = newGame({ seed: 42 });
  placeCrop(covered, C.idxOf(0, 0), 'radish', 'direct', 100);
  assert.equal(C.applyBedCover(covered, C.idxOf(0, 0), 'tarp').ok, true);
  covered.snails = 1;
  covered.week = 20;
  setCalmWeather(covered);
  const coveredReport = C.advanceWeek(covered);
  assert.ok(coveredReport.events.some((ev) => ev.code === 'snails_contained'));
  assert.equal(coveredReport.events.some((ev) => ev.code === 'snails_damage'), false);
  assert.equal(covered.snails, 0);
});

test('Positive Ereignisse: Marienkäfer und sanfter Regen', () => {
  let lady = null;
  for (let seed = 1; seed <= 200 && !lady; seed += 1) {
    const state = newGame({ seed: seed });
    placeCrop(state, C.idxOf(0, 0), 'radish', 'direct', 50);
    state.week = 20;
    setCalmWeather(state);
    const report = C.advanceWeek(state);
    const ev = report.events.find((e) => e.code === 'ladybugs');
    if (ev) {
      assert.equal(ev.amount, 8);
      assert.ok(state.grid[C.idxOf(0, 0)].health >= 58);
      lady = state;
    }
  }
  assert.ok(lady, 'kein Marienkäfer-Ereignis gefunden');

  let rain = null;
  for (let seed = 1; seed <= 200 && !rain; seed += 1) {
    const state = newGame({ seed: seed, supply: 'rain' });
    assert.equal(C.buildStructure(state, C.idxOf(8, 4), 'rain_barrel').ok, true);
    state.water.stored = 10;
    state.week = 20;
    const report = C.advanceWeek(state);
    const ev = report.events.find((e) => e.code === 'mild_rain');
    if (ev) {
      assert.ok(ev.amount > 0 && ev.amount <= 25);
      assert.ok(state.water.stored >= 10 + ev.amount && state.water.stored <= 300);
      rain = state;
    }
  }
  assert.ok(rain, 'kein Regenereignis gefunden');
});

test('Spätfrost: ungekalkte Bäume verlieren die Blüten, Kalk schützt', () => {
  let frostSeed = null;
  for (let seed = 1; seed <= 500 && !frostSeed; seed += 1) {
    const probe = newGame({ seed: seed });
    C.buildStructure(probe, C.idxOf(10, 0), 'tree_apple');
    probe.week = 12;
    if (C.lateFrostEvents(probe).some((ev) => ev.code === 'late_frost')) {
      frostSeed = seed;
    }
  }
  assert.ok(frostSeed, 'kein Seed mit Spätfrost gefunden');
  const treeAt = C.idxOf(10, 0);
  const tree = C.STRUCTURES.tree_apple;

  const open = newGame({ seed: frostSeed });
  assert.equal(C.buildStructure(open, treeAt, 'tree_apple').ok, true);
  open.clock.hour = 22;
  assert.equal(C.whitewashTree(open, treeAt).error, 'restHours');
  open.clock.hour = 12;
  assert.equal(C.whitewashTree(open, C.idxOf(0, 0)).error, 'notTree');
  open.week = 12;
  setCalmWeather(open);
  const report = C.advanceWeek(open);
  assert.ok(report.events.some((ev) => ev.code === 'late_frost'));
  assert.equal(open.grid[treeAt].frostLost, true);
  assert.equal(C.buildStructure(open, C.idxOf(14, 0), 'tree_pear').ok, true);
  open.week = tree.harvest[0];
  open.grid[treeAt].harvested = false;
  assert.equal(C.isHarvestable(open, treeAt), false);
  assert.equal(C.harvest(open, treeAt).error, 'noFruitThisYear');
  assert.equal(C.whitewashTree(open, treeAt).error, 'noFruitThisYear');

  const white = newGame({ seed: frostSeed });
  assert.equal(C.buildStructure(white, treeAt, 'tree_apple').ok, true);
  white.clock.hour = 12;
  const before = white.budget;
  const wash = C.whitewashTree(white, treeAt);
  assert.equal(wash.ok, true);
  assert.equal(wash.cost, C.WHITEWASH_COST);
  assert.equal(white.grid[treeAt].whitewashed, true);
  assert.equal(white.budget, Math.round((before - C.WHITEWASH_COST) * 100) / 100);
  assert.equal(C.whitewashTree(white, treeAt).error, 'alreadyWhitewashed');
  white.week = 12;
  setCalmWeather(white);
  const whiteReport = C.advanceWeek(white);
  assert.ok(whiteReport.events.some((ev) => ev.code === 'frost_protected'));
  assert.equal(whiteReport.events.some((ev) => ev.code === 'late_frost'), false);
  assert.equal(white.grid[treeAt].frostLost, false);
  white.week = tree.harvest[0];
  assert.equal(C.isHarvestable(white, treeAt), true);
  const harvest = C.harvest(white, treeAt);
  assert.equal(harvest.ok, true);
  assert.equal(harvest.kind, 'treeHarvest');
});

test('Normalisieren ergänzt Abdeckung, Schnecken und Baumstatus für alte Stände', () => {
  const fresh = newGame();
  const raw = JSON.parse(JSON.stringify(fresh));
  delete raw.snails;
  for (const cell of raw.grid) {
    delete cell.bedCover;
    delete cell.whitewashed;
    delete cell.frostLost;
  }
  const plain = C.normalizeState(raw);
  assert.equal(plain.snails, 0);
  assert.equal(plain.grid.every((c) => !c.bedCover && c.whitewashed === false && c.frostLost === false), true);

  const state = newGame();
  const bed = C.idxOf(0, 0);
  const treeAt = C.idxOf(10, 0);
  assert.equal(C.buildBed(state, bed, false).ok, true);
  assert.equal(C.applyBedCover(state, bed, 'net').ok, true);
  assert.equal(C.buildStructure(state, treeAt, 'tree_apple').ok, true);
  state.grid[treeAt].whitewashed = true;
  state.snails = 2;
  const loaded = C.normalizeState(JSON.parse(JSON.stringify(state)));
  assert.equal(loaded.grid[bed].bedCover, 'net');
  assert.equal(loaded.grid[treeAt].whitewashed, true);
  assert.equal(loaded.snails, 2);

  const broken = JSON.parse(JSON.stringify(state));
  broken.grid[bed].bedCover = 'glass';
  broken.snails = 99;
  const fixed = C.normalizeState(broken);
  assert.equal(fixed.grid[bed].bedCover, null);
  assert.equal(fixed.snails, 3);
});

test('Spieldatum: beginnt am 1. Januar im ersten Arbeitsjahr und zählt je Woche 7 Tage', () => {
  const state = newGame();
  state.clock.day = 1;
  assert.deepEqual(C.gameDate(state), { day: 1, month: 1, year: 1 });
  state.clock.day = 7;
  assert.deepEqual(C.gameDate(state), { day: 7, month: 1, year: 1 });
  state.week = C.START_WEEK + 1;
  state.clock.day = 1;
  assert.deepEqual(C.gameDate(state), { day: 8, month: 1, year: 1 });
  state.week = 62;
  state.clock.day = 1;
  assert.deepEqual(C.gameDate(state), { day: 31, month: 12, year: 1 });
  state.clock.day = 2;
  assert.deepEqual(C.gameDate(state), { day: 1, month: 1, year: 2 });
  state.startWeek = 30;
  state.week = 30;
  state.clock.day = 1;
  state.year = 3;
  assert.deepEqual(C.gameDate(state), { day: 1, month: 1, year: 3 });
});

test('Laube: Stellplätze, Werkzeugregal, Saatgutregal, Werkbank und Couch', () => {
  const state = newGame();
  assert.equal(state.lodge.area, 16);
  assert.equal(C.lodgeFloorSlots(state), 10);
  assert.equal(C.lodgeUsedSlots(state), 6);
  assert.deepEqual(C.lodgeInterior(state), { toolRack: false, seedRack: false, workbench: false, sofa: false });

  const before = state.budget;
  const rack = C.buyLodgeItem(state, 'toolRack');
  assert.equal(rack.ok, true);
  assert.equal(rack.cost, 45);
  assert.equal(state.budget, Math.round((before - 45) * 100) / 100);
  assert.equal(C.buyLodgeItem(state, 'toolRack').error, 'itemOwned');
  assert.equal(C.lodgeUsedSlots(state), 3);
  assert.equal(C.toolStorage(state, 'spade'), 'rack');
  assert.equal(C.toolStorage(state, 'mower'), 'floor');

  assert.equal(C.buyLodgeItem(state, 'seedRack').ok, true);
  assert.equal(C.seedCapacity(state), C.MAX_SEEDS_PER_CROP + C.LODGE_SEED_BONUS);
  assert.equal(C.buyLodgeItem(state, 'workbench').ok, true);
  assert.equal(C.buyLodgeItem(state, 'sofa').ok, true);
  assert.equal(C.lodgeUsedSlots(state), 6);

  const small = newGame({ lodgeKind: 'small' });
  assert.equal(C.lodgeFloorSlots(small), 6);
  assert.equal(C.buyLodgeItem(small, 'seedRack').error, 'noLodgeSpace');
  assert.equal(C.buyLodgeItem(small, 'toolRack').ok, true);
  assert.equal(C.lodgeUsedSlots(small), 3);
  assert.equal(C.buyLodgeItem(small, 'seedRack').ok, true);
  assert.equal(C.lodgeUsedSlots(small), 4);

  small.tools.mower.owned = false;
  small.tools.mower.broken = false;
  assert.equal(C.buyTool(small, 'mower', 'used').ok, true);
  small.tools.mower.owned = false;
  small.grid[C.idxOf(0, 0)].kind = 'bed';
  small.lodge.interior.sofa = false;
  // Ohne Regal ist die kleine Laube mit sechs Werkzeugen voll.
  small.lodge.interior.toolRack = false;
  small.lodge.interior.seedRack = false;
  small.tools.mower.owned = false;
  assert.equal(C.lodgeUsedSlots(small), 5);
  const oneMore = C.buyTool(small, 'mower', 'used');
  assert.equal(oneMore.ok, true);
  assert.equal(C.lodgeUsedSlots(small), 6);
});

test('Laube: Saatgutregal erweitert die Saatgutlagerung und alte Stände werden ergänzt', () => {
  const state = newGame();
  const raw = JSON.parse(JSON.stringify(state));
  raw.seeds.radish = 30;
  const withoutRack = C.normalizeState(raw);
  assert.equal(withoutRack.seeds.radish, C.MAX_SEEDS_PER_CROP);
  raw.lodge.interior.seedRack = true;
  const withRack = C.normalizeState(raw);
  assert.equal(withRack.seeds.radish, C.MAX_SEEDS_PER_CROP + C.LODGE_SEED_BONUS);

  const full = newGame();
  delete full.lodge.interior;
  delete full.lodge.resting;
  delete full.lodge.restSeconds;
  const old = C.normalizeState(JSON.parse(JSON.stringify(full)));
  assert.deepEqual(old.lodge.interior, { toolRack: false, seedRack: false, workbench: false, sofa: false });
  assert.equal(old.lodge.resting, false);
  assert.equal(old.lodge.restSeconds, 0);
});

test('Laube: Werkbank lässt Werkzeuge langsamer verschleißen', () => {
  const open = newGame();
  const bench = newGame();
  assert.equal(C.buyLodgeItem(bench, 'workbench').ok, true);
  assert.equal(C.buildBed(open, C.idxOf(0, 0), false).ok, true);
  assert.equal(C.buildBed(bench, C.idxOf(0, 0), false).ok, true);
  assert.ok(bench.tools.spade.condition > open.tools.spade.condition);
  assert.equal(open.tools.spade.condition, 99.75);
  assert.equal(bench.tools.spade.condition, 99.81);
});

test('Laube: Couch erlaubt Ausruhen, heilt Pflanzen und blockiert Arbeit', () => {
  const state = newGame();
  assert.equal(C.toggleRest(state).error, 'noSofa');
  assert.equal(C.buyLodgeItem(state, 'sofa').ok, true);
  placeCrop(state, C.idxOf(0, 0), 'radish', 'direct', 50);
  const start = C.toggleRest(state);
  assert.equal(start.ok, true);
  assert.equal(start.kind, 'restStarted');
  assert.equal(state.lodge.resting, true);
  assert.equal(state.clock.running, true);
  assert.equal(state.clock.speed, C.SPEED_REALTIME);
  assert.equal(C.buildBed(state, C.idxOf(1, 0), false).error, 'resting');
  state.clock.speed = C.SPEED_DAY;
  const tick = C.tickClock(state);
  assert.equal(tick.ok, true);
  assert.equal(state.clock.day, 2);
  assert.equal(state.grid[C.idxOf(0, 0)].health, 74);
  state.clock.speed = C.SPEED_HOUR;
  assert.equal(C.tickClock(state).ok, true);
  assert.equal(state.grid[C.idxOf(0, 0)].health, 75);
  const stop = C.toggleRest(state);
  assert.equal(stop.kind, 'restStopped');
  assert.equal(state.lodge.resting, false);
  assert.equal(C.buildBed(state, C.idxOf(1, 0), false).ok, true);
});

test('Laube: Ausbau mit Schuppen bis 24 m², blockierte Seite und Maximum', () => {
  const state = newGame({ lodgeKind: 'small', lodgeX: 4, lodgeY: 2 });
  assert.equal(state.lodge.area, 8);
  assert.equal(state.lodge.w, 4);
  assert.equal(state.lodge.h, 2);
  const before = state.budget;
  const first = C.expandLodge(state);
  assert.equal(first.ok, true);
  assert.equal(first.kind, 'lodgeExpanded');
  assert.equal(first.area, 16);
  assert.equal(first.cost, C.LODGE_EXPAND_COST);
  assert.equal(state.budget, Math.round((before - C.LODGE_EXPAND_COST) * 100) / 100);
  assert.equal(state.lodge.kind, 'medium');
  assert.equal(state.lodge.area, 16);
  assert.equal(state.lodge.w, 4);
  assert.equal(state.lodge.h, 4);
  assert.equal(state.grid[C.idxOf(4, 4)].kind, 'lodge');
  assert.equal(state.grid[C.idxOf(7, 5)].kind, 'lodge');
  assert.equal(C.lodgeFloorSlots(state), 10);

  const second = C.expandLodge(state);
  assert.equal(second.ok, true);
  assert.equal(second.area, 24);
  assert.equal(state.lodge.kind, 'large');
  assert.equal(state.lodge.w, 6);
  assert.equal(state.lodge.h, 4);
  assert.equal(state.lodge.x, 4);
  assert.equal(state.grid[C.idxOf(8, 2)].kind, 'lodge');
  assert.equal(state.grid[C.idxOf(9, 5)].kind, 'lodge');
  assert.equal(C.expandLodge(state).error, 'lodgeMaxArea');

  const blocked = newGame({ lodgeKind: 'small', lodgeX: 4, lodgeY: 2 });
  blocked.grid[C.idxOf(5, 4)].kind = 'bed';
  blocked.grid[C.idxOf(5, 0)].kind = 'bed';
  assert.equal(C.expandLodge(blocked).error, 'lodgeExpandBlocked');
  assert.equal(blocked.lodge.area, 8);

  const turned = newGame({ lodgeKind: 'small', rotated: true, lodgeX: 4, lodgeY: 2 });
  assert.equal(turned.lodge.w, 2);
  assert.equal(turned.lodge.h, 4);
  assert.equal(C.expandLodge(turned).ok, true);
  assert.equal(turned.lodge.w, 4);
  assert.equal(turned.lodge.h, 4);
  assert.equal(turned.lodge.area, 16);
});

test('Erste Woche: neues freies Spiel startet die Führung mit fünf Zielen', () => {
  const state = newGame();
  const status = C.firstWeekStatus(state);
  assert.ok(status);
  assert.equal(status.total, 5);
  assert.deepEqual(status.goals.map((goal) => goal.key), ['bed', 'plant', 'water', 'day', 'week']);
  assert.equal(status.doneCount, 0);
  assert.equal(status.complete, false);
  const campaign = C.createCampaignGame('tutorial');
  assert.equal(C.firstWeekStatus(campaign), null);
  assert.equal(campaign.firstWeek.active, false);
});

test('Erste Woche: Ziele werden nacheinander erledigt und die Woche schließt die Führung ab', () => {
  const state = newGame();
  const idx = C.idxOf(0, 0);
  assert.equal(C.buildBed(state, idx, false).ok, true);
  assert.equal(C.firstWeekStatus(state).doneCount, 1);
  assert.equal(state.firstWeek.done.bed, true);
  assert.equal(C.plantCrop(state, idx, 'radish', 'direct').ok, true);
  assert.equal(C.firstWeekStatus(state).doneCount, 2);
  assert.equal(state.firstWeek.done.plant, true);
  assert.equal(C.waterBedByHand(state, idx).ok, true);
  assert.equal(C.firstWeekStatus(state).doneCount, 3);
  assert.equal(state.firstWeek.done.water, true);
  assert.equal(C.setClockSpeed(state, C.SPEED_DAY).ok, true);
  let tick = C.tickClock(state);
  assert.equal(tick.ok, true);
  assert.equal(state.clock.day, 2);
  assert.equal(C.firstWeekStatus(state).doneCount, 4);
  assert.equal(state.firstWeek.done.day, true);
  let report = tick;
  for (let i = 0; i < 10 && !report.weekResolved; i += 1) {
    report = C.tickClock(state);
  }
  assert.equal(report.weekResolved, true);
  assert.deepEqual(report.report.firstWeek, { completed: true });
  assert.equal(state.week, 11);
  assert.equal(state.firstWeek.active, false);
  assert.equal(state.firstWeek.completed, true);
  assert.equal(state.firstWeek.done.week, true);
  assert.equal(C.firstWeekStatus(state), null);
});

test('Erste Woche: Überspringen beendet die Führung ohne Abschluss', () => {
  const state = newGame();
  const res = C.skipFirstWeekGuide(state);
  assert.equal(res.ok, true);
  assert.equal(state.firstWeek.active, false);
  assert.equal(state.firstWeek.skipped, true);
  assert.equal(state.firstWeek.completed, false);
  assert.equal(C.firstWeekStatus(state), null);
  assert.equal(C.skipFirstWeekGuide(state).ok, false);
  C.setClockSpeed(state, C.SPEED_DAY);
  let report = null;
  for (let i = 0; i < 12; i += 1) {
    report = C.tickClock(state);
    if (report.weekResolved) {
      break;
    }
  }
  assert.equal(report.weekResolved, true);
  assert.equal(report.report.firstWeek, null);
  assert.equal(state.firstWeek.skipped, true);
  assert.equal(state.firstWeek.completed, false);
});

test('Erste Woche: ohne alle Ziele endet die Führung zum Wochenwechsel ohne Abschluss', () => {
  const state = newGame();
  C.setClockSpeed(state, C.SPEED_DAY);
  let report = null;
  for (let i = 0; i < 12; i += 1) {
    report = C.tickClock(state);
    if (report.weekResolved) {
      break;
    }
  }
  assert.equal(report.weekResolved, true);
  assert.deepEqual(report.report.firstWeek, { completed: false });
  assert.equal(state.week, 11);
  assert.equal(state.firstWeek.active, false);
  assert.equal(state.firstWeek.completed, false);
  assert.equal(state.firstWeek.done.day, true);
  assert.equal(state.firstWeek.done.week, true);
  assert.equal(C.firstWeekStatus(state), null);
});

test('Erste Woche: Speichern erhält den Fortschritt, alte Stände starten ohne Führung', () => {
  const state = newGame();
  const idx = C.idxOf(2, 2);
  assert.equal(C.buildBed(state, idx, false).ok, true);
  assert.equal(C.plantCrop(state, idx, 'radish', 'direct').ok, true);
  const saved = C.normalizeState(JSON.parse(JSON.stringify(state)));
  assert.equal(saved.firstWeek.active, true);
  assert.equal(saved.firstWeek.completed, false);
  assert.equal(saved.firstWeek.done.bed, true);
  assert.equal(saved.firstWeek.done.plant, true);
  assert.equal(C.firstWeekStatus(saved).doneCount, 2);

  const old = JSON.parse(JSON.stringify(state));
  delete old.firstWeek;
  const restored = C.normalizeState(old);
  assert.equal(restored.firstWeek.active, false);
  assert.equal(C.firstWeekStatus(restored), null);

  const raw = JSON.parse(JSON.stringify(state));
  raw.firstWeek = { active: false, skipped: true, completed: false, startWeek: 999, done: { bed: true, plant: 0 } };
  const normalized = C.normalizeState(raw);
  assert.equal(normalized.firstWeek.active, false);
  assert.equal(normalized.firstWeek.skipped, true);
  assert.equal(normalized.firstWeek.startWeek, C.END_WEEK);
  assert.equal(normalized.firstWeek.done.bed, true);
  assert.equal(normalized.firstWeek.done.plant, false);
  assert.equal(normalized.firstWeek.done.water, false);
});

test('Rückgängig: Snapshot stellt den Stand vor der letzten Aktion wieder her', () => {
  const state = C.createGame({ seed: 42, supply: 'tap', lodgeKind: 'medium', lodgeX: 4, lodgeY: 2, rotated: false });
  assert.equal(C.buyTool(state, 'spade', 'new').ok, true);
  const entry = C.createUndoEntry(state, 10000);
  assert.ok(entry);
  assert.equal(typeof entry.snapshot, 'string');
  const budgetBefore = state.budget;
  const idx = C.idxOf(0, 0);
  assert.equal(C.buyTool(state, 'rake', 'new').ok, true);
  assert.equal(C.buildBed(state, idx, false).ok, true);
  assert.equal(state.grid[idx].kind, 'bed');
  assert.equal(state.grid[idx].raised, false);
  assert.equal(state.tools.rake.owned, true);
  assert.equal(state.firstWeek.done.bed, true);
  assert.notEqual(state.budget, budgetBefore);

  const restored = C.restoreUndo(entry, 10000);
  assert.ok(restored);
  assert.equal(restored.grid[idx].kind, 'grass');
  assert.equal(restored.budget, budgetBefore);
  assert.equal(restored.tools.spade.owned, true);
  assert.equal(restored.tools.rake.owned, false);
  assert.equal(restored.firstWeek.done.bed, false);
  assert.equal(C.firstWeekStatus(restored).doneCount, 0);
  assert.equal(C.buildBed(restored, idx, false).ok, true);
});

test('Rückgängig: nur bis zum Ablauf der kurzen Frist verfügbar', () => {
  const state = newGame();
  const entry = C.createUndoEntry(state, 10000);
  assert.equal(C.UNDO_WINDOW_MS, 15000);
  assert.equal(C.undoRemainingSeconds(entry, 10000), 15);
  assert.equal(C.undoRemainingSeconds(entry, 24999), 1);
  assert.equal(C.undoRemainingSeconds(entry, 25000), 0);
  assert.ok(C.restoreUndo(entry, 24999));
  assert.equal(C.restoreUndo(entry, 25000), null);
  assert.equal(C.undoRemainingSeconds(null, 10000), 0);
  assert.equal(C.createUndoEntry(null, 10000), null);
  assert.equal(C.createUndoEntry(state, NaN), null);
});

test('Rückgängig: kaputter oder ungültiger Snapshot wird abgelehnt', () => {
  assert.equal(C.restoreUndo({ snapshot: '{kaputt', expiresAt: 2000 }, 1000), null);
  assert.equal(C.restoreUndo({ snapshot: JSON.stringify({ version: 1, seed: 1 }), expiresAt: 2000 }, 1000), null);
  assert.equal(C.restoreUndo(null, 1000), null);
});

test('Jahresrückblick: Ausgaben werden erfasst und am Jahresende in der Chronik gespeichert', () => {
  const state = C.createGame({ seed: 42, supply: 'tap', lodgeKind: 'medium', lodgeX: 4, lodgeY: 2, rotated: false });
  assert.equal(state.stats.spentWater, C.TAP_FEE);
  assert.equal(state.stats.spentGarden, 0);
  assert.equal(state.stats.spentTotal, C.TAP_FEE);
  assert.equal(C.buyTool(state, 'spade', 'new').ok, true);
  assert.equal(state.stats.spentGarden, C.TOOLS.spade.newCost);
  assert.equal(state.stats.spentTotal, Math.round((C.TAP_FEE + C.TOOLS.spade.newCost) * 100) / 100);
  state.stats.harvests = 3;
  state.stats.harvestUnits = 12.5;
  state.stats.harvestValue = 40;
  state.stats.compostApplied = 2;
  state.stats.mowings = 1;
  state.stats.leavesComposted = 3;
  state.stats.woodBeds = 1;
  state.stats.chipBeds = 1;
  state.stats.mulchedBeds = 1;
  state.stats.seedsSaved = 4;
  state.stats.seedsUsed = 2;
  state.stats.seedsBought = 1;
  state.week = C.END_WEEK;
  const result = C.advanceWeek(state);
  assert.equal(result.ok, true);
  assert.equal(result.finished, true);
  assert.equal(state.finished, true);
  assert.equal(result.result.year, 1);
  assert.equal(result.result.stats.spentTotal, state.stats.spentTotal);
  assert.equal(state.chronicle.length, 1);
  const entry = state.chronicle[0];
  assert.equal(entry.year, 1);
  assert.equal(entry.startWeek, C.START_WEEK);
  assert.equal(entry.endWeek, C.END_WEEK);
  assert.equal(entry.score, result.result.total);
  assert.equal(entry.rank, result.result.rank);
  assert.equal(entry.harvests, 3);
  assert.equal(entry.harvestUnits, 12.5);
  assert.equal(entry.harvestValue, 40);
  assert.equal(entry.expensesWater, C.TAP_FEE);
  assert.equal(entry.expensesGarden, C.TOOLS.spade.newCost);
  assert.equal(entry.expensesTotal, state.stats.spentTotal);
  assert.equal(entry.budgetEnd, state.budget);
  assert.equal(entry.medals.length, 3);
  assert.equal(entry.cycle.compostApplied, 2);
  assert.equal(entry.cycle.mowings, 1);
  assert.equal(entry.cycle.leavesComposted, 3);
  assert.equal(entry.cycle.woodBeds, 1);
  assert.equal(entry.cycle.chipBeds, 1);
  assert.equal(entry.cycle.mulchedBeds, 1);
  assert.equal(entry.cycle.seedsSaved, 4);
  assert.equal(entry.cycle.seedsUsed, 2);
  assert.equal(entry.cycle.seedsBought, 1);
  assert.equal(entry.cycle.seedStock, C.totalSeeds(state));
  assert.equal(entry.cycle.waterUsed, state.water.used);
});

test('Gartenchronik: mehrere Jahre bleiben erhalten, alte Stände werden ergänzt', () => {
  const state = C.createGame({ seed: 42, supply: 'tap', lodgeKind: 'medium', lodgeX: 4, lodgeY: 2, rotated: false });
  state.week = C.END_WEEK;
  C.advanceWeek(state);
  assert.equal(state.chronicle.length, 1);
  const second = C.buildChronicleEntry(state, state.result);
  second.year = 2;
  second.score = 80;
  second.harvestUnits = 25;
  const raw = JSON.parse(JSON.stringify(state));
  raw.chronicle = [second, { year: 0 }, { year: 3, score: 55, harvestUnits: 7, expensesTotal: 12, expensesWater: 3, expensesGarden: 9, medals: [{ id: 'eco', value: 20, target: 20, earned: true }], cycle: { compostApplied: 4 } }, second];
  const loaded = C.normalizeState(raw);
  assert.ok(loaded);
  assert.equal(loaded.chronicle.length, 2);
  assert.deepEqual(loaded.chronicle.map(function (item) { return item.year; }), [2, 3]);
  assert.equal(loaded.chronicle[0].score, 80);
  assert.equal(loaded.chronicle[1].harvestUnits, 7);
  assert.equal(loaded.chronicle[1].expensesTotal, 12);
  assert.equal(loaded.chronicle[1].medals.length, 1);
  assert.equal(loaded.chronicle[1].medals[0].earned, true);
  assert.equal(loaded.chronicle[1].cycle.compostApplied, 4);
  assert.equal(loaded.chronicle[1].expensesGarden, 9);

  const old = JSON.parse(JSON.stringify(state));
  delete old.chronicle;
  const migrated = C.normalizeState(old);
  assert.ok(migrated);
  assert.equal(migrated.chronicle.length, 1);
  assert.equal(migrated.chronicle[0].year, migrated.result.year);
  assert.equal(migrated.chronicle[0].score, migrated.result.total);
  assert.equal(migrated.chronicle[0].harvests, migrated.result.stats.harvests);
  assert.equal(migrated.chronicle[0].expensesTotal, migrated.result.stats.spentTotal);

  const active = C.createGame({ seed: 42, supply: 'tap', lodgeKind: 'medium', lodgeX: 4, lodgeY: 2, rotated: false });
  const activeLoaded = C.normalizeState(JSON.parse(JSON.stringify(active)));
  assert.equal(activeLoaded.chronicle.length, 0);
  assert.equal(activeLoaded.finished, false);
});

test('Pflanzkalender: aktuelle Fenster, kommende Starts und Obstbäume', () => {
  const week12 = C.plantingCalendar({ week: 12 });
  assert.equal(week12.week, 12);
  assert.equal(week12.horizon, 4);
  assert.deepEqual(week12.now.map(function (item) { return item.id; }), ['radish', 'lettuce', 'spinach', 'carrot', 'potato', 'pea', 'onion', 'tree_apple', 'tree_pear']);
  const radish = week12.now.find(function (item) { return item.id === 'radish'; });
  const lettuce = week12.now.find(function (item) { return item.id === 'lettuce'; });
  const onion = week12.now.find(function (item) { return item.id === 'onion'; });
  const apple = week12.now.find(function (item) { return item.id === 'tree_apple'; });
  assert.deepEqual(radish.actions, ['direct']);
  assert.deepEqual(lettuce.actions, ['direct', 'seedling']);
  assert.deepEqual(onion.actions, ['seedling']);
  assert.deepEqual(apple.actions, ['tree']);
  assert.equal(apple.harvestFrom, 38);
  assert.equal(apple.harvestIn, 26);
  assert.equal(apple.icon, C.STRUCTURES.tree_apple.icon);
  assert.deepEqual(radish.actions, ['direct']);
  assert.equal(radish.harvestIn, 4);
  assert.equal(lettuce.harvestIn, 6);
  assert.equal(onion.harvestIn, 16);
  assert.deepEqual(week12.soon.map(function (item) { return item.id; }), ['kohlrabi', 'herbs', 'marigold', 'tomato']);
  assert.equal(week12.soon[0].startWeek, 13);
  assert.equal(week12.soon[0].weeksUntil, 1);
  assert.equal(week12.soon[0].harvestIn, 10);
  assert.deepEqual(week12.soon[0].actions, ['seedling']);
  const soonTomato = week12.soon.find(function (item) { return item.id === 'tomato'; });
  assert.equal(soonTomato.harvestIn, 16);
  const week32 = C.plantingCalendar({ week: 32 });
  const soonSpinach = week32.soon.find(function (item) { return item.id === 'spinach'; });
  assert.ok(soonSpinach);
  assert.equal(soonSpinach.startWeek, 34);
  assert.equal(soonSpinach.weeksUntil, 2);
  assert.equal(soonSpinach.harvestIn, 9);
  const week37 = C.plantingCalendar({ week: 37 });
  assert.equal(week37.now.find(function (item) { return item.id === 'tree_apple'; }).harvestIn, 1);
  const week40 = C.plantingCalendar({ week: 40 });
  assert.equal(week40.now.find(function (item) { return item.id === 'tree_apple'; }).harvestIn, 0);
  assert.equal(week40.now.find(function (item) { return item.id === 'tree_pear'; }).harvestIn, 0);
  const week52 = C.plantingCalendar({ week: 52 });
  assert.deepEqual(week52.now.map(function (item) { return item.id; }), ['tree_apple', 'tree_pear']);
  assert.equal(week52.now[0].harvestIn, 38);
  assert.equal(week52.now[1].harvestIn, 37);
  assert.equal(week52.soon.length, 0);
});
