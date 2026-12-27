/*!
 * Parzellen-Profi – Spiellogik (ohne DOM, ohne Zeichnen)
 * Copyright (c) 2026 Parzellen-Profi Contributors
 * SPDX-License-Identifier: GPL-3.0-only
 */
(function (root) {
  'use strict';

  var COLS = 24;
  var ROWS = 16;
  var CELL_COUNT = COLS * ROWS;
  var CELL_AREA = 1;
  var PARCEL_AREA = CELL_COUNT * CELL_AREA;
  var LEGACY_COLS = 12;
  var LEGACY_ROWS = 8;
  var LEGACY_CELL_COUNT = LEGACY_COLS * LEGACY_ROWS;
  var STRUCTURE_SIZE = 2;
  var BED_FLAT_COST = 3;
  var BED_RAISED_COST = 17.5;
  var BED_CLEAR_COST = 2;
  var TILE_DIVISOR = 4;
  var START_WEEK = 10;
  var END_WEEK = 52;
  var DAYS_PER_WEEK = 7;
  var DAY_HOURS = 24;
  var DAY_MINUTES = DAY_HOURS * 60;
  // Speed = game minutes per real second (1 s = 1 min up to 1 s = 1 h).
  var CLOCK_SPEEDS = [1, 5, 15, 60];
  var DEFAULT_SPEED = 15;
  var START_BUDGET = 700;
  var TAP_FEE = 45;
  var TAP_PRICE = 0.006;
  var MAX_LODGE_AREA = 24;
  var MAX_COMPOST = 10;
  // One third of the plot must grow garden produce (BGH, 17 June 2004,
  // III ZR 281/03 on section 1 BKleingG). The law itself names no percentage.
  var MIN_PRODUCTIVE_CELLS = Math.ceil(CELL_COUNT / 3);
  var MIN_PRODUCTIVE_PERCENT = 33.3;
  var HARVEST_TARGET = 280;
  var DAY_START_HOUR = 8;
  var NOISY_WINDOWS = [[8, 13], [15, 20]];
  var GREENHOUSE_GROW = 1.08;
  var GREENHOUSE_WINDOW = 2;
  var HEDGE_PENALTY = 4;
  var QUIET_PENALTY = 3;
  var UNDERUSE_PENALTY = 8;
  // Garden cycle: ground cover, insects, birds, leaves, wood and wood chips.
  var MEADOW_COST = 1.5;
  var LAWN_COST = 2;
  var MOW_COST = 0.5;
  var MEADOW_BLOOM_WEEKS = 2;
  var LAWN_MOW_WEEKS = 2;
  var LAWN_FLOWER_WEEKS = 5;
  var PRUNE_WOOD = 6;
  var CHIPS_PER_WOOD = 2;
  var LEAVES_PER_TREE_WEEK = 2;
  var LEAVES_PER_COMPOST = 4;
  var MAX_MATERIAL = 100;
  var WOOD_PER_BED = 1;
  var CHIPS_PER_RAISED_BED = 2;
  var BED_WOOD_FACTOR = 0.75;
  var RAISED_WOOD_FACTOR = 0.6;
  var RAISED_CHIPS_FACTOR = 0.7;
  var LEAF_MULCH_WATER = 0.8;
  var LEAF_MULCH_YIELD = 1.05;
  var MEADOW_INSECTS = 1;
  var LAWN_INSECTS = 0.5;
  var FLOWERBED_INSECTS = 2;
  var POND_INSECTS = 1.5;
  var TREE_BIRDS = 1.5;
  var SNAIL_BIRDS = 8;
  var BIRDS_PER_DESIGN = 6;
  var MAX_BIRD_DESIGN = 4;
  // Season medals: most yield, most ecological garden, self-sufficiency.
  var YIELD_MEDAL_TARGET = 40;
  var ECO_MEDAL_TARGET = 20;
  var AUTARKY_TARGET = 10;
  var MEDAL_IDS = ['yield', 'eco', 'autarky'];
  // Seeds: each harvest gives seed for the next planting; own seed lowers the price.
  var SEEDS_PER_HARVEST = 2;
  var MAX_SEEDS_PER_CROP = 20;

  var LODGES = {
    small: { area: 8, baseW: 2, baseH: 1 },
    medium: { area: 16, baseW: 2, baseH: 2 },
    large: { area: 24, baseW: 3, baseH: 2 }
  };

  var SUPPLIES = ['tap', 'rain'];

  var SEASONS = ['spring', 'summer', 'autumn', 'winter'];

  // Sunrise and sunset as whole hours; the season depends on the game week.
  var SUN_TIMES = {
    spring: { rise: 6, set: 20 },
    summer: { rise: 5, set: 21 },
    autumn: { rise: 7, set: 19 },
    winter: { rise: 8, set: 17 }
  };
  var SUN_PHASES = ['night', 'sunrise', 'morning', 'midday', 'afternoon', 'sunset'];
  var STATIC_SHADE_OFFSETS = [[0, -2, 2], [0, -4, 1], [2, -2, 1], [2, 0, 1], [4, 0, 1]];

  var WEATHER = {
    sunny: { growth: 1.05, waterMul: 1.0, storm: 0, minRain: 0, maxRain: 0, baseTemp: 22 },
    cloudy: { growth: 0.9, waterMul: 0.75, storm: 0, minRain: 0, maxRain: 0, baseTemp: 17 },
    rain: { growth: 1.0, waterMul: 0.35, storm: 0, minRain: 8, maxRain: 24, baseTemp: 15 },
    heat: { growth: 1.12, waterMul: 1.65, storm: 0, minRain: 0, maxRain: 0, baseTemp: 31 },
    storm: { growth: 0.85, waterMul: 0.4, storm: 0.12, minRain: 15, maxRain: 35, baseTemp: 16 },
    dry: { growth: 0.95, waterMul: 1.3, storm: 0, minRain: 0, maxRain: 0, baseTemp: 24 }
  };

  var WEATHER_WEIGHTS = {
    spring: { sunny: 0.28, cloudy: 0.22, rain: 0.3, heat: 0.03, storm: 0.05, dry: 0.12 },
    summer: { sunny: 0.36, cloudy: 0.1, rain: 0.16, heat: 0.16, storm: 0.07, dry: 0.15 },
    autumn: { sunny: 0.2, cloudy: 0.28, rain: 0.3, heat: 0, storm: 0.08, dry: 0.14 },
    winter: { sunny: 0.15, cloudy: 0.45, rain: 0.25, heat: 0, storm: 0.08, dry: 0.07 }
  };

  var CROP_FAMILIES = ['root', 'leafy', 'brassica', 'fruiting', 'legume', 'herb', 'flower'];

  var CROPS = {
    radish: { family: 'root', growWeeks: 4, windows: [[10, 36]], baseYield: 10, points: 2, water: 10, light: 'partial', direct: true, seedling: false, heavyFeeder: false, icon: '🔴' },
    lettuce: { family: 'leafy', growWeeks: 6, windows: [[12, 34]], baseYield: 8, points: 2, water: 14, light: 'partial', direct: true, seedling: true, heavyFeeder: false, icon: '🥬' },
    spinach: { family: 'leafy', growWeeks: 7, windows: [[10, 18], [34, 40]], baseYield: 8, points: 2, water: 13, light: 'partial', direct: true, seedling: false, heavyFeeder: false, icon: '🍃' },
    carrot: { family: 'root', growWeeks: 14, windows: [[12, 28]], baseYield: 12, points: 2, water: 12, light: 'sun', direct: true, seedling: false, heavyFeeder: false, icon: '🥕' },
    potato: { family: 'root', growWeeks: 16, windows: [[12, 20]], baseYield: 16, points: 1, water: 16, light: 'sun', direct: true, seedling: false, heavyFeeder: true, icon: '🥔' },
    tomato: { family: 'fruiting', growWeeks: 12, windows: [[16, 23]], baseYield: 12, points: 3, water: 22, light: 'sun', direct: false, seedling: true, heavyFeeder: true, icon: '🍅' },
    cucumber: { family: 'fruiting', growWeeks: 10, windows: [[18, 24]], baseYield: 10, points: 3, water: 22, light: 'sun', direct: false, seedling: true, heavyFeeder: true, icon: '🥒' },
    zucchini: { family: 'fruiting', growWeeks: 9, windows: [[18, 25]], baseYield: 12, points: 2, water: 22, light: 'sun', direct: true, seedling: true, heavyFeeder: true, icon: '🥒' },
    bush_bean: { family: 'legume', growWeeks: 10, windows: [[19, 27]], baseYield: 10, points: 2, water: 16, light: 'sun', direct: true, seedling: false, heavyFeeder: false, icon: '🫛' },
    pea: { family: 'legume', growWeeks: 12, windows: [[11, 16]], baseYield: 9, points: 2, water: 13, light: 'partial', direct: true, seedling: false, heavyFeeder: false, icon: '🟢' },
    onion: { family: 'root', growWeeks: 16, windows: [[12, 16]], baseYield: 10, points: 2, water: 10, light: 'sun', direct: false, seedling: true, heavyFeeder: false, icon: '🧅' },
    kohlrabi: { family: 'brassica', growWeeks: 9, windows: [[13, 26]], baseYield: 8, points: 2, water: 15, light: 'sun', direct: false, seedling: true, heavyFeeder: true, icon: '🥦' },
    pumpkin: { family: 'fruiting', growWeeks: 16, windows: [[19, 24]], baseYield: 16, points: 3, water: 26, light: 'sun', direct: false, seedling: true, heavyFeeder: true, icon: '🎃' },
    herbs: { family: 'herb', growWeeks: 6, windows: [[15, 28]], baseYield: 6, points: 3, water: 8, light: 'partial', direct: true, seedling: true, heavyFeeder: false, icon: '🌿' },
    marigold: { family: 'flower', growWeeks: 8, windows: [[15, 28]], baseYield: 5, points: 2, water: 10, light: 'partial', direct: true, seedling: true, heavyFeeder: false, icon: '🌼' }
  };

  var GREEN_MANURE_WEEKS = 8;

  var METHODS = {
    direct: { cost: 0.75, seedCost: 0.4, yieldMul: 1.0, growMul: 1.0, waterMul: 1.0 },
    seedling: { cost: 2.25, seedCost: 1.5, yieldMul: 1.15, growMul: 1.08, waterMul: 1.0 },
    rows: { cost: 1, seedCost: 0.5, yieldMul: 1.08, growMul: 1.04, waterMul: 1.0 },
    mixed: { cost: 1.25, seedCost: 0.65, yieldMul: 1.15, growMul: 1.0, waterMul: 0.9 },
    mulch: { cost: 2, seedCost: 0.4, yieldMul: 1.05, growMul: 1.0, waterMul: 0.65 },
    squarefoot: { cost: 2.5, seedCost: 0.8, yieldMul: 1.25, growMul: 1.05, waterMul: 1.2 },
    green_manure: { cost: 1, seedCost: 0, yieldMul: 0, growMul: 1.0, waterMul: 1.0 }
  };

  var STRUCTURES = {
    tree_apple: { cost: 45, removeCost: 20, beauty: 4, icon: '🍎', tree: true, harvest: [38, 44], yield: 14, points: 2 },
    tree_pear: { cost: 45, removeCost: 20, beauty: 4, icon: '🍐', tree: true, harvest: [37, 43], yield: 14, points: 2 },
    tree_shade: { cost: 40, removeCost: 20, beauty: 4, icon: '🌳', tree: true },
    hedge_low: { cost: 25, removeCost: 10, beauty: 2, icon: '🌿' },
    hedge_tall: { cost: 38, removeCost: 10, beauty: 0, icon: '🌲', buildable: false },
    bench: { cost: 30, removeCost: 10, beauty: 2, icon: '🪑' },
    flowerbed: { cost: 18, removeCost: 8, beauty: 3, icon: '🌻' },
    compost: { cost: 40, removeCost: 12, beauty: 2, icon: '♻️' },
    pond: { cost: 70, removeCost: 25, beauty: 5, icon: '🪷' },
    rain_barrel: { cost: 35, removeCost: 10, beauty: 1, icon: '🛢️', capacity: 300, rainOnly: true },
    water_tank: { cost: 90, removeCost: 20, beauty: 2, icon: '💧', capacity: 1000, rainOnly: true },
    greenhouse: { cost: 60, removeCost: 20, beauty: 3, icon: '🪟' }
  };

  var RIVAL_IDS = ['r1', 'r2', 'r3'];
  var RIVAL_BASE = [43, 55, 67];
  var PRIZES = [120, 60, 30, 0];

  function round2(value) {
    return Math.round(value * 100) / 100;
  }

  function clamp(value, low, high) {
    return Math.max(low, Math.min(high, value));
  }

  function isInt(value) {
    return typeof value === 'number' && isFinite(value) && Math.floor(value) === value;
  }

  function isFiniteNumber(value) {
    return typeof value === 'number' && isFinite(value);
  }

  function hash32(a, b, c) {
    var h = (a >>> 0) ^ Math.imul((b >>> 0) + 0x9e3779b9, 0x85ebca6b) ^ Math.imul((c >>> 0) + 0x7f4a7c15, 0xc2b2ae35);
    h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
    h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
    return (h ^ (h >>> 16)) >>> 0;
  }

  function rand(seed, a, b) {
    return hash32(seed, a, b) / 4294967296;
  }

  function idxOf(col, row) {
    return row * COLS + col;
  }

  function colOf(idx) {
    return idx % COLS;
  }

  function rowOf(idx) {
    return Math.floor(idx / COLS);
  }

  function cellName(idx) {
    return String.fromCharCode(65 + colOf(idx)) + String(rowOf(idx) + 1);
  }

  function inBounds(col, row) {
    return col >= 0 && col < COLS && row >= 0 && row < ROWS;
  }

  function neighborsOf(idx) {
    var c = colOf(idx);
    var r = rowOf(idx);
    var result = [];
    for (var dr = -1; dr <= 1; dr += 1) {
      for (var dc = -1; dc <= 1; dc += 1) {
        if (dc === 0 && dr === 0) {
          continue;
        }
        if (inBounds(c + dc, r + dr)) {
          result.push(idxOf(c + dc, r + dr));
        }
      }
    }
    return result;
  }

  function seasonForWeek(week) {
    if (week >= 10 && week <= 21) {
      return 'spring';
    }
    if (week >= 22 && week <= 35) {
      return 'summer';
    }
    if (week >= 36 && week <= 47) {
      return 'autumn';
    }
    return 'winter';
  }

  function weatherFor(seed, week) {
    var season = seasonForWeek(week);
    var weights = WEATHER_WEIGHTS[season];
    var roll = rand(seed, week, 11);
    var cumulative = 0;
    var type = 'cloudy';
    var names = Object.keys(WEATHER);
    for (var n = 0; n < names.length; n += 1) {
      var name = names[n];
      var weight = weights[name] || 0;
      cumulative += weight;
      if (roll < cumulative) {
        type = name;
        break;
      }
    }
    var def = WEATHER[type];
    var rain = 0;
    if (def.maxRain > 0) {
      rain = Math.round(def.minRain + rand(seed, week, 12) * (def.maxRain - def.minRain));
    }
    var temp = Math.round(def.baseTemp + (rand(seed, week, 13) - 0.5) * 5);
    return { type: type, rain: rain, temp: temp };
  }

  function lodgeDims(kind, rotated) {
    var def = LODGES[kind];
    if (!def) {
      return null;
    }
    // Each old field is split into 2 × 2 fine tiles, so the lodge keeps its area.
    return rotated
      ? { w: def.baseH * STRUCTURE_SIZE, h: def.baseW * STRUCTURE_SIZE }
      : { w: def.baseW * STRUCTURE_SIZE, h: def.baseH * STRUCTURE_SIZE };
  }

  function canPlaceLodge(kind, x, y, rotated) {
    var dims = lodgeDims(kind, rotated);
    if (!dims || !isInt(x) || !isInt(y)) {
      return false;
    }
    return x >= 0 && y >= 0 && x + dims.w <= COLS && y + dims.h <= ROWS;
  }

  function emptyCell() {
    return {
      kind: 'grass',
      crop: null,
      method: null,
      raised: false,
      growth: 0,
      health: 100,
      stress: 0,
      lastFamily: null,
      fertility: 3,
      structure: null,
      structureAnchor: null,
      harvested: false,
      cover: null,
      coverAge: 0,
      leafMulch: false,
      bedMaterial: null,
      pruned: false,
      withered: false
    };
  }

  function createGame(options) {
    var opts = options || {};
    var kind = LODGES[opts.lodgeKind] ? opts.lodgeKind : 'medium';
    var supply = opts.supply === 'rain' ? 'rain' : 'tap';
    var rotated = Boolean(opts.rotated);
    var x = isInt(opts.lodgeX) ? opts.lodgeX : 4;
    var y = isInt(opts.lodgeY) ? opts.lodgeY : 2;
    if (!canPlaceLodge(kind, x, y, rotated)) {
      x = 4;
      y = 2;
      rotated = false;
    }
    var seed = isInt(opts.seed) ? opts.seed : (Date.now() % 2147483647);
    var grid = [];
    for (var i = 0; i < CELL_COUNT; i += 1) {
      grid.push(emptyCell());
    }
    var dims = lodgeDims(kind, rotated);
    for (var r = y; r < y + dims.h; r += 1) {
      for (var c = x; c < x + dims.w; c += 1) {
        grid[idxOf(c, r)].kind = 'lodge';
      }
    }
    var state = {
      version: 1,
      seed: seed,
      week: START_WEEK,
      year: 1,
      budget: START_BUDGET,
      supply: supply,
      lodge: { kind: kind, x: x, y: y, w: dims.w, h: dims.h, rotated: rotated, area: LODGES[kind].area },
      grid: grid,
      weather: weatherFor(seed, START_WEEK),
      water: { stored: 0, capacity: 0, used: 0, cost: 0 },
      compost: 0,
      materials: { leaves: 0, wood: 0, chips: 0 },
      seeds: {},
      garden: { insects: 0, birds: 0 },
      weekRain: 0,
      stats: { harvestValue: 0, harvestUnits: 0, harvests: 0, waterShortageWeeks: 0, quietViolations: 0, praise: 0, healthSum: 0, healthSamples: 0, plantedWeeks: 0, bedWeeks: 0, mowings: 0, compostApplied: 0, woodBeds: 0, chipBeds: 0, mulchedBeds: 0, leavesComposted: 0, seedsSaved: 0, seedsUsed: 0, seedsBought: 0 },
      respectQuietHours: true,
      clock: { day: 1, hour: DAY_START_HOUR, minute: 0, running: true, speed: DEFAULT_SPEED },
      history: [],
      finished: false,
      result: null
    };
    if (supply === 'tap') {
      state.budget = round2(state.budget - TAP_FEE);
    }
    state.weekRain = collectRain(state);
    var firstMeasure = measureGarden(state);
    state.garden = { insects: firstMeasure.insects, birds: firstMeasure.birds };
    return state;
  }

  function isAnchor(idx, cell) {
    return Boolean(cell) && cell.kind === 'structure' && (cell.structureAnchor === null || cell.structureAnchor === undefined || cell.structureAnchor === idx);
  }

  function structureAnchorOf(state, idx) {
    var cell = state.grid[idx];
    if (!cell || cell.kind !== 'structure') {
      return idx;
    }
    if (isInt(cell.structureAnchor) && cell.structureAnchor >= 0 && cell.structureAnchor < state.grid.length) {
      return cell.structureAnchor;
    }
    return idx;
  }

  function structureCellsAt(col, row) {
    if (col < 0 || row < 0 || col + STRUCTURE_SIZE > COLS || row + STRUCTURE_SIZE > ROWS) {
      return null;
    }
    var result = [];
    for (var dr = 0; dr < STRUCTURE_SIZE; dr += 1) {
      for (var dc = 0; dc < STRUCTURE_SIZE; dc += 1) {
        result.push(idxOf(col + dc, row + dr));
      }
    }
    return result;
  }

  function canPlaceStructure(state, idx) {
    var cells = structureCellsAt(colOf(idx), rowOf(idx));
    if (!cells) {
      return false;
    }
    for (var i = 0; i < cells.length; i += 1) {
      if (state.grid[cells[i]].kind !== 'grass') {
        return false;
      }
    }
    return true;
  }

  // The lodge has one rain downpipe at its south-east roof corner. A rain
  // barrel (2 × 2 tiles) fits only on grass directly next to that downpipe.
  function downpipeCell(state) {
    if (!state || !state.lodge) {
      return -1;
    }
    var col = state.lodge.x + state.lodge.w - 1;
    var row = state.lodge.y + state.lodge.h - 1;
    if (!inBounds(col, row)) {
      return -1;
    }
    return idxOf(col, row);
  }

  function touchesDownpipe(state, cells) {
    var pipe = downpipeCell(state);
    if (pipe < 0) {
      return false;
    }
    var pc = colOf(pipe);
    var pr = rowOf(pipe);
    for (var i = 0; i < cells.length; i += 1) {
      if (Math.abs(colOf(cells[i]) - pc) + Math.abs(rowOf(cells[i]) - pr) === 1) {
        return true;
      }
    }
    return false;
  }

  function rainBarrelSpot(state, idx) {
    if (!state || state.supply !== 'rain' || !STRUCTURES.rain_barrel) {
      return false;
    }
    var cells = structureCellsAt(colOf(idx), rowOf(idx));
    if (!cells || !touchesDownpipe(state, cells)) {
      return false;
    }
    for (var i = 0; i < cells.length; i += 1) {
      if (state.grid[cells[i]].kind !== 'grass' || state.grid[cells[i]].cover) {
        return false;
      }
    }
    return true;
  }

  function totalCapacity(state) {
    var total = 0;
    for (var i = 0; i < state.grid.length; i += 1) {
      var cell = state.grid[i];
      if (isAnchor(i, cell) && STRUCTURES[cell.structure] && STRUCTURES[cell.structure].capacity) {
        total += STRUCTURES[cell.structure].capacity;
      }
    }
    return total;
  }

  function lodgeRoofArea(state) {
    if (!state.lodge) {
      return 0;
    }
    return state.lodge.w * state.lodge.h * CELL_AREA;
  }

  function collectRain(state) {
    state.water.capacity = totalCapacity(state);
    if (state.supply !== 'rain' || state.weather.rain <= 0) {
      state.water.stored = Math.min(state.water.stored, state.water.capacity);
      return 0;
    }
    var liters = Math.round(lodgeRoofArea(state) * state.weather.rain * 0.8);
    var before = state.water.stored;
    state.water.stored = Math.min(state.water.capacity, state.water.stored + liters);
    return Math.round(state.water.stored - before);
  }

  function sunInfo(state, hour) {
    var season = state && isInt(state.week) ? seasonForWeek(state.week) : 'spring';
    var times = SUN_TIMES[season];
    var rise = times.rise;
    var set = times.set;
    var h = isFiniteNumber(hour) ? hour : (state && state.clock && isFiniteNumber(state.clock.hour) ? state.clock.hour : 0);
    h = clamp(h, 0, DAY_HOURS);
    var daylight = h >= rise && h <= set;
    var progress = daylight ? (h - rise) / (set - rise) : (h < rise ? 0 : 1);
    progress = clamp(progress, 0, 1);
    var elevation = daylight ? Math.sin(Math.PI * progress) : 0;
    var noon = (rise + set) / 2;
    var phase = 'night';
    if (h === rise) {
      phase = 'sunrise';
    } else if (h === set) {
      phase = 'sunset';
    } else if (daylight) {
      if (h < noon - 0.5) {
        phase = 'morning';
      } else if (h <= noon + 0.5) {
        phase = 'midday';
      } else {
        phase = 'afternoon';
      }
    }
    var light = 0;
    if (daylight) {
      light = h === rise || h === set ? 0.15 : round2(0.25 + 0.75 * elevation);
    }
    return {
      season: season,
      hour: h,
      phase: phase,
      sunrise: rise,
      sunset: set,
      daylight: daylight,
      progress: progress,
      elevation: round2(elevation),
      light: light,
      sunX: round2(8 + 84 * progress),
      sunY: round2(82 - 62 * elevation),
      pos: Math.round(progress * 12)
    };
  }

  function dynamicShadeProfile(state, hour) {
    var info = sunInfo(state, hour);
    if (!info.daylight) {
      return null;
    }
    var strength = 0.45 + 0.55 * info.elevation;
    var offsets;
    if (Math.abs(info.progress - 0.5) < 0.02) {
      offsets = [[0, -2, 2], [0, -4, 1], [-2, -2, 1], [2, -2, 1]];
    } else if (info.progress < 0.5) {
      // Morning sun in the east: shadows fall west and north-west.
      offsets = [[-2, -2, 2], [-2, 0, 1], [0, -2, 1]];
      if (info.elevation < 0.4) {
        offsets.push([-4, -2, 1], [-2, -4, 1]);
      }
    } else {
      // Evening sun in the west: shadows fall east and north-east.
      offsets = [[2, -2, 2], [2, 0, 1], [0, -2, 1]];
      if (info.elevation < 0.4) {
        offsets.push([4, -2, 1], [2, -4, 1]);
      }
    }
    return { offsets: offsets, strength: strength };
  }

  function computeShade(state, hour) {
    var shade = new Array(CELL_COUNT);
    for (var i = 0; i < CELL_COUNT; i += 1) {
      shade[i] = 0;
    }
    // Without an hour the reference sun stands in the south-west; shadows
    // fall to the north and east. Used for the weekly yield calculation.
    // With an hour the shadow follows the current position of the sun.
    var profile = null;
    if (isFiniteNumber(hour)) {
      profile = dynamicShadeProfile(state, hour);
      if (!profile) {
        return shade;
      }
    }
    var offsets = profile ? profile.offsets : STATIC_SHADE_OFFSETS;
    function castFrom(col, row, factor) {
      var power = profile ? factor * profile.strength : factor;
      for (var o = 0; o < offsets.length; o += 1) {
        var tc = col + offsets[o][0];
        var tr = row + offsets[o][1];
        if (!inBounds(tc, tr)) {
          continue;
        }
        var target = idxOf(tc, tr);
        if (state.grid[target].kind === 'lodge') {
          continue;
        }
        shade[target] = Math.min(2, shade[target] + offsets[o][2] * power);
      }
    }
    for (var r = 0; r < ROWS; r += 1) {
      for (var c = 0; c < COLS; c += 1) {
        var idx = idxOf(c, r);
        var cell = state.grid[idx];
        if (cell.kind === 'lodge') {
          castFrom(c, r, 1);
        } else if (cell.kind === 'structure' && STRUCTURES[cell.structure] && STRUCTURES[cell.structure].tree && isAnchor(idx, cell)) {
          castFrom(c, r, 0.5);
        }
      }
    }
    for (var s = 0; s < CELL_COUNT; s += 1) {
      shade[s] = clamp(Math.round(shade[s]), 0, 2);
    }
    return shade;
  }

  function lightYield(light, shade) {
    if (light === 'sun') {
      if (shade >= 2) {
        return 0.65;
      }
      return shade === 1 ? 0.85 : 1.0;
    }
    if (light === 'shade') {
      if (shade >= 2) {
        return 1.15;
      }
      return shade === 1 ? 1.08 : 1.0;
    }
    if (shade >= 2) {
      return 0.92;
    }
    return shade === 1 ? 1.0 : 1.0;
  }

  function lightGrowth(light, shade) {
    if (light === 'sun') {
      if (shade >= 2) {
        return 0.82;
      }
      return shade === 1 ? 0.92 : 1.0;
    }
    if (light === 'shade') {
      return shade >= 1 ? 1.05 : 1.0;
    }
    return shade >= 2 ? 0.95 : 1.0;
  }

  function shadeWater(shade) {
    if (shade >= 2) {
      return 0.7;
    }
    return shade === 1 ? 0.85 : 1.0;
  }

  function cropDef(cell) {
    if (cell.method === 'green_manure') {
      return { growWeeks: GREEN_MANURE_WEEKS, water: 5, light: 'partial', family: 'green_manure', points: 0, heavyFeeder: false, icon: '🌱', windows: [[10, 44]], baseYield: 0 };
    }
    return cell.crop ? CROPS[cell.crop] : null;
  }

  // Visible growth stage of a bed plant: seedling, growing, first fruit,
  // fruit growing, ripe or withered. Green manure uses the same five steps.
  var PLANT_STAGES = ['seedling', 'growing', 'fruiting', 'filling', 'ripe'];

  function plantStage(state, idx) {
    var cell = state && state.grid ? state.grid[idx] : null;
    if (!cell || cell.kind !== 'bed') {
      return null;
    }
    var def = cropDef(cell);
    if (!def) {
      return null;
    }
    if (cell.withered) {
      return 'withered';
    }
    var share = def.growWeeks > 0 ? clamp(cell.growth / def.growWeeks, 0, 1) : 0;
    if (share >= 1) {
      return 'ripe';
    }
    if (share >= 0.8) {
      return 'filling';
    }
    if (share >= 0.55) {
      return 'fruiting';
    }
    if (share >= 0.2) {
      return 'growing';
    }
    return 'seedling';
  }

  // Status of a bed plant: stage, water need per week and alerts.
  // "warning" (orange) means something is missing, "problem" (red) means
  // the plant is badly damaged, dried out or will die without action.
  function plantStatus(state, idx, shadeArr) {
    var cell = state && state.grid ? state.grid[idx] : null;
    if (!cell || cell.kind !== 'bed') {
      return null;
    }
    var def = cropDef(cell);
    if (!def) {
      return null;
    }
    var stage = plantStage(state, idx);
    var alerts = [];
    if (stage === 'withered') {
      alerts.push({ code: 'withered', level: 'problem' });
      return { stage: stage, alerts: alerts, level: 'problem', waterNeed: 0 };
    }
    if (cell.health <= 30) {
      alerts.push({ code: 'health', level: 'problem' });
    } else if (cell.health <= 60) {
      alerts.push({ code: 'health', level: 'warning' });
    }
    if (cell.stress >= 2) {
      alerts.push({ code: 'drought', level: 'problem' });
    } else if (cell.stress === 1) {
      alerts.push({ code: 'drought', level: 'warning' });
    }
    if (def.heavyFeeder) {
      if (cell.fertility <= 1) {
        alerts.push({ code: 'nutrients', level: 'problem' });
      } else if (cell.fertility <= 2) {
        alerts.push({ code: 'nutrients', level: 'warning' });
      }
    }
    var sh = shadeArr ? shadeArr[idx] : 0;
    if (def.light === 'sun' && sh > 0) {
      alerts.push({ code: 'light', level: 'warning' });
    }
    var level = 'none';
    for (var i = 0; i < alerts.length; i += 1) {
      if (alerts[i].level === 'problem') {
        level = 'problem';
        break;
      }
      level = 'warning';
    }
    return { stage: stage, alerts: alerts, level: level, waterNeed: waterNeedFor(state, idx, state.weather, shadeArr) };
  }

  function isHarvestable(state, idx, shadeArr) {
    var cell = state.grid[idx];
    if (!cell || cell.withered) {
      return false;
    }
    if (cell.kind === 'bed') {
      if (cell.method === 'green_manure') {
        return cell.growth >= GREEN_MANURE_WEEKS;
      }
      return Boolean(cell.crop) && cell.growth >= CROPS[cell.crop].growWeeks;
    }
    if (cell.kind === 'structure' && (cell.structure === 'tree_apple' || cell.structure === 'tree_pear') && isAnchor(idx, cell)) {
      var def = STRUCTURES[cell.structure];
      return !cell.harvested && state.week >= def.harvest[0] && state.week <= def.harvest[1];
    }
    return false;
  }

  function waterNeedFor(state, idx, weather, shadeArr) {
    var cell = state.grid[idx];
    var def = cropDef(cell);
    if (!def || cell.withered) {
      return 0;
    }
    var method = METHODS[cell.method] || METHODS.direct;
    var w = weather || state.weather;
    var wdef = WEATHER[w.type] || WEATHER.cloudy;
    var sh = shadeArr ? shadeArr[idx] : 0;
    var need = def.water * method.waterMul * wdef.waterMul * shadeWater(sh) / TILE_DIVISOR;
    if (cell.raised) {
      need *= 1.2;
    }
    if (cell.leafMulch) {
      need *= LEAF_MULCH_WATER;
    }
    return Math.max(0.25, round2(need));
  }

  function isInWindow(cropId, week) {
    var crop = CROPS[cropId];
    if (!crop) {
      return false;
    }
    for (var i = 0; i < crop.windows.length; i += 1) {
      if (week >= crop.windows[i][0] && week <= crop.windows[i][1]) {
        return true;
      }
    }
    return false;
  }

  // A greenhouse warms the beds directly around it.
  function nextToGreenhouse(state, idx) {
    if (!state || !state.grid || !isInt(idx)) {
      return false;
    }
    var c = colOf(idx);
    var r = rowOf(idx);
    for (var i = 0; i < state.grid.length; i += 1) {
      var cell = state.grid[i];
      if (cell && cell.kind === 'structure' && cell.structure === 'greenhouse' && isAnchor(i, cell)) {
        var ac = colOf(i);
        var ar = rowOf(i);
        if (c >= ac - 1 && c <= ac + STRUCTURE_SIZE && r >= ar - 1 && r <= ar + STRUCTURE_SIZE) {
          return true;
        }
      }
    }
    return false;
  }

  // Sowing window for a field; beds next to a greenhouse may start two weeks earlier or later.
  function isInWindowAt(state, idx, cropId) {
    if (isInWindow(cropId, state.week)) {
      return true;
    }
    var crop = CROPS[cropId];
    if (!crop || !nextToGreenhouse(state, idx)) {
      return false;
    }
    for (var i = 0; i < crop.windows.length; i += 1) {
      if (state.week >= crop.windows[i][0] - GREENHOUSE_WINDOW && state.week <= crop.windows[i][1] + GREENHOUSE_WINDOW) {
        return true;
      }
    }
    return false;
  }

  function neighborHasDifferentFamily(state, idx, family) {
    var ns = neighborsOf(idx);
    for (var i = 0; i < ns.length; i += 1) {
      var cell = state.grid[ns[i]];
      if (cell.kind === 'bed' && cell.crop && CROPS[cell.crop] && CROPS[cell.crop].family !== family) {
        return true;
      }
    }
    return false;
  }

  function methodAllowed(state, idx, cropId, methodId) {
    var crop = CROPS[cropId];
    if (!crop || !METHODS[methodId]) {
      return false;
    }
    if (methodId === 'direct' || methodId === 'rows') {
      return Boolean(crop.direct);
    }
    if (methodId === 'seedling') {
      return Boolean(crop.seedling);
    }
    if (methodId === 'mixed') {
      return neighborHasDifferentFamily(state, idx, crop.family);
    }
    if (methodId === 'mulch' || methodId === 'squarefoot') {
      return true;
    }
    return false;
  }

  function availableMethods(state, idx, cropId) {
    var ids = ['direct', 'seedling', 'rows', 'mixed', 'mulch', 'squarefoot'];
    var result = [];
    for (var i = 0; i < ids.length; i += 1) {
      if (methodAllowed(state, idx, cropId, ids[i])) {
        result.push(ids[i]);
      }
    }
    return result;
  }

  function hasNeighbor(state, idx, predicate) {
    var ns = neighborsOf(idx);
    for (var i = 0; i < ns.length; i += 1) {
      if (predicate(state.grid[ns[i]])) {
        return true;
      }
    }
    return false;
  }

  function companionBonus(state, idx) {
    return hasNeighbor(state, idx, function (cell) {
      if (cell.kind === 'structure' && cell.structure === 'flowerbed') {
        return true;
      }
      return cell.kind === 'bed' && cell.crop === 'marigold';
    }) ? 1.05 : 1.0;
  }

  function rotationFactor(cell, crop) {
    if (!cell.lastFamily) {
      return 1.0;
    }
    return cell.lastFamily === crop.family ? 0.85 : 1.05;
  }

  function computeYield(state, idx, shadeArr) {
    var cell = state.grid[idx];
    var crop = CROPS[cell.crop];
    var method = METHODS[cell.method] || METHODS.direct;
    var sh = shadeArr ? shadeArr[idx] : 0;
    var fertilityFactor = 0.75 + clamp(cell.fertility, 1, 5) * 0.1;
    var factor = method.yieldMul * fertilityFactor * rotationFactor(cell, crop) * lightYield(crop.light, sh) * companionBonus(state, idx);
    if (cell.raised) {
      factor *= 1.12;
    }
    if (cell.leafMulch) {
      factor *= LEAF_MULCH_YIELD;
    }
    factor *= 0.4 + 0.6 * clamp(cell.health, 0, 100) / 100;
    return Math.max(0.25, round2(crop.baseYield * factor / TILE_DIVISOR));
  }

  // Noisy work is always in the morning or late afternoon (midday quiet 13-15,
  // night rest 20-8). The rules are always respected; there is no discount for breaking them.
  function isNoisyTime(state) {
    if (!state || !state.clock || !isFiniteNumber(state.clock.hour)) {
      return true;
    }
    var h = state.clock.hour;
    for (var i = 0; i < NOISY_WINDOWS.length; i += 1) {
      if (h >= NOISY_WINDOWS[i][0] && h < NOISY_WINDOWS[i][1]) {
        return true;
      }
    }
    return false;
  }

  function chargeNoisy(state, baseCost) {
    return { cost: round2(baseCost), violation: false };
  }

  function noisyCost(state, baseCost) {
    return chargeNoisy(state, baseCost).cost;
  }

  function fail(error) {
    return { ok: false, error: error };
  }

  function canAfford(state, cost) {
    return state.budget + 0.0001 >= cost;
  }

  function spend(state, cost, noisy) {
    state.budget = round2(state.budget - cost);
  }

  // Price of one bed tile, with own wood or wood chips lowering the cost.
  function bedBaseCost(raised, material) {
    if (raised) {
      if (material === 'wood') {
        return round2(BED_RAISED_COST * RAISED_WOOD_FACTOR);
      }
      if (material === 'chips') {
        return round2(BED_RAISED_COST * RAISED_CHIPS_FACTOR);
      }
      return BED_RAISED_COST;
    }
    if (material === 'wood') {
      return round2(BED_FLAT_COST * BED_WOOD_FACTOR);
    }
    return BED_FLAT_COST;
  }

  function buildBed(state, idx, raised, material) {
    if (state.finished) {
      return fail('finished');
    }
    if (!isNoisyTime(state)) {
      return fail('noisyHours');
    }
    var cell = state.grid[idx];
    if (!cell || cell.kind !== 'grass') {
      return fail('notGrass');
    }
    if (cell.cover) {
      return fail('coverOccupied');
    }
    var mat = material === 'wood' || material === 'chips' ? material : null;
    if (mat === 'chips' && !raised) {
      return fail('chipsRaisedOnly');
    }
    var mats = materialsOf(state);
    if (mat === 'wood' && mats.wood < WOOD_PER_BED) {
      return fail('noWood');
    }
    if (mat === 'chips' && mats.chips < CHIPS_PER_RAISED_BED) {
      return fail('noChips');
    }
    var base = bedBaseCost(Boolean(raised), mat);
    var charge = chargeNoisy(state, base);
    if (!canAfford(state, charge.cost)) {
      return fail('noMoney');
    }
    spend(state, charge.cost, true);
    if (mat === 'wood') {
      mats.wood -= WOOD_PER_BED;
      state.stats.woodBeds = (state.stats.woodBeds || 0) + 1;
    } else if (mat === 'chips') {
      mats.chips -= CHIPS_PER_RAISED_BED;
      state.stats.chipBeds = (state.stats.chipBeds || 0) + 1;
    }
    cell.kind = 'bed';
    cell.raised = Boolean(raised);
    cell.crop = null;
    cell.method = null;
    cell.growth = 0;
    cell.health = 100;
    cell.stress = 0;
    cell.lastFamily = null;
    cell.fertility = 3;
    cell.structure = null;
    cell.structureAnchor = null;
    cell.harvested = false;
    cell.cover = null;
    cell.coverAge = 0;
    cell.leafMulch = false;
    cell.bedMaterial = mat;
    cell.pruned = false;
    return { ok: true, kind: 'bed', raised: Boolean(raised), material: mat, cost: charge.cost, violation: charge.violation };
  }

  function countStructures(state, id) {
    var count = 0;
    for (var i = 0; i < state.grid.length; i += 1) {
      if (state.grid[i].kind === 'structure' && state.grid[i].structure === id && isAnchor(i, state.grid[i])) {
        count += 1;
      }
    }
    return count;
  }

  function buildStructure(state, idx, id) {
    if (state.finished) {
      return fail('finished');
    }
    var def = STRUCTURES[id];
    var cell = state.grid[idx];
    if (!def) {
      return fail('noStructure');
    }
    if (def.buildable === false) {
      return fail('structureNotAllowed');
    }
    if (!isNoisyTime(state)) {
      return fail('noisyHours');
    }
    if (!cell || cell.kind === 'lodge') {
      return fail('notGrass');
    }
    if (cell.kind !== 'grass') {
      return fail('notGrass');
    }
    if (def.rainOnly && state.supply !== 'rain') {
      return fail('rainOnly');
    }
    if (id === 'rain_barrel' && !rainBarrelSpot(state, idx)) {
      return fail('rainBarrelDownpipe');
    }
    if (id === 'compost' && countStructures(state, 'compost') > 0) {
      return fail('oneCompostOnly');
    }
    if (id === 'greenhouse' && countStructures(state, 'greenhouse') > 0) {
      return fail('oneGreenhouseOnly');
    }
    var blockCells = structureCellsAt(colOf(idx), rowOf(idx));
    if (blockCells) {
      for (var b = 0; b < blockCells.length; b += 1) {
        if (state.grid[blockCells[b]].cover) {
          return fail('coverOccupied');
        }
      }
    }
    if (!canPlaceStructure(state, idx)) {
      return fail('noSpace');
    }
    var charge = chargeNoisy(state, def.cost);
    if (!canAfford(state, charge.cost)) {
      return fail('noMoney');
    }
    spend(state, charge.cost, true);
    var cells = structureCellsAt(colOf(idx), rowOf(idx));
    for (var i = 0; i < cells.length; i += 1) {
      var part = state.grid[cells[i]];
      part.kind = 'structure';
      part.structure = id;
      part.structureAnchor = idx;
      part.harvested = false;
      part.crop = null;
      part.method = null;
      part.raised = false;
      part.lastFamily = null;
      part.structure = id;
      part.cover = null;
      part.coverAge = 0;
      part.leafMulch = false;
      part.bedMaterial = null;
      part.pruned = false;
    }
    if (def.capacity) {
      state.water.capacity = totalCapacity(state);
    }
    return { ok: true, kind: 'structure', structure: id, anchor: idx, cost: charge.cost, violation: charge.violation };
  }

  function clearBaseCost(idx, cell) {
    if (!cell) {
      return 0;
    }
    if (cell.kind === 'bed') {
      return BED_CLEAR_COST;
    }
    if (cell.kind === 'structure' && STRUCTURES[cell.structure]) {
      return STRUCTURES[cell.structure].removeCost;
    }
    return 0;
  }

  function clearCost(state, idx) {
    return noisyCost(state, clearBaseCost(idx, state.grid[idx]));
  }

  function clearCell(state, idx) {
    if (state.finished) {
      return fail('finished');
    }
    if (!isNoisyTime(state)) {
      return fail('noisyHours');
    }
    var cell = state.grid[idx];
    if (!cell || cell.kind === 'lodge') {
      return fail('notGrass');
    }
    if (cell.kind === 'grass') {
      return fail('notGrass');
    }
    var charge = chargeNoisy(state, clearBaseCost(idx, cell));
    if (!canAfford(state, charge.cost)) {
      return fail('noMoney');
    }
    spend(state, charge.cost, true);
    var removed = cell.kind === 'bed' ? 'bed' : cell.structure;
    if (cell.kind === 'structure') {
      var anchor = structureAnchorOf(state, idx);
      var parts = structureCellsAt(colOf(anchor), rowOf(anchor));
      if (parts) {
        for (var p = 0; p < parts.length; p += 1) {
          state.grid[parts[p]] = emptyCell();
        }
      } else {
        state.grid[idx] = emptyCell();
      }
    } else {
      state.grid[idx] = emptyCell();
    }
    state.water.capacity = totalCapacity(state);
    state.water.stored = Math.min(state.water.stored, state.water.capacity);
    return { ok: true, kind: 'removed', removed: removed, cost: charge.cost, violation: charge.violation };
  }

  function plantCrop(state, idx, cropId, methodId) {
    if (state.finished) {
      return fail('finished');
    }
    var cell = state.grid[idx];
    var crop = CROPS[cropId];
    if (!cell || cell.kind !== 'bed') {
      return fail('notBed');
    }
    if (cell.crop || cell.method) {
      return fail('bedOccupied');
    }
    if (!crop) {
      return fail('noCrop');
    }
    if (!isInWindowAt(state, idx, cropId)) {
      return fail('outOfSeason');
    }
    if (!methodAllowed(state, idx, cropId, methodId)) {
      return fail(methodId === 'mixed' ? 'methodNeedsNeighbor' : 'methodNotAllowed');
    }
    var method = METHODS[methodId];
    var ownSeed = usesOwnSeed(state, cropId, methodId);
    var cost = plantCostFor(state, cropId, methodId);
    if (!canAfford(state, cost)) {
      return fail('noMoney');
    }
    spend(state, cost, false);
    if (ownSeed) {
      state.seeds[cropId] = seedCount(state, cropId) - 1;
      state.stats.seedsUsed = (state.stats.seedsUsed || 0) + 1;
    } else {
      state.stats.seedsBought = (state.stats.seedsBought || 0) + 1;
    }
    cell.crop = cropId;
    cell.method = methodId;
    cell.growth = 0;
    cell.health = 100;
    cell.stress = 0;
    var warning = cell.lastFamily === crop.family ? 'rotation' : null;
    return { ok: true, kind: 'planted', crop: cropId, method: methodId, cost: cost, ownSeed: ownSeed, warning: warning };
  }

  function sowGreenManure(state, idx) {
    if (state.finished) {
      return fail('finished');
    }
    var cell = state.grid[idx];
    if (!cell || cell.kind !== 'bed') {
      return fail('notBed');
    }
    if (cell.crop || cell.method) {
      return fail('bedOccupied');
    }
    if (state.week < 10 || state.week > 44) {
      return fail('outOfSeason');
    }
    var cost = METHODS.green_manure.cost;
    if (!canAfford(state, cost)) {
      return fail('noMoney');
    }
    spend(state, cost, false);
    cell.crop = null;
    cell.method = 'green_manure';
    cell.growth = 0;
    cell.health = 100;
    cell.stress = 0;
    return { ok: true, kind: 'greenManure', cost: cost };
  }

  function harvest(state, idx) {
    if (state.finished) {
      return fail('finished');
    }
    var cell = state.grid[idx];
    if (!cell) {
      return fail('noCrop');
    }
    if (cell.withered) {
      return fail('notHarvestable');
    }
    if (cell.kind === 'bed' && cell.method === 'green_manure') {
      if (cell.growth < GREEN_MANURE_WEEKS) {
        return fail('notMature');
      }
      cell.fertility = clamp(cell.fertility + 2, 1, 5);
      cell.lastFamily = 'green_manure';
      cell.method = null;
      cell.crop = null;
      cell.growth = 0;
      cell.health = 100;
      cell.stress = 0;
      return { ok: true, kind: 'dugIn', fertility: cell.fertility };
    }
    if (cell.kind === 'bed' && cell.crop) {
      var crop = CROPS[cell.crop];
      if (cell.growth < crop.growWeeks) {
        return fail('notMature');
      }
      var shadeArr = computeShade(state);
      var units = computeYield(state, idx, shadeArr);
      var points = round2(units * crop.points);
      state.stats.harvestUnits = round2(state.stats.harvestUnits + units);
      state.stats.harvestValue = round2(state.stats.harvestValue + points);
      state.stats.harvests += 1;
      var harvestedCropId = cell.crop;
      var seedStock = seedsOf(state);
      var seedsBefore = seedCount(state, harvestedCropId);
      var seedsAdded = Math.min(SEEDS_PER_HARVEST, MAX_SEEDS_PER_CROP - seedsBefore);
      seedStock[harvestedCropId] = seedsBefore + seedsAdded;
      state.stats.seedsSaved = (state.stats.seedsSaved || 0) + seedsAdded;
      cell.lastFamily = crop.family;
      if (crop.heavyFeeder) {
        cell.fertility = clamp(cell.fertility - 1, 1, 5);
      } else if (crop.family === 'legume') {
        cell.fertility = clamp(cell.fertility + 1, 1, 5);
      }
      cell.crop = null;
      cell.method = null;
      cell.growth = 0;
      cell.health = 100;
      cell.stress = 0;
      cell.leafMulch = false;
      return { ok: true, kind: 'harvest', crop: harvestedCropId, units: units, points: points, fertility: cell.fertility, seeds: seedsAdded, seedStock: seedStock[harvestedCropId] };
    }
    if (cell.kind === 'structure' && STRUCTURES[cell.structure] && STRUCTURES[cell.structure].harvest) {
      var anchor = structureAnchorOf(state, idx);
      var treeCell = state.grid[anchor];
      var sdef = STRUCTURES[treeCell.structure];
      if (!sdef || !sdef.harvest) {
        return fail('notMature');
      }
      if (treeCell.harvested) {
        return fail('notHarvestable');
      }
      if (state.week < sdef.harvest[0] || state.week > sdef.harvest[1]) {
        return fail('outOfSeason');
      }
      var treeUnits = sdef.yield;
      var treePoints = sdef.yield * sdef.points;
      var parts = structureCellsAt(colOf(anchor), rowOf(anchor));
      if (parts) {
        for (var p = 0; p < parts.length; p += 1) {
          state.grid[parts[p]].harvested = true;
        }
      } else {
        treeCell.harvested = true;
      }
      state.stats.harvestUnits = round2(state.stats.harvestUnits + treeUnits);
      state.stats.harvestValue = round2(state.stats.harvestValue + treePoints);
      state.stats.harvests += 1;
      return { ok: true, kind: 'treeHarvest', structure: treeCell.structure, units: treeUnits, points: treePoints };
    }
    return fail('notMature');
  }

  function applyCompost(state, idx) {
    if (state.finished) {
      return fail('finished');
    }
    var cell = state.grid[idx];
    if (!cell || cell.kind !== 'bed') {
      return fail('notBed');
    }
    if (state.compost < 1) {
      return fail('noCompost');
    }
    if (cell.fertility >= 5) {
      return fail('fertilityMax');
    }
    state.compost -= 1;
    state.stats.compostApplied = (state.stats.compostApplied || 0) + 1;
    cell.fertility += 1;
    return { ok: true, kind: 'compost', fertility: cell.fertility };
  }

  function trimHedge(state, idx) {
    if (state.finished) {
      return fail('finished');
    }
    if (!isNoisyTime(state)) {
      return fail('noisyHours');
    }
    var cell = state.grid[idx];
    if (!cell || cell.kind !== 'structure' || cell.structure !== 'hedge_tall') {
      return fail('notTallHedge');
    }
    var anchor = structureAnchorOf(state, idx);
    var hedge = state.grid[anchor];
    if (!hedge || hedge.kind !== 'structure' || hedge.structure !== 'hedge_tall') {
      return fail('notTallHedge');
    }
    var charge = chargeNoisy(state, 15);
    if (!canAfford(state, charge.cost)) {
      return fail('noMoney');
    }
    spend(state, charge.cost, true);
    var parts = structureCellsAt(colOf(anchor), rowOf(anchor));
    if (parts) {
      for (var p = 0; p < parts.length; p += 1) {
        state.grid[parts[p]].structure = 'hedge_low';
      }
    } else {
      hedge.structure = 'hedge_low';
    }
    return { ok: true, kind: 'trimmed', cost: charge.cost, violation: charge.violation };
  }

  function materialsOf(state) {
    if (!state.materials || typeof state.materials !== 'object') {
      state.materials = { leaves: 0, wood: 0, chips: 0 };
    }
    return state.materials;
  }

  function seedsOf(state) {
    if (!state.seeds || typeof state.seeds !== 'object') {
      state.seeds = {};
    }
    return state.seeds;
  }

  function seedCount(state, cropId) {
    if (!state.seeds || typeof state.seeds !== 'object') {
      return 0;
    }
    var value = state.seeds[cropId];
    return isFiniteNumber(value) && value > 0 ? Math.floor(value) : 0;
  }

  function totalSeeds(state) {
    var total = 0;
    var ids = Object.keys(CROPS);
    for (var i = 0; i < ids.length; i += 1) {
      total += seedCount(state, ids[i]);
    }
    return total;
  }

  function usesOwnSeed(state, cropId, methodId) {
    return Boolean(CROPS[cropId]) && Boolean(METHODS[methodId]) && seedCount(state, cropId) >= 1;
  }

  // Price of planting: with own seed only the work is left, the seed is free.
  function plantCostFor(state, cropId, methodId) {
    var method = METHODS[methodId];
    if (!method) {
      return 0;
    }
    if (usesOwnSeed(state, cropId, methodId)) {
      return round2(method.cost - (method.seedCost || 0));
    }
    return method.cost;
  }

  // Insects come from blooming meadow, flowering lawn, flower beds and the pond.
  // Birds follow insects and trees. Both are measured from the current garden.
  function measureGarden(state) {
    var blooming = 0;
    var floweringLawn = 0;
    var trees = 0;
    var flowerbeds = 0;
    var ponds = 0;
    for (var i = 0; i < state.grid.length; i += 1) {
      var cell = state.grid[i];
      if (cell.kind === 'grass') {
        if (cell.cover === 'meadow' && cell.coverAge >= MEADOW_BLOOM_WEEKS) {
          blooming += 1;
        } else if (cell.cover === 'lawn' && cell.coverAge >= LAWN_FLOWER_WEEKS) {
          floweringLawn += 1;
        }
      } else if (cell.kind === 'structure' && isAnchor(i, cell)) {
        if (cell.structure === 'flowerbed') {
          flowerbeds += 1;
        } else if (cell.structure === 'pond') {
          ponds += 1;
        } else if (STRUCTURES[cell.structure] && STRUCTURES[cell.structure].tree) {
          trees += 1;
        }
      }
    }
    var insects = round2(blooming * MEADOW_INSECTS + floweringLawn * LAWN_INSECTS + flowerbeds * FLOWERBED_INSECTS + ponds * POND_INSECTS);
    var birds = round2(insects * 0.5 + trees * TREE_BIRDS);
    return { insects: insects, birds: birds, blooming: blooming, floweringLawn: floweringLawn, trees: trees, flowerbeds: flowerbeds };
  }

  // Sows a flower meadow or a lawn on a free grass tile.
  function sowCover(state, idx, cover) {
    if (state.finished) {
      return fail('finished');
    }
    var cell = state.grid[idx];
    if (!cell || cell.kind !== 'grass') {
      return fail('notGrass');
    }
    if (cover !== 'meadow' && cover !== 'lawn') {
      return fail('unknown');
    }
    if (cell.cover) {
      return fail('coverOccupied');
    }
    if (cover === 'meadow' && (state.week < 10 || state.week > 36)) {
      return fail('outOfSeason');
    }
    if (cover === 'lawn' && (state.week < 10 || state.week > 40)) {
      return fail('outOfSeason');
    }
    var cost = cover === 'meadow' ? MEADOW_COST : LAWN_COST;
    if (!canAfford(state, cost)) {
      return fail('noMoney');
    }
    spend(state, cost, false);
    cell.cover = cover;
    cell.coverAge = 0;
    return { ok: true, kind: 'cover', cover: cover, cost: cost };
  }

  // Mowing a grown lawn gives one compost unit when a compost place has room.
  function mowLawn(state, idx) {
    if (state.finished) {
      return fail('finished');
    }
    if (!isNoisyTime(state)) {
      return fail('noisyHours');
    }
    var cell = state.grid[idx];
    if (!cell || cell.kind !== 'grass' || cell.cover !== 'lawn') {
      return fail('notLawn');
    }
    if (cell.coverAge < LAWN_MOW_WEEKS) {
      return fail('notGrown');
    }
    var charge = chargeNoisy(state, MOW_COST);
    if (!canAfford(state, charge.cost)) {
      return fail('noMoney');
    }
    spend(state, charge.cost, true);
    cell.coverAge = 0;
    state.stats.mowings = (state.stats.mowings || 0) + 1;
    var compostAdded = 0;
    if (countStructures(state, 'compost') > 0 && state.compost < MAX_COMPOST) {
      state.compost += 1;
      compostAdded = 1;
    }
    return { ok: true, kind: 'mown', cost: charge.cost, compostAdded: compostAdded, violation: charge.violation };
  }

  // Removes meadow or lawn and turns the tile back into plain grass.
  function clearCover(state, idx) {
    if (state.finished) {
      return fail('finished');
    }
    var cell = state.grid[idx];
    if (!cell || cell.kind !== 'grass' || !cell.cover) {
      return fail('noCover');
    }
    cell.cover = null;
    cell.coverAge = 0;
    return { ok: true, kind: 'coverCleared' };
  }

  function isPruneWindow(week) {
    return week >= 44 && week <= END_WEEK;
  }

  // Pruning is winter work (weeks 44-52) and gives wood once per tree and year.
  function pruneTree(state, idx) {
    if (state.finished) {
      return fail('finished');
    }
    var cell = state.grid[idx];
    if (!cell || cell.kind !== 'structure' || !STRUCTURES[cell.structure] || !STRUCTURES[cell.structure].tree) {
      return fail('notTree');
    }
    var anchor = structureAnchorOf(state, idx);
    var treeCell = state.grid[anchor];
    if (!treeCell || treeCell.kind !== 'structure' || treeCell.pruned) {
      return fail('alreadyPruned');
    }
    if (!isPruneWindow(state.week)) {
      return fail('pruneSeason');
    }
    var mats = materialsOf(state);
    var gained = Math.min(PRUNE_WOOD, MAX_MATERIAL - mats.wood);
    mats.wood += gained;
    var parts = structureCellsAt(colOf(anchor), rowOf(anchor));
    if (parts) {
      for (var p = 0; p < parts.length; p += 1) {
        state.grid[parts[p]].pruned = true;
      }
    } else {
      treeCell.pruned = true;
    }
    return { ok: true, kind: 'pruned', wood: gained, cost: 0 };
  }

  function chipWood(state) {
    if (state.finished) {
      return fail('finished');
    }
    var mats = materialsOf(state);
    if (mats.wood < 1) {
      return fail('noWood');
    }
    mats.wood -= 1;
    mats.chips = Math.min(MAX_MATERIAL, mats.chips + CHIPS_PER_WOOD);
    return { ok: true, kind: 'chipped', wood: 1, chips: CHIPS_PER_WOOD };
  }

  function compostLeaves(state) {
    if (state.finished) {
      return fail('finished');
    }
    if (countStructures(state, 'compost') < 1) {
      return fail('noCompostPlace');
    }
    var mats = materialsOf(state);
    if (mats.leaves < LEAVES_PER_COMPOST) {
      return fail('noLeaves');
    }
    if (state.compost >= MAX_COMPOST) {
      return fail('compostFull');
    }
    mats.leaves -= LEAVES_PER_COMPOST;
    state.compost += 1;
    state.stats.leavesComposted = (state.stats.leavesComposted || 0) + 1;
    return { ok: true, kind: 'leavesComposted', leaves: LEAVES_PER_COMPOST, compost: state.compost };
  }

  function mulchBed(state, idx) {
    if (state.finished) {
      return fail('finished');
    }
    var cell = state.grid[idx];
    if (!cell || cell.kind !== 'bed' || cell.method === 'green_manure') {
      return fail('notBed');
    }
    if (cell.leafMulch) {
      return fail('alreadyMulched');
    }
    var mats = materialsOf(state);
    if (mats.leaves < 1) {
      return fail('noLeaves');
    }
    mats.leaves -= 1;
    cell.leafMulch = true;
    state.stats.mulchedBeds = (state.stats.mulchedBeds || 0) + 1;
    return { ok: true, kind: 'mulched', leaves: 1 };
  }

  // Weekly garden cycle: cover grows, trees drop leaves in autumn, wildlife is measured.
  function resolveGarden(state) {
    for (var i = 0; i < state.grid.length; i += 1) {
      var cell = state.grid[i];
      if (cell.kind === 'grass' && cell.cover && cell.coverAge < MAX_MATERIAL) {
        cell.coverAge += 1;
      }
    }
    var leavesGained = 0;
    if (seasonForWeek(state.week) === 'autumn') {
      var trees = 0;
      for (var t = 0; t < state.grid.length; t += 1) {
        var treeCell = state.grid[t];
        if (treeCell.kind === 'structure' && STRUCTURES[treeCell.structure] && STRUCTURES[treeCell.structure].tree && isAnchor(t, treeCell)) {
          trees += 1;
        }
      }
      leavesGained = trees * LEAVES_PER_TREE_WEEK;
      if (leavesGained > 0) {
        var mats = materialsOf(state);
        var room = Math.max(0, MAX_MATERIAL - mats.leaves);
        leavesGained = Math.min(leavesGained, room);
        mats.leaves += leavesGained;
      }
    }
    var info = measureGarden(state);
    state.garden = { insects: info.insects, birds: info.birds };
    return { leavesGained: leavesGained, insects: info.insects, birds: info.birds };
  }

  function setQuietMode(state, respect) {
    state.respectQuietHours = true;
    return { ok: true, respectQuietHours: true };
  }

  function isRoundOpen(state) {
    return Boolean(state) && !state.finished && Boolean(state.clock) && state.clock.hour < DAY_HOURS;
  }

  function tickClock(state) {
    if (!state || state.finished) {
      return fail('finished');
    }
    if (!state.clock) {
      return fail('finished');
    }
    if (state.clock.hour >= DAY_HOURS) {
      state.clock.running = false;
      return { ok: true, hour: DAY_HOURS, minute: 0, ended: true, alreadyEnded: true };
    }
    var speed = CLOCK_SPEEDS.indexOf(state.clock.speed) >= 0 ? state.clock.speed : DEFAULT_SPEED;
    var minute = isInt(state.clock.minute) ? state.clock.minute : 0;
    var total = state.clock.hour * 60 + minute + speed;
    var ended = total >= DAY_MINUTES;
    if (ended) {
      state.clock.hour = DAY_HOURS;
      state.clock.minute = 0;
      state.clock.running = false;
    } else {
      state.clock.hour = Math.floor(total / 60);
      state.clock.minute = total % 60;
    }
    return { ok: true, hour: state.clock.hour, minute: state.clock.minute, ended: ended, alreadyEnded: false };
  }

  function setClockSpeed(state, speed) {
    if (!state || state.finished) {
      return fail('finished');
    }
    if (!state.clock) {
      return fail('finished');
    }
    if (state.clock.hour >= DAY_HOURS) {
      return fail('roundClosed');
    }
    var wanted = Number(speed);
    state.clock.speed = CLOCK_SPEEDS.indexOf(wanted) >= 0 ? wanted : DEFAULT_SPEED;
    state.clock.running = true;
    return { ok: true, speed: state.clock.speed, running: true };
  }

  function pauseClock(state) {
    if (!state || !state.clock) {
      return fail('finished');
    }
    state.clock.running = false;
    return { ok: true, running: false };
  }

  function startNextRound(state) {
    if (!state || state.finished) {
      return fail('finished');
    }
    if (!state.clock || state.clock.hour < DAY_HOURS) {
      return fail('roundRunning');
    }
    if (state.clock.day >= DAYS_PER_WEEK) {
      var report = advanceWeek(state);
      if (!report.ok) {
        return report;
      }
      if (report.finished) {
        state.clock.running = false;
        return { ok: true, finished: true, weekResolved: true, report: report, day: state.clock.day, hour: state.clock.hour };
      }
      state.clock.day = 1;
      state.clock.hour = DAY_START_HOUR;
      state.clock.minute = 0;
      state.clock.running = true;
      return { ok: true, finished: false, weekResolved: true, report: report, day: 1, hour: DAY_START_HOUR };
    }
    state.clock.day += 1;
    state.clock.hour = DAY_START_HOUR;
    state.clock.minute = 0;
    state.clock.running = true;
    return { ok: true, finished: false, weekResolved: false, day: state.clock.day, hour: DAY_START_HOUR };
  }

  function inspectRules(state) {
    var issues = [];
    var tallHedges = countStructures(state, 'hedge_tall');
    if (tallHedges > 0) {
      issues.push({ code: 'hedge', count: tallHedges });
    }
    if (state.stats.quietViolations > 0) {
      issues.push({ code: 'quiet', count: state.stats.quietViolations });
    }
    var productive = 0;
    for (var i = 0; i < state.grid.length; i += 1) {
      var cell = state.grid[i];
      if (cell.kind === 'bed') {
        productive += 1;
      } else if (cell.kind === 'structure' && (cell.structure === 'tree_apple' || cell.structure === 'tree_pear')) {
        productive += 1;
      }
    }
    var share = productive / CELL_COUNT;
    var sharePercent = Math.round(share * 1000) / 10;
    var tooLittle = productive < MIN_PRODUCTIVE_CELLS;
    if (tooLittle) {
      issues.push({ code: 'productive', percent: sharePercent, need: MIN_PRODUCTIVE_PERCENT });
    }
    var penalty = tallHedges * HEDGE_PENALTY + state.stats.quietViolations * QUIET_PENALTY;
    if (tooLittle) {
      penalty += UNDERUSE_PENALTY;
    }
    var compliance = clamp(20 - penalty + Math.min(6, state.stats.praise * 2), 0, 20);
    return { issues: issues, penalty: penalty, compliance: compliance, productive: productive, productivePercent: sharePercent, tallHedges: tallHedges };
  }

  function designRaw(state) {
    var raw = 0;
    for (var i = 0; i < state.grid.length; i += 1) {
      var cell = state.grid[i];
      if (cell.kind === 'bed' && cell.raised) {
        raw += 0.25;
      } else if (cell.kind === 'structure' && STRUCTURES[cell.structure] && isAnchor(i, cell)) {
        raw += STRUCTURES[cell.structure].beauty;
      }
    }
    var birds = state.garden && isFiniteNumber(state.garden.birds) ? state.garden.birds : 0;
    raw += Math.min(MAX_BIRD_DESIGN, Math.floor(birds / BIRDS_PER_DESIGN));
    return raw;
  }

  function scoreState(state) {
    var harvest = Math.round(40 * Math.min(1, state.stats.harvestValue / HARVEST_TARGET));
    var design = Math.min(20, Math.round(designRaw(state)));
    // Care is measured over the whole season, not only at the final moment.
    var stats = state.stats || {};
    var avgHealth = stats.healthSamples > 0 ? stats.healthSum / stats.healthSamples : 0;
    var coverage = stats.bedWeeks > 0 ? stats.plantedWeeks / stats.bedWeeks : 0;
    var care = Math.round(avgHealth / 100 * 14 + coverage * 6);
    var rules = inspectRules(state);
    var total = clamp(harvest + design + care + rules.compliance, 0, 100);
    return {
      harvest: harvest,
      design: design,
      care: care,
      compliance: rules.compliance,
      total: total,
      harvestValue: state.stats.harvestValue,
      designRaw: designRaw(state),
      rules: rules
    };
  }

  function rivalScores(seed) {
    var list = [];
    for (var i = 0; i < RIVAL_IDS.length; i += 1) {
      var score = Math.round(RIVAL_BASE[i] + rand(seed, i + 1, 901) * 5);
      list.push({ id: RIVAL_IDS[i], score: score });
    }
    return list.sort(function (a, b) { return b.score - a.score; });
  }

  // Self-sufficiency points: rain water, own compost, own wood and chips,
  // leaf mulch and compost from leaves. At most 10 points.
  function autarkyRaw(state) {
    var stats = state.stats || {};
    var points = 0;
    if (state.supply === 'rain') {
      points += 2;
    }
    points += Math.min(3, Math.max(0, Math.round(isFiniteNumber(stats.compostApplied) ? stats.compostApplied : 0)));
    if ((stats.woodBeds || 0) > 0) {
      points += 2;
    }
    if ((stats.chipBeds || 0) > 0) {
      points += 1;
    }
    if ((stats.mulchedBeds || 0) > 0) {
      points += 1;
    }
    if ((stats.leavesComposted || 0) > 0) {
      points += 1;
    }
    return points;
  }

  function computeMedals(state, parts) {
    var harvestScore = parts && isFiniteNumber(parts.harvest) ? parts.harvest : scoreState(state).harvest;
    var garden = state.garden || { insects: 0, birds: 0 };
    var eco = round2((garden.insects || 0) + (garden.birds || 0));
    var autarky = autarkyRaw(state);
    return [
      { id: 'yield', value: harvestScore, target: YIELD_MEDAL_TARGET, earned: harvestScore >= YIELD_MEDAL_TARGET },
      { id: 'eco', value: eco, target: ECO_MEDAL_TARGET, earned: eco >= ECO_MEDAL_TARGET },
      { id: 'autarky', value: autarky, target: AUTARKY_TARGET, earned: autarky >= AUTARKY_TARGET }
    ];
  }

  function statsSnapshot(state) {
    var stats = state.stats || {};
    return {
      harvests: stats.harvests || 0,
      harvestUnits: round2(stats.harvestUnits || 0),
      harvestValue: round2(stats.harvestValue || 0),
      seedsSaved: stats.seedsSaved || 0,
      seedsUsed: stats.seedsUsed || 0,
      seedsBought: stats.seedsBought || 0,
      seedStock: totalSeeds(state),
      compostApplied: stats.compostApplied || 0,
      mowings: stats.mowings || 0,
      leavesComposted: stats.leavesComposted || 0,
      woodBeds: stats.woodBeds || 0,
      chipBeds: stats.chipBeds || 0,
      mulchedBeds: stats.mulchedBeds || 0,
      waterUsed: round2((state.water && state.water.used) || 0),
      waterCost: round2((state.water && state.water.cost) || 0)
    };
  }

  function parseResultStats(raw) {
    var src = raw && typeof raw === 'object' ? raw : {};
    var out = {};
    var ints = ['harvests', 'seedsSaved', 'seedsUsed', 'seedsBought', 'seedStock', 'compostApplied', 'mowings', 'leavesComposted', 'woodBeds', 'chipBeds', 'mulchedBeds'];
    for (var i = 0; i < ints.length; i += 1) {
      out[ints[i]] = isFiniteNumber(src[ints[i]]) ? Math.max(0, Math.round(src[ints[i]])) : 0;
    }
    var floats = ['harvestUnits', 'harvestValue', 'waterUsed', 'waterCost'];
    for (var j = 0; j < floats.length; j += 1) {
      out[floats[j]] = isFiniteNumber(src[floats[j]]) ? round2(Math.max(0, src[floats[j]])) : 0;
    }
    return out;
  }

  function finishSeason(state) {
    var parts = scoreState(state);
    var rivals = rivalScores(state.seed);
    var rank = 1;
    for (var i = 0; i < rivals.length; i += 1) {
      if (rivals[i].score > parts.total) {
        rank += 1;
      }
    }
    var prize = PRIZES[rank - 1] || 0;
    state.budget = round2(state.budget + prize);
    var verdict = rank === 1 ? 'win' : (parts.total >= 55 ? 'good' : 'weak');
    state.result = {
      total: parts.total,
      harvest: parts.harvest,
      design: parts.design,
      care: parts.care,
      compliance: parts.compliance,
      harvestValue: state.stats.harvestValue,
      harvestUnits: state.stats.harvestUnits,
      rank: rank,
      rivals: rivals,
      prize: prize,
      verdict: verdict,
      issues: parts.rules.issues,
      productivePercent: parts.rules.productivePercent,
      medals: computeMedals(state, parts),
      stats: statsSnapshot(state)
    };
    state.finished = true;
    return state.result;
  }

  function randomEvent(state, shade) {
    var week = state.week;
    var candidates = [];
    if (state.supply === 'rain' && state.water.capacity > state.water.stored) {
      candidates.push('neighbor_water');
    }
    candidates.push('neighbor_seed_gift');
    if (countStructures(state, 'compost') > 0 && state.compost < MAX_COMPOST) {
      candidates.push('neighbor_compost');
    }
    candidates.push('board_inspection');
    var cropCells = [];
    for (var i = 0; i < state.grid.length; i += 1) {
      if (state.grid[i].kind === 'bed' && state.grid[i].crop) {
        cropCells.push(i);
      }
    }
    if (cropCells.length > 0) {
      candidates.push('snail');
    }
    var pick = Math.floor(rand(state.seed, week, 501) * candidates.length);
    var chosen = candidates[clamp(pick, 0, candidates.length - 1)];
    if (chosen === 'neighbor_water') {
      var add = Math.min(40, state.water.capacity - state.water.stored, Math.max(0, Math.round(30 + rand(state.seed, week, 502) * 20)));
      state.water.stored += add;
      return { code: 'neighbor_water', amount: add };
    }
    if (chosen === 'neighbor_seed_gift') {
      state.budget = round2(state.budget + 8);
      return { code: 'neighbor_seed_gift', amount: 8 };
    }
    if (chosen === 'neighbor_compost') {
      var before = state.compost;
      state.compost = Math.min(MAX_COMPOST, state.compost + 2);
      return { code: 'neighbor_compost', amount: state.compost - before };
    }
    if (chosen === 'board_inspection') {
      var rules = inspectRules(state);
      if (rules.issues.length === 0 && rules.productive >= MIN_PRODUCTIVE_CELLS && state.stats.praise < 3) {
        state.stats.praise += 1;
        return { code: 'board_praise', amount: 2 };
      }
      return { code: 'board_warning' };
    }
    if (chosen === 'snail') {
      var target = cropCells[Math.floor(rand(state.seed, week, 503) * cropCells.length)];
      var cell = state.grid[target];
      var protectedByMix = cell.method === 'mixed';
      var protectedByFlower = hasNeighbor(state, target, function (n) {
        return n.kind === 'bed' && n.crop === 'marigold';
      });
      var birdCount = state.garden && isFiniteNumber(state.garden.birds) ? state.garden.birds : 0;
      if (birdCount >= SNAIL_BIRDS) {
        return { code: 'snail_birds', crop: cell.crop, cell: cellName(target), amount: 0 };
      }
      if (protectedByMix || protectedByFlower || cell.leafMulch) {
        return { code: 'snail_mitigated', crop: cell.crop, cell: cellName(target), amount: 0 };
      }
      cell.health = Math.max(10, cell.health - 15);
      return { code: 'snail_damage', crop: cell.crop, cell: cellName(target), amount: 15 };
    }
    return null;
  }

  function resolveCrops(state) {
    var weather = state.weather;
    var wdef = WEATHER[weather.type] || WEATHER.cloudy;
    var shade = computeShade(state);
    var shortageCells = [];
    var events = [];
    var waterCost = 0;
    var week = state.week;

    for (var i = 0; i < state.grid.length; i += 1) {
      var cell = state.grid[i];
      if (cell.kind !== 'bed') {
        continue;
      }
      state.stats.bedWeeks += 1;
      var def = cropDef(cell);
      if (!def || cell.withered) {
        continue;
      }
      state.stats.plantedWeeks += 1;
      var wasMature = cell.growth >= def.growWeeks;
      var need = waterNeedFor(state, i, weather, shade);
      var shortage = false;
      if (state.supply === 'rain') {
        var take = Math.min(need, state.water.stored);
        state.water.stored = round2(state.water.stored - take);
        if (take + 0.001 < need) {
          shortage = true;
        }
      } else {
        state.water.used = round2(state.water.used + need);
        waterCost += need * TAP_PRICE;
      }
      var sh = shade[i];
      var method = METHODS[cell.method] || METHODS.direct;
      if (shortage) {
        cell.stress += 1;
        cell.health = Math.max(0, cell.health - 15);
        shortageCells.push(i);
      } else {
        var rate = wdef.growth * method.growMul * lightGrowth(def.light, sh);
        if (cell.raised) {
          rate *= 1.08;
        }
        if (nextToGreenhouse(state, i)) {
          rate *= GREENHOUSE_GROW;
        }
        if (cell.health < 40) {
          rate *= 0.8;
        }
        cell.growth = Math.round((cell.growth + rate) * 100) / 100;
        cell.stress = 0;
        cell.health = Math.min(100, cell.health + 2);
        if (wasMature) {
          cell.health = Math.max(35, cell.health - 3);
        }
      }
      if (wdef.storm > 0 && rand(state.seed, week, 2000 + i) < wdef.storm) {
        var damage = cell.method === 'mixed' ? 6 : 12;
        cell.health = Math.max(0, cell.health - damage);
        events.push({ code: 'storm_damage', crop: cell.crop, cell: cellName(i), amount: damage });
      }
      if (cell.crop) {
        state.stats.healthSum += cell.health;
        state.stats.healthSamples += 1;
      }
      if (cell.health <= 0) {
        // The dead plant stays on the bed as a withered skeleton until the
        // player removes it; then the bed can be planted again.
        events.push({ code: 'crop_died', crop: cell.crop, cell: cellName(i) });
        cell.lastFamily = def.family === 'green_manure' ? 'green_manure' : def.family;
        cell.withered = true;
        cell.health = 0;
        cell.stress = 0;
      }
    }

    if (shortageCells.length > 0) {
      state.stats.waterShortageWeeks += 1;
    }
    if (waterCost > 0) {
      waterCost = round2(waterCost);
      state.water.cost = round2(state.water.cost + waterCost);
      state.budget = round2(state.budget - waterCost);
      if (state.budget < 0) {
        state.budget = 0;
      }
    }
    return { shortageCells: shortageCells, events: events, waterCost: waterCost };
  }

  function advanceWeek(state) {
    if (state.finished) {
      return fail('finished');
    }
    var resolvedWeek = state.week;
    var resolvedWeather = { type: state.weather.type, rain: state.weather.rain, temp: state.weather.temp };
    var cropResult = resolveCrops(state);
    var gardenResult = resolveGarden(state);
    var event = randomEvent(state, computeShade(state));
    var events = cropResult.events.slice();
    if (event) {
      events.push(event);
    }
    if (countStructures(state, 'compost') > 0) {
      state.compost = Math.min(MAX_COMPOST, state.compost + 1);
    }
    var historyEntry = {
      week: resolvedWeek,
      weather: resolvedWeather.type,
      events: events.map(function (e) { return e.code; }),
      shortageCount: cropResult.shortageCells.length,
      harvestValue: state.stats.harvestValue
    };
    state.history.push(historyEntry);
    if (state.history.length > 60) {
      state.history.shift();
    }
    if (resolvedWeek >= END_WEEK) {
      var result = finishSeason(state);
      state.weekRain = 0;
      return {
        ok: true,
        finished: true,
        resolvedWeek: resolvedWeek,
        resolvedWeather: resolvedWeather,
        events: events,
        shortageCells: cropResult.shortageCells,
        waterCost: cropResult.waterCost,
        rainCollected: 0,
        leavesGained: gardenResult.leavesGained,
        insects: gardenResult.insects,
        birds: gardenResult.birds,
        newWeek: resolvedWeek,
        newWeather: resolvedWeather,
        result: result
      };
    }
    state.week += 1;
    state.weather = weatherFor(state.seed, state.week);
    var rainCollected = collectRain(state);
    state.weekRain = rainCollected;
    return {
      ok: true,
      finished: false,
      resolvedWeek: resolvedWeek,
      resolvedWeather: resolvedWeather,
      events: events,
      shortageCells: cropResult.shortageCells,
      waterCost: cropResult.waterCost,
      rainCollected: rainCollected,
      leavesGained: gardenResult.leavesGained,
      insects: gardenResult.insects,
      birds: gardenResult.birds,
      newWeek: state.week,
      newWeather: { type: state.weather.type, rain: state.weather.rain, temp: state.weather.temp }
    };
  }

  function upgradeLegacyState(raw) {
    var next = {};
    for (var key in raw) {
      if (Object.prototype.hasOwnProperty.call(raw, key)) {
        next[key] = raw[key];
      }
    }
    var newGrid = [];
    for (var i = 0; i < CELL_COUNT; i += 1) {
      newGrid.push(emptyCell());
    }
    for (var r = 0; r < LEGACY_ROWS; r += 1) {
      for (var c = 0; c < LEGACY_COLS; c += 1) {
        var old = raw.grid[r * LEGACY_COLS + c];
        if (!old || typeof old !== 'object') {
          continue;
        }
        for (var dr = 0; dr < STRUCTURE_SIZE; dr += 1) {
          for (var dc = 0; dc < STRUCTURE_SIZE; dc += 1) {
            var target = newGrid[idxOf(c * STRUCTURE_SIZE + dc, r * STRUCTURE_SIZE + dr)];
            if (old.kind === 'bed') {
              target.kind = 'bed';
              target.raised = Boolean(old.raised);
              target.fertility = clamp(isFiniteNumber(old.fertility) ? Math.round(old.fertility) : 3, 1, 5);
              target.lastFamily = typeof old.lastFamily === 'string' ? old.lastFamily : null;
              target.crop = typeof old.crop === 'string' ? old.crop : null;
              target.method = typeof old.method === 'string' ? old.method : null;
              target.growth = isFiniteNumber(old.growth) ? old.growth : 0;
              target.health = isFiniteNumber(old.health) ? old.health : 100;
              target.stress = isFiniteNumber(old.stress) ? old.stress : 0;
              target.harvested = Boolean(old.harvested);
            } else if (old.kind === 'structure' && STRUCTURES[old.structure]) {
              target.kind = 'structure';
              target.structure = old.structure;
              target.structureAnchor = idxOf(c * STRUCTURE_SIZE, r * STRUCTURE_SIZE);
              target.harvested = Boolean(old.harvested);
            } else if (old.kind === 'lodge') {
              target.kind = 'lodge';
            }
          }
        }
      }
    }
    next.grid = newGrid;
    if (raw.lodge && isInt(raw.lodge.x) && isInt(raw.lodge.y)) {
      var lodge = {};
      for (var lodgeKey in raw.lodge) {
        if (Object.prototype.hasOwnProperty.call(raw.lodge, lodgeKey)) {
          lodge[lodgeKey] = raw.lodge[lodgeKey];
        }
      }
      lodge.x = raw.lodge.x * STRUCTURE_SIZE;
      lodge.y = raw.lodge.y * STRUCTURE_SIZE;
      next.lodge = lodge;
    }
    return next;
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== 'object') {
      return null;
    }
    if (raw.version !== 1) {
      return null;
    }
    if (Array.isArray(raw.grid) && raw.grid.length === LEGACY_CELL_COUNT) {
      raw = upgradeLegacyState(raw);
    }
    if (!isFiniteNumber(raw.seed) || !isInt(raw.week) || raw.week < START_WEEK || raw.week > END_WEEK) {
      return null;
    }
    if (!SUPPLIES.includes(raw.supply) || !isFiniteNumber(raw.budget) || !Array.isArray(raw.grid) || raw.grid.length !== CELL_COUNT) {
      return null;
    }
    var lodge = raw.lodge;
    if (!lodge || !LODGES[lodge.kind] || !isInt(lodge.x) || !isInt(lodge.y)) {
      return null;
    }
    var rotated = Boolean(lodge.rotated);
    var dims = lodgeDims(lodge.kind, rotated);
    if (!canPlaceLodge(lodge.kind, lodge.x, lodge.y, rotated)) {
      return null;
    }
    var base = {
      version: 1,
      seed: Math.floor(raw.seed),
      week: raw.week,
      year: isInt(raw.year) && raw.year >= 1 ? raw.year : 1,
      budget: round2(raw.budget),
      supply: raw.supply,
      lodge: { kind: lodge.kind, x: lodge.x, y: lodge.y, w: dims.w, h: dims.h, rotated: rotated, area: LODGES[lodge.kind].area },
      grid: [],
      weather: weatherFor(Math.floor(raw.seed), raw.week),
      water: { stored: 0, capacity: 0, used: 0, cost: 0 },
      compost: clamp(isFiniteNumber(raw.compost) ? Math.floor(raw.compost) : 0, 0, MAX_COMPOST),
      materials: { leaves: 0, wood: 0, chips: 0 },
      seeds: {},
      garden: { insects: 0, birds: 0 },
      weekRain: 0,
      stats: { harvestValue: 0, harvestUnits: 0, harvests: 0, waterShortageWeeks: 0, quietViolations: 0, praise: 0, healthSum: 0, healthSamples: 0, plantedWeeks: 0, bedWeeks: 0, mowings: 0, compostApplied: 0, woodBeds: 0, chipBeds: 0, mulchedBeds: 0, leavesComposted: 0, seedsSaved: 0, seedsUsed: 0, seedsBought: 0 },
      respectQuietHours: true,
      clock: {
        day: clamp(isInt(raw.clock && raw.clock.day) ? raw.clock.day : 1, 1, DAYS_PER_WEEK),
        hour: clamp(isInt(raw.clock && raw.clock.hour) ? raw.clock.hour : DAY_START_HOUR, 0, DAY_HOURS),
        minute: clamp(isInt(raw.clock && raw.clock.minute) ? raw.clock.minute : 0, 0, 59),
        running: Boolean(raw.clock && raw.clock.running),
        speed: raw.clock && CLOCK_SPEEDS.indexOf(raw.clock.speed) >= 0 ? raw.clock.speed : DEFAULT_SPEED
      },
      history: [],
      finished: Boolean(raw.finished),
      result: null
    };
    if (base.clock.hour >= DAY_HOURS) {
      base.clock.minute = 0;
    }
    var w = raw.weather;
    if (w && WEATHER[w.type] && isFiniteNumber(w.rain) && isFiniteNumber(w.temp)) {
      base.weather = { type: w.type, rain: clamp(Math.round(w.rain), 0, 100), temp: clamp(Math.round(w.temp), -30, 50) };
    }
    if (raw.water && typeof raw.water === 'object') {
      base.water.stored = isFiniteNumber(raw.water.stored) ? round2(Math.max(0, raw.water.stored)) : 0;
      base.water.capacity = isFiniteNumber(raw.water.capacity) ? Math.max(0, Math.round(raw.water.capacity)) : 0;
      base.water.used = isFiniteNumber(raw.water.used) ? round2(Math.max(0, raw.water.used)) : 0;
      base.water.cost = isFiniteNumber(raw.water.cost) ? round2(Math.max(0, raw.water.cost)) : 0;
    }
    if (raw.materials && typeof raw.materials === 'object') {
      base.materials.leaves = clamp(isFiniteNumber(raw.materials.leaves) ? Math.floor(raw.materials.leaves) : 0, 0, MAX_MATERIAL);
      base.materials.wood = clamp(isFiniteNumber(raw.materials.wood) ? Math.floor(raw.materials.wood) : 0, 0, MAX_MATERIAL);
      base.materials.chips = clamp(isFiniteNumber(raw.materials.chips) ? Math.floor(raw.materials.chips) : 0, 0, MAX_MATERIAL);
    }
    if (raw.seeds && typeof raw.seeds === 'object') {
      var seedIds = Object.keys(CROPS);
      for (var si = 0; si < seedIds.length; si += 1) {
        var rawSeed = raw.seeds[seedIds[si]];
        if (isFiniteNumber(rawSeed) && rawSeed > 0) {
          base.seeds[seedIds[si]] = clamp(Math.floor(rawSeed), 0, MAX_SEEDS_PER_CROP);
        }
      }
    }
    if (raw.stats && typeof raw.stats === 'object') {
      var stats = raw.stats;
      base.stats.harvestValue = isFiniteNumber(stats.harvestValue) ? round2(Math.max(0, stats.harvestValue)) : 0;
      base.stats.harvestUnits = isFiniteNumber(stats.harvestUnits) ? round2(Math.max(0, stats.harvestUnits)) : 0;
      base.stats.harvests = isFiniteNumber(stats.harvests) ? Math.max(0, Math.round(stats.harvests)) : 0;
      base.stats.waterShortageWeeks = isFiniteNumber(stats.waterShortageWeeks) ? Math.max(0, Math.round(stats.waterShortageWeeks)) : 0;
      base.stats.quietViolations = isFiniteNumber(stats.quietViolations) ? Math.max(0, Math.round(stats.quietViolations)) : 0;
      base.stats.praise = clamp(isFiniteNumber(stats.praise) ? Math.floor(stats.praise) : 0, 0, 3);
      base.stats.healthSum = isFiniteNumber(stats.healthSum) ? Math.max(0, stats.healthSum) : 0;
      base.stats.healthSamples = isFiniteNumber(stats.healthSamples) ? Math.max(0, Math.round(stats.healthSamples)) : 0;
      base.stats.plantedWeeks = isFiniteNumber(stats.plantedWeeks) ? Math.max(0, Math.round(stats.plantedWeeks)) : 0;
      base.stats.bedWeeks = isFiniteNumber(stats.bedWeeks) ? Math.max(0, Math.round(stats.bedWeeks)) : 0;
      base.stats.mowings = isFiniteNumber(stats.mowings) ? Math.max(0, Math.round(stats.mowings)) : 0;
      base.stats.compostApplied = isFiniteNumber(stats.compostApplied) ? Math.max(0, Math.round(stats.compostApplied)) : 0;
      base.stats.woodBeds = isFiniteNumber(stats.woodBeds) ? Math.max(0, Math.round(stats.woodBeds)) : 0;
      base.stats.chipBeds = isFiniteNumber(stats.chipBeds) ? Math.max(0, Math.round(stats.chipBeds)) : 0;
      base.stats.mulchedBeds = isFiniteNumber(stats.mulchedBeds) ? Math.max(0, Math.round(stats.mulchedBeds)) : 0;
      base.stats.leavesComposted = isFiniteNumber(stats.leavesComposted) ? Math.max(0, Math.round(stats.leavesComposted)) : 0;
      base.stats.seedsSaved = isFiniteNumber(stats.seedsSaved) ? Math.max(0, Math.round(stats.seedsSaved)) : 0;
      base.stats.seedsUsed = isFiniteNumber(stats.seedsUsed) ? Math.max(0, Math.round(stats.seedsUsed)) : 0;
      base.stats.seedsBought = isFiniteNumber(stats.seedsBought) ? Math.max(0, Math.round(stats.seedsBought)) : 0;
    }
    var validCropIds = Object.keys(CROPS);
    for (var i = 0; i < CELL_COUNT; i += 1) {
      var source = raw.grid[i];
      var cell = emptyCell();
      if (source && typeof source === 'object') {
        if (source.kind === 'lodge' || source.kind === 'bed' || source.kind === 'structure') {
          cell.kind = source.kind;
        }
        if (cell.kind === 'grass') {
          if (source.cover === 'meadow' || source.cover === 'lawn') {
            cell.cover = source.cover;
            cell.coverAge = clamp(isFiniteNumber(source.coverAge) ? Math.floor(source.coverAge) : 0, 0, MAX_MATERIAL);
          }
        }
        if (cell.kind === 'bed') {
          cell.raised = Boolean(source.raised);
          cell.leafMulch = Boolean(source.leafMulch);
          cell.bedMaterial = source.bedMaterial === 'wood' || source.bedMaterial === 'chips' ? source.bedMaterial : null;
          cell.fertility = clamp(isFiniteNumber(source.fertility) ? Math.round(source.fertility) : 3, 1, 5);
          if (typeof source.lastFamily === 'string' && (CROP_FAMILIES.includes(source.lastFamily) || source.lastFamily === 'green_manure')) {
            cell.lastFamily = source.lastFamily;
          }
          if (validCropIds.includes(source.crop) && METHODS[source.method] && source.method !== 'green_manure') {
            cell.crop = source.crop;
            cell.method = source.method;
          } else if (source.method === 'green_manure') {
            cell.method = 'green_manure';
          }
          cell.growth = isFiniteNumber(source.growth) ? clamp(source.growth, 0, 200) : 0;
          cell.health = isFiniteNumber(source.health) ? clamp(Math.round(source.health), 0, 100) : 100;
          cell.stress = isFiniteNumber(source.stress) ? Math.max(0, Math.round(source.stress)) : 0;
          cell.withered = Boolean(source.withered) && Boolean(cell.crop || cell.method === 'green_manure');
        } else if (cell.kind === 'structure') {
          if (STRUCTURES[source.structure]) {
            cell.structure = source.structure;
            cell.structureAnchor = isInt(source.structureAnchor) ? source.structureAnchor : i;
          } else {
            cell.kind = 'grass';
          }
          cell.harvested = Boolean(source.harvested);
          cell.pruned = Boolean(source.pruned);
        }
      }
      base.grid.push(cell);
    }
    var expectedLodge = [];
    for (var lr = base.lodge.y; lr < base.lodge.y + base.lodge.h; lr += 1) {
      for (var lc = base.lodge.x; lc < base.lodge.x + base.lodge.w; lc += 1) {
        expectedLodge.push(idxOf(lc, lr));
      }
    }
    for (var g = 0; g < base.grid.length; g += 1) {
      if (expectedLodge.indexOf(g) >= 0) {
        base.grid[g] = emptyCell();
        base.grid[g].kind = 'lodge';
      } else if (base.grid[g].kind === 'lodge') {
        base.grid[g] = emptyCell();
      }
    }
    // Every structure occupies a complete 2 × 2 block. Remove broken blocks.
    for (var si = 0; si < base.grid.length; si += 1) {
      var sc = base.grid[si];
      if (sc.kind !== 'structure') {
        continue;
      }
      var anchorIdx = isInt(sc.structureAnchor) ? sc.structureAnchor : si;
      var anchorOk = anchorIdx >= 0 && anchorIdx < CELL_COUNT;
      var parts = null;
      if (anchorOk) {
        parts = structureCellsAt(colOf(anchorIdx), rowOf(anchorIdx));
        anchorOk = Boolean(parts);
      }
      if (anchorOk) {
        var anchorCell = base.grid[anchorIdx];
        if (!anchorCell || anchorCell.kind !== 'structure' || anchorCell.structure !== sc.structure || anchorCell.structureAnchor !== anchorIdx) {
          anchorOk = false;
        }
      }
      if (anchorOk) {
        for (var pp = 0; pp < parts.length; pp += 1) {
          var partCell = base.grid[parts[pp]];
          if (!partCell || partCell.kind !== 'structure' || partCell.structure !== sc.structure || partCell.structureAnchor !== anchorIdx) {
            anchorOk = false;
            break;
          }
        }
      }
      if (!anchorOk) {
        base.grid[si] = emptyCell();
      }
    }
    base.water.capacity = totalCapacity(base);
    base.water.stored = Math.min(base.water.stored, base.water.capacity);
    if (base.supply === 'tap') {
      base.water.stored = 0;
    }
    var gardenNow = measureGarden(base);
    base.garden = { insects: gardenNow.insects, birds: gardenNow.birds };
    if (raw.result && typeof raw.result === 'object' && base.finished) {
      var r = raw.result;
      var total = isFiniteNumber(r.total) ? clamp(Math.round(r.total), 0, 100) : 0;
      var rank = clamp(isFiniteNumber(r.rank) ? Math.round(r.rank) : 4, 1, 4);
      var rivals = [];
      if (Array.isArray(r.rivals)) {
        for (var q = 0; q < r.rivals.length && q < RIVAL_IDS.length; q += 1) {
          var rv = r.rivals[q];
          if (rv && typeof rv.id === 'string' && isFiniteNumber(rv.score)) {
            rivals.push({ id: RIVAL_IDS.includes(rv.id) ? rv.id : RIVAL_IDS[q], score: clamp(Math.round(rv.score), 0, 100) });
          }
        }
      }
      base.result = {
        total: total,
        harvest: isFiniteNumber(r.harvest) ? clamp(Math.round(r.harvest), 0, 40) : 0,
        design: isFiniteNumber(r.design) ? clamp(Math.round(r.design), 0, 20) : 0,
        care: isFiniteNumber(r.care) ? clamp(Math.round(r.care), 0, 20) : 0,
        compliance: isFiniteNumber(r.compliance) ? clamp(Math.round(r.compliance), 0, 20) : 0,
        harvestValue: isFiniteNumber(r.harvestValue) ? round2(Math.max(0, r.harvestValue)) : 0,
        harvestUnits: isFiniteNumber(r.harvestUnits) ? round2(Math.max(0, r.harvestUnits)) : 0,
        rank: rank,
        rivals: rivals,
        prize: isFiniteNumber(r.prize) ? Math.max(0, Math.round(r.prize)) : 0,
        verdict: r.verdict === 'win' || r.verdict === 'good' || r.verdict === 'weak' ? r.verdict : (rank === 1 ? 'win' : 'good'),
        issues: Array.isArray(r.issues) ? r.issues.filter(function (it) { return it && typeof it.code === 'string'; }).map(function (it) {
          return { code: it.code, count: isFiniteNumber(it.count) ? Math.round(it.count) : 0, percent: isFiniteNumber(it.percent) ? Math.round(it.percent * 10) / 10 : 0 };
        }) : [],
        productivePercent: isFiniteNumber(r.productivePercent) ? Math.round(r.productivePercent * 10) / 10 : 0,
        stats: parseResultStats(r.stats)
      };
    }
    if (base.result) {
      base.result.medals = computeMedals(base, { harvest: base.result.harvest });
    }
    if (base.finished && !base.result) {
      base.finished = false;
    }
    if (Array.isArray(raw.history)) {
      for (var h = 0; h < raw.history.length && h < 60; h += 1) {
        var item = raw.history[h];
        if (item && isInt(item.week) && typeof item.weather === 'string') {
          base.history.push({
            week: item.week,
            weather: WEATHER[item.weather] ? item.weather : 'cloudy',
            events: Array.isArray(item.events) ? item.events.filter(function (e) { return typeof e === 'string'; }).slice(0, 12) : [],
            shortageCount: isFiniteNumber(item.shortageCount) ? Math.max(0, Math.round(item.shortageCount)) : 0,
            harvestValue: isFiniteNumber(item.harvestValue) ? round2(Math.max(0, item.harvestValue)) : 0
          });
        }
      }
    }
    if (base.week >= END_WEEK && !base.finished) {
      base.finished = false;
    }
    return base;
  }

  var api = {
    COLS: COLS,
    ROWS: ROWS,
    CELL_COUNT: CELL_COUNT,
    CELL_AREA: CELL_AREA,
    PARCEL_AREA: PARCEL_AREA,
    LEGACY_CELL_COUNT: LEGACY_CELL_COUNT,
    STRUCTURE_SIZE: STRUCTURE_SIZE,
    BED_FLAT_COST: BED_FLAT_COST,
    BED_RAISED_COST: BED_RAISED_COST,
    BED_CLEAR_COST: BED_CLEAR_COST,
    TILE_DIVISOR: TILE_DIVISOR,
    START_WEEK: START_WEEK,
    END_WEEK: END_WEEK,
    DAYS_PER_WEEK: DAYS_PER_WEEK,
    DAY_HOURS: DAY_HOURS,
    DAY_MINUTES: DAY_MINUTES,
    DAY_START_HOUR: DAY_START_HOUR,
    NOISY_WINDOWS: NOISY_WINDOWS,
    GREENHOUSE_GROW: GREENHOUSE_GROW,
    GREENHOUSE_WINDOW: GREENHOUSE_WINDOW,
    CLOCK_SPEEDS: CLOCK_SPEEDS,
    DEFAULT_SPEED: DEFAULT_SPEED,
    SUN_TIMES: SUN_TIMES,
    SUN_PHASES: SUN_PHASES,
    START_BUDGET: START_BUDGET,
    TAP_FEE: TAP_FEE,
    TAP_PRICE: TAP_PRICE,
    MAX_LODGE_AREA: MAX_LODGE_AREA,
    MAX_COMPOST: MAX_COMPOST,
    MIN_PRODUCTIVE_CELLS: MIN_PRODUCTIVE_CELLS,
    MIN_PRODUCTIVE_PERCENT: MIN_PRODUCTIVE_PERCENT,
    HARVEST_TARGET: HARVEST_TARGET,
    HEDGE_PENALTY: HEDGE_PENALTY,
    QUIET_PENALTY: QUIET_PENALTY,
    UNDERUSE_PENALTY: UNDERUSE_PENALTY,
    MEADOW_COST: MEADOW_COST,
    LAWN_COST: LAWN_COST,
    MOW_COST: MOW_COST,
    MEADOW_BLOOM_WEEKS: MEADOW_BLOOM_WEEKS,
    LAWN_MOW_WEEKS: LAWN_MOW_WEEKS,
    LAWN_FLOWER_WEEKS: LAWN_FLOWER_WEEKS,
    PRUNE_WOOD: PRUNE_WOOD,
    CHIPS_PER_WOOD: CHIPS_PER_WOOD,
    LEAVES_PER_TREE_WEEK: LEAVES_PER_TREE_WEEK,
    LEAVES_PER_COMPOST: LEAVES_PER_COMPOST,
    MAX_MATERIAL: MAX_MATERIAL,
    WOOD_PER_BED: WOOD_PER_BED,
    CHIPS_PER_RAISED_BED: CHIPS_PER_RAISED_BED,
    BED_WOOD_FACTOR: BED_WOOD_FACTOR,
    RAISED_WOOD_FACTOR: RAISED_WOOD_FACTOR,
    RAISED_CHIPS_FACTOR: RAISED_CHIPS_FACTOR,
    YIELD_MEDAL_TARGET: YIELD_MEDAL_TARGET,
    ECO_MEDAL_TARGET: ECO_MEDAL_TARGET,
    AUTARKY_TARGET: AUTARKY_TARGET,
    MEDAL_IDS: MEDAL_IDS,
    SEEDS_PER_HARVEST: SEEDS_PER_HARVEST,
    MAX_SEEDS_PER_CROP: MAX_SEEDS_PER_CROP,
    MEADOW_INSECTS: MEADOW_INSECTS,
    LAWN_INSECTS: LAWN_INSECTS,
    TREE_BIRDS: TREE_BIRDS,
    SNAIL_BIRDS: SNAIL_BIRDS,
    BIRDS_PER_DESIGN: BIRDS_PER_DESIGN,
    MAX_BIRD_DESIGN: MAX_BIRD_DESIGN,
    LODGES: LODGES,
    SUPPLIES: SUPPLIES,
    SEASONS: SEASONS,
    WEATHER: WEATHER,
    CROPS: CROPS,
    CROP_FAMILIES: CROP_FAMILIES,
    METHODS: METHODS,
    STRUCTURES: STRUCTURES,
    RIVAL_IDS: RIVAL_IDS,
    PRIZES: PRIZES,
    idxOf: idxOf,
    colOf: colOf,
    rowOf: rowOf,
    cellName: cellName,
    inBounds: inBounds,
    neighborsOf: neighborsOf,
    seasonForWeek: seasonForWeek,
    sunInfo: sunInfo,
    tickClock: tickClock,
    setClockSpeed: setClockSpeed,
    pauseClock: pauseClock,
    isRoundOpen: isRoundOpen,
    startNextRound: startNextRound,
    weatherFor: weatherFor,
    lodgeDims: lodgeDims,
    canPlaceLodge: canPlaceLodge,
    canPlaceStructure: canPlaceStructure,
    structureAnchorOf: structureAnchorOf,
    createGame: createGame,
    PLANT_STAGES: PLANT_STAGES,
    plantStage: plantStage,
    plantStatus: plantStatus,
    downpipeCell: downpipeCell,
    rainBarrelSpot: rainBarrelSpot,
    totalCapacity: totalCapacity,
    computeShade: computeShade,
    isInWindow: isInWindow,
    isInWindowAt: isInWindowAt,
    nextToGreenhouse: nextToGreenhouse,
    isNoisyTime: isNoisyTime,
    availableMethods: availableMethods,
    methodAllowed: methodAllowed,
    waterNeedFor: waterNeedFor,
    computeYield: computeYield,
    noisyCost: noisyCost,
    clearCost: clearCost,
    buildBed: buildBed,
    bedBaseCost: bedBaseCost,
    countStructures: countStructures,
    buildStructure: buildStructure,
    clearCell: clearCell,
    measureGarden: measureGarden,
    seedCount: seedCount,
    totalSeeds: totalSeeds,
    usesOwnSeed: usesOwnSeed,
    plantCostFor: plantCostFor,
    sowCover: sowCover,
    mowLawn: mowLawn,
    clearCover: clearCover,
    isPruneWindow: isPruneWindow,
    pruneTree: pruneTree,
    chipWood: chipWood,
    compostLeaves: compostLeaves,
    mulchBed: mulchBed,
    plantCrop: plantCrop,
    sowGreenManure: sowGreenManure,
    harvest: harvest,
    applyCompost: applyCompost,
    trimHedge: trimHedge,
    setQuietMode: setQuietMode,
    inspectRules: inspectRules,
    designRaw: designRaw,
    scoreState: scoreState,
    autarkyRaw: autarkyRaw,
    computeMedals: computeMedals,
    rivalScores: rivalScores,
    advanceWeek: advanceWeek,
    isHarvestable: isHarvestable,
    normalizeState: normalizeState
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.SM = root.SM || {};
  root.SM.Core = api;
})(typeof window !== 'undefined' ? window : globalThis);
