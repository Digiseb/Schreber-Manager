/*!
 * Schreber-Manager – Spiellogik (ohne DOM, ohne Zeichnen)
 * Copyright (c) 2026 Schreber-Manager Contributors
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
  var BED_FLAT_COST = 0;
  var BED_RAISED_COST = 17.5;
  var BED_CLEAR_COST = 2;
  var TILE_DIVISOR = 4;
  var START_WEEK = 10;
  var END_WEEK = 52;
  var DAYS_PER_WEEK = 7;
  var DAY_HOURS = 24;
  var DAY_MINUTES = DAY_HOURS * 60;
  var DAY_SECONDS = DAY_MINUTES * 60;
  // Speed = game seconds per real second: real time, one minute, one hour or one day.
  var SPEED_REALTIME = 1;
  var SPEED_MINUTE = 60;
  var SPEED_HOUR = 3600;
  var SPEED_DAY = DAY_SECONDS;
  var CLOCK_SPEEDS = [SPEED_REALTIME, SPEED_MINUTE, SPEED_HOUR, SPEED_DAY];
  var DEFAULT_SPEED = SPEED_REALTIME;
  var SPEED_TEXT_KEYS = {};
  SPEED_TEXT_KEYS[SPEED_REALTIME] = 'sun.speedRealtime';
  SPEED_TEXT_KEYS[SPEED_MINUTE] = 'sun.speedMinute';
  SPEED_TEXT_KEYS[SPEED_HOUR] = 'sun.speedHour';
  SPEED_TEXT_KEYS[SPEED_DAY] = 'sun.speedDay';
  var START_BUDGET = 700;
  var BUDGET_PERIOD_WEEKS = 4;
  var BUDGET_PRESETS = {
    saving: { start: 350, monthly: 40 },
    hobby: { start: 700, monthly: 100 },
    rich: { start: 1600, monthly: 250 }
  };
  var CUSTOM_BUDGET_MIN = 0;
  var CUSTOM_BUDGET_MAX = 5000;
  var CUSTOM_MONTHLY_MAX = 1000;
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
  var FIRST_WEEK_GOAL_KEYS = ['bed', 'plant', 'water', 'day', 'week'];
  var NOISY_WINDOWS = [[8, 13], [15, 20]];
  var GREENHOUSE_GROW = 1.08;
  var GREENHOUSE_WINDOW = 2;
  // Inside the greenhouse: like a raised bed, no rain, stronger sun.
  var GREENHOUSE_WATER = 1.15;
  var GREENHOUSE_SUN_SHARE = 0.7;
  var GREENHOUSE_SUN_GROW = 0.25;
  var GREENHOUSE_SUN_WATER = 0.30;
  var GREENHOUSE_GOOD_GROW = 1.15;
  var GREENHOUSE_GOOD_YIELD = 1.10;
  var GREENHOUSE_BAD_GROW = 0.9;
  var GREENHOUSE_BAD_YIELD = 0.9;
  var GREENHOUSE_MAX_TILES = 10;
  var GREENHOUSE_MIN_TILES = 1;
  var HEDGE_PENALTY = 4;
  var QUIET_PENALTY = 3;
  var UNDERUSE_PENALTY = 8;
  // One third rule: at most one third sealed, at most one third leisure,
  // at least one third growing area.
  var MAX_SEALED_CELLS = Math.floor(CELL_COUNT / 3);
  var MAX_LEISURE_CELLS = Math.floor(CELL_COUNT / 3);
  var IRRIGATION_WATER_FACTOR = 0.85;
  var SPRINKLER_RANGE = 2;
  var PATH_MATERIALS = {
    concrete: { cost: 6, removeCost: 2, sealed: true },
    slabs: { cost: 5, removeCost: 2, sealed: true },
    gravel: { cost: 4, removeCost: 1, sealed: false }
  };
  var IRRIGATION_TYPES = {
    hose: { cost: 3, removeCost: 1 },
    pipe: { cost: 6, removeCost: 2 }
  };
  // Market opening hours: the hardware store and the plant market are open
  // Monday to Saturday from 9:00 to 18:00 (closing at 18:00 sharp) and closed
  // on Sunday. clock.day: 1 = Monday ... 7 = Sunday.
  var SHOP_OPEN_HOUR = 9;
  var SHOP_CLOSE_HOUR = 18;
  var SHOP_DAYS = [1, 2, 3, 4, 5, 6];
  // Tools wear slowly with every use. Used tools start with less condition.
  // The hardware store sells only new tools; used tools are lent for a limited
  // number of game days for a small loan fee. usedCost is the second-hand value
  // (classifieds, spares, insurance claim).
  var USED_TOOL_CONDITION = 40;
  var LOAN_DAYS = 14;
  var TOOLS = {
    spade: { newCost: 18, usedCost: 8, loanFee: 2, wear: 0.25, icon: '⛏️' },
    rake: { newCost: 12, usedCost: 5, loanFee: 1, wear: 0.2, icon: '🧹' },
    wheelbarrow: { newCost: 35, usedCost: 16, loanFee: 4, wear: 0.3, icon: '🛒' },
    shears: { newCost: 15, usedCost: 7, loanFee: 2, wear: 0.4, icon: '✂️' },
    saw: { newCost: 20, usedCost: 9, loanFee: 2, wear: 0.5, icon: '🪚' },
    mower: { newCost: 60, usedCost: 28, loanFee: 6, wear: 0.35, icon: '🚜' }
  };

  function emptyTools() {
    var tools = {};
    var ids = Object.keys(TOOLS);
    for (var i = 0; i < ids.length; i += 1) {
      tools[ids[i]] = { owned: false, condition: 0, quality: null, broken: false, loanDays: 0 };
    }
    return tools;
  }

  function starterTools(quality) {
    var tools = emptyTools();
    var ids = Object.keys(TOOLS);
    var q = quality === 'used' ? 'used' : 'new';
    for (var i = 0; i < ids.length; i += 1) {
      tools[ids[i]] = { owned: true, condition: q === 'used' ? USED_TOOL_CONDITION : 100, quality: q, broken: false, loanDays: 0 };
    }
    return tools;
  }

  function requireTool(state, id) {
    var t = state.tools && state.tools[id];
    if (!t || !t.owned) {
      return { ok: false, error: t && t.broken ? 'toolBroken' : 'toolMissing', tool: id };
    }
    return null;
  }

  // Index of the matching spare with the highest condition, or -1.
  function bestSpareIndex(state, id) {
    if (!state || !Array.isArray(state.spares)) {
      return -1;
    }
    var best = -1;
    for (var i = 0; i < state.spares.length; i += 1) {
      var spare = state.spares[i];
      if (spare && spare.id === id && isFiniteNumber(spare.condition) && (best < 0 || spare.condition > state.spares[best].condition)) {
        best = i;
      }
    }
    return best;
  }

  function wearTools(state, ids) {
    var broke = null;
    if (!state.tools) {
      return null;
    }
    for (var i = 0; i < ids.length; i += 1) {
      var id = ids[i];
      var t = state.tools[id];
      var def = TOOLS[id];
      if (!t || !t.owned || !def) {
        continue;
      }
      var wear = def.wear * (lodgeInterior(state).workbench ? 0.75 : 1);
      t.condition = round2(Math.max(0, t.condition - wear));
      if (t.condition <= 0) {
        if (t.loanDays > 0) {
          // A borrowed tool breaks and goes back to the shop: no claim, no spare.
          state.tools[id] = { owned: false, condition: 0, quality: null, broken: false, loanDays: 0 };
          if (!broke) {
            broke = id;
          }
          continue;
        }
        var claim = 0;
        if (insuranceActive(state, 'theft')) {
          claim = round2(def.usedCost * INSURANCE_COVER);
          state.budget = round2(state.budget + claim);
        }
        var spareIndex = bestSpareIndex(state, id);
        if (spareIndex >= 0) {
          var spare = sparesOf(state).splice(spareIndex, 1)[0];
          state.tools[id] = { owned: true, condition: spare.condition, quality: 'used', broken: false, claim: claim };
        } else {
          t.owned = false;
          t.broken = true;
          t.condition = 0;
          t.claim = claim;
        }
        if (!broke) {
          broke = id;
        }
      }
    }
    return broke;
  }

  function buyTool(state, id, quality) {
    var blocked = requireShopOpen(state);
    if (blocked) {
      return blocked;
    }
    var def = TOOLS[id];
    if (!def) {
      return fail('unknown');
    }
    if (!state.tools) {
      state.tools = emptyTools();
    }
    if (quality === 'used') {
      return fail('toolNotForSale');
    }
    var current = state.tools[id];
    if (current && current.owned) {
      return fail('toolAlreadyOwned');
    }
    if (lodgeUsedSlots(state, 1, null) > lodgeFloorSlots(state)) {
      return fail('noLodgeSpace');
    }
    var cost = def.newCost;
    if (!canAfford(state, cost)) {
      return fail('noMoney');
    }
    spend(state, cost, false);
    state.tools[id] = { owned: true, condition: 100, quality: 'new', broken: false, loanDays: 0 };
    return { ok: true, kind: 'tool', tool: id, quality: 'new', cost: cost, condition: state.tools[id].condition };
  }

  // Lend a used tool from the hardware store for LOAN_DAYS game days. It works
  // like an owned tool during the loan and goes back automatically afterwards.
  function borrowTool(state, id) {
    var blocked = requireShopOpen(state);
    if (blocked) {
      return blocked;
    }
    var def = TOOLS[id];
    if (!def) {
      return fail('unknown');
    }
    if (!state.tools) {
      state.tools = emptyTools();
    }
    var current = state.tools[id];
    if (current && current.owned) {
      return fail('toolAlreadyOwned');
    }
    if (lodgeUsedSlots(state, 1, null) > lodgeFloorSlots(state)) {
      return fail('noLodgeSpace');
    }
    var fee = def.loanFee || 0;
    if (!canAfford(state, fee)) {
      return fail('noMoney');
    }
    spend(state, fee, false);
    state.tools[id] = { owned: true, condition: USED_TOOL_CONDITION, quality: 'used', broken: false, loanDays: LOAN_DAYS };
    return { ok: true, kind: 'toolLoan', tool: id, quality: 'used', cost: fee, days: LOAN_DAYS, condition: USED_TOOL_CONDITION };
  }

  // Count down running tool loans by a number of days. Returns the tools that
  // reached the end of their loan and went back to the hardware store.
  function advanceLoans(state, days) {
    var returned = [];
    if (!state || !state.tools || !isFiniteNumber(days) || days <= 0) {
      return returned;
    }
    var ids = Object.keys(TOOLS);
    for (var i = 0; i < ids.length; i += 1) {
      var t = state.tools[ids[i]];
      if (!t || !t.owned || !(t.loanDays > 0)) {
        continue;
      }
      t.loanDays = Math.max(0, t.loanDays - days);
      if (t.loanDays === 0) {
        state.tools[ids[i]] = { owned: false, condition: 0, quality: null, broken: false, loanDays: 0 };
        returned.push(ids[i]);
      }
    }
    return returned;
  }
  function buyLodgeItem(state, itemId) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    var def = LODGE_ITEMS[itemId];
    if (!def || !state.lodge) {
      return fail('unknown');
    }
    if (!state.lodge.interior) {
      state.lodge.interior = emptyInterior();
    }
    var interior = state.lodge.interior;
    if (interior[itemId]) {
      return fail('itemOwned');
    }
    if (lodgeUsedSlots(state, 0, itemId) > lodgeFloorSlots(state)) {
      return fail('noLodgeSpace');
    }
    var needItem = goodFailure(state, 'lodge_' + itemId, 1);
    if (needItem) {
      return needItem;
    }
    takeGood(state, 'lodge_' + itemId);
    interior[itemId] = true;
    return { ok: true, kind: 'lodgeItem', item: itemId, cost: 0, used: lodgeUsedSlots(state), slots: lodgeFloorSlots(state) };
  }

  // Cost to restore a tool to 100 % condition at the workbench: 40 % of the
  // new price for the missing condition, at least 0.50 €.
  function toolRepairCost(toolId, condition) {
    var def = TOOLS[toolId];
    if (!def) {
      return 0;
    }
    var cond = clamp(isFiniteNumber(condition) ? condition : 0, 0, 100);
    var missing = 100 - cond;
    if (missing <= 0) {
      return 0;
    }
    return Math.max(0.5, round2(def.newCost * 0.4 * missing / 100));
  }

  function repairTool(state, toolId) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    var def = TOOLS[toolId];
    if (!def) {
      return fail('unknown');
    }
    if (!state.lodge || !lodgeInterior(state).workbench) {
      return fail('noWorkbench');
    }
    if (!state.tools) {
      state.tools = emptyTools();
    }
    var ts = state.tools[toolId];
    if (!ts || (!ts.owned && !ts.broken)) {
      return fail('toolMissing');
    }
    if (ts.loanDays > 0) {
      return fail('toolLoaned');
    }
    if (ts.owned && ts.condition >= 100) {
      return fail('toolFull');
    }
    var condition = ts.owned ? ts.condition : 0;
    var cost = toolRepairCost(toolId, condition);
    // A broken tool was not counted as owned, so it needs a free floor slot again.
    if (!ts.owned && lodgeUsedSlots(state, 1, null) > lodgeFloorSlots(state)) {
      return fail('noLodgeSpace');
    }
    var quality = ts.quality === 'new' ? 'new' : 'used';
    state.tools[toolId] = { owned: true, condition: 100, quality: quality, broken: false, loanDays: 0 };
    return { ok: true, kind: 'repairedTool', tool: toolId, cost: 0, condition: 100, quality: quality };
  }

  // Next free rectangle for a shed extension (up to 24 m²). Adds one 8 m²
  // step to the right/below first, else to the left/above.
  function lodgeExpansionPlan(state) {
    if (!state || !state.lodge) {
      return null;
    }
    var target = nextLodgeKind(state.lodge.kind);
    if (!target) {
      return null;
    }
    var dims = lodgeDims(target, state.lodge.rotated);
    var x = state.lodge.x;
    var y = state.lodge.y;
    var w = state.lodge.w;
    var h = state.lodge.h;
    var dw = dims.w - w;
    var dh = dims.h - h;
    if (dw <= 0 && dh <= 0) {
      return null;
    }
    var attempts = [];
    if (dw > 0) {
      attempts.push({ nx: x, ny: y, c0: x + w, c1: x + dims.w - 1, r0: y, r1: y + h - 1 });
      attempts.push({ nx: x - dw, ny: y, c0: x - dw, c1: x - 1, r0: y, r1: y + h - 1 });
    }
    if (dh > 0) {
      attempts.push({ nx: x, ny: y, c0: x, c1: x + w - 1, r0: y + h, r1: y + dims.h - 1 });
      attempts.push({ nx: x, ny: y - dh, c0: x, c1: x + w - 1, r0: y - dh, r1: y - 1 });
    }
    for (var a = 0; a < attempts.length; a += 1) {
      var plan = attempts[a];
      if (plan.nx < 0 || plan.ny < 0 || plan.nx + dims.w > COLS || plan.ny + dims.h > ROWS) {
        continue;
      }
      var cells = [];
      var free = true;
      for (var r = plan.r0; r <= plan.r1 && free; r += 1) {
        for (var c = plan.c0; c <= plan.c1; c += 1) {
          var cell = state.grid[idxOf(c, r)];
          if (!cell || cell.kind !== 'grass' || cell.cover) {
            free = false;
            break;
          }
          cells.push(idxOf(c, r));
        }
      }
      if (free) {
        return { kind: target, x: plan.nx, y: plan.ny, w: dims.w, h: dims.h, area: LODGES[target].area, cells: cells };
      }
    }
    return null;
  }

  function expandLodge(state) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
    }
    if (!state.lodge || state.lodge.area >= MAX_LODGE_AREA || !nextLodgeKind(state.lodge.kind)) {
      return fail('lodgeMaxArea');
    }
    var plan = lodgeExpansionPlan(state);
    if (!plan) {
      return fail('lodgeExpandBlocked');
    }
    var needExpand = goodFailure(state, 'lodge_expand', 1);
    if (needExpand) {
      return needExpand;
    }
    takeGood(state, 'lodge_expand');
    // The plan only picks free grass without ground cover, so the new cells
    // only need the lodge kind.
    for (var i = 0; i < plan.cells.length; i += 1) {
      state.grid[plan.cells[i]].kind = 'lodge';
    }
    state.lodge.kind = plan.kind;
    state.lodge.x = plan.x;
    state.lodge.y = plan.y;
    state.lodge.w = plan.w;
    state.lodge.h = plan.h;
    state.lodge.area = plan.area;
    state.water.capacity = totalCapacity(state);
    return { ok: true, kind: 'lodgeExpanded', lodgeKind: plan.kind, area: plan.area, cost: 0, cells: plan.cells };
  }

  function toggleRest(state) {
    if (!state || state.finished) {
      return fail('finished');
    }
    if (!state.lodge || !lodgeInterior(state).sofa) {
      return fail('noSofa');
    }
    if (state.lodge.resting) {
      state.lodge.resting = false;
      return { ok: true, kind: 'restStopped' };
    }
    state.lodge.resting = true;
    if (state.clock) {
      state.clock.running = true;
      state.clock.speed = SPEED_REALTIME;
    }
    return { ok: true, kind: 'restStarted' };
  }

  // Resting on the couch heals living crops by 1 health per full game hour.
  function applyRestHeal(state, seconds) {
    if (!state || !state.lodge || !state.lodge.resting) {
      return 0;
    }
    var acc = (isFiniteNumber(state.lodge.restSeconds) ? state.lodge.restSeconds : 0) + Math.max(0, seconds || 0);
    var hours = Math.floor(acc / 3600);
    state.lodge.restSeconds = acc % 3600;
    if (hours <= 0) {
      return 0;
    }
    for (var i = 0; i < state.grid.length; i += 1) {
      var cell = state.grid[i];
      if (cell.kind === 'bed' && cell.crop && !cell.withered) {
        cell.health = Math.min(100, cell.health + hours);
      }
    }
    return hours;
  }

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
  var SNAIL_DAMAGE = 12;
  var SNAIL_INVASION_WEEKS = 2;
  var SLUG_PELLETS_COST = 12;
  var CABBAGE_PEST_DAMAGE = 12;
  var WHITEWASH_COST = 4;
  var BED_COVERS = {
    net: { cost: 6, icon: '🥅' },
    tarp: { cost: 8, icon: '🛡️' }
  };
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
  // A lodge can grow step by step (shed extension) up to 24 m². Each step
  // adds 8 m². Interior items and tools need floor slots; the tool rack holds
  // up to four tools and frees their individual floor slots.
  var LODGE_EXPAND_COST = 160;
  var LODGE_SEED_BONUS = 10;
  var LODGE_TOOL_RACK_CAPACITY = 4;
  var LODGE_ITEMS = {
    toolRack: { cost: 45, icon: '🧰' },
    seedRack: { cost: 35, icon: '🌱' },
    workbench: { cost: 55, icon: '🔨' },
    sofa: { cost: 70, icon: '🛋️' }
  };
  var LODGE_ITEM_IDS = Object.keys(LODGE_ITEMS);
  function emptyInterior() {
    return { toolRack: false, seedRack: false, workbench: false, sofa: false };
  }
  function normalizeInterior(source) {
    var interior = emptyInterior();
    if (source && typeof source === 'object') {
      for (var i = 0; i < LODGE_ITEM_IDS.length; i += 1) {
        interior[LODGE_ITEM_IDS[i]] = Boolean(source[LODGE_ITEM_IDS[i]]);
      }
    }
    return interior;
  }
  function lodgeInterior(state) {
    if (!state || !state.lodge || !state.lodge.interior) {
      return emptyInterior();
    }
    return state.lodge.interior;
  }
  function lodgeFloorSlots(state) {
    var area = state && state.lodge && isFiniteNumber(state.lodge.area) ? state.lodge.area : 0;
    return Math.floor(area / 2) + 2;
  }
  function ownedToolIds(state) {
    var ids = Object.keys(TOOLS);
    var owned = [];
    for (var i = 0; i < ids.length; i += 1) {
      if (state && state.tools && state.tools[ids[i]] && state.tools[ids[i]].owned) {
        owned.push(ids[i]);
      }
    }
    return owned;
  }
  // Floor slots used now, optionally with one more tool or one more item.
  function lodgeUsedSlots(state, extraTool, extraItem) {
    var interior = lodgeInterior(state);
    var spares = state && Array.isArray(state.spares) ? state.spares.length : 0;
    var owned = ownedToolIds(state).length + spares + (extraTool || 0);
    var items = 0;
    var rack = Boolean(interior.toolRack);
    for (var i = 0; i < LODGE_ITEM_IDS.length; i += 1) {
      if (interior[LODGE_ITEM_IDS[i]]) {
        items += 1;
      }
    }
    if (extraItem && LODGE_ITEMS[extraItem] && !interior[extraItem]) {
      items += 1;
      if (extraItem === 'toolRack') {
        rack = true;
      }
    }
    var onFloor = rack ? Math.max(0, owned - LODGE_TOOL_RACK_CAPACITY) : owned;
    return items + onFloor;
  }
  function toolStorage(state, id) {
    var ts = state && state.tools && state.tools[id];
    if (!ts || !ts.owned) {
      return null;
    }
    var owned = ownedToolIds(state);
    if (lodgeInterior(state).toolRack && owned.indexOf(id) >= 0 && owned.indexOf(id) < LODGE_TOOL_RACK_CAPACITY) {
      return 'rack';
    }
    return 'floor';
  }
  function nextLodgeKind(kind) {
    if (kind === 'small') {
      return 'medium';
    }
    if (kind === 'medium') {
      return 'large';
    }
    return null;
  }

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

  // sunShare is the part of daylight with direct sunshine. It sets the weekly
  // sun hours together with the season's day length.
  // Weekly weather also carries sunHours and daylightHours; old saves get
  // these values recalculated from seed and week when they are missing.
  var WEATHER = {
    sunny: { growth: 1.05, waterMul: 1.0, storm: 0, minRain: 0, maxRain: 0, baseTemp: 22, sunShare: 0.82 },
    cloudy: { growth: 0.9, waterMul: 0.75, storm: 0, minRain: 0, maxRain: 0, baseTemp: 17, sunShare: 0.32 },
    rain: { growth: 1.0, waterMul: 0.35, storm: 0, minRain: 8, maxRain: 24, baseTemp: 15, sunShare: 0.18 },
    heat: { growth: 1.12, waterMul: 1.65, storm: 0, minRain: 0, maxRain: 0, baseTemp: 31, sunShare: 0.86 },
    storm: { growth: 0.85, waterMul: 0.4, storm: 0.12, minRain: 15, maxRain: 35, baseTemp: 16, sunShare: 0.3 },
    dry: { growth: 0.95, waterMul: 1.3, storm: 0, minRain: 0, maxRain: 0, baseTemp: 24, sunShare: 0.8 }
  };
  var LIGHT_PROFILES = ['sun', 'partial', 'shade'];
  var SHADE_SAMPLE_STEP = 0.5;
  var LIGHT_HEALTH_THRESHOLD = 0.78;
  var HEAT_STRESS_HEALTH = { low: 10, mid: 6, high: 3 };
  var COLD_THRESHOLD = 8;
  var COLD_STRESS_HEALTH = 6;

  var WEATHER_WEIGHTS = {
    spring: { sunny: 0.28, cloudy: 0.22, rain: 0.3, heat: 0.03, storm: 0.05, dry: 0.12 },
    summer: { sunny: 0.36, cloudy: 0.1, rain: 0.16, heat: 0.16, storm: 0.07, dry: 0.15 },
    autumn: { sunny: 0.2, cloudy: 0.28, rain: 0.3, heat: 0, storm: 0.08, dry: 0.14 },
    winter: { sunny: 0.15, cloudy: 0.45, rain: 0.25, heat: 0, storm: 0.08, dry: 0.07 }
  };

  var CROP_FAMILIES = ['root', 'leafy', 'brassica', 'fruiting', 'legume', 'herb', 'flower'];

  var CROPS = {
    radish: { family: 'root', growWeeks: 4, windows: [[10, 36]], baseYield: 10, points: 2, water: 10, light: 'partial', heat: 'low', direct: true, seedling: false, heavyFeeder: false, icon: '🔴' },
    lettuce: { family: 'leafy', growWeeks: 6, windows: [[12, 34]], baseYield: 8, points: 2, water: 14, light: 'shade', heat: 'low', direct: true, seedling: true, heavyFeeder: false, icon: '🥬' },
    spinach: { family: 'leafy', growWeeks: 7, windows: [[10, 18], [34, 40]], baseYield: 8, points: 2, water: 13, light: 'shade', heat: 'low', direct: true, seedling: false, heavyFeeder: false, icon: '🍃' },
    carrot: { family: 'root', growWeeks: 14, windows: [[12, 28]], baseYield: 12, points: 2, water: 12, light: 'sun', heat: 'mid', direct: true, seedling: false, heavyFeeder: false, icon: '🥕' },
    potato: { family: 'root', growWeeks: 16, windows: [[12, 20]], baseYield: 16, points: 1, water: 16, light: 'sun', heat: 'mid', direct: true, seedling: false, heavyFeeder: true, icon: '🥔' },
    tomato: { family: 'fruiting', growWeeks: 12, windows: [[16, 23]], baseYield: 12, points: 3, water: 22, light: 'sun', heat: 'high', direct: false, seedling: true, heavyFeeder: true, icon: '🍅' },
    cucumber: { family: 'fruiting', growWeeks: 10, windows: [[18, 24]], baseYield: 10, points: 3, water: 22, light: 'sun', heat: 'mid', direct: false, seedling: true, heavyFeeder: true, icon: '🥒' },
    zucchini: { family: 'fruiting', growWeeks: 9, windows: [[18, 25]], baseYield: 12, points: 2, water: 22, light: 'sun', heat: 'mid', direct: true, seedling: true, heavyFeeder: true, icon: '🥒' },
    bush_bean: { family: 'legume', growWeeks: 10, windows: [[19, 27]], baseYield: 10, points: 2, water: 16, light: 'sun', heat: 'mid', direct: true, seedling: false, heavyFeeder: false, icon: '🫛' },
    pea: { family: 'legume', growWeeks: 12, windows: [[11, 16]], baseYield: 9, points: 2, water: 13, light: 'partial', heat: 'low', direct: true, seedling: false, heavyFeeder: false, icon: '🟢' },
    onion: { family: 'root', growWeeks: 16, windows: [[12, 16]], baseYield: 10, points: 2, water: 10, light: 'sun', heat: 'mid', direct: false, seedling: true, heavyFeeder: false, icon: '🧅' },
    kohlrabi: { family: 'brassica', growWeeks: 9, windows: [[13, 26]], baseYield: 8, points: 2, water: 15, light: 'sun', heat: 'mid', direct: false, seedling: true, heavyFeeder: true, icon: '🥦' },
    pumpkin: { family: 'fruiting', growWeeks: 16, windows: [[19, 24]], baseYield: 16, points: 3, water: 26, light: 'sun', heat: 'high', direct: false, seedling: true, heavyFeeder: true, icon: '🎃' },
    herbs: { family: 'herb', growWeeks: 6, windows: [[15, 28]], baseYield: 6, points: 3, water: 8, light: 'partial', heat: 'mid', direct: true, seedling: true, heavyFeeder: false, icon: '🌿' },
    marigold: { family: 'flower', growWeeks: 8, windows: [[15, 28]], baseYield: 5, points: 2, water: 10, light: 'partial', heat: 'high', direct: true, seedling: true, heavyFeeder: false, icon: '🌼' },
    physalis: { family: 'fruiting', growWeeks: 11, windows: [[15, 24]], baseYield: 10, points: 3, water: 18, light: 'sun', heat: 'high', direct: false, seedling: true, heavyFeeder: true, icon: '🟠', special: true, seedPrice: 1.2 },
    chili: { family: 'fruiting', growWeeks: 10, windows: [[17, 25]], baseYield: 8, points: 3, water: 16, light: 'sun', heat: 'high', direct: false, seedling: true, heavyFeeder: true, icon: '🌶️', special: true, seedPrice: 1.2 }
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
    rain_barrel: { cost: 35, removeCost: 10, beauty: 1, icon: '🛢️', capacity: 300 },
    water_tank: { cost: 90, removeCost: 20, beauty: 2, icon: '💧', capacity: 1000 },
    greenhouse: { cost: 15, tileCost: 15, removeCost: 5, beauty: 3, icon: '🪟', maxTiles: GREENHOUSE_MAX_TILES, minTiles: GREENHOUSE_MIN_TILES },
    sprinkler: { cost: 25, removeCost: 8, beauty: 1, icon: '💦' }
  };

  // Goods sold in the hardware store and kept in stock until a garden or
  // lodge action uses them. Garden and lodge actions never spend money; they
  // only use what is in stock.
  var GOODS = {
    raised_bed: { cost: BED_RAISED_COST, category: 'build', nameKey: 'good.raised_bed', icon: '🪴' },
    greenhouse_tile: { cost: STRUCTURES.greenhouse.tileCost, category: 'build', nameKey: 'good.greenhouse_tile', icon: '🪟' },
    lodge_expand: { cost: LODGE_EXPAND_COST, category: 'lodge', nameKey: 'good.lodge_expand', icon: '🏠' },
    lime: { cost: WHITEWASH_COST, category: 'care', nameKey: 'good.lime', icon: '🪣' },
    slug_pellets: { cost: SLUG_PELLETS_COST, category: 'care', nameKey: 'good.slug_pellets', icon: '🐌' },
    green_manure_seed: { cost: METHODS.green_manure.cost, category: 'care', nameKey: 'good.green_manure_seed', icon: '🌿' },
    meadow_seed: { cost: MEADOW_COST, category: 'care', nameKey: 'good.meadow_seed', icon: '🌼' },
    lawn_seed: { cost: LAWN_COST, category: 'care', nameKey: 'good.lawn_seed', icon: '🌱' },
    pantry_food: { cost: 8, category: 'care', nameKey: 'good.pantry_food', icon: '🥫', pack: 5 },
    pantry_drinks: { cost: 5, category: 'care', nameKey: 'good.pantry_drinks', icon: '🧃', pack: 5 }
  };
  (function fillGoods() {
    function own(obj, key) {
      return Object.prototype.hasOwnProperty.call(obj, key);
    }
    var id;
    for (id in PATH_MATERIALS) {
      if (own(PATH_MATERIALS, id)) {
        GOODS['path_' + id] = { cost: PATH_MATERIALS[id].cost, category: 'build', nameKey: 'path.' + id, icon: '🧱' };
      }
    }
    for (id in IRRIGATION_TYPES) {
      if (own(IRRIGATION_TYPES, id)) {
        GOODS[id] = { cost: IRRIGATION_TYPES[id].cost, category: 'build', nameKey: 'irrigation.' + id, icon: id === 'hose' ? '🪢' : '⚙️' };
      }
    }
    for (id in STRUCTURES) {
      if (own(STRUCTURES, id) && id !== 'rain_barrel' && id !== 'greenhouse' && STRUCTURES[id].buildable !== false) {
        GOODS['structure_' + id] = { cost: STRUCTURES[id].cost, category: 'build', nameKey: 'structure.' + id, icon: STRUCTURES[id].icon };
      }
    }
    for (id in LODGE_ITEMS) {
      if (own(LODGE_ITEMS, id)) {
        GOODS['lodge_' + id] = { cost: LODGE_ITEMS[id].cost, category: 'lodge', nameKey: 'lodge.item.' + id, icon: LODGE_ITEMS[id].icon };
      }
    }
    for (id in BED_COVERS) {
      if (own(BED_COVERS, id)) {
        GOODS[id] = { cost: BED_COVERS[id].cost, category: 'care', nameKey: 'bedCover.' + id, icon: BED_COVERS[id].icon };
      }
    }
  })();
  var GOOD_CATEGORIES = ['build', 'lodge', 'care'];
  var MAX_GOODS = 999;

  function goodsOf(state) {
    if (!state.goods || typeof state.goods !== 'object') {
      state.goods = {};
    }
    return state.goods;
  }

  function goodCount(state, id) {
    if (!id || !state || !state.goods || typeof state.goods !== 'object') {
      return 0;
    }
    var value = state.goods[id];
    return isFiniteNumber(value) && value > 0 ? Math.floor(value) : 0;
  }

  function addGood(state, id, count) {
    if (!state || !id || !GOODS[id]) {
      return;
    }
    var g = goodsOf(state);
    g[id] = clamp(goodCount(state, id) + (isFiniteNumber(count) ? count : 1), 0, MAX_GOODS);
  }

  function takeGood(state, id, count) {
    if (!state || !id || !GOODS[id]) {
      return;
    }
    var g = goodsOf(state);
    g[id] = clamp(goodCount(state, id) - (isFiniteNumber(count) ? count : 1), 0, MAX_GOODS);
  }

  function goodFailure(state, id, need) {
    var want = need || 1;
    var have = goodCount(state, id);
    if (have >= want) {
      return null;
    }
    return { ok: false, error: 'missingGood', good: id, need: want, have: have };
  }

  function buyGood(state, id) {
    var blocked = requireShopOpen(state);
    if (blocked) {
      return blocked;
    }
    var def = GOODS[id];
    if (!def) {
      return fail('unknown');
    }
    if (!canAfford(state, def.cost)) {
      return fail('noMoney');
    }
    spend(state, def.cost, false);
    var g = goodsOf(state);
    g[id] = clamp(goodCount(state, id) + (def.pack || 1), 0, MAX_GOODS);
    return { ok: true, kind: 'good', good: id, cost: def.cost, stock: g[id], pack: def.pack || 1 };
  }

  var RIVAL_IDS = ['r1', 'r2', 'r3'];
  var RIVAL_BASE = [43, 55, 67];
  var PRIZES = [120, 60, 30, 0];

  var CAMPAIGN_IDS = ['tutorial', 'rescue', 'optimal', 'rebuild', 'drought'];
  var CAMPAIGNS = {
    tutorial: {
      id: 'tutorial', number: 1, difficulty: 'easy', startWeek: 10, endWeek: 16, earlyFinish: true,
      seed: 101, supply: 'tap', lodgeKind: 'medium', lodgeX: 4, lodgeY: 2, rotated: false,
      budget: { start: 480, monthly: 80 }, waterStored: 0,
      goals: [{ key: 'beds', target: 1 }, { key: 'harvests', target: 1 }]
    },
    rescue: {
      id: 'rescue', number: 2, difficulty: 'medium', startWeek: 16, endWeek: 26, earlyFinish: true,
      seed: 202, supply: 'tap', lodgeKind: 'medium', lodgeX: 1, lodgeY: 1, rotated: false,
      budget: { start: 500, monthly: 60 }, waterStored: 0,
      goals: [{ key: 'tallHedges', target: 0, atMost: true }, { key: 'productive', target: 33.3 }, { key: 'design', target: 12 }]
    },
    optimal: {
      id: 'optimal', number: 3, difficulty: 'hard', startWeek: 26, endWeek: 34, earlyFinish: false,
      seed: 303, supply: 'rain', lodgeKind: 'medium', lodgeX: 1, lodgeY: 1, rotated: false,
      budget: { start: 550, monthly: 100 }, waterStored: 500,
      goals: [{ key: 'alive', target: 12 }, { key: 'withered', target: 0, atMost: true }, { key: 'harvests', target: 10 }, { key: 'waterShortageWeeks', target: 0, atMost: true }]
    },
    rebuild: {
      id: 'rebuild', number: 4, difficulty: 'medium', startWeek: 20, endWeek: 30, earlyFinish: true,
      seed: 404, supply: 'tap', lodgeKind: 'medium', lodgeX: 18, lodgeY: 11, rotated: false,
      budget: { start: 800, monthly: 100 }, waterStored: 0,
      goals: [{ key: 'tallHedges', target: 0, atMost: true }, { key: 'productive', target: 33.3 }, { key: 'design', target: 16 }, { key: 'insects', target: 4 }]
    },
    drought: {
      id: 'drought', number: 5, difficulty: 'hard', startWeek: 24, endWeek: 32, earlyFinish: false,
      seed: 115, supply: 'rain', lodgeKind: 'medium', lodgeX: 1, lodgeY: 1, rotated: false,
      budget: { start: 450, monthly: 80 }, waterStored: 600,
      goals: [{ key: 'harvests', target: 5 }, { key: 'alive', target: 6 }, { key: 'waterShortageWeeks', target: 0, atMost: true }]
    }
  };

  function budgetPlanFor(preset, start, monthly) {
    var key = preset === 'custom' || BUDGET_PRESETS[preset] ? preset : 'hobby';
    if (key === 'custom') {
      return {
        preset: 'custom',
        start: round2(clamp(isFiniteNumber(start) ? start : START_BUDGET, CUSTOM_BUDGET_MIN, CUSTOM_BUDGET_MAX)),
        monthly: round2(clamp(isFiniteNumber(monthly) ? monthly : 100, 0, CUSTOM_MONTHLY_MAX))
      };
    }
    var def = BUDGET_PRESETS[key];
    return { preset: key, start: def.start, monthly: def.monthly };
  }

  function normalizeBudgetPlan(raw) {
    if (!raw || typeof raw !== 'object') {
      return budgetPlanFor('hobby');
    }
    if (raw.preset === 'custom') {
      return budgetPlanFor('custom', raw.start, raw.monthly);
    }
    return budgetPlanFor(raw.preset);
  }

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

  // Weather and classifieds use a shifted seed for each further year, so year 2
  // has its own weather and its own weekly offers.
  function yearSeed(seed, year) {
    var extra = isInt(year) && year > 1 ? year - 1 : 0;
    return extra > 0 ? seed + extra * 7919 : seed;
  }

  function weatherFor(seed, week, year) {
    seed = yearSeed(seed, year);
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
    var seasonDef = SUN_TIMES[season];
    var daylightHours = seasonDef.set - seasonDef.rise;
    var share = clamp((def.sunShare || 0.5) + (rand(seed, week, 14) - 0.5) * 0.12, 0.1, 0.95);
    var sunHours = Math.round(daylightHours * share * 10) / 10;
    return { type: type, rain: rain, temp: temp, sunHours: sunHours, daylightHours: daylightHours };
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
      greenhouse: false,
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
      bedCover: null,
      whitewashed: false,
      frostLost: false,
      path: null,
      irrigation: null,
      manualWater: null,
      manualWaterAmount: 0,
      pruned: false,
      withered: false
    };
  }

  function emptyFirstWeekDone() {
    return { bed: false, plant: false, water: false, day: false, week: false };
  }

  function emptyStats() {
    return { harvestValue: 0, harvestUnits: 0, harvests: 0, waterShortageWeeks: 0, quietViolations: 0, praise: 0, healthSum: 0, healthSamples: 0, plantedWeeks: 0, bedWeeks: 0, mowings: 0, compostApplied: 0, woodBeds: 0, chipBeds: 0, mulchedBeds: 0, leavesComposted: 0, seedsSaved: 0, seedsUsed: 0, seedsBought: 0, spentTotal: 0, spentWater: 0, spentGarden: 0 };
  }

  function emptyFirstWeek(active, startWeek) {
    return {
      active: Boolean(active),
      skipped: false,
      completed: false,
      startWeek: isInt(startWeek) ? startWeek : START_WEEK,
      done: emptyFirstWeekDone()
    };
  }

  function firstWeekMark(state, key) {
    var fw = state && state.firstWeek;
    if (!fw || !fw.active || !fw.done || !Object.prototype.hasOwnProperty.call(fw.done, key)) {
      return;
    }
    fw.done[key] = true;
  }

  function firstWeekStatus(state) {
    var fw = state && state.firstWeek;
    if (!fw || !fw.active) {
      return null;
    }
    var done = fw.done || {};
    var goals = [];
    var doneCount = 0;
    for (var i = 0; i < FIRST_WEEK_GOAL_KEYS.length; i += 1) {
      var key = FIRST_WEEK_GOAL_KEYS[i];
      var isDone = Boolean(done[key]);
      if (isDone) {
        doneCount += 1;
      }
      goals.push({ key: key, done: isDone });
    }
    return {
      startWeek: fw.startWeek,
      goals: goals,
      doneCount: doneCount,
      total: goals.length,
      complete: doneCount === goals.length
    };
  }

  function skipFirstWeekGuide(state) {
    if (!state || !state.firstWeek || !state.firstWeek.active) {
      return fail('unknown');
    }
    state.firstWeek.active = false;
    state.firstWeek.skipped = true;
    return { ok: true, kind: 'firstWeekSkipped' };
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
    var startWeek = isInt(opts.startWeek) ? clamp(opts.startWeek, START_WEEK, END_WEEK) : START_WEEK;
    var plan = budgetPlanFor(opts.budgetPreset, opts.startBudget, opts.monthlyBudget);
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
      startWeek: startWeek,
      week: startWeek,
      year: 1,
      mode: opts.mode === 'campaign' ? 'campaign' : 'free',
      campaign: null,
      firstWeek: emptyFirstWeek(opts.mode !== 'campaign' && opts.firstWeekGuide !== false, startWeek),
      budget: plan.start,
      budgetPlan: plan,
      supply: supply,
      lodge: { kind: kind, x: x, y: y, w: dims.w, h: dims.h, rotated: rotated, area: LODGES[kind].area, interior: emptyInterior(), resting: false, restSeconds: 0 },
      grid: grid,
      weather: weatherFor(seed, startWeek),
      water: { stored: 0, capacity: 0, used: 0, cost: 0 },
      compost: 0,
      barrels: 0,
      goods: {},
      materials: { leaves: 0, wood: 0, chips: 0 },
      seeds: {},
      produce: {},
      spares: [],
      insurance: { storm: false, liability: false, theft: false },
      classifieds: generateClassifieds(seed, startWeek),
      garden: { insects: 0, birds: 0 },
      snails: 0,
      weekRain: 0,
      stats: emptyStats(),
      tools: emptyTools(),
      respectQuietHours: true,
      clock: { day: 1, hour: DAY_START_HOUR, minute: 0, second: 0, running: true, speed: DEFAULT_SPEED },
      worker: null,
      orders: [],
      nextOrderId: 1,
      history: [],
      chronicle: [],
      finished: false,
      result: null
    };
    state.worker = makeWorker(state, opts.look);
    if (supply === 'tap') {
      state.budget = round2(state.budget - TAP_FEE);
      state.stats.spentWater = round2(state.stats.spentWater + TAP_FEE);
      state.stats.spentTotal = round2(state.stats.spentTotal + TAP_FEE);
    }
    state.weekRain = collectRain(state);
    var firstMeasure = measureGarden(state);
    state.garden = { insects: firstMeasure.insects, birds: firstMeasure.birds };
    return state;
  }

  function campaignStructure(state, col, row, id) {
    var cells = structureCellsAt(col, row);
    if (!cells) {
      return false;
    }
    for (var i = 0; i < cells.length; i += 1) {
      if (state.grid[cells[i]].kind !== 'grass') {
        return false;
      }
    }
    var anchor = idxOf(col, row);
    for (var p = 0; p < cells.length; p += 1) {
      var cell = state.grid[cells[p]];
      cell.kind = 'structure';
      cell.structure = id;
      cell.structureAnchor = anchor;
      cell.harvested = false;
      cell.crop = null;
      cell.method = null;
      cell.raised = false;
      cell.lastFamily = null;
      cell.cover = null;
      cell.coverAge = 0;
      cell.leafMulch = false;
      cell.bedMaterial = null;
      cell.pruned = false;
      cell.withered = false;
      cell.fertility = 3;
      cell.growth = 0;
      cell.health = 100;
      cell.stress = 0;
    }
    return true;
  }

  function campaignBed(state, col, row, opts) {
    var o = opts || {};
    var cell = state.grid[idxOf(col, row)];
    if (!cell || cell.kind !== 'grass') {
      return null;
    }
    cell.kind = 'bed';
    cell.raised = Boolean(o.raised);
    cell.fertility = isFiniteNumber(o.fertility) ? clamp(o.fertility, 1, 5) : 3;
    cell.crop = o.crop || null;
    cell.method = cell.crop ? (o.method || (CROPS[cell.crop].direct ? 'direct' : 'seedling')) : null;
    cell.growth = isFiniteNumber(o.growth) ? o.growth : 0;
    cell.health = isFiniteNumber(o.health) ? o.health : 100;
    cell.stress = 0;
    cell.withered = Boolean(o.withered);
    cell.lastFamily = o.lastFamily || (cell.crop ? CROPS[cell.crop].family : null);
    cell.leafMulch = Boolean(o.leafMulch);
    cell.bedMaterial = o.bedMaterial || null;
    return cell;
  }

  function campaignCover(state, col, row, cover, age) {
    var cell = state.grid[idxOf(col, row)];
    if (!cell || cell.kind !== 'grass' || cell.cover) {
      return;
    }
    cell.cover = cover;
    cell.coverAge = age;
  }

  function prepareCampaignGrid(state) {
    var id = state.campaign.id;
    var c;
    var r;
    if (id === 'rescue') {
      campaignStructure(state, 20, 1, 'hedge_tall');
      campaignStructure(state, 20, 12, 'hedge_tall');
      campaignStructure(state, 8, 12, 'tree_apple');
      campaignStructure(state, 15, 12, 'tree_pear');
      for (c = 10; c <= 13; c += 1) {
        campaignBed(state, c, 5, { crop: 'radish', withered: true, health: 0, fertility: 2 });
      }
      for (r = 0; r < ROWS; r += 1) {
        for (c = 0; c < COLS; c += 1) {
          var wild = (c * 5 + r * 7 + state.seed) % 10;
          if (wild < 6) {
            campaignCover(state, c, r, 'meadow', 2 + ((c + r) % 4));
          } else if (wild < 8) {
            campaignCover(state, c, r, 'lawn', 3);
          }
        }
      }
    } else if (id === 'optimal') {
      campaignStructure(state, 22, 12, 'water_tank');
      campaignStructure(state, 22, 8, 'rain_barrel');
      campaignStructure(state, 7, 14, 'tree_apple');
      campaignStructure(state, 12, 14, 'tree_pear');
      campaignStructure(state, 17, 14, 'tree_shade');
      var tomatoCols = [6, 7];
      var carrotCols = [10, 11];
      var lettuceCols = [13, 14];
      var beanCols = [16, 17];
      for (var ti = 0; ti < tomatoCols.length; ti += 1) {
        for (r = 5; r <= 6; r += 1) {
          campaignBed(state, tomatoCols[ti], r, { crop: 'tomato', growth: 10, health: 96, fertility: 4, raised: true, leafMulch: r === 6 });
          campaignBed(state, carrotCols[ti], r, { crop: 'carrot', growth: 12, health: 98, fertility: 3, raised: true });
          campaignBed(state, lettuceCols[ti], r, { crop: 'lettuce', growth: 5, health: 96, fertility: 3, raised: true, leafMulch: true });
          campaignBed(state, beanCols[ti], r, { crop: 'bush_bean', growth: 8, health: 98, fertility: 3, raised: true });
        }
      }
      campaignBed(state, 6, 8, { crop: 'potato', growth: 12, health: 98, fertility: 4, raised: true });
      campaignBed(state, 7, 8, { crop: 'potato', growth: 12, health: 98, fertility: 4, raised: true });
      state.seeds = { tomato: 6, lettuce: 8, radish: 8, carrot: 6, bush_bean: 4 };
      state.compost = 5;
      state.materials = { leaves: 8, wood: 2, chips: 4 };
    } else if (id === 'rebuild') {
      campaignStructure(state, 0, 0, 'hedge_tall');
      campaignStructure(state, 22, 0, 'hedge_tall');
      campaignStructure(state, 0, 14, 'hedge_tall');
      campaignStructure(state, 7, 12, 'tree_apple');
      campaignStructure(state, 13, 12, 'tree_pear');
      campaignStructure(state, 9, 14, 'bench');
      campaignStructure(state, 15, 14, 'bench');
      for (c = 5; c <= 8; c += 1) {
        campaignBed(state, c, 5, { raised: true, fertility: 2 });
      }
      for (r = 2; r <= 10; r += 1) {
        for (c = 3; c <= 19; c += 1) {
          if ((c + r) % 3 !== 0) {
            campaignCover(state, c, r, 'lawn', 1);
          }
        }
      }
      state.materials = { leaves: 6, wood: 4, chips: 0 };
    } else if (id === 'drought') {
      campaignStructure(state, 22, 12, 'water_tank');
      campaignStructure(state, 22, 8, 'rain_barrel');
      campaignStructure(state, 20, 8, 'rain_barrel');
      campaignStructure(state, 8, 14, 'tree_apple');
      campaignStructure(state, 12, 14, 'flowerbed');
      campaignStructure(state, 16, 14, 'compost');
      for (c = 6; c <= 10; c += 1) {
        campaignBed(state, c, 5, { crop: 'lettuce', growth: 4, health: 96, fertility: 3, raised: true, leafMulch: true });
        campaignBed(state, c, 6, { crop: c < 8 ? 'bush_bean' : (c === 8 ? 'carrot' : 'tomato'), growth: c < 8 ? 7 : (c === 8 ? 11 : 9), health: 96, fertility: 3, raised: true, leafMulch: c % 2 === 0 });
      }
      state.seeds = { lettuce: 6, bush_bean: 4, radish: 6 };
      state.compost = 3;
      state.materials = { leaves: 4, wood: 0, chips: 0 };
    }
  }

  // Scenarios start with a starter kit of goods and seeds so their goals can
  // be reached without a shop detour.
  var CAMPAIGN_GOODS = 10;
  var CAMPAIGN_SEEDS = 10;

  function createCampaignGame(id) {
    var sc = CAMPAIGNS[id];
    if (!sc) {
      return null;
    }
    var state = createGame({
      seed: sc.seed,
      supply: sc.supply,
      lodgeKind: sc.lodgeKind,
      lodgeX: sc.lodgeX,
      lodgeY: sc.lodgeY,
      rotated: Boolean(sc.rotated),
      startWeek: sc.startWeek,
      mode: 'campaign',
      budgetPreset: 'custom',
      startBudget: sc.budget.start,
      monthlyBudget: sc.budget.monthly
    });
    state.budget = round2(sc.budget.start);
    state.stats.spentTotal = 0;
    state.stats.spentWater = 0;
    state.stats.spentGarden = 0;
    state.campaign = { id: id, done: false, success: false };
    state.weather = weatherFor(state.seed, state.startWeek);
    prepareCampaignGrid(state);
    state.water.capacity = totalCapacity(state);
    state.water.stored = state.supply === 'rain' ? Math.min(sc.waterStored || 0, state.water.capacity) : 0;
    state.weekRain = 0;
    state.tools = starterTools('new');
    state.goods = {};
    var campaignGoodIds = Object.keys(GOODS);
    for (var cg = 0; cg < campaignGoodIds.length; cg += 1) {
      state.goods[campaignGoodIds[cg]] = CAMPAIGN_GOODS;
    }
    state.seeds = {};
    var campaignCropIds = Object.keys(CROPS);
    for (var cc = 0; cc < campaignCropIds.length; cc += 1) {
      state.seeds[campaignCropIds[cc]] = CAMPAIGN_SEEDS;
    }
    var measured = measureGarden(state);
    state.garden = { insects: measured.insects, birds: measured.birds };
    return state;
  }

  function campaignMetrics(state) {
    var rules = inspectRules(state);
    var garden = measureGarden(state);
    var beds = 0;
    var alive = 0;
    var withered = 0;
    for (var i = 0; i < state.grid.length; i += 1) {
      var cell = state.grid[i];
      if (cell.kind !== 'bed') {
        continue;
      }
      beds += 1;
      if (cell.crop || cell.method === 'green_manure') {
        if (cell.withered) {
          withered += 1;
        } else {
          alive += 1;
        }
      }
    }
    var stats = state.stats || {};
    return {
      beds: beds,
      alive: alive,
      withered: withered,
      harvests: stats.harvests || 0,
      harvestValue: round2(stats.harvestValue || 0),
      design: Math.min(20, Math.round(designRaw(state))),
      productive: rules.productivePercent,
      tallHedges: rules.tallHedges,
      insects: garden.insects,
      waterShortageWeeks: stats.waterShortageWeeks || 0
    };
  }

  function campaignStatus(state) {
    if (!state || state.mode !== 'campaign' || !state.campaign || !CAMPAIGNS[state.campaign.id]) {
      return null;
    }
    var def = CAMPAIGNS[state.campaign.id];
    var metrics = campaignMetrics(state);
    var goals = [];
    var complete = true;
    for (var i = 0; i < def.goals.length; i += 1) {
      var goal = def.goals[i];
      var value = isFiniteNumber(metrics[goal.key]) ? metrics[goal.key] : 0;
      var done = goal.atMost ? value <= goal.target : value >= goal.target;
      if (!done) {
        complete = false;
      }
      goals.push({ key: goal.key, value: round2(value), target: goal.target, atMost: Boolean(goal.atMost), done: done });
    }
    return {
      id: def.id,
      number: def.number,
      difficulty: def.difficulty,
      startWeek: def.startWeek,
      endWeek: def.endWeek,
      earlyFinish: Boolean(def.earlyFinish),
      goals: goals,
      metrics: metrics,
      complete: complete,
      done: Boolean(state.campaign.done),
      success: Boolean(state.campaign.success)
    };
  }

  function finishCampaign(state, status) {
    var parts = scoreState(state);
    var campaignGoals = status.goals.map(function (g) {
      return { key: g.key, value: g.value, target: g.target, atMost: g.atMost, done: g.done };
    });
    state.campaign = { id: status.id, done: true, success: status.success };
    state.result = {
      total: parts.total,
      harvest: parts.harvest,
      design: parts.design,
      care: parts.care,
      compliance: parts.compliance,
      harvestValue: state.stats.harvestValue,
      harvestUnits: state.stats.harvestUnits,
      rank: 1,
      rivals: rivalScores(state.seed),
      prize: 0,
      verdict: status.success ? 'win' : 'weak',
      issues: parts.rules.issues,
      productivePercent: parts.rules.productivePercent,
      medals: computeMedals(state, parts),
      stats: statsSnapshot(state),
      campaign: { id: status.id, success: status.success, goals: campaignGoals }
    };
    state.finished = true;
    return state.result;
  }

  function evaluateCampaign(state, resolvedWeek) {
    var status = campaignStatus(state);
    if (!status) {
      return null;
    }
    var def = CAMPAIGNS[status.id];
    var deadline = resolvedWeek >= def.endWeek;
    if (!status.complete && !deadline) {
      return null;
    }
    var success = status.complete && (def.earlyFinish || deadline);
    if (!success && !deadline) {
      return null;
    }
    status.success = success;
    status.done = true;
    return status;
  }

  function isAnchor(idx, cell) {
    if (!cell) {
      return false;
    }
    var anchorOk = cell.structureAnchor === null || cell.structureAnchor === undefined || cell.structureAnchor === idx;
    if (cell.kind === 'structure') {
      return anchorOk;
    }
    return cell.kind === 'bed' && Boolean(cell.greenhouse) && anchorOk;
  }

  function structureAnchorOf(state, idx) {
    var cell = state.grid[idx];
    if (!cell || (cell.kind !== 'structure' && !(cell.kind === 'bed' && cell.greenhouse))) {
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
    if (!state || !STRUCTURES.rain_barrel) {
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
    if (state.weather.rain <= 0) {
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

  // Time-weighted shade of every field over all daylight hours. shadeRatio 0
  // means full sun all day, 1 means shade all day. Direct sunshine reaches a
  // field with (1 - 0.9 * shadeRatio) because shade still lets diffuse light in.
  function fieldLight(state) {
    var shadeSum = new Array(CELL_COUNT);
    var i;
    for (i = 0; i < CELL_COUNT; i += 1) {
      shadeSum[i] = 0;
    }
    var season = state && isInt(state.week) ? seasonForWeek(state.week) : 'spring';
    var times = SUN_TIMES[season];
    var daylightHours = times.set - times.rise;
    var samples = 0;
    for (var h = times.rise; h <= times.set + 0.0001; h += SHADE_SAMPLE_STEP) {
      var instant = computeShade(state, h);
      for (i = 0; i < CELL_COUNT; i += 1) {
        shadeSum[i] += instant[i] / 2;
      }
      samples += 1;
    }
    var weather = state && state.weather ? state.weather : null;
    var sunHours = weather && isFiniteNumber(weather.sunHours) ? clamp(weather.sunHours, 0, daylightHours) : 0;
    var ratios = new Array(CELL_COUNT);
    for (i = 0; i < CELL_COUNT; i += 1) {
      ratios[i] = samples > 0 ? round2(shadeSum[i] / samples) : 0;
    }
    return {
      shadeRatio: ratios,
      daylightHours: daylightHours,
      sunHours: sunHours
    };
  }

  function shadeLevelOf(ratio) {
    if (ratio >= 0.55) {
      return 'heavy';
    }
    return ratio >= 0.2 ? 'some' : 'none';
  }

  // Sun hours, shade share and light quality for one field in the current week.
  function fieldLightAt(state, idx, profile) {
    var p = profile || fieldLight(state);
    var ratio = clamp(p.shadeRatio[idx] || 0, 0, 1);
    var sunHours = round2(p.sunHours * (1 - 0.9 * ratio));
    var lightShare = clamp(p.daylightHours > 0 ? sunHours / p.daylightHours : 0, 0, 1);
    var cell = state && state.grid ? state.grid[idx] : null;
    var def = cell ? cropDef(cell) : null;
    var preference = def ? def.light : 'partial';
    var light = {
      shadeRatio: ratio,
      shadeLevel: shadeLevelOf(ratio),
      sunHours: sunHours,
      lightShare: round2(lightShare),
      preference: preference,
      quality: def ? round2(lightQuality(preference, lightShare)) : 1,
      alert: null
    };
    if (def) {
      light.alert = lightAlertFor(light);
    }
    return light;
  }

  // Yield factor from the light mix: sun crops want lightShare near 0.68,
  // mixed crops tolerate a wide middle band, shade crops want 0.15-0.45.
  function lightQuality(light, lightShare) {
    var share = clamp(lightShare, 0, 1);
    if (light === 'sun') {
      if (share >= 0.68) {
        return 1;
      }
      return clamp(1 - (0.68 - share) * 0.9, 0.45, 1);
    }
    if (light === 'shade') {
      if (share <= 0.32) {
        return 1;
      }
      return clamp(1 - (share - 0.32) * 0.8, 0.45, 1);
    }
    var away = Math.max(0, Math.abs(share - 0.48) - 0.14);
    return clamp(1 - away * 0.55, 0.65, 1);
  }

  // Light reaches growth later and softer than it reaches yield.
  function lightGrowth(quality) {
    return 0.6 + 0.4 * quality;
  }

  // More shade means less evaporation (0 % shade 1.0, 100 % shade 0.7).
  function shadeWater(shade) {
    return 1 - 0.3 * clamp(shade, 0, 1);
  }

  // Soil nutrients accelerate or slow growth; heavy feeders feel poor soil more.
  function nutrientGrowth(cell, def) {
    var factor = 0.8 + 0.05 * clamp(cell.fertility, 1, 5);
    if (def && def.heavyFeeder && cell.fertility <= 2) {
      factor *= 0.9;
    }
    return factor;
  }

  // Single light warning for map, field info and weekly report. It follows
  // the same light factor that reduces health.
  function lightAlertFor(light) {
    if (light.quality >= LIGHT_HEALTH_THRESHOLD) {
      return null;
    }
    if (light.preference === 'sun') {
      return 'lightLow';
    }
    if (light.preference === 'shade') {
      return 'lightHigh';
    }
    return light.lightShare < 0.48 ? 'lightLow' : 'lightHigh';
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
  function plantStatus(state, idx, profile) {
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
    var light = fieldLightAt(state, idx, profile);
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
    if (light.alert) {
      alerts.push({ code: light.alert, level: 'warning' });
    }
    var level = 'none';
    for (var i = 0; i < alerts.length; i += 1) {
      if (alerts[i].level === 'problem') {
        level = 'problem';
        break;
      }
      level = 'warning';
    }
    return { stage: stage, alerts: alerts, level: level, waterNeed: waterNeedFor(state, idx, state.weather, profile) };
  }

  function isHarvestable(state, idx) {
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
      return !cell.harvested && !cell.frostLost && state.week >= def.harvest[0] && state.week <= def.harvest[1];
    }
    return false;
  }

  function waterNeedFor(state, idx, weather, profile) {
    var cell = state.grid[idx];
    var def = cropDef(cell);
    if (!def || cell.withered) {
      return 0;
    }
    var method = METHODS[cell.method] || METHODS.direct;
    var w = weather || state.weather;
    var wdef = WEATHER[w.type] || WEATHER.cloudy;
    var sh = profile && Array.isArray(profile.shadeRatio) ? profile.shadeRatio[idx] || 0 : 0;
    var need;
    if (cell.greenhouse) {
      // Rain and cloudy weather do not reach the plants inside. Sun makes them
      // thirsty, so the need grows with the greenhouse sun bonus.
      var ghSun = greenhouseSun(state, idx, profile, w);
      need = def.water * method.waterMul / TILE_DIVISOR;
      need *= GREENHOUSE_WATER;
      need *= 1 + GREENHOUSE_SUN_WATER * ghSun;
    } else if (cell.bedCover === 'tarp') {
      // A protective sheet keeps rain and cold out; water it by hand.
      need = def.water * method.waterMul * shadeWater(sh) / TILE_DIVISOR;
    } else {
      need = def.water * method.waterMul * wdef.waterMul * shadeWater(sh) / TILE_DIVISOR;
    }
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

  var PLANTING_HORIZON = 4;

  // Crops in their sowing window now, crops that start within the next weeks,
  // and fruit trees that can be planted at any time.
  function plantingCalendar(state) {
    var week = state && isInt(state.week) ? state.week : START_WEEK;
    var now = [];
    var soon = [];
    var ids = Object.keys(CROPS);
    for (var i = 0; i < ids.length; i += 1) {
      var id = ids[i];
      var crop = CROPS[id];
      if (crop.special) {
        continue;
      }
      var actions = [];
      if (crop.direct) {
        actions.push('direct');
      }
      if (crop.seedling) {
        actions.push('seedling');
      }
      if (isInWindow(id, week)) {
        now.push({ kind: 'crop', id: id, icon: crop.icon, actions: actions, harvestIn: crop.growWeeks });
        continue;
      }
      var nextStart = null;
      var nextWeeks = null;
      for (var w = 0; w < crop.windows.length; w += 1) {
        var start = crop.windows[w][0];
        var diff = (start - week + 52) % 52;
        if (diff > 0 && (nextWeeks === null || diff < nextWeeks)) {
          nextWeeks = diff;
          nextStart = start;
        }
      }
      if (nextWeeks !== null && nextWeeks <= PLANTING_HORIZON) {
        soon.push({ kind: 'crop', id: id, icon: crop.icon, actions: actions, startWeek: nextStart, weeksUntil: nextWeeks, harvestIn: nextWeeks + crop.growWeeks });
      }
    }
    var trees = ['tree_apple', 'tree_pear'];
    for (var k = 0; k < trees.length; k += 1) {
      var treeId = trees[k];
      var tree = STRUCTURES[treeId];
      if (!tree || !tree.harvest) {
        continue;
      }
      var treeHarvestIn = (week >= tree.harvest[0] && week <= tree.harvest[1]) ? 0 : (tree.harvest[0] - week + 52) % 52;
      now.push({ kind: 'tree', id: treeId, icon: tree.icon, actions: ['tree'], harvestFrom: tree.harvest[0], harvestIn: treeHarvestIn });
    }
    soon.sort(function (a, b) {
      if (a.weeksUntil !== b.weeksUntil) {
        return a.weeksUntil - b.weeksUntil;
      }
      return ids.indexOf(a.id) - ids.indexOf(b.id);
    });
    return { week: week, horizon: PLANTING_HORIZON, now: now, soon: soon };
  }

  // Crops that like warmth do better inside the greenhouse; cool crops do worse.
  function greenhouseAffinity(cropId) {
    var crop = CROPS[cropId];
    if (!crop) {
      return { grow: 1, yield: 1, rating: 'neutral' };
    }
    if (crop.heat === 'high' || crop.family === 'fruiting' || cropId === 'herbs' || cropId === 'bush_bean') {
      return { grow: GREENHOUSE_GOOD_GROW, yield: GREENHOUSE_GOOD_YIELD, rating: 'good' };
    }
    if (crop.heat === 'low') {
      return { grow: GREENHOUSE_BAD_GROW, yield: GREENHOUSE_BAD_YIELD, rating: 'bad' };
    }
    return { grow: 1, yield: 1, rating: 'neutral' };
  }

  // Sun strength inside the greenhouse: only sunny weeks count, and shade
  // outside the glass reduces the effect.
  function greenhouseSun(state, idx, profile, weather) {
    var w = weather || state.weather;
    var wdef = WEATHER[(w && w.type) || 'cloudy'] || WEATHER.cloudy;
    if ((wdef.sunShare || 0) < GREENHOUSE_SUN_SHARE) {
      return 0;
    }
    var light = fieldLightAt(state, idx, profile);
    return clamp(light.lightShare, 0, 1);
  }

  function greenhouseSize(state) {
    if (!state || !state.grid) {
      return 0;
    }
    var count = 0;
    for (var i = 0; i < state.grid.length; i += 1) {
      var cell = state.grid[i];
      if (cell && cell.kind === 'bed' && cell.greenhouse) {
        count += 1;
      }
    }
    return count;
  }

  function adjacentToGreenhouse(state, idx) {
    var c = colOf(idx);
    var r = rowOf(idx);
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var d = 0; d < dirs.length; d += 1) {
      var nc = c + dirs[d][0];
      var nr = r + dirs[d][1];
      if (!inBounds(nc, nr)) {
        continue;
      }
      var n = state.grid[idxOf(nc, nr)];
      if (n && n.kind === 'bed' && n.greenhouse) {
        return true;
      }
    }
    return false;
  }

  function canExtendGreenhouse(state, idx) {
    if (!state || !state.grid || !isInt(idx)) {
      return false;
    }
    var size = greenhouseSize(state);
    if (size < GREENHOUSE_MIN_TILES || size >= GREENHOUSE_MAX_TILES) {
      return false;
    }
    var cell = state.grid[idx];
    if (!cell || cell.kind !== 'grass' || cell.cover) {
      return false;
    }
    return adjacentToGreenhouse(state, idx);
  }

  function setGreenhouseTile(part, anchor) {
    part.kind = 'bed';
    part.raised = true;
    part.greenhouse = true;
    part.structure = 'greenhouse';
    part.structureAnchor = anchor;
    part.fertility = 3;
    part.health = 100;
    part.stress = 0;
    part.growth = 0;
    part.crop = null;
    part.method = null;
    part.withered = false;
    part.manualWater = null;
    part.manualWaterAmount = 0;
    part.bedMaterial = null;
    part.bedCover = null;
    part.whitewashed = false;
    part.frostLost = false;
    part.harvested = false;
    part.lastFamily = null;
    part.cover = null;
    part.coverAge = 0;
    part.leafMulch = false;
    part.pruned = false;
  }

  function reanchorGreenhouse(state) {
    if (!state || !state.grid) {
      return;
    }
    var first = -1;
    for (var i = 0; i < state.grid.length; i += 1) {
      var cell = state.grid[i];
      if (cell && cell.kind === 'bed' && cell.greenhouse) {
        first = i;
        break;
      }
    }
    if (first < 0) {
      return;
    }
    for (var j = 0; j < state.grid.length; j += 1) {
      var gc = state.grid[j];
      if (gc && gc.kind === 'bed' && gc.greenhouse) {
        gc.structureAnchor = first;
      }
    }
  }

  // Beds next to any greenhouse tile (and the greenhouse tiles themselves)
  // may use the shifted sowing window.
  function nextToGreenhouse(state, idx) {
    if (!state || !state.grid || !isInt(idx)) {
      return false;
    }
    var c = colOf(idx);
    var r = rowOf(idx);
    for (var i = 0; i < state.grid.length; i += 1) {
      var cell = state.grid[i];
      if (cell && cell.kind === 'bed' && cell.greenhouse) {
        if (i === idx) {
          return true;
        }
        if (Math.abs(colOf(i) - c) <= 1 && Math.abs(rowOf(i) - r) <= 1) {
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

  function computeYield(state, idx, lightProfile) {
    var cell = state.grid[idx];
    var crop = CROPS[cell.crop];
    var method = METHODS[cell.method] || METHODS.direct;
    var profile = lightProfile && Array.isArray(lightProfile.shadeRatio) ? lightProfile : fieldLight(state);
    var light = fieldLightAt(state, idx, profile);
    var fertilityFactor = 0.75 + clamp(cell.fertility, 1, 5) * 0.1;
    var factor = method.yieldMul * fertilityFactor * rotationFactor(cell, crop) * light.quality * companionBonus(state, idx);
    if (cell.raised) {
      factor *= 1.12;
    }
    if (cell.greenhouse) {
      factor *= greenhouseAffinity(cell.crop).yield;
    }
    if (cell.leafMulch) {
      factor *= LEAF_MULCH_YIELD;
    }
    factor *= 0.4 + 0.6 * clamp(cell.health, 0, 100) / 100;
    return Math.max(0.25, round2(crop.baseYield * factor / TILE_DIVISOR));
  }

  // Motor work (mowing, hedge cutting, chipping) is allowed in the morning or
  // late afternoon (midday quiet 13-15, night rest 20-8). Quiet work such as
  // planting, watering, building beds or digging is allowed all day from 8 to 20,
  // including midday quiet. The rules are always respected.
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

  function isWorkTime(state) {
    if (!state || !state.clock || !isFiniteNumber(state.clock.hour)) {
      return true;
    }
    var h = state.clock.hour;
    return h >= 8 && h < 20;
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
    var amount = round2(Math.max(0, isFiniteNumber(cost) ? cost : 0));
    state.budget = round2(state.budget - amount);
    if (state.stats) {
      state.stats.spentGarden = round2((state.stats.spentGarden || 0) + amount);
      state.stats.spentTotal = round2((state.stats.spentTotal || 0) + amount);
    }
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
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
    }
    var missingSpade = requireTool(state, 'spade');
    if (missingSpade) {
      return missingSpade;
    }
    if (raised) {
      var missingBarrel = requireTool(state, 'wheelbarrow');
      if (missingBarrel) {
        return missingBarrel;
      }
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
    // Raised beds without own wood or chips need a kit from the hardware store.
    if (raised && !mat) {
      var needKit = goodFailure(state, 'raised_bed', 1);
      if (needKit) {
        return needKit;
      }
      takeGood(state, 'raised_bed');
    }
    var charge = chargeNoisy(state, 0);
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
    firstWeekMark(state, 'bed');
    var bedBroke = wearTools(state, raised ? ['spade', 'wheelbarrow'] : ['spade']);
    return { ok: true, kind: 'bed', raised: Boolean(raised), material: mat, cost: charge.cost, violation: charge.violation, toolBroke: bedBroke };
  }

  function isLeisureStructure(id) {
    return id !== 'tree_apple' && id !== 'tree_pear' && id !== 'greenhouse' && id !== 'sprinkler';
  }

  // Area shares under the one third rule. Plain grass is undeveloped and counts
  // in none of the three groups.
  function areaShares(state) {
    var sealed = 0;
    var growing = 0;
    var leisure = 0;
    for (var i = 0; i < state.grid.length; i += 1) {
      var cell = state.grid[i];
      if (!cell) {
        continue;
      }
      if (cell.kind === 'lodge') {
        sealed += 1;
      } else if (cell.kind === 'path') {
        var pdef = PATH_MATERIALS[cell.path];
        if (pdef && pdef.sealed) {
          sealed += 1;
        } else {
          leisure += 1;
        }
      } else if (cell.kind === 'bed') {
        growing += 1;
      } else if (cell.kind === 'structure' && isAnchor(i, cell)) {
        if (cell.structure === 'tree_apple' || cell.structure === 'tree_pear') {
          growing += STRUCTURE_SIZE * STRUCTURE_SIZE;
        } else if (STRUCTURES[cell.structure] && isLeisureStructure(cell.structure)) {
          leisure += STRUCTURE_SIZE * STRUCTURE_SIZE;
        }
      } else if (cell.kind === 'grass' && cell.cover) {
        leisure += 1;
      }
    }
    function pct(n) {
      return Math.round(n / CELL_COUNT * 1000) / 10;
    }
    return {
      sealed: sealed,
      growing: growing,
      leisure: leisure,
      sealedPercent: pct(sealed),
      growingPercent: pct(growing),
      leisurePercent: pct(leisure)
    };
  }

  // A tile is a water source when it touches the tap on the lodge (tap supply)
  // or a filled rain store (rain barrel or tank). Hose and pipe tiles must
  // reach such a source through the network.
  function isSourceCell(state, idx) {
    if (!state || !isInt(idx) || idx < 0 || idx >= state.grid.length) {
      return false;
    }
    var cell = state.grid[idx];
    if (!cell) {
      return false;
    }
    if (cell.kind === 'lodge') {
      return state.supply === 'tap';
    }
    return cell.kind === 'structure' && Boolean(STRUCTURES[cell.structure] && STRUCTURES[cell.structure].capacity);
  }

  function irrigationConnected(state, idx) {
    if (!state || !isInt(idx) || idx < 0 || idx >= state.grid.length || state.grid[idx].kind !== 'irrigation') {
      return false;
    }
    var queue = [idx];
    var seen = {};
    while (queue.length > 0) {
      var cur = queue.pop();
      if (seen[cur]) {
        continue;
      }
      seen[cur] = true;
      var ns = neighborsOf(cur);
      for (var i = 0; i < ns.length; i += 1) {
        if (isSourceCell(state, ns[i])) {
          return true;
        }
        if (state.grid[ns[i]].kind === 'irrigation' && !seen[ns[i]]) {
          queue.push(ns[i]);
        }
      }
    }
    return false;
  }

  function canConnectIrrigation(state, idx) {
    var ns = neighborsOf(idx);
    for (var i = 0; i < ns.length; i += 1) {
      if (isSourceCell(state, ns[i])) {
        return true;
      }
      if (state.grid[ns[i]].kind === 'irrigation' && irrigationConnected(state, ns[i])) {
        return true;
      }
    }
    return false;
  }

  function sprinklerNetworkAt(state, idx) {
    var anchor = structureAnchorOf(state, idx);
    var ac = colOf(anchor);
    var ar = rowOf(anchor);
    var checks = [];
    for (var c = ac; c < ac + STRUCTURE_SIZE; c += 1) {
      if (ar - 1 >= 0) {
        checks.push(idxOf(c, ar - 1));
      }
      if (ar + STRUCTURE_SIZE < ROWS) {
        checks.push(idxOf(c, ar + STRUCTURE_SIZE));
      }
    }
    for (var r = ar; r < ar + STRUCTURE_SIZE; r += 1) {
      if (ac - 1 >= 0) {
        checks.push(idxOf(ac - 1, r));
      }
      if (ac + STRUCTURE_SIZE < COLS) {
        checks.push(idxOf(ac + STRUCTURE_SIZE, r));
      }
    }
    for (var k = 0; k < checks.length; k += 1) {
      if (state.grid[checks[k]].kind === 'irrigation' && irrigationConnected(state, checks[k])) {
        return true;
      }
    }
    return false;
  }

  function sprinklerConnected(state, idx) {
    var cell = state.grid[idx];
    if (!cell || cell.kind !== 'structure' || cell.structure !== 'sprinkler') {
      return false;
    }
    return sprinklerNetworkAt(state, idx);
  }

  function isIrrigated(state, idx) {
    var cell = state.grid[idx];
    if (!cell || cell.kind !== 'bed') {
      return false;
    }
    var c = colOf(idx);
    var r = rowOf(idx);
    for (var i = 0; i < state.grid.length; i += 1) {
      var s = state.grid[i];
      if (s.kind !== 'structure' || s.structure !== 'sprinkler' || !isAnchor(i, s)) {
        continue;
      }
      var ac = colOf(i);
      var ar = rowOf(i);
      if (c < ac - SPRINKLER_RANGE || c > ac + STRUCTURE_SIZE - 1 + SPRINKLER_RANGE || r < ar - SPRINKLER_RANGE || r > ar + STRUCTURE_SIZE - 1 + SPRINKLER_RANGE) {
        continue;
      }
      if (sprinklerConnected(state, i)) {
        return true;
      }
    }
    return false;
  }

  function buildPath(state, idx, material) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    var def = PATH_MATERIALS[material];
    var cell = state.grid[idx];
    if (!def) {
      return fail('unknown');
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
    }
    var missingPathSpade = requireTool(state, 'spade');
    if (missingPathSpade) {
      return missingPathSpade;
    }
    if (!cell || cell.kind !== 'grass') {
      return fail('notGrass');
    }
    if (cell.cover) {
      return fail('coverOccupied');
    }
    var shares = areaShares(state);
    if (def.sealed && shares.sealed + 1 > MAX_SEALED_CELLS) {
      return fail('sealedLimit');
    }
    if (!def.sealed && shares.leisure + 1 > MAX_LEISURE_CELLS) {
      return fail('leisureLimit');
    }
    var needPath = goodFailure(state, 'path_' + material, 1);
    if (needPath) {
      return needPath;
    }
    takeGood(state, 'path_' + material);
    var charge = chargeNoisy(state, 0);
    var next = emptyCell();
    next.kind = 'path';
    next.path = material;
    state.grid[idx] = next;
    return { ok: true, kind: 'path', path: material, cell: idx, cost: charge.cost, violation: charge.violation, toolBroke: wearTools(state, ['spade']) };
  }

  function buildIrrigation(state, idx, type) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    var def = IRRIGATION_TYPES[type];
    var cell = state.grid[idx];
    if (!def) {
      return fail('unknown');
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
    }
    if (type === 'pipe') {
      var missingPipeSpade = requireTool(state, 'spade');
      if (missingPipeSpade) {
        return missingPipeSpade;
      }
    }
    if (!cell || cell.kind !== 'grass') {
      return fail('notGrass');
    }
    if (cell.cover) {
      return fail('coverOccupied');
    }
    if (!canConnectIrrigation(state, idx)) {
      return fail('noWaterConnection');
    }
    var needIrr = goodFailure(state, type, 1);
    if (needIrr) {
      return needIrr;
    }
    takeGood(state, type);
    var charge = chargeNoisy(state, 0);
    var next = emptyCell();
    next.kind = 'irrigation';
    next.irrigation = type;
    state.grid[idx] = next;
    return { ok: true, kind: 'irrigation', irrigation: type, cell: idx, cost: charge.cost, violation: charge.violation, toolBroke: type === 'pipe' ? wearTools(state, ['spade']) : null };
  }

  function waterBedByHand(state, idx) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
    }
    var cell = state.grid[idx];
    if (!cell || cell.kind !== 'bed') {
      return fail('notBed');
    }
    if (cell.withered) {
      return fail('notHarvestable');
    }
    var def = cropDef(cell);
    if (!def) {
      return fail('noCrop');
    }
    if (cell.manualWater === state.week || isIrrigated(state, idx)) {
      return fail('alreadyWatered');
    }
    var need = waterNeedFor(state, idx, state.weather, fieldLight(state));
    if (need <= 0) {
      return fail('alreadyWatered');
    }
    if (state.supply !== 'tap' && state.water.stored < need) {
      return fail('noWater');
    }
    var rain = Math.min(need, state.water.stored);
    var rest = round2(need - rain);
    state.water.stored = round2(state.water.stored - rain);
    var cost = 0;
    if (rest > 0) {
      state.water.used = round2(state.water.used + rest);
      cost = round2(rest * TAP_PRICE);
      state.water.cost = round2(state.water.cost + cost);
      state.budget = Math.max(0, round2(state.budget - cost));
      state.stats.spentWater = round2((state.stats.spentWater || 0) + cost);
      state.stats.spentTotal = round2((state.stats.spentTotal || 0) + cost);
    }
    cell.manualWater = state.week;
    cell.manualWaterAmount = need;
    cell.health = Math.min(100, cell.health + 8);
    cell.stress = 0;
    firstWeekMark(state, 'water');
    return { ok: true, kind: 'watered', liters: need, fromRain: round2(rain), fromTap: rest, cost: cost };
  }

  function countStructures(state, id) {
    if (id === 'greenhouse') {
      return greenhouseSize(state) > 0 ? 1 : 0;
    }
    var count = 0;
    for (var i = 0; i < state.grid.length; i += 1) {
      var cell = state.grid[i];
      if (cell.kind === 'structure' && cell.structure === id && isAnchor(i, cell)) {
        count += 1;
      }
    }
    return count;
  }

  function buildStructure(state, idx, id) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    var def = STRUCTURES[id];
    var cell = state.grid[idx];
    if (!def) {
      return fail('noStructure');
    }
    if (def.buildable === false) {
      return fail('structureNotAllowed');
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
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
    // Structures are bought at the hardware store first and placed from stock.
    var goodId = null;
    if (id === 'rain_barrel') {
      if (!(isInt(state.barrels) && state.barrels > 0)) {
        return fail('noBarrel');
      }
    } else {
      goodId = id === 'greenhouse' ? 'greenhouse_tile' : 'structure_' + id;
      var needStruct = goodFailure(state, goodId, 1);
      if (needStruct) {
        return needStruct;
      }
    }
    if (id === 'sprinkler' && !sprinklerNetworkAt(state, idx)) {
      return fail('sprinklerNeedsWater');
    }
    if (isLeisureStructure(id) && areaShares(state).leisure + STRUCTURE_SIZE * STRUCTURE_SIZE > MAX_LEISURE_CELLS) {
      return fail('leisureLimit');
    }
    if (id === 'compost' && countStructures(state, 'compost') > 0) {
      return fail('oneCompostOnly');
    }
    if (id === 'greenhouse' && countStructures(state, 'greenhouse') > 0) {
      return fail('oneGreenhouseOnly');
    }
    if (id === 'greenhouse') {
      if (cell.cover) {
        return fail('coverOccupied');
      }
    } else {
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
    }
    var charge = chargeNoisy(state, 0);
    if (id === 'rain_barrel') {
      state.barrels -= 1;
    } else {
      takeGood(state, goodId);
    }
    if (id === 'greenhouse') {
      // The first greenhouse tile is a plantable bed like a raised bed.
      setGreenhouseTile(cell, idx);
      return { ok: true, kind: 'structure', structure: id, anchor: idx, cost: charge.cost, violation: charge.violation };
    }
    var cells = structureCellsAt(colOf(idx), rowOf(idx));
    for (var i = 0; i < cells.length; i += 1) {
      var part = state.grid[cells[i]];
      part.kind = 'structure';
      part.raised = false;
      part.greenhouse = false;
      part.crop = null;
      part.method = null;
      part.bedMaterial = null;
      part.bedCover = null;
      part.whitewashed = false;
      part.frostLost = false;
      part.structure = id;
      part.structureAnchor = idx;
      part.harvested = false;
      part.lastFamily = null;
      part.cover = null;
      part.coverAge = 0;
      part.leafMulch = false;
      part.pruned = false;
    }
    if (def.capacity) {
      state.water.capacity = totalCapacity(state);
    }
    return { ok: true, kind: 'structure', structure: id, anchor: idx, cost: charge.cost, violation: charge.violation };
  }

  function extendGreenhouse(state, idx) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
    }
    var size = greenhouseSize(state);
    if (size < GREENHOUSE_MIN_TILES) {
      return fail('noStructure');
    }
    if (size >= GREENHOUSE_MAX_TILES) {
      return fail('greenhouseMax');
    }
    var cell = state.grid[idx];
    if (!cell || cell.kind !== 'grass') {
      return fail('notGrass');
    }
    if (cell.cover) {
      return fail('coverOccupied');
    }
    if (!adjacentToGreenhouse(state, idx)) {
      return fail('greenhouseNotAdjacent');
    }
    var needGreenhouseTile = goodFailure(state, 'greenhouse_tile', 1);
    if (needGreenhouseTile) {
      return needGreenhouseTile;
    }
    takeGood(state, 'greenhouse_tile');
    var charge = chargeNoisy(state, 0);
    var anchor = -1;
    for (var i = 0; i < state.grid.length; i += 1) {
      if (state.grid[i] && state.grid[i].kind === 'bed' && state.grid[i].greenhouse) {
        anchor = state.grid[i].structureAnchor;
        if (!isInt(anchor) || !state.grid[anchor] || state.grid[anchor].kind !== 'bed' || !state.grid[anchor].greenhouse) {
          anchor = i;
        }
        break;
      }
    }
    setGreenhouseTile(cell, anchor);
    return { ok: true, kind: 'greenhouseExtended', structure: 'greenhouse', anchor: anchor, cell: idx, size: greenhouseSize(state), cost: charge.cost, violation: charge.violation };
  }

  function clearBaseCost(idx, cell, state) {
    if (!cell) {
      return 0;
    }
    if (cell.kind === 'bed') {
      if (cell.greenhouse && !cell.crop && !cell.method) {
        return STRUCTURES.greenhouse.removeCost;
      }
      return BED_CLEAR_COST;
    }
    if (cell.kind === 'structure' && STRUCTURES[cell.structure]) {
      return STRUCTURES[cell.structure].removeCost;
    }
    if (cell.kind === 'path' && PATH_MATERIALS[cell.path]) {
      return PATH_MATERIALS[cell.path].removeCost;
    }
    if (cell.kind === 'irrigation' && IRRIGATION_TYPES[cell.irrigation]) {
      return IRRIGATION_TYPES[cell.irrigation].removeCost;
    }
    return 0;
  }

  function clearCost(state, idx) {
    return noisyCost(state, clearBaseCost(idx, state.grid[idx], state));
  }

  function clearCell(state, idx) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
    }
    var missingClearSpade = requireTool(state, 'spade');
    if (missingClearSpade) {
      return missingClearSpade;
    }
    var cell = state.grid[idx];
    if (!cell || cell.kind === 'lodge') {
      return fail('notGrass');
    }
    if (cell.kind === 'grass') {
      return fail('notGrass');
    }
    var ghEmpty = cell.kind === 'bed' && cell.greenhouse && !cell.crop && !cell.method;
    // Taking a structure, path, pipe or empty greenhouse tile down returns the
    // goods to stock. Removing costs no money.
    var returnedGood = null;
    if (cell.kind === 'path' && GOODS['path_' + cell.path]) {
      returnedGood = 'path_' + cell.path;
    } else if (cell.kind === 'irrigation' && GOODS[cell.irrigation]) {
      returnedGood = cell.irrigation;
    } else if (cell.kind === 'structure' && cell.structure !== 'rain_barrel' && GOODS['structure_' + cell.structure]) {
      returnedGood = 'structure_' + cell.structure;
    } else if (ghEmpty) {
      returnedGood = 'greenhouse_tile';
    }
    addGood(state, returnedGood, 1);
    var charge = chargeNoisy(state, 0);
    var removed = cell.kind === 'bed' ? (ghEmpty ? 'greenhouse' : 'bed') : (cell.kind === 'path' ? cell.path : (cell.kind === 'irrigation' ? cell.irrigation : cell.structure));
    var barrelReturned = cell.kind === 'structure' && cell.structure === 'rain_barrel' && !(cell.structureAnchor !== idx && cell.structureAnchor !== null && cell.structureAnchor !== undefined);
    if (barrelReturned) {
      // A taken-down rain barrel goes back to stock instead of being lost.
      state.barrels = (isInt(state.barrels) ? state.barrels : 0) + 1;
    }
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
    } else if (ghEmpty) {
      // Remove this single greenhouse tile; the rest stays as the same greenhouse.
      state.grid[idx] = emptyCell();
      reanchorGreenhouse(state);
    } else if (cell.kind === 'bed' && cell.greenhouse) {
      // Clear only the plant; the greenhouse stays.
      cell.crop = null;
      cell.method = null;
      cell.growth = 0;
      cell.health = 100;
      cell.stress = 0;
      cell.withered = false;
      cell.manualWater = null;
      cell.manualWaterAmount = 0;
    } else {
      state.grid[idx] = emptyCell();
    }
    state.water.capacity = totalCapacity(state);
    state.water.stored = Math.min(state.water.stored, state.water.capacity);
    return { ok: true, kind: 'removed', removed: removed, cost: charge.cost, violation: charge.violation, barrelReturned: barrelReturned, returnedGoods: returnedGood ? [returnedGood] : [], toolBroke: wearTools(state, ['spade']) };
  }

  // Buy a new rain barrel at the hardware store. It waits in stock until it is
  // placed at the lodge downpipe with buildStructure(..., 'rain_barrel').
  function buyBarrel(state) {
    var blocked = requireShopOpen(state);
    if (blocked) {
      return blocked;
    }
    var def = STRUCTURES.rain_barrel;
    if (!def) {
      return fail('unknown');
    }
    if (!canAfford(state, def.cost)) {
      return fail('noMoney');
    }
    spend(state, def.cost, false);
    state.barrels = (isInt(state.barrels) ? state.barrels : 0) + 1;
    return { ok: true, kind: 'barrel', cost: def.cost, stock: state.barrels };
  }

  function applyBedCover(state, idx, coverType) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
    }
    var def = BED_COVERS[coverType];
    var cell = state.grid[idx];
    if (!def || !cell || cell.kind !== 'bed') {
      return fail('notBed');
    }
    if (cell.bedCover === coverType) {
      return fail('alreadyCovered');
    }
    var needCover = goodFailure(state, coverType, 1);
    if (needCover) {
      return needCover;
    }
    takeGood(state, coverType);
    cell.bedCover = coverType;
    return { ok: true, kind: 'bedCover', cover: coverType, cost: 0 };
  }

  function removeBedCover(state, idx) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
    }
    var cell = state.grid[idx];
    if (!cell || cell.kind !== 'bed' || !cell.bedCover) {
      return fail('noBedCover');
    }
    var old = cell.bedCover;
    cell.bedCover = null;
    addGood(state, old, 1);
    return { ok: true, kind: 'bedCoverRemoved', cover: old, cost: 0, returnedGoods: [old] };
  }

  function whitewashTree(state, idx) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
    }
    var cell = state.grid[idx];
    var sdef = cell && cell.kind === 'structure' ? STRUCTURES[cell.structure] : null;
    if (!sdef || !sdef.harvest) {
      return fail('notTree');
    }
    var anchor = structureAnchorOf(state, idx);
    var treeCell = state.grid[anchor];
    if (treeCell.whitewashed) {
      return fail('alreadyWhitewashed');
    }
    if (treeCell.frostLost) {
      return fail('noFruitThisYear');
    }
    var needLime = goodFailure(state, 'lime', 1);
    if (needLime) {
      return needLime;
    }
    takeGood(state, 'lime');
    var parts = structureCellsAt(colOf(anchor), rowOf(anchor));
    if (parts) {
      for (var p = 0; p < parts.length; p += 1) {
        state.grid[parts[p]].whitewashed = true;
      }
    } else {
      treeCell.whitewashed = true;
    }
    return { ok: true, kind: 'whitewashed', structure: treeCell.structure, cell: idx, cost: 0 };
  }

  function collectSnails(state) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
    }
    if (!state.snails || state.snails <= 0) {
      return fail('noSnails');
    }
    state.snails = Math.max(0, state.snails - 1);
    return { ok: true, kind: 'snailsCollected', remaining: state.snails, cost: 0 };
  }

  function spreadSlugPellets(state) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
    }
    if (!state.snails || state.snails <= 0) {
      return fail('noSnails');
    }
    var needPellets = goodFailure(state, 'slug_pellets', 1);
    if (needPellets) {
      return needPellets;
    }
    takeGood(state, 'slug_pellets');
    state.snails = 0;
    return { ok: true, kind: 'snailPellets', cost: 0 };
  }

  function plantCrop(state, idx, cropId, methodId) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
    }
    var missingRake = requireTool(state, 'rake');
    if (missingRake) {
      return missingRake;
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
    // Planting uses one seed from stock. Seeds are bought at the plant market
    // or on the classifieds; planting itself costs no money.
    var ownSeed = usesOwnSeed(state, cropId, methodId);
    if (!ownSeed) {
      return { ok: false, error: 'noSeed', crop: cropId, special: Boolean(crop.special) };
    }
    var cost = plantCostFor(state, cropId, methodId);
    state.seeds[cropId] = seedCount(state, cropId) - 1;
    state.stats.seedsUsed = (state.stats.seedsUsed || 0) + 1;
    cell.crop = cropId;
    cell.method = methodId;
    cell.growth = 0;
    cell.health = 100;
    cell.stress = 0;
    firstWeekMark(state, 'plant');
    var warning = cell.lastFamily === crop.family ? 'rotation' : null;
    return { ok: true, kind: 'planted', crop: cropId, method: methodId, cost: cost, ownSeed: ownSeed, warning: warning, toolBroke: wearTools(state, ['rake']) };
  }

  function sowGreenManure(state, idx) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
    }
    var missingManureRake = requireTool(state, 'rake');
    if (missingManureRake) {
      return missingManureRake;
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
    var needManureSeed = goodFailure(state, 'green_manure_seed', 1);
    if (needManureSeed) {
      return needManureSeed;
    }
    takeGood(state, 'green_manure_seed');
    var cost = 0;
    cell.crop = null;
    cell.method = 'green_manure';
    cell.growth = 0;
    cell.health = 100;
    cell.stress = 0;
    firstWeekMark(state, 'plant');
    return { ok: true, kind: 'greenManure', cost: cost, toolBroke: wearTools(state, ['rake']) };
  }

  function harvest(state, idx) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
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
      var lightProfile = fieldLight(state);
      var units = computeYield(state, idx, lightProfile);
      var points = round2(units * crop.points);
      state.stats.harvestUnits = round2(state.stats.harvestUnits + units);
      state.stats.harvestValue = round2(state.stats.harvestValue + points);
      state.stats.harvests += 1;
      var harvestedCropId = cell.crop;
      var produceStock = produceOf(state);
      produceStock[harvestedCropId] = clamp(round2((produceStock[harvestedCropId] || 0) + units), 0, 999);
      var seedStock = seedsOf(state);
      var seedsBefore = seedCount(state, harvestedCropId);
      var seedsAdded = Math.min(SEEDS_PER_HARVEST, seedCapacity(state) - seedsBefore);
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
      if (treeCell.frostLost) {
        return fail('noFruitThisYear');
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
      var treeProduce = produceOf(state);
      treeProduce[treeCell.structure] = clamp(round2((treeProduce[treeCell.structure] || 0) + treeUnits), 0, 999);
      return { ok: true, kind: 'treeHarvest', structure: treeCell.structure, units: treeUnits, points: treePoints };
    }
    return fail('notMature');
  }

  function applyCompost(state, idx) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
    }
    var missingCompostBarrel = requireTool(state, 'wheelbarrow');
    if (missingCompostBarrel) {
      return missingCompostBarrel;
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
    return { ok: true, kind: 'compost', fertility: cell.fertility, toolBroke: wearTools(state, ['wheelbarrow']) };
  }

  function trimHedge(state, idx) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isNoisyTime(state)) {
      return fail('noisyHours');
    }
    var missingShears = requireTool(state, 'shears');
    if (missingShears) {
      return missingShears;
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
    var charge = chargeNoisy(state, 0);
    var parts = structureCellsAt(colOf(anchor), rowOf(anchor));
    if (parts) {
      for (var p = 0; p < parts.length; p += 1) {
        state.grid[parts[p]].structure = 'hedge_low';
      }
    } else {
      hedge.structure = 'hedge_low';
    }
    return { ok: true, kind: 'trimmed', cost: charge.cost, violation: charge.violation, toolBroke: wearTools(state, ['shears']) };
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

  function seedCapacity(state) {
    return MAX_SEEDS_PER_CROP + (lodgeInterior(state).seedRack ? LODGE_SEED_BONUS : 0);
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

  // Planting itself costs no money; it only uses one seed from stock.
  function plantCostFor(state, cropId, methodId) {
    return 0;
  }

  // Seed price in the plant market: crops sown directly cost the direct seed
  // share, seedling crops cost the seedling seed share. Special plants cost
  // their own price and are sold only on classifieds.
  function seedPrice(cropId) {
    var crop = CROPS[cropId];
    if (!crop) {
      return 0;
    }
    if (isFiniteNumber(crop.seedPrice)) {
      return round2(crop.seedPrice);
    }
    return round2(crop.direct ? METHODS.direct.seedCost : METHODS.seedling.seedCost);
  }

  function buySeed(state, cropId) {
    var blocked = requireShopOpen(state);
    if (blocked) {
      return blocked;
    }
    var crop = CROPS[cropId];
    if (!crop || crop.special) {
      return fail('noCrop');
    }
    var count = seedCount(state, cropId);
    if (count >= seedCapacity(state)) {
      return fail('seedStorageFull');
    }
    var cost = seedPrice(cropId);
    if (!canAfford(state, cost)) {
      return fail('noMoney');
    }
    spend(state, cost, false);
    seedsOf(state)[cropId] = count + 1;
    state.stats.seedsBought = (state.stats.seedsBought || 0) + 1;
    return { ok: true, kind: 'seed', crop: cropId, count: count + 1, cost: cost };
  }

  var MAX_SPARE_TOOLS = 12;

  // Insurance policies sold in the hardware store. The premium is due once a
  // month; a month is BUDGET_PERIOD_WEEKS weeks, like the monthly budget.
  var INSURANCE = {
    storm: { monthly: 3 },
    liability: { monthly: 2 },
    theft: { monthly: 2 }
  };
  // Share of a covered loss that the insurance pays back.
  var INSURANCE_COVER = 0.8;

  function insuranceOf(state) {
    if (!state.insurance || typeof state.insurance !== 'object') {
      state.insurance = { storm: false, liability: false, theft: false };
    }
    return state.insurance;
  }

  function insuranceActive(state, policy) {
    return Boolean(INSURANCE[policy] && state && state.insurance && state.insurance[policy]);
  }

  // Sum of all active monthly premiums.
  function insuranceMonthly(state) {
    var total = 0;
    var ids = Object.keys(INSURANCE);
    for (var i = 0; i < ids.length; i += 1) {
      if (insuranceActive(state, ids[i])) {
        total += INSURANCE[ids[i]].monthly;
      }
    }
    return round2(total);
  }

  // Week changes in which the monthly premium is due (same rhythm as the
  // monthly budget).
  function isInsuranceDueWeek(state) {
    return state.week > state.startWeek && (state.week - state.startWeek) % BUDGET_PERIOD_WEEKS === 0;
  }

  // Book a policy: the first monthly premium is paid right away for the
  // current month. Every month change renews it until the player cancels.
  function buyInsurance(state, policy) {
    var blocked = requireShopOpen(state);
    if (blocked) {
      return blocked;
    }
    var def = INSURANCE[policy];
    if (!def) {
      return fail('unknown');
    }
    var ins = insuranceOf(state);
    if (ins[policy]) {
      return fail('insuranceOwned');
    }
    if (!canAfford(state, def.monthly)) {
      return fail('noMoney');
    }
    spend(state, def.monthly, false);
    ins[policy] = true;
    return { ok: true, kind: 'insuranceBought', policy: policy, cost: def.monthly };
  }

  // Cancel a policy at any time. The premium for the current month is not refunded.
  function cancelInsurance(state, policy) {
    var blocked = requireShopOpen(state);
    if (blocked) {
      return blocked;
    }
    if (!INSURANCE[policy]) {
      return fail('unknown');
    }
    var ins = insuranceOf(state);
    if (!ins[policy]) {
      return fail('insuranceNotActive');
    }
    ins[policy] = false;
    return { ok: true, kind: 'insuranceCancelled', policy: policy };
  }

  // Deduct a loss from the budget. An active policy for this risk pays back
  // INSURANCE_COVER of it, so only the rest is charged.
  function applyInsuranceLoss(state, policy, code, cost, events, extra) {
    var claim = insuranceActive(state, policy) ? round2(cost * INSURANCE_COVER) : 0;
    var net = round2(cost - claim);
    state.budget = round2(Math.max(0, state.budget - net));
    if (state.stats) {
      state.stats.spentGarden = round2((state.stats.spentGarden || 0) + net);
      state.stats.spentTotal = round2((state.stats.spentTotal || 0) + net);
    }
    var ev = extra || {};
    ev.code = code;
    ev.amount = cost;
    ev.claim = claim;
    events.push(ev);
    if (claim > 0) {
      events.push({ code: 'insurance_claim', policy: policy, amount: claim });
    }
  }

  // Storm weeks can damage the lodge, the greenhouse or a tool.
  function resolveStormDamage(state, events) {
    if (!state.weather || state.weather.type !== 'storm') {
      return;
    }
    var week = state.week;
    if (rand(state.seed, week * 131 + 9001, 1) >= 0.7) {
      return;
    }
    var targets = ['lodge'];
    if (countStructures(state, 'greenhouse') > 0) {
      targets.push('greenhouse');
    }
    var hasTool = false;
    var toolIds = Object.keys(TOOLS);
    for (var i = 0; i < toolIds.length; i += 1) {
      if (state.tools && state.tools[toolIds[i]] && state.tools[toolIds[i]].owned) {
        hasTool = true;
      }
    }
    if (hasTool) {
      targets.push('equipment');
    }
    var pick = Math.floor(rand(state.seed, week * 131 + 9001, 2) * targets.length);
    var target = targets[clamp(pick, 0, targets.length - 1)];
    var cost = target === 'lodge' ? 16 : (target === 'greenhouse' ? 28 : 10);
    applyInsuranceLoss(state, 'storm', 'storm_' + target, cost, events, {});
  }

  // A branch or tree from the plot can damage the neighbour's plot.
  function resolveLiability(state, events) {
    var week = state.week;
    if (rand(state.seed, week * 149 + 9201, 1) >= 0.12) {
      return;
    }
    applyInsuranceLoss(state, 'liability', 'liability_damage', 16, events, {});
  }

  // A random owned tool can be stolen from the plot.
  function resolveTheft(state, events) {
    var week = state.week;
    if (rand(state.seed, week * 139 + 9101, 1) >= 0.08) {
      return;
    }
    var owned = [];
    var toolIds = Object.keys(TOOLS);
    for (var i = 0; i < toolIds.length; i += 1) {
      var tid = toolIds[i];
      if (state.tools && state.tools[tid] && state.tools[tid].owned) {
        owned.push(tid);
      }
    }
    if (!owned.length) {
      return;
    }
    var tool = owned[Math.floor(rand(state.seed, week * 139 + 9101, 2) * owned.length) % owned.length];
    var ts = state.tools[tool];
    var def = TOOLS[tool];
    var borrowed = ts.loanDays > 0;
    var claim = !borrowed && insuranceActive(state, 'theft') ? round2(def.usedCost * INSURANCE_COVER) : 0;
    if (claim > 0) {
      state.budget = round2(state.budget + claim);
    }
    var ev = { code: 'tool_stolen', tool: tool, claim: claim, loaned: borrowed };
    // A matching spare from the lodge takes over, like a tool that broke.
    var spareIndex = borrowed ? -1 : bestSpareIndex(state, tool);
    if (borrowed) {
      state.tools[tool] = { owned: false, condition: 0, quality: null, broken: false, loanDays: 0 };
    } else if (spareIndex >= 0) {
      var spare = sparesOf(state).splice(spareIndex, 1)[0];
      state.tools[tool] = { owned: true, condition: spare.condition, quality: 'used', broken: false };
      ev.spare = true;
      ev.spareCondition = spare.condition;
    } else {
      ts.owned = false;
      ts.condition = 0;
      ts.quality = null;
      ts.broken = false;
    }
    events.push(ev);
    if (claim > 0) {
      events.push({ code: 'insurance_claim', policy: 'theft', amount: claim });
    }
  }

  // Charge the monthly premiums at a due week change. A policy that cannot
  // be paid lapses.
  function renewInsurance(state, events) {
    var total = 0;
    var ids = Object.keys(INSURANCE);
    for (var i = 0; i < ids.length; i += 1) {
      var id = ids[i];
      if (!insuranceActive(state, id)) {
        continue;
      }
      var cost = INSURANCE[id].monthly;
      if (!canAfford(state, cost)) {
        state.insurance[id] = false;
        events.push({ code: 'insurance_lapsed', policy: id });
        continue;
      }
      spend(state, cost, false);
      total += cost;
    }
    return round2(total);
  }

  function produceOf(state) {
    if (!state.produce || typeof state.produce !== 'object') {
      state.produce = {};
    }
    return state.produce;
  }

  function sparesOf(state) {
    if (!Array.isArray(state.spares)) {
      state.spares = [];
    }
    return state.spares;
  }

  function producePrice(itemId) {
    if (CROPS[itemId]) {
      return round2(CROPS[itemId].points * 0.5);
    }
    if (itemId === 'tree_apple' || itemId === 'tree_pear') {
      return 1.5;
    }
    return 0;
  }

  function seedSellPrice(cropId) {
    return round2(seedPrice(cropId) * 0.5);
  }

  function toolSalePrice(toolId, condition, quality) {
    var def = TOOLS[toolId];
    if (!def) {
      return 0;
    }
    var base = quality === 'new' ? def.newCost : def.usedCost;
    var cond = clamp(isFiniteNumber(condition) ? condition : 0, 0, 100);
    return Math.max(0.5, round2(base * (0.25 + 0.75 * cond / 100) * 0.45));
  }

  // Expected number of jobs until the tool breaks at this condition.
  function toolRemainingUses(toolId, condition) {
    var def = TOOLS[toolId];
    if (!def || !def.wear) {
      return 0;
    }
    var cond = clamp(isFiniteNumber(condition) ? condition : 0, 0, 100);
    if (cond <= 0) {
      return 0;
    }
    return Math.max(1, Math.ceil(cond / def.wear - 1e-9));
  }

  function generateClassifieds(seed, week, year) {
    seed = yearSeed(seed, year);
    var listings = [];
    var toolIds = Object.keys(TOOLS);
    for (var i = toolIds.length - 1; i > 0; i -= 1) {
      var j = Math.floor(rand(seed, week * 41 + 7200, i + 1) * (i + 1));
      var tmp = toolIds[i];
      toolIds[i] = toolIds[j];
      toolIds[j] = tmp;
    }
    var toolCount = 2 + Math.floor(rand(seed, week * 43 + 7300, 1) * 3);
    if (toolCount > toolIds.length) {
      toolCount = toolIds.length;
    }
    var serial = 0;
    for (var t = 0; t < toolCount; t += 1) {
      var toolId = toolIds[t];
      var def = TOOLS[toolId];
      var roll = rand(seed, week * 37 + 7100, t * 3 + 1);
      var condition = clamp(Math.round(6 + Math.pow(roll, 1.7) * 64), 5, 70);
      var price = Math.max(1, round2(def.usedCost * (0.25 + 0.75 * condition / 100) * (0.55 + rand(seed, week * 47 + 7400, t + 1) * 0.25)));
      serial += 1;
      listings.push({ id: 'c' + week + '-' + serial, type: 'tool', tool: toolId, condition: condition, price: price, sold: false });
    }
    var specialIds = [];
    var cropIds = Object.keys(CROPS);
    for (var c = 0; c < cropIds.length; c += 1) {
      if (CROPS[cropIds[c]].special) {
        specialIds.push(cropIds[c]);
      }
    }
    if (specialIds.length) {
      var plantCount = 1 + Math.floor(rand(seed, week * 53 + 7500, 1) * 2);
      if (plantCount > specialIds.length) {
        plantCount = specialIds.length;
      }
      for (var p = 0; p < plantCount; p += 1) {
        var specialId = specialIds[(p + Math.floor(rand(seed, week * 59 + 7600, p + 1) * specialIds.length)) % specialIds.length];
        var quantity = 1 + Math.floor(rand(seed, week * 61 + 7700, p + 1) * 2);
        var unit = round2(0.8 + rand(seed, week * 67 + 7800, p + 1) * 0.25);
        serial += 1;
        listings.push({ id: 'c' + week + '-' + serial, type: 'plant', crop: specialId, quantity: quantity, price: round2(unit * quantity), sold: false });
      }
    }
    return { week: week, listings: listings, requests: generateRequests(seed, week), seen: false };
  }

  // 1–2 limited requests per week: better price for harvest, seed or a tool.
  var REQUEST_BONUS = 0.5;

  function generateRequests(seed, week) {
    var requests = [];
    var count = 1 + Math.floor(rand(seed, week * 71 + 7900, 1) * 2);
    var produceIds = Object.keys(CROPS).concat(['tree_apple', 'tree_pear']);
    var seedIds = Object.keys(CROPS);
    var toolIds = Object.keys(TOOLS);
    for (var i = 0; i < count; i += 1) {
      var roll = rand(seed, week * 73 + 8000, i + 1);
      var type = roll < 1 / 3 ? 'produce' : (roll < 2 / 3 ? 'seed' : 'tool');
      if (type === 'produce') {
        var pIndex = Math.floor(rand(seed, week * 79 + 8100, i + 1) * produceIds.length);
        var pQty = 1 + Math.floor(rand(seed, week * 83 + 8200, i + 1) * 5);
        requests.push({ id: 'r' + week + '-' + (i + 1), type: 'produce', target: produceIds[pIndex], quantity: pQty, done: false });
      } else if (type === 'seed') {
        var sIndex = Math.floor(rand(seed, week * 89 + 8300, i + 1) * seedIds.length);
        var sQty = 1 + Math.floor(rand(seed, week * 97 + 8400, i + 1) * 3);
        requests.push({ id: 'r' + week + '-' + (i + 1), type: 'seed', target: seedIds[sIndex], quantity: sQty, done: false });
      } else {
        var tIndex = Math.floor(rand(seed, week * 101 + 8500, i + 1) * toolIds.length);
        requests.push({ id: 'r' + week + '-' + (i + 1), type: 'tool', tool: toolIds[tIndex], done: false });
      }
    }
    return requests;
  }

  function requestReward(request, condition, quality) {
    if (!request) {
      return 0;
    }
    if (request.type === 'produce') {
      return round2(producePrice(request.target) * request.quantity * (1 + REQUEST_BONUS));
    }
    if (request.type === 'seed') {
      return round2(seedSellPrice(request.target) * request.quantity * (1 + REQUEST_BONUS));
    }
    if (request.type === 'tool') {
      return round2(toolSalePrice(request.tool, condition, quality) * (1 + REQUEST_BONUS));
    }
    return 0;
  }

  function ensureClassifieds(state) {
    if (!state) {
      return null;
    }
    if (!state.classifieds || state.classifieds.week !== state.week || !Array.isArray(state.classifieds.listings) || !state.classifieds.listings.length || !Array.isArray(state.classifieds.requests)) {
      state.classifieds = generateClassifieds(state.seed, state.week, state.year);
    }
    return state.classifieds;
  }

  function markClassifiedsSeen(state) {
    var data = ensureClassifieds(state);
    if (data) {
      data.seen = true;
    }
    return data;
  }

  function hasNewClassifieds(state) {
    var data = ensureClassifieds(state);
    return Boolean(data && !data.seen);
  }

  function normalizeClassifieds(raw, seed, week, year) {
    if (!raw || raw.week !== week || !Array.isArray(raw.listings)) {
      return generateClassifieds(seed, week, year);
    }
    var list = [];
    var seen = {};
    for (var i = 0; i < raw.listings.length; i += 1) {
      var l = raw.listings[i];
      if (!l || typeof l !== 'object' || typeof l.id !== 'string' || !l.id || seen[l.id]) {
        continue;
      }
      if (!isFiniteNumber(l.price) || l.price <= 0) {
        continue;
      }
      if (l.type === 'tool' && TOOLS[l.tool] && isFiniteNumber(l.condition)) {
        seen[l.id] = true;
        list.push({ id: l.id, type: 'tool', tool: l.tool, condition: clamp(round2(l.condition), 1, 100), price: round2(l.price), sold: Boolean(l.sold) });
      } else if (l.type === 'plant' && CROPS[l.crop] && CROPS[l.crop].special) {
        seen[l.id] = true;
        list.push({ id: l.id, type: 'plant', crop: l.crop, quantity: clamp(isFiniteNumber(l.quantity) ? Math.round(l.quantity) : 1, 1, 5), price: round2(l.price), sold: Boolean(l.sold) });
      }
    }
    if (!list.length) {
      return generateClassifieds(seed, week, year);
    }
    var requests = [];
    var seenRequests = {};
    if (Array.isArray(raw.requests)) {
      for (var r = 0; r < raw.requests.length; r += 1) {
        var rq = raw.requests[r];
        if (!rq || typeof rq !== 'object' || typeof rq.id !== 'string' || !rq.id || seenRequests[rq.id] || seen[rq.id]) {
          continue;
        }
        if (rq.type === 'produce' && (CROPS[rq.target] || rq.target === 'tree_apple' || rq.target === 'tree_pear') && isFiniteNumber(rq.quantity)) {
          seenRequests[rq.id] = true;
          requests.push({ id: rq.id, type: 'produce', target: rq.target, quantity: clamp(Math.round(rq.quantity), 1, 20), done: Boolean(rq.done) });
        } else if (rq.type === 'seed' && CROPS[rq.target] && isFiniteNumber(rq.quantity)) {
          seenRequests[rq.id] = true;
          requests.push({ id: rq.id, type: 'seed', target: rq.target, quantity: clamp(Math.round(rq.quantity), 1, 20), done: Boolean(rq.done) });
        } else if (rq.type === 'tool' && TOOLS[rq.tool]) {
          seenRequests[rq.id] = true;
          requests.push({ id: rq.id, type: 'tool', tool: rq.tool, done: Boolean(rq.done) });
        }
      }
    }
    if (!requests.length) {
      requests = generateRequests(seed, week);
    }
    return { week: week, listings: list, requests: requests, seen: Boolean(raw.seen) };
  }

  function findClassified(state, listingId) {
    ensureClassifieds(state);
    var list = state.classifieds.listings;
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].id === listingId) {
        return list[i];
      }
    }
    return null;
  }

  function buyClassified(state, listingId) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    var listing = findClassified(state, listingId);
    if (!listing || listing.sold) {
      return fail('listingGone');
    }
    if (listing.type === 'tool') {
      var def = TOOLS[listing.tool];
      if (!def) {
        return fail('unknown');
      }
      if (lodgeUsedSlots(state, 1, 0) > lodgeFloorSlots(state)) {
        return fail('noLodgeSpace');
      }
      if (!canAfford(state, listing.price)) {
        return fail('noMoney');
      }
      spend(state, listing.price, false);
      if (!state.tools) {
        state.tools = emptyTools();
      }
      var current = state.tools[listing.tool];
      var duplicate = Boolean(current && current.owned);
      if (!duplicate) {
        state.tools[listing.tool] = { owned: true, condition: listing.condition, quality: 'used', broken: false };
      } else {
        sparesOf(state).push({ id: listing.tool, condition: listing.condition });
      }
      listing.sold = true;
      return { ok: true, kind: 'classifiedTool', tool: listing.tool, condition: listing.condition, quality: 'used', cost: listing.price, duplicate: duplicate };
    }
    if (listing.type === 'plant') {
      var crop = CROPS[listing.crop];
      if (!crop || !crop.special) {
        return fail('unknown');
      }
      var have = seedCount(state, listing.crop);
      var capacity = seedCapacity(state);
      var qty = listing.quantity || 1;
      if (have + qty > capacity) {
        return fail('seedStorageFull');
      }
      if (!canAfford(state, listing.price)) {
        return fail('noMoney');
      }
      spend(state, listing.price, false);
      seedsOf(state)[listing.crop] = have + qty;
      state.stats.seedsBought = (state.stats.seedsBought || 0) + qty;
      listing.sold = true;
      return { ok: true, kind: 'classifiedPlant', crop: listing.crop, count: qty, cost: listing.price, seedStock: have + qty };
    }
    return fail('unknown');
  }

  function findRequest(state, requestId) {
    ensureClassifieds(state);
    var list = state.classifieds.requests || [];
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].id === requestId) {
        return list[i];
      }
    }
    return null;
  }

  function fulfillRequest(state, requestId) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    var request = findRequest(state, requestId);
    if (!request || request.done) {
      return fail('requestGone');
    }
    if (request.type === 'produce') {
      var produce = produceOf(state);
      var stock = isFiniteNumber(produce[request.target]) ? produce[request.target] : 0;
      if (stock + 1e-9 < request.quantity) {
        return fail('notEnoughToSell');
      }
      var reward = requestReward(request);
      var left = round2(stock - request.quantity);
      if (left > 0) {
        produce[request.target] = left;
      } else {
        delete produce[request.target];
      }
      state.budget = round2(state.budget + reward);
      request.done = true;
      return { ok: true, kind: 'request', requestType: 'produce', crop: request.target, units: request.quantity, cost: reward };
    }
    if (request.type === 'seed') {
      var have = seedCount(state, request.target);
      if (have < request.quantity) {
        return fail('notEnoughToSell');
      }
      var seedReward = requestReward(request);
      var seedLeft = have - request.quantity;
      if (seedLeft > 0) {
        seedsOf(state)[request.target] = seedLeft;
      } else {
        delete seedsOf(state)[request.target];
      }
      state.budget = round2(state.budget + seedReward);
      request.done = true;
      return { ok: true, kind: 'request', requestType: 'seed', crop: request.target, count: request.quantity, cost: seedReward };
    }
    if (request.type === 'tool') {
      var ts = state.tools && state.tools[request.tool];
      if (!TOOLS[request.tool] || !ts || !ts.owned) {
        return fail('nothingToSell');
      }
      if (ts.loanDays > 0) {
        return fail('toolLoaned');
      }
      var toolReward = requestReward(request, ts.condition, ts.quality);
      ts.owned = false;
      ts.condition = 0;
      ts.quality = null;
      ts.broken = false;
      state.budget = round2(state.budget + toolReward);
      request.done = true;
      return { ok: true, kind: 'request', requestType: 'tool', tool: request.tool, cost: toolReward };
    }
    return fail('unknown');
  }

  function sellTool(state, toolId, spareIndex) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (typeof spareIndex === 'number' && isInt(spareIndex) && spareIndex >= 0) {
      var spares = sparesOf(state);
      if (spareIndex >= spares.length) {
        return fail('nothingToSell');
      }
      var spare = spares[spareIndex];
      var spareCost = toolSalePrice(spare.id, spare.condition, 'used');
      spares.splice(spareIndex, 1);
      state.budget = round2(state.budget + spareCost);
      return { ok: true, kind: 'soldTool', tool: spare.id, cost: spareCost, condition: spare.condition };
    }
    var def = TOOLS[toolId];
    var ts = state.tools && state.tools[toolId];
    if (!def || !ts || !ts.owned) {
      return fail('nothingToSell');
    }
    if (ts.loanDays > 0) {
      return fail('toolLoaned');
    }
    var condition = ts.condition;
    var cost = toolSalePrice(toolId, condition, ts.quality);
    ts.owned = false;
    ts.condition = 0;
    ts.quality = null;
    ts.broken = false;
    state.budget = round2(state.budget + cost);
    return { ok: true, kind: 'soldTool', tool: toolId, cost: cost, condition: condition };
  }

  function sellSeed(state, cropId, count) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!CROPS[cropId]) {
      return fail('unknown');
    }
    var have = seedCount(state, cropId);
    if (have < 1) {
      return fail('nothingToSell');
    }
    var qty = count === undefined || count === null ? 1 : count;
    if (!isFiniteNumber(qty) || !isInt(qty) || qty < 1) {
      return fail('invalidAmount');
    }
    if (qty > have) {
      return fail('notEnoughToSell');
    }
    var cost = round2(seedSellPrice(cropId) * qty);
    var left = have - qty;
    if (left > 0) {
      seedsOf(state)[cropId] = left;
    } else {
      delete seedsOf(state)[cropId];
    }
    state.budget = round2(state.budget + cost);
    return { ok: true, kind: 'soldSeed', crop: cropId, cost: cost, count: left, sold: qty };
  }

  function sellProduce(state, cropId, amount) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!CROPS[cropId] && cropId !== 'tree_apple' && cropId !== 'tree_pear') {
      return fail('unknown');
    }
    var produce = produceOf(state);
    var stock = isFiniteNumber(produce[cropId]) ? produce[cropId] : 0;
    if (stock <= 0) {
      return fail('nothingToSell');
    }
    var units;
    if (amount === undefined || amount === null) {
      units = stock;
    } else {
      if (!isFiniteNumber(amount) || amount <= 0) {
        return fail('invalidAmount');
      }
      units = round2(amount);
      if (units <= 0) {
        return fail('invalidAmount');
      }
      if (units > stock + 1e-9) {
        return fail('notEnoughToSell');
      }
      if (units > stock) {
        units = stock;
      }
    }
    units = round2(units);
    var cost = round2(producePrice(cropId) * units);
    var left = round2(stock - units);
    if (left > 0) {
      produce[cropId] = left;
    } else {
      delete produce[cropId];
    }
    state.budget = round2(state.budget + cost);
    return { ok: true, kind: 'soldProduce', crop: cropId, units: units, cost: cost, left: left > 0 ? left : 0 };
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
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
    }
    var missingCoverRake = requireTool(state, 'rake');
    if (missingCoverRake) {
      return missingCoverRake;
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
    if (areaShares(state).leisure + 1 > MAX_LEISURE_CELLS) {
      return fail('leisureLimit');
    }
    var seedGood = cover === 'meadow' ? 'meadow_seed' : 'lawn_seed';
    var needSeedGood = goodFailure(state, seedGood, 1);
    if (needSeedGood) {
      return needSeedGood;
    }
    takeGood(state, seedGood);
    var cost = 0;
    cell.cover = cover;
    cell.coverAge = 0;
    return { ok: true, kind: 'cover', cover: cover, cost: cost, toolBroke: wearTools(state, ['rake']) };
  }

  // Mowing a grown lawn gives one compost unit when a compost place has room.
  function mowLawn(state, idx) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    var missingMower = requireTool(state, 'mower');
    if (missingMower) {
      return missingMower;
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
    var charge = chargeNoisy(state, 0);
    cell.coverAge = 0;
    state.stats.mowings = (state.stats.mowings || 0) + 1;
    var compostAdded = 0;
    if (countStructures(state, 'compost') > 0 && state.compost < MAX_COMPOST) {
      state.compost += 1;
      compostAdded = 1;
    }
    return { ok: true, kind: 'mown', cost: charge.cost, compostAdded: compostAdded, violation: charge.violation, toolBroke: wearTools(state, ['mower']) };
  }

  // Removes meadow or lawn and turns the tile back into plain grass.
  function clearCover(state, idx) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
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
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
    }
    var missingSaw = requireTool(state, 'saw');
    if (missingSaw) {
      return missingSaw;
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
    return { ok: true, kind: 'pruned', wood: gained, cost: 0, toolBroke: wearTools(state, ['saw']) };
  }

  function chipWood(state) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    var missingChipSaw = requireTool(state, 'saw');
    if (missingChipSaw) {
      return missingChipSaw;
    }
    if (!isNoisyTime(state)) {
      return fail('noisyHours');
    }
    var mats = materialsOf(state);
    if (mats.wood < 1) {
      return fail('noWood');
    }
    mats.wood -= 1;
    mats.chips = Math.min(MAX_MATERIAL, mats.chips + CHIPS_PER_WOOD);
    return { ok: true, kind: 'chipped', wood: 1, chips: CHIPS_PER_WOOD, toolBroke: wearTools(state, ['saw']) };
  }

  function compostLeaves(state) {
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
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
    var blocked = requireRunning(state);
    if (blocked) {
      return blocked;
    }
    if (!isWorkTime(state)) {
      return fail('restHours');
    }
    var missingMulchBarrel = requireTool(state, 'wheelbarrow');
    if (missingMulchBarrel) {
      return missingMulchBarrel;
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
    return { ok: true, kind: 'mulched', leaves: 1, toolBroke: wearTools(state, ['wheelbarrow']) };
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

  function isGameRunning(state) {
    return Boolean(state) && !state.finished && Boolean(state.clock) && Boolean(state.clock.running);
  }

  function requireRunning(state) {
    if (!state || state.finished) {
      return fail('finished');
    }
    if (!state.clock || !state.clock.running) {
      return fail('paused');
    }
    if (state.lodge && state.lodge.resting) {
      return fail('resting');
    }
    return null;
  }

  // Seconds since midnight of the current game day (0 when the clock is missing).
  function clockSecondsOfDay(state) {
    if (!state || !state.clock) {
      return 0;
    }
    var hour = isFiniteNumber(state.clock.hour) ? clamp(Math.floor(state.clock.hour), 0, DAY_HOURS) : 0;
    var minute = isFiniteNumber(state.clock.minute) ? clamp(Math.floor(state.clock.minute), 0, 59) : 0;
    var second = isFiniteNumber(state.clock.second) ? clamp(Math.floor(state.clock.second), 0, 59) : 0;
    return hour * 3600 + minute * 60 + second;
  }

  // Weekday of the current game day: 1 = Monday ... 7 = Sunday.
  function shopWeekday(state) {
    var day = state && state.clock && isInt(state.clock.day) ? state.clock.day : 1;
    return clamp(day, 1, DAYS_PER_WEEK);
  }

  // True while the market (hardware store and plant market) is open:
  // Monday to Saturday from 9:00 up to 18:00.
  function shopIsOpen(state) {
    if (!state || !state.clock) {
      return false;
    }
    if (SHOP_DAYS.indexOf(shopWeekday(state)) < 0) {
      return false;
    }
    var total = clockSecondsOfDay(state);
    return total >= SHOP_OPEN_HOUR * 3600 && total < SHOP_CLOSE_HOUR * 3600;
  }

  // Next opening after now: { weekday: 1..7, hour: SHOP_OPEN_HOUR }.
  function shopNextOpen(state) {
    var weekday = shopWeekday(state);
    if (SHOP_DAYS.indexOf(weekday) >= 0 && clockSecondsOfDay(state) < SHOP_OPEN_HOUR * 3600) {
      return { weekday: weekday, hour: SHOP_OPEN_HOUR };
    }
    var next = weekday + 1;
    if (next > DAYS_PER_WEEK || SHOP_DAYS.indexOf(next) < 0) {
      next = SHOP_DAYS[0];
    }
    return { weekday: next, hour: SHOP_OPEN_HOUR };
  }

  // Market purchases work while the market is open, even when the clock is
  // paused. While the market is closed they fail with 'shopClosed'.
  function requireShopOpen(state) {
    if (!state || state.finished) {
      return fail('finished');
    }
    if (!shopIsOpen(state)) {
      return fail('shopClosed');
    }
    return null;
  }

  // Game calendar: the first day of a new garden is always 1 January of the
  // first working year. Each game week has seven days. The year is the number
  // of years worked in the garden (1, 2, ...), not a calendar year.
  var DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  var DAYS_PER_YEAR = 365;
  function gameDate(state) {
    var week = state && isInt(state.week) ? state.week : START_WEEK;
    var startWeek = state && isInt(state.startWeek) ? state.startWeek : START_WEEK;
    var rawDay = state && state.clock && isFiniteNumber(state.clock.day) ? state.clock.day : 1;
    var dayInWeek = clamp(Math.round(rawDay), 1, DAYS_PER_WEEK);
    var elapsed = Math.max(0, (week - startWeek) * DAYS_PER_WEEK + (dayInWeek - 1));
    var baseYear = state && isInt(state.year) && state.year >= 1 ? state.year : 1;
    var year = baseYear + Math.floor(elapsed / DAYS_PER_YEAR);
    var dayOfYear = elapsed % DAYS_PER_YEAR;
    var month = 1;
    while (dayOfYear >= DAYS_IN_MONTH[month - 1]) {
      dayOfYear -= DAYS_IN_MONTH[month - 1];
      month += 1;
    }
    return { day: dayOfYear + 1, month: month, year: year };
  }

  function clockParts(totalSeconds) {
    var hour = Math.floor(totalSeconds / 3600);
    var minute = Math.floor((totalSeconds % 3600) / 60);
    return { hour: hour, minute: minute, second: totalSeconds % 60 };
  }

  function tickClock(state) {
    var workerEvents = [];
    if (!state || state.finished) {
      return fail('finished');
    }
    if (!state.clock) {
      return fail('finished');
    }
    if (!state.clock.running) {
      return fail('paused');
    }
    var speed = CLOCK_SPEEDS.indexOf(state.clock.speed) >= 0 ? state.clock.speed : DEFAULT_SPEED;
    var hour = clamp(isInt(state.clock.hour) ? state.clock.hour : 0, 0, DAY_HOURS - 1);
    var minute = clamp(isInt(state.clock.minute) ? state.clock.minute : 0, 0, 59);
    var second = clamp(isInt(state.clock.second) ? state.clock.second : 0, 0, 59);
    var total = hour * 3600 + minute * 60 + second + speed;
    var daysPassed = Math.floor(total / DAY_SECONDS);
    var remainder = total % DAY_SECONDS;
    var dayEnded = daysPassed > 0;
    var weekResolved = false;
    var report = null;
    var campaign = null;
    var returnedTools = advanceLoans(state, daysPassed);
    var newDay = state.clock.day + daysPassed;
    var nextParts = clockParts(remainder);
    state.clock.hour = nextParts.hour;
    state.clock.minute = nextParts.minute;
    state.clock.second = nextParts.second;
    if (state.lodge && state.lodge.resting) {
      applyRestHeal(state, speed);
    }
    workerEvents = advanceWorker(state, speed);
    if (daysPassed > 0) {
      firstWeekMark(state, 'day');
    }
    if (daysPassed > 0 && newDay > DAYS_PER_WEEK) {
      weekResolved = true;
      state.clock.day = 1;
      var previousRunning = state.clock.running;
      state.clock.running = true;
      report = advanceWeek(state);
      if (!report.ok) {
        state.clock.running = previousRunning;
        return report;
      }
      if (report.finished) {
        state.clock.running = false;
        campaign = report.campaign || null;
      }
      return {
        ok: true,
        day: state.clock.day,
        hour: state.clock.hour,
        minute: state.clock.minute,
        second: state.clock.second,
        speed: speed,
        dayEnded: true,
        weekResolved: true,
        report: report,
        finished: Boolean(report.finished),
        campaign: campaign,
        returnedTools: returnedTools,
        orders: workerEvents
      };
    }
    if (daysPassed > 0) {
      state.clock.day = newDay;
    }
    return {
      ok: true,
      day: state.clock.day,
      hour: state.clock.hour,
      minute: state.clock.minute,
      second: state.clock.second,
      speed: speed,
      dayEnded: dayEnded,
      weekResolved: weekResolved,
      report: report,
      finished: false,
      campaign: null,
      returnedTools: returnedTools,
      orders: workerEvents
    };
  }

  function speedTextKey(speed) {
    return SPEED_TEXT_KEYS[speed] || SPEED_TEXT_KEYS[DEFAULT_SPEED];
  }

  function setClockSpeed(state, speed) {
    if (!state || state.finished) {
      return fail('finished');
    }
    if (!state.clock) {
      return fail('finished');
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
    var shares = areaShares(state);
    if (shares.sealed > MAX_SEALED_CELLS) {
      issues.push({ code: 'sealed', percent: shares.sealedPercent, need: 33.3 });
    }
    if (shares.leisure > MAX_LEISURE_CELLS) {
      issues.push({ code: 'leisure', percent: shares.leisurePercent, need: 33.3 });
    }
    var penalty = tallHedges * HEDGE_PENALTY + state.stats.quietViolations * QUIET_PENALTY;
    if (tooLittle) {
      penalty += UNDERUSE_PENALTY;
    }
    if (shares.sealed > MAX_SEALED_CELLS) {
      penalty += UNDERUSE_PENALTY;
    }
    if (shares.leisure > MAX_LEISURE_CELLS) {
      penalty += UNDERUSE_PENALTY;
    }
    var compliance = clamp(20 - penalty + Math.min(6, state.stats.praise * 2), 0, 20);
    return { issues: issues, penalty: penalty, compliance: compliance, productive: productive, productivePercent: sharePercent, tallHedges: tallHedges, areas: shares };
  }

  function designRaw(state) {
    var raw = 0;
    for (var i = 0; i < state.grid.length; i += 1) {
      var cell = state.grid[i];
      if (cell.kind === 'bed' && cell.greenhouse) {
        if (isAnchor(i, cell)) {
          raw += STRUCTURES.greenhouse.beauty;
        }
      } else if (cell.kind === 'bed' && cell.raised) {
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
      waterCost: round2((state.water && state.water.cost) || 0),
      spentTotal: round2((state.stats && state.stats.spentTotal) || 0),
      spentWater: round2((state.stats && state.stats.spentWater) || 0),
      spentGarden: round2((state.stats && state.stats.spentGarden) || 0)
    };
  }

  function parseResultStats(raw) {
    var src = raw && typeof raw === 'object' ? raw : {};
    var out = {};
    var ints = ['harvests', 'seedsSaved', 'seedsUsed', 'seedsBought', 'seedStock', 'compostApplied', 'mowings', 'leavesComposted', 'woodBeds', 'chipBeds', 'mulchedBeds'];
    for (var i = 0; i < ints.length; i += 1) {
      out[ints[i]] = isFiniteNumber(src[ints[i]]) ? Math.max(0, Math.round(src[ints[i]])) : 0;
    }
    var floats = ['harvestUnits', 'harvestValue', 'waterUsed', 'waterCost', 'spentTotal', 'spentWater', 'spentGarden'];
    for (var j = 0; j < floats.length; j += 1) {
      out[floats[j]] = isFiniteNumber(src[floats[j]]) ? round2(Math.max(0, src[floats[j]])) : 0;
    }
    return out;
  }

  function buildChronicleEntry(state, result) {
    var stats = result && result.stats ? result.stats : statsSnapshot(state);
    var medals = result && Array.isArray(result.medals) ? result.medals : [];
    return {
      year: isInt(state.year) && state.year >= 1 ? state.year : 1,
      startWeek: isInt(state.startWeek) ? state.startWeek : START_WEEK,
      endWeek: isInt(state.week) ? state.week : END_WEEK,
      score: result && isFiniteNumber(result.total) ? clamp(Math.round(result.total), 0, 100) : 0,
      rank: result && isFiniteNumber(result.rank) ? clamp(Math.round(result.rank), 1, 4) : 4,
      prize: result && isFiniteNumber(result.prize) ? Math.max(0, Math.round(result.prize)) : 0,
      verdict: result && (result.verdict === 'win' || result.verdict === 'good' || result.verdict === 'weak') ? result.verdict : 'good',
      harvests: stats.harvests || 0,
      harvestUnits: round2(stats.harvestUnits || 0),
      harvestValue: round2(stats.harvestValue || 0),
      expensesTotal: round2(stats.spentTotal || 0),
      expensesWater: round2(stats.spentWater || 0),
      expensesGarden: round2(stats.spentGarden || 0),
      budgetEnd: round2(state.budget || 0),
      medals: medals.map(function (m) {
        return { id: m.id, value: round2(m.value || 0), target: round2(m.target || 0), earned: Boolean(m.earned) };
      }),
      cycle: {
        compostApplied: stats.compostApplied || 0,
        mowings: stats.mowings || 0,
        leavesComposted: stats.leavesComposted || 0,
        woodBeds: stats.woodBeds || 0,
        chipBeds: stats.chipBeds || 0,
        mulchedBeds: stats.mulchedBeds || 0,
        seedsSaved: stats.seedsSaved || 0,
        seedsUsed: stats.seedsUsed || 0,
        seedsBought: stats.seedsBought || 0,
        seedStock: stats.seedStock || 0,
        waterUsed: round2(stats.waterUsed || 0)
      }
    };
  }

  function parseResultMedals(raw) {
    if (!Array.isArray(raw)) {
      return null;
    }
    var medals = [];
    for (var i = 0; i < raw.length && medals.length < MEDAL_IDS.length; i += 1) {
      var m = raw[i];
      if (m && MEDAL_IDS.includes(m.id) && isFiniteNumber(m.value) && isFiniteNumber(m.target)) {
        medals.push({ id: m.id, value: round2(Math.max(0, m.value)), target: round2(Math.max(0, m.target)), earned: Boolean(m.earned) });
      }
    }
    return medals.length ? medals : null;
  }

  function parseChronicleEntry(raw) {
    if (!raw || typeof raw !== 'object' || !isInt(raw.year) || raw.year < 1 || raw.year > 9999) {
      return null;
    }
    function intVal(value) {
      return isFiniteNumber(value) ? Math.max(0, Math.round(value)) : 0;
    }
    function numVal(value) {
      return isFiniteNumber(value) ? round2(Math.max(0, value)) : 0;
    }
    var medals = [];
    if (Array.isArray(raw.medals)) {
      for (var m = 0; m < raw.medals.length && m < MEDAL_IDS.length; m += 1) {
        var rm = raw.medals[m];
        if (rm && MEDAL_IDS.includes(rm.id)) {
          medals.push({ id: rm.id, value: numVal(rm.value), target: numVal(rm.target), earned: Boolean(rm.earned) });
        }
      }
    }
    var cyc = raw.cycle && typeof raw.cycle === 'object' ? raw.cycle : {};
    return {
      year: raw.year,
      startWeek: isInt(raw.startWeek) ? clamp(raw.startWeek, START_WEEK, END_WEEK) : START_WEEK,
      endWeek: isInt(raw.endWeek) ? clamp(raw.endWeek, START_WEEK, END_WEEK) : END_WEEK,
      score: isFiniteNumber(raw.score) ? clamp(Math.round(raw.score), 0, 100) : 0,
      rank: isFiniteNumber(raw.rank) ? clamp(Math.round(raw.rank), 1, 4) : 4,
      prize: isFiniteNumber(raw.prize) ? Math.max(0, Math.round(raw.prize)) : 0,
      verdict: raw.verdict === 'win' || raw.verdict === 'good' || raw.verdict === 'weak' ? raw.verdict : 'good',
      harvests: intVal(raw.harvests),
      harvestUnits: numVal(raw.harvestUnits),
      harvestValue: numVal(raw.harvestValue),
      expensesTotal: numVal(raw.expensesTotal),
      expensesWater: numVal(raw.expensesWater),
      expensesGarden: numVal(raw.expensesGarden),
      budgetEnd: isFiniteNumber(raw.budgetEnd) ? round2(raw.budgetEnd) : 0,
      medals: medals,
      cycle: {
        compostApplied: intVal(cyc.compostApplied),
        mowings: intVal(cyc.mowings),
        leavesComposted: intVal(cyc.leavesComposted),
        woodBeds: intVal(cyc.woodBeds),
        chipBeds: intVal(cyc.chipBeds),
        mulchedBeds: intVal(cyc.mulchedBeds),
        seedsSaved: intVal(cyc.seedsSaved),
        seedsUsed: intVal(cyc.seedsUsed),
        seedsBought: intVal(cyc.seedsBought),
        seedStock: intVal(cyc.seedStock),
        waterUsed: numVal(cyc.waterUsed)
      }
    };
  }

  // Judges the season, pays the prize and writes the chronicle entry. The game
  // stays unfinished; finishSeason ends it, while in free mode the next year
  // starts after this.
  function recordSeasonResult(state) {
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
      year: isInt(state.year) && state.year >= 1 ? state.year : 1,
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
    if (!Array.isArray(state.chronicle)) {
      state.chronicle = [];
    }
    var entry = buildChronicleEntry(state, state.result);
    var replaced = false;
    for (var c = 0; c < state.chronicle.length; c += 1) {
      if (state.chronicle[c].year === entry.year) {
        state.chronicle[c] = entry;
        replaced = true;
        break;
      }
    }
    if (!replaced) {
      state.chronicle.push(entry);
    }
    return state.result;
  }

  function finishSeason(state) {
    var result = recordSeasonResult(state);
    state.finished = true;
    return result;
  }

  // Free mode runs without an end: after week 52 the next garden year starts
  // with the first week of the season. Plot, lodge, tools, seeds, materials and
  // budget stay; year statistics, yearly weather and yearly offers start fresh.
  function startNextYear(state) {
    state.year = (isInt(state.year) && state.year >= 1 ? state.year : 1) + 1;
    state.week = isInt(state.startWeek) ? state.startWeek : START_WEEK;
    state.stats = emptyStats();
    if (state.water) {
      state.water.used = 0;
      state.water.cost = 0;
    }
    state.weekRain = 0;
    for (var i = 0; i < state.grid.length; i += 1) {
      if (state.grid[i] && state.grid[i].pruned) {
        state.grid[i].pruned = false;
      }
    }
    state.weather = weatherFor(state.seed, state.week, state.year);
    state.classifieds = generateClassifieds(state.seed, state.week, state.year);
    return state;
  }

  function randomEvent(state, shade) {
    var week = state.week;
    var seed = yearSeed(state.seed, state.year);
    var candidates = [];
    if (state.supply === 'rain' && state.water.capacity > state.water.stored) {
      candidates.push('neighbor_water');
    }
    candidates.push('neighbor_seed_gift');
    if (countStructures(state, 'compost') > 0 && state.compost < MAX_COMPOST) {
      candidates.push('neighbor_compost');
    }
    candidates.push('board_inspection');
    if (state.supply === 'rain' && state.water.capacity > state.water.stored) {
      candidates.push('mild_rain');
    }
    var cropCells = [];
    var brassicaCells = [];
    for (var i = 0; i < state.grid.length; i += 1) {
      if (state.grid[i].kind === 'bed' && state.grid[i].crop) {
        cropCells.push(i);
        if (CROPS[state.grid[i].crop] && CROPS[state.grid[i].crop].family === 'brassica') {
          brassicaCells.push(i);
        }
      }
    }
    if (cropCells.length > 0) {
      candidates.push('snail');
      if (week >= 14 && week <= 36) {
        candidates.push('ladybugs');
      }
      if (week >= 16 && week <= 38 && state.snails === 0) {
        candidates.push('snail_invasion');
      }
      if (brassicaCells.length > 0 && week >= 14 && week <= 36) {
        candidates.push('pest_cabbage');
      }
    }
    var pick = Math.floor(rand(seed, week, 501) * candidates.length);
    var chosen = candidates[clamp(pick, 0, candidates.length - 1)];
    if (chosen === 'mild_rain') {
      var mildAdd = Math.min(25, state.water.capacity - state.water.stored);
      state.water.stored += mildAdd;
      return { code: 'mild_rain', amount: mildAdd };
    }
    if (chosen === 'ladybugs') {
      var healed = 0;
      for (var lc = 0; lc < cropCells.length; lc += 1) {
        var lcell = state.grid[cropCells[lc]];
        if (lcell.crop && !lcell.withered) {
          var beforeHealth = lcell.health;
          lcell.health = Math.min(100, lcell.health + 8);
          healed += lcell.health - beforeHealth;
        }
      }
      if (healed <= 0) {
        return null;
      }
      return { code: 'ladybugs', amount: 8 };
    }
    if (chosen === 'snail_invasion') {
      state.snails = SNAIL_INVASION_WEEKS;
      return { code: 'snail_invasion' };
    }
    if (chosen === 'pest_cabbage') {
      var brassica = brassicaCells[Math.floor(rand(seed, week, 507) * brassicaCells.length)];
      var bcell = state.grid[brassica];
      if (bcell.bedCover === 'net' || bcell.greenhouse) {
        return { code: 'pest_net', crop: bcell.crop, cell: cellName(brassica), amount: 0 };
      }
      bcell.health = Math.max(10, bcell.health - CABBAGE_PEST_DAMAGE);
      return { code: 'pest_cabbage', crop: bcell.crop, cell: cellName(brassica), amount: CABBAGE_PEST_DAMAGE };
    }
    if (chosen === 'neighbor_water') {
      var add = Math.min(40, state.water.capacity - state.water.stored, Math.max(0, Math.round(30 + rand(seed, week, 502) * 20)));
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
      var target = cropCells[Math.floor(rand(seed, week, 503) * cropCells.length)];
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

  // Spring frost around week 12 can freeze fruit tree blossoms. A whitewashed
  // trunk protects them; otherwise there is no fruit harvest this year.
  function lateFrostEvents(state) {
    var events = [];
    if (!state || state.week !== 12) {
      return events;
    }
    if (rand(state.seed, 1201, 12) >= 0.55) {
      return events;
    }
    for (var i = 0; i < state.grid.length; i += 1) {
      var cell = state.grid[i];
      if (!cell || cell.kind !== 'structure' || (cell.structure !== 'tree_apple' && cell.structure !== 'tree_pear')) {
        continue;
      }
      if (!isAnchor(i, cell)) {
        continue;
      }
      if (cell.whitewashed) {
        events.push({ code: 'frost_protected', structure: cell.structure, cell: cellName(i) });
        continue;
      }
      if (cell.frostLost) {
        continue;
      }
      var parts = structureCellsAt(colOf(i), rowOf(i));
      if (parts) {
        for (var p = 0; p < parts.length; p += 1) {
          state.grid[parts[p]].frostLost = true;
        }
      } else {
        cell.frostLost = true;
      }
      events.push({ code: 'late_frost', structure: cell.structure, cell: cellName(i) });
    }
    return events;
  }

  // Weekly crop simulation. Growth mixes weather, light at the field, water
  // supply and soil nutrients. Light, heat and cold change health and yield.
  function resolveCrops(state) {
    var weather = state.weather;
    var wdef = WEATHER[weather.type] || WEATHER.cloudy;
    var lightProfile = fieldLight(state);
    var shortageCells = [];
    var lightLowCells = [];
    var lightHighCells = [];
    var heatCells = [];
    var heatDamage = 0;
    var coldCells = [];
    var coldDamage = 0;
    var snailCells = [];
    var snailProtected = 0;
    var snailDamage = 0;
    var events = [];
    var waterCost = 0;
    var week = state.week;
    var snailBirds = state.garden && isFiniteNumber(state.garden.birds) ? state.garden.birds : 0;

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
      var irrigated = isIrrigated(state, i);
      var need = waterNeedFor(state, i, weather, lightProfile);
      if (irrigated) {
        need = round2(need * IRRIGATION_WATER_FACTOR);
      }
      var coverage = 1;
      if (cell.manualWater === week) {
        // Water was already drawn and paid by hand during the week.
        coverage = 1;
      } else if (state.supply === 'rain') {
        var take = Math.min(need, state.water.stored);
        state.water.stored = round2(state.water.stored - take);
        coverage = need > 0 ? clamp(take / need, 0, 1) : 1;
      } else {
        // With a tap, stored rainwater is used first; the rest comes from the tap.
        var rainTake = Math.min(need, state.water.stored);
        state.water.stored = round2(state.water.stored - rainTake);
        var tapNeed = round2(need - rainTake);
        if (tapNeed > 0) {
          state.water.used = round2(state.water.used + tapNeed);
          waterCost += tapNeed * TAP_PRICE;
        }
      }
      var light = fieldLightAt(state, i, lightProfile);
      var lightFactor = lightGrowth(light.quality);
      var method = METHODS[cell.method] || METHODS.direct;
      var shortage = coverage < 0.995;
      var insideGreenhouse = Boolean(cell.greenhouse);
      var rate;
      if (insideGreenhouse) {
        // Weather growth (rain, storm, clouds) does not reach inside. Sun adds speed;
        // warmth-loving crops grow better, cool crops grow worse.
        var ghAffinity = greenhouseAffinity(cell.crop || (cell.method === 'green_manure' ? 'green_manure' : ''));
        rate = method.growMul * lightFactor * nutrientGrowth(cell, def);
        rate *= 1 + GREENHOUSE_SUN_GROW * greenhouseSun(state, i, lightProfile);
        rate *= ghAffinity.grow;
      } else {
        rate = wdef.growth * method.growMul * lightFactor * nutrientGrowth(cell, def);
      }
      if (cell.raised) {
        rate *= 1.08;
      }
      if (!insideGreenhouse && nextToGreenhouse(state, i)) {
        rate *= GREENHOUSE_GROW;
      }
      if (cell.health < 40) {
        rate *= 0.8;
      }
      if (shortage) {
        cell.stress += 1;
        cell.health = Math.max(0, cell.health - Math.max(1, Math.round(15 * (1 - coverage))));
        shortageCells.push(i);
        // Rationed water lets the plant grow only in proportion to what it gets.
        cell.growth = Math.round((cell.growth + rate * coverage * 0.85) * 100) / 100;
      } else {
        cell.growth = Math.round((cell.growth + rate) * 100) / 100;
        cell.stress = 0;
        cell.health = Math.min(100, cell.health + 2);
        if (wasMature) {
          cell.health = Math.max(35, cell.health - 3);
        }
      }

      if (light.alert === 'lightLow') {
        lightLowCells.push(i);
      } else if (light.alert === 'lightHigh') {
        lightHighCells.push(i);
      }
      if (light.alert) {
        cell.health = Math.max(0, cell.health - Math.round((LIGHT_HEALTH_THRESHOLD - light.quality) * 25));
      }

      // Heat harms leafy crops most. Shade and leaf mulch soften the stress.
      if (weather.temp >= 28) {
        var heatMul = 1 - Math.min(0.6, light.shadeRatio * 1.1);
        if (cell.leafMulch) {
          heatMul *= 0.8;
        }
        var heatLoss = Math.round((HEAT_STRESS_HEALTH[def.heat] || HEAT_STRESS_HEALTH.mid) * heatMul);
        if (heatLoss > 0) {
          cell.health = Math.max(0, cell.health - heatLoss);
          heatCells.push(i);
          heatDamage += heatLoss;
        }
      }
      // Late cold snaps and storms hurt crops without shelter. The greenhouse
      // and a protective sheet keep both away.
      var sheltered = insideGreenhouse || cell.bedCover === 'tarp';
      if (!sheltered && weather.temp < COLD_THRESHOLD && (def.heat === 'high' || def.family === 'fruiting')) {
        cell.health = Math.max(0, cell.health - COLD_STRESS_HEALTH);
        coldCells.push(i);
        coldDamage += COLD_STRESS_HEALTH;
      }

      if (!sheltered && wdef.storm > 0 && rand(state.seed, week, 2000 + i) < wdef.storm) {
        var damage = cell.method === 'mixed' ? 6 : 12;
        cell.health = Math.max(0, cell.health - damage);
        events.push({ code: 'storm_damage', crop: cell.crop, cell: cellName(i), amount: damage });
      }
      // A snail invasion damages crops that are not protected by a sheet,
      // mixed culture, marigolds, leaf mulch, birds or the greenhouse.
      if (state.snails > 0 && cell.crop) {
        var snailShielded = sheltered || cell.method === 'mixed' || cell.leafMulch || snailBirds >= SNAIL_BIRDS || hasNeighbor(state, i, function (n) {
          return n.kind === 'bed' && n.crop === 'marigold';
        });
        if (snailShielded) {
          snailProtected += 1;
        } else {
          cell.health = Math.max(0, cell.health - SNAIL_DAMAGE);
          snailCells.push(i);
          snailDamage += SNAIL_DAMAGE;
        }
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

    function addSummary(list, code, amount) {
      if (list.length === 0) {
        return;
      }
      events.push({
        code: code,
        count: list.length,
        cells: list.slice(0, 8).map(cellName).join(', '),
        amount: amount || 0
      });
    }
    addSummary(lightLowCells, 'light_low');
    addSummary(lightHighCells, 'light_high');
    addSummary(heatCells, 'heat_stress', heatDamage);
    addSummary(coldCells, 'cold_stress', coldDamage);
    if (state.snails > 0) {
      if (snailCells.length > 0) {
        events.push({ code: 'snails_damage', count: snailCells.length, cells: snailCells.slice(0, 8).map(cellName).join(', '), amount: snailDamage });
      } else if (snailProtected > 0) {
        events.push({ code: 'snails_contained', count: snailProtected, cells: '', amount: 0 });
      }
      state.snails = Math.max(0, state.snails - 1);
    }

    if (shortageCells.length > 0) {
      state.stats.waterShortageWeeks += 1;
    }
    if (waterCost > 0) {
      waterCost = round2(waterCost);
      state.water.cost = round2(state.water.cost + waterCost);
      state.budget = round2(state.budget - waterCost);
      state.stats.spentWater = round2((state.stats.spentWater || 0) + waterCost);
      state.stats.spentTotal = round2((state.stats.spentTotal || 0) + waterCost);
      if (state.budget < 0) {
        state.budget = 0;
      }
    }
    return {
      shortageCells: shortageCells,
      lightLowCells: lightLowCells,
      lightHighCells: lightHighCells,
      events: events,
      waterCost: waterCost
    };
  }

  function advanceWeek(state) {
    if (state.finished) {
      return fail('finished');
    }
    var resolvedWeek = state.week;
    var firstWeekResult = null;
    var resolvedWeather = weatherSnapshot(state.weather);
    var cropResult = resolveCrops(state);
    var gardenResult = resolveGarden(state);
    var event = randomEvent(state, computeShade(state));
    var events = cropResult.events.slice();
    if (event) {
      events.push(event);
    }
    var frostEvents = lateFrostEvents(state);
    for (var fe = 0; fe < frostEvents.length; fe += 1) {
      events.push(frostEvents[fe]);
    }
    resolveStormDamage(state, events);
    resolveLiability(state, events);
    resolveTheft(state, events);
    if (countStructures(state, 'compost') > 0) {
      state.compost = Math.min(MAX_COMPOST, state.compost + 1);
    }
    var historyEntry = {
      week: resolvedWeek,
      weather: resolvedWeather.type,
      sunHours: resolvedWeather.sunHours,
      events: events.map(function (e) { return e.code; }),
      shortageCount: cropResult.shortageCells.length,
      harvestValue: state.stats.harvestValue
    };
    state.history.push(historyEntry);
    if (state.history.length > 60) {
      state.history.shift();
    }
    if (state.firstWeek && state.firstWeek.active && resolvedWeek >= state.firstWeek.startWeek) {
      firstWeekMark(state, 'week');
      var allFirstWeekDone = true;
      for (var fw = 0; fw < FIRST_WEEK_GOAL_KEYS.length; fw += 1) {
        if (!state.firstWeek.done[FIRST_WEEK_GOAL_KEYS[fw]]) {
          allFirstWeekDone = false;
        }
      }
      state.firstWeek.completed = allFirstWeekDone;
      state.firstWeek.active = false;
      firstWeekResult = { completed: allFirstWeekDone };
    }
    var campaignEnd = evaluateCampaign(state, resolvedWeek);
    if (campaignEnd) {
      var campaignResult = finishCampaign(state, campaignEnd);
      state.weekRain = 0;
      return {
        ok: true,
        finished: true,
        resolvedWeek: resolvedWeek,
        resolvedWeather: resolvedWeather,
        events: events,
        shortageCells: cropResult.shortageCells,
        lightLowCells: cropResult.lightLowCells,
        lightHighCells: cropResult.lightHighCells,
        waterCost: cropResult.waterCost,
        rainCollected: 0,
        leavesGained: gardenResult.leavesGained,
        insects: gardenResult.insects,
        birds: gardenResult.birds,
        newWeek: resolvedWeek,
        newWeather: resolvedWeather,
        monthlyGrant: 0,
        insuranceCost: 0,
        firstWeek: firstWeekResult,
        campaign: campaignResult.campaign,
        result: campaignResult
      };
    }
    if (resolvedWeek >= END_WEEK) {
      state.weekRain = 0;
      if (state.mode === 'campaign') {
        var campaignResult = finishSeason(state);
        return {
          ok: true,
          finished: true,
          resolvedWeek: resolvedWeek,
          resolvedWeather: resolvedWeather,
          events: events,
          shortageCells: cropResult.shortageCells,
          lightLowCells: cropResult.lightLowCells,
          lightHighCells: cropResult.lightHighCells,
          waterCost: cropResult.waterCost,
          rainCollected: 0,
          leavesGained: gardenResult.leavesGained,
          insects: gardenResult.insects,
          birds: gardenResult.birds,
          newWeek: resolvedWeek,
          newWeather: resolvedWeather,
          monthlyGrant: 0,
          insuranceCost: 0,
          firstWeek: firstWeekResult,
          result: campaignResult
        };
      }
      var result = recordSeasonResult(state);
      startNextYear(state);
      return {
        ok: true,
        finished: false,
        yearEnded: true,
        year: state.year,
        resolvedWeek: resolvedWeek,
        resolvedWeather: resolvedWeather,
        events: events,
        shortageCells: cropResult.shortageCells,
        lightLowCells: cropResult.lightLowCells,
        lightHighCells: cropResult.lightHighCells,
        waterCost: cropResult.waterCost,
        rainCollected: 0,
        leavesGained: gardenResult.leavesGained,
        insects: gardenResult.insects,
        birds: gardenResult.birds,
        newWeek: state.week,
        newWeather: weatherSnapshot(state.weather),
        monthlyGrant: 0,
        insuranceCost: 0,
        firstWeek: firstWeekResult,
        result: result
      };
    }
    state.week += 1;
    state.weather = weatherFor(state.seed, state.week, state.year);
    state.classifieds = generateClassifieds(state.seed, state.week, state.year);
    var insuranceCost = isInsuranceDueWeek(state) ? renewInsurance(state, events) : 0;
    var rainCollected = collectRain(state);
    state.weekRain = rainCollected;
    var monthlyGrant = 0;
    var plan = state.budgetPlan || budgetPlanFor('hobby');
    if (plan.monthly > 0 && state.week > state.startWeek && (state.week - state.startWeek) % BUDGET_PERIOD_WEEKS === 0) {
      monthlyGrant = plan.monthly;
      state.budget = round2(state.budget + monthlyGrant);
    }
    return {
      ok: true,
      finished: false,
      resolvedWeek: resolvedWeek,
      resolvedWeather: resolvedWeather,
      events: events,
      shortageCells: cropResult.shortageCells,
      lightLowCells: cropResult.lightLowCells,
      lightHighCells: cropResult.lightHighCells,
      waterCost: cropResult.waterCost,
      rainCollected: rainCollected,
      leavesGained: gardenResult.leavesGained,
      insects: gardenResult.insects,
      birds: gardenResult.birds,
      newWeek: state.week,
      newWeather: weatherSnapshot(state.weather),
      monthlyGrant: monthlyGrant,
      insuranceCost: insuranceCost,
      firstWeek: firstWeekResult
    };
  }

  function weatherSnapshot(weather) {
    return {
      type: weather.type,
      rain: weather.rain,
      temp: weather.temp,
      sunHours: weather.sunHours,
      daylightHours: weather.daylightHours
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
    var startWeek = isInt(raw.startWeek) ? Math.min(clamp(raw.startWeek, START_WEEK, END_WEEK), raw.week) : START_WEEK;
    var campaignDef = raw.campaign && typeof raw.campaign === 'object' && CAMPAIGNS[raw.campaign.id] ? CAMPAIGNS[raw.campaign.id] : null;
    var campaign = campaignDef ? { id: campaignDef.id, done: Boolean(raw.campaign.done), success: Boolean(raw.campaign.success) } : null;
    var firstWeekRaw = raw.firstWeek && typeof raw.firstWeek === 'object' ? raw.firstWeek : null;
    var firstWeek = emptyFirstWeek(false, startWeek);
    if (firstWeekRaw) {
      firstWeek.active = Boolean(firstWeekRaw.active) && !campaign;
      firstWeek.skipped = Boolean(firstWeekRaw.skipped);
      firstWeek.completed = Boolean(firstWeekRaw.completed);
      firstWeek.startWeek = isInt(firstWeekRaw.startWeek) ? clamp(firstWeekRaw.startWeek, START_WEEK, END_WEEK) : startWeek;
      var firstWeekDoneRaw = firstWeekRaw.done && typeof firstWeekRaw.done === 'object' ? firstWeekRaw.done : {};
      for (var fwi = 0; fwi < FIRST_WEEK_GOAL_KEYS.length; fwi += 1) {
        firstWeek.done[FIRST_WEEK_GOAL_KEYS[fwi]] = Boolean(firstWeekDoneRaw[FIRST_WEEK_GOAL_KEYS[fwi]]);
      }
    }
    var interior = normalizeInterior(lodge.interior);
    var base = {
      version: 1,
      seed: Math.floor(raw.seed),
      startWeek: startWeek,
      week: raw.week,
      year: isInt(raw.year) && raw.year >= 1 ? raw.year : 1,
      mode: campaign ? 'campaign' : 'free',
      campaign: campaign,
      firstWeek: firstWeek,
      budget: round2(raw.budget),
      budgetPlan: normalizeBudgetPlan(raw.budgetPlan),
      supply: raw.supply,
      lodge: { kind: lodge.kind, x: lodge.x, y: lodge.y, w: dims.w, h: dims.h, rotated: rotated, area: LODGES[lodge.kind].area, interior: interior, resting: Boolean(lodge.resting) && interior.sofa, restSeconds: isFiniteNumber(lodge.restSeconds) ? Math.max(0, lodge.restSeconds % 3600) : 0 },
      grid: [],
      weather: weatherFor(Math.floor(raw.seed), raw.week, isInt(raw.year) && raw.year >= 1 ? raw.year : 1),
      water: { stored: 0, capacity: 0, used: 0, cost: 0 },
      compost: clamp(isFiniteNumber(raw.compost) ? Math.floor(raw.compost) : 0, 0, MAX_COMPOST),
      barrels: clamp(isInt(raw.barrels) ? raw.barrels : 0, 0, 9999),
      goods: {},
      materials: { leaves: 0, wood: 0, chips: 0 },
      seeds: {},
      produce: {},
      spares: [],
      insurance: { storm: false, liability: false, theft: false },
      garden: { insects: 0, birds: 0 },
      snails: 0,
      weekRain: 0,
      stats: emptyStats(),
      tools: raw.tools && typeof raw.tools === 'object' ? emptyTools() : starterTools('used'),
      respectQuietHours: true,
      clock: {
        day: clamp(isInt(raw.clock && raw.clock.day) ? raw.clock.day : 1, 1, DAYS_PER_WEEK),
        hour: clamp(isInt(raw.clock && raw.clock.hour) ? raw.clock.hour : DAY_START_HOUR, 0, DAY_HOURS - 1),
        minute: clamp(isInt(raw.clock && raw.clock.minute) ? raw.clock.minute : 0, 0, 59),
        second: clamp(isInt(raw.clock && raw.clock.second) ? raw.clock.second : 0, 0, 59),
        running: Boolean(raw.clock && raw.clock.running),
        speed: raw.clock && CLOCK_SPEEDS.indexOf(raw.clock.speed) >= 0 ? raw.clock.speed : DEFAULT_SPEED
      },
      worker: null,
      orders: [],
      nextOrderId: 1,
      history: [],
      chronicle: [],
      finished: Boolean(raw.finished),
      result: null
    };
    base.worker = normalizeWorker(raw.worker, base);
    base.orders = normalizeOrders(raw.orders, base);
    base.classifieds = normalizeClassifieds(raw.classifieds, base.seed, base.week, base.year);
    if (raw.insurance && typeof raw.insurance === 'object') {
      var insIds = Object.keys(INSURANCE);
      for (var ii = 0; ii < insIds.length; ii += 1) {
        base.insurance[insIds[ii]] = Boolean(raw.insurance[insIds[ii]]);
      }
    }
    var w = raw.weather;
    if (w && WEATHER[w.type] && isFiniteNumber(w.rain) && isFiniteNumber(w.temp)) {
      var computed = weatherFor(Math.floor(raw.seed), raw.week, base.year);
      var seasonTimes = SUN_TIMES[seasonForWeek(raw.week)];
      var maxDaylight = seasonTimes.set - seasonTimes.rise;
      base.weather = {
        type: w.type,
        rain: clamp(Math.round(w.rain), 0, 100),
        temp: clamp(Math.round(w.temp), -30, 50),
        sunHours: isFiniteNumber(w.sunHours) ? clamp(round2(w.sunHours), 0, maxDaylight) : computed.sunHours,
        daylightHours: maxDaylight
      };
    }
    if (raw.water && typeof raw.water === 'object') {
      base.water.stored = isFiniteNumber(raw.water.stored) ? round2(Math.max(0, raw.water.stored)) : 0;
      base.water.capacity = isFiniteNumber(raw.water.capacity) ? Math.max(0, Math.round(raw.water.capacity)) : 0;
      base.water.used = isFiniteNumber(raw.water.used) ? round2(Math.max(0, raw.water.used)) : 0;
      base.water.cost = isFiniteNumber(raw.water.cost) ? round2(Math.max(0, raw.water.cost)) : 0;
    }
    if (raw.goods && typeof raw.goods === 'object') {
      var goodIds = Object.keys(GOODS);
      for (var gi = 0; gi < goodIds.length; gi += 1) {
        var gRaw = raw.goods[goodIds[gi]];
        if (isFiniteNumber(gRaw)) {
          base.goods[goodIds[gi]] = clamp(Math.floor(gRaw), 0, MAX_GOODS);
        }
      }
    }
    if (raw.materials && typeof raw.materials === 'object') {
      base.materials.leaves = clamp(isFiniteNumber(raw.materials.leaves) ? Math.floor(raw.materials.leaves) : 0, 0, MAX_MATERIAL);
      base.materials.wood = clamp(isFiniteNumber(raw.materials.wood) ? Math.floor(raw.materials.wood) : 0, 0, MAX_MATERIAL);
      base.materials.chips = clamp(isFiniteNumber(raw.materials.chips) ? Math.floor(raw.materials.chips) : 0, 0, MAX_MATERIAL);
    }
    if (raw.seeds && typeof raw.seeds === 'object') {
      var seedIds = Object.keys(CROPS);
      var seedCap = MAX_SEEDS_PER_CROP + (base.lodge.interior.seedRack ? LODGE_SEED_BONUS : 0);
      for (var si = 0; si < seedIds.length; si += 1) {
        var rawSeed = raw.seeds[seedIds[si]];
        if (isFiniteNumber(rawSeed) && rawSeed > 0) {
          base.seeds[seedIds[si]] = clamp(Math.floor(rawSeed), 0, seedCap);
        }
      }
    }
    if (raw.produce && typeof raw.produce === 'object') {
      var produceKeys = Object.keys(raw.produce);
      for (var pi = 0; pi < produceKeys.length; pi += 1) {
        var pk = produceKeys[pi];
        var pv = raw.produce[pk];
        if ((CROPS[pk] || pk === 'tree_apple' || pk === 'tree_pear') && isFiniteNumber(pv) && pv > 0) {
          base.produce[pk] = clamp(round2(pv), 0, 999);
        }
      }
    }
    if (Array.isArray(raw.spares)) {
      for (var spi = 0; spi < raw.spares.length && base.spares.length < MAX_SPARE_TOOLS; spi += 1) {
        var spare = raw.spares[spi];
        if (spare && TOOLS[spare.id] && isFiniteNumber(spare.condition)) {
          base.spares.push({ id: spare.id, condition: clamp(round2(spare.condition), 1, 100) });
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
      base.stats.spentTotal = isFiniteNumber(stats.spentTotal) ? round2(Math.max(0, stats.spentTotal)) : 0;
      base.stats.spentWater = isFiniteNumber(stats.spentWater) ? round2(Math.max(0, stats.spentWater)) : 0;
      base.stats.spentGarden = isFiniteNumber(stats.spentGarden) ? round2(Math.max(0, stats.spentGarden)) : 0;
    }
    var validCropIds = Object.keys(CROPS);
    for (var i = 0; i < CELL_COUNT; i += 1) {
      var source = raw.grid[i];
      var cell = emptyCell();
      if (source && typeof source === 'object') {
        if (source.kind === 'lodge' || source.kind === 'bed' || source.kind === 'structure' || source.kind === 'path' || source.kind === 'irrigation') {
          cell.kind = source.kind;
        }
        if (cell.kind === 'path') {
          if (PATH_MATERIALS[source.path]) {
            cell.path = source.path;
          } else {
            cell.kind = 'grass';
          }
        } else if (cell.kind === 'irrigation') {
          if (IRRIGATION_TYPES[source.irrigation]) {
            cell.irrigation = source.irrigation;
          } else {
            cell.kind = 'grass';
          }
        }
        if (cell.kind === 'grass') {
          if (source.cover === 'meadow' || source.cover === 'lawn') {
            cell.cover = source.cover;
            cell.coverAge = clamp(isFiniteNumber(source.coverAge) ? Math.floor(source.coverAge) : 0, 0, MAX_MATERIAL);
          }
        }
        if (cell.kind === 'structure' && source.structure === 'greenhouse') {
          // Old saves keep the greenhouse as a structure. It is now four plantable beds.
          cell.kind = 'bed';
          cell.raised = true;
          cell.greenhouse = true;
          cell.structure = 'greenhouse';
          cell.structureAnchor = isInt(source.structureAnchor) ? source.structureAnchor : i;
          cell.fertility = 3;
          cell.crop = null;
          cell.method = null;
          cell.growth = 0;
          cell.health = 100;
          cell.stress = 0;
          cell.leafMulch = false;
          cell.bedMaterial = null;
        } else if (cell.kind === 'bed') {
          cell.raised = Boolean(source.raised);
          if (source.greenhouse) {
            cell.greenhouse = true;
            cell.raised = true;
            cell.structure = 'greenhouse';
            cell.structureAnchor = isInt(source.structureAnchor) ? source.structureAnchor : i;
          }
          cell.leafMulch = Boolean(source.leafMulch);
          cell.bedMaterial = source.bedMaterial === 'wood' || source.bedMaterial === 'chips' ? source.bedMaterial : null;
          cell.bedCover = BED_COVERS[source.bedCover] ? source.bedCover : null;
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
          cell.manualWater = isInt(source.manualWater) && source.manualWater >= 0 ? source.manualWater : null;
          cell.manualWaterAmount = isFiniteNumber(source.manualWaterAmount) ? Math.max(0, round2(source.manualWaterAmount)) : 0;
        } else if (cell.kind === 'structure') {
          if (STRUCTURES[source.structure]) {
            cell.structure = source.structure;
            cell.structureAnchor = isInt(source.structureAnchor) ? source.structureAnchor : i;
          } else {
            cell.kind = 'grass';
          }
          cell.harvested = Boolean(source.harvested);
          cell.pruned = Boolean(source.pruned);
          cell.whitewashed = Boolean(source.whitewashed);
          cell.frostLost = Boolean(source.frostLost);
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
    // A greenhouse has 1 to 10 connected tiles (one per m²). Keep at most 10 and
    // give all remaining tiles one shared anchor.
    var ghCells = [];
    for (var gi = 0; gi < base.grid.length; gi += 1) {
      var gc = base.grid[gi];
      if (gc.kind === 'bed' && gc.greenhouse) {
        ghCells.push(gi);
      }
    }
    for (var gx = GREENHOUSE_MAX_TILES; gx < ghCells.length; gx += 1) {
      base.grid[ghCells[gx]] = emptyCell();
    }
    if (ghCells.length > GREENHOUSE_MAX_TILES) {
      ghCells = ghCells.slice(0, GREENHOUSE_MAX_TILES);
    }
    if (ghCells.length > 0) {
      for (var gk = 0; gk < ghCells.length; gk += 1) {
        var gcell = base.grid[ghCells[gk]];
        gcell.raised = true;
        gcell.structure = 'greenhouse';
        gcell.structureAnchor = ghCells[0];
      }
    }
    base.snails = clamp(isInt(raw.snails) ? raw.snails : 0, 0, 3);
    base.water.capacity = totalCapacity(base);
    base.water.stored = Math.min(base.water.stored, base.water.capacity);
    var gardenNow = measureGarden(base);
    base.garden = { insects: gardenNow.insects, birds: gardenNow.birds };
    if (raw.result && typeof raw.result === 'object' && (base.finished || base.mode !== 'campaign')) {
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
        year: isInt(r.year) && r.year >= 1 ? r.year : base.year,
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
        stats: parseResultStats(r.stats),
        medals: parseResultMedals(r.medals) || [],
        campaign: r.campaign && typeof r.campaign === 'object' && CAMPAIGNS[r.campaign.id] ? {
          id: r.campaign.id,
          success: Boolean(r.campaign.success),
          goals: Array.isArray(r.campaign.goals) ? r.campaign.goals.filter(function (g) {
            return g && typeof g.key === 'string' && isFiniteNumber(g.value) && isFiniteNumber(g.target);
          }).slice(0, 12).map(function (g) {
            return { key: g.key, value: round2(g.value), target: round2(g.target), atMost: Boolean(g.atMost), done: Boolean(g.done) };
          }) : []
        } : null
      };
    }
    if (base.result && (!Array.isArray(base.result.medals) || base.result.medals.length === 0)) {
      base.result.medals = computeMedals(base, { harvest: base.result.harvest });
    }
    if (Array.isArray(raw.chronicle)) {
      for (var ch = 0; ch < raw.chronicle.length && ch < 60; ch += 1) {
        var parsedEntry = parseChronicleEntry(raw.chronicle[ch]);
        if (!parsedEntry) {
          continue;
        }
        var dup = -1;
        for (var ce = 0; ce < base.chronicle.length; ce += 1) {
          if (base.chronicle[ce].year === parsedEntry.year) {
            dup = ce;
            break;
          }
        }
        if (dup >= 0) {
          base.chronicle[dup] = parsedEntry;
        } else {
          base.chronicle.push(parsedEntry);
        }
      }
    }
    if (base.result && !base.result.campaign && base.chronicle.length === 0) {
      var migratedEntry = buildChronicleEntry(base, base.result);
      migratedEntry.year = base.result.year || base.year;
      base.chronicle.push(migratedEntry);
    }
    base.chronicle.sort(function (a, b) { return a.year - b.year; });
    if (base.finished && !base.result) {
      base.finished = false;
    }
    // Old free saves that were closed after week 52 continue with the next year.
    if (base.finished && base.result && !base.result.campaign && base.mode !== 'campaign') {
      base.finished = false;
      startNextYear(base);
    }
    if (Array.isArray(raw.history)) {
      for (var h = 0; h < raw.history.length && h < 60; h += 1) {
        var item = raw.history[h];
        if (item && isInt(item.week) && typeof item.weather === 'string') {
          base.history.push({
            week: item.week,
            weather: WEATHER[item.weather] ? item.weather : 'cloudy',
            sunHours: isFiniteNumber(item.sunHours) ? clamp(round2(item.sunHours), 0, 24) : weatherFor(Math.floor(raw.seed), item.week).sunHours,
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
    if (raw.tools && typeof raw.tools === 'object') {
      var toolIds = Object.keys(TOOLS);
      var anyToolOwned = false;
      for (var ti = 0; ti < toolIds.length; ti += 1) {
        var tid = toolIds[ti];
        var tr = raw.tools[tid];
        var tcond = isFiniteNumber(tr && tr.condition) ? clamp(tr.condition, 0, 100) : 0;
        var towned = Boolean(tr && tr.owned) && tcond > 0;
        var tloan = towned && isFiniteNumber(tr.loanDays) && tr.loanDays > 0 ? clamp(Math.ceil(tr.loanDays), 1, LOAN_DAYS) : 0;
        base.tools[tid] = {
          owned: towned,
          condition: towned ? round2(tcond) : 0,
          quality: towned ? (tloan > 0 || tr.quality === 'used' ? 'used' : 'new') : null,
          broken: !towned && Boolean(tr && tr.broken),
          loanDays: tloan
        };
        if (towned) {
          anyToolOwned = true;
        }
      }
      // Old free saves from before the first-week guide (no firstWeek field)
      // that never bought a tool get used starter tools, so beds stay possible.
      if (!anyToolOwned && !campaign && !firstWeekRaw) {
        base.tools = starterTools('used');
      }
    }
    return base;
  }

  var UNDO_WINDOW_MS = 15000;

  function createUndoEntry(state, now) {
    if (!state || typeof state !== 'object' || !isFiniteNumber(now)) {
      return null;
    }
    try {
      return { snapshot: JSON.stringify(state), expiresAt: now + UNDO_WINDOW_MS };
    } catch (err) {
      return null;
    }
  }

  function undoRemainingSeconds(entry, now) {
    if (!entry || typeof entry.snapshot !== 'string' || !isFiniteNumber(entry.expiresAt) || !isFiniteNumber(now)) {
      return 0;
    }
    if (now >= entry.expiresAt) {
      return 0;
    }
    return Math.max(1, Math.ceil((entry.expiresAt - now) / 1000));
  }

  function restoreUndo(entry, now) {
    if (undoRemainingSeconds(entry, now) <= 0) {
      return null;
    }
    try {
      return normalizeState(JSON.parse(entry.snapshot));
    } catch (err) {
      return null;
    }
  }

  /* ---------- Time, gardener and orders ---------- */

  // Game minutes that each order needs. Actions without an entry happen at once.
  var ORDER_MINUTES = {
    'build-flat': 20, 'build-raised': 30, 'sow-meadow': 15, 'sow-lawn': 15, 'mow': 20, 'clear-cover': 15,
    'mulch': 10, 'prune': 25, 'build-structure': 30, 'extend-greenhouse': 40, 'cover-net': 10, 'cover-tarp': 10,
    'remove-cover': 8, 'whitewash': 20, 'lay-path': 15, 'lay-irrigation': 15, 'water': 8, 'plant': 10,
    'sow-green': 10, 'harvest': 20, 'dig-in': 15, 'harvest-tree': 25, 'compost': 12, 'trim': 25, 'remove': 15,
    'chip-wood': 15, 'compost-leaves': 15, 'collect-snails': 10, 'slug-pellets': 10
  };
  var ORDER_OPTION_KEYS = ['material', 'structure', 'crop', 'method', 'path', 'irrigation'];
  // Tool that the gardener holds for each order and the motion that the
  // figure shows while working on it (see styles.css, data-motion).
  var ORDER_TOOLS = {
    'build-flat': 'spade', 'build-raised': 'spade', 'sow-meadow': 'rake', 'sow-lawn': 'rake',
    'mow': 'mower', 'clear-cover': 'rake', 'mulch': 'wheelbarrow', 'prune': 'saw',
    'build-structure': 'hammer', 'extend-greenhouse': 'hammer', 'cover-net': 'net', 'cover-tarp': 'tarp',
    'remove-cover': 'hands', 'whitewash': 'brush', 'lay-path': 'spade', 'lay-irrigation': 'spade',
    'water': 'watercan', 'plant': 'rake', 'sow-green': 'rake', 'harvest': 'basket', 'dig-in': 'spade',
    'harvest-tree': 'basket', 'compost': 'wheelbarrow', 'trim': 'shears', 'remove': 'spade',
    'chip-wood': 'axe', 'compost-leaves': 'pitchfork', 'collect-snails': 'bucket', 'slug-pellets': 'bucket'
  };
  var ORDER_MOTIONS = {
    'build-flat': 'dig', 'build-raised': 'dig', 'sow-meadow': 'rake', 'sow-lawn': 'rake',
    'mow': 'mow', 'clear-cover': 'rake', 'mulch': 'push', 'prune': 'chop',
    'build-structure': 'build', 'extend-greenhouse': 'build', 'cover-net': 'spread', 'cover-tarp': 'spread',
    'remove-cover': 'spread', 'whitewash': 'paint', 'lay-path': 'dig', 'lay-irrigation': 'dig',
    'water': 'water', 'plant': 'rake', 'sow-green': 'rake', 'harvest': 'pick', 'dig-in': 'dig',
    'harvest-tree': 'pick', 'compost': 'push', 'trim': 'snip', 'remove': 'dig',
    'chip-wood': 'chop', 'compost-leaves': 'push', 'collect-snails': 'pick', 'slug-pellets': 'spread'
  };
  var WORKER_GENDERS = ['female', 'male'];
  var WORKER_FACE = ['brow', 'eye', 'cheek', 'smile'];
  var WORKER_LOOKS = {
    hair: { brown: '#6b4a2f', blond: '#d9b25f', black: '#2c2623', red: '#a34a2a' },
    skin: { light: '#f1c9a5', medium: '#d19a6e', dark: '#8d5a3b' },
    shirt: { blue: '#3f7ea8', green: '#4f8a4b', red: '#b5523f', yellow: '#d9b44a' },
    hat: ['none', 'straw', 'cap']
  };
  var WORKER_DEFAULT_LOOK = { gender: 'female', hair: 'brown', skin: 'medium', shirt: 'blue', hat: 'straw' };
  var WALK_SECONDS_PER_CELL = 10;
  var NEED_HUNGER_PER_HOUR = 9;
  var NEED_THIRST_PER_HOUR = 13;
  var NEED_ENERGY_IDLE_PER_HOUR = 2;
  var NEED_ENERGY_WALK_PER_HOUR = 6;
  var NEED_ENERGY_WORK_PER_HOUR = 20;
  var NEED_ENERGY_REST_PER_HOUR = 35;
  var EAT_SECONDS = 1200;
  var DRINK_SECONDS = 300;
  var NIGHT_START_HOUR = 21;
  var NIGHT_END_HOUR = 6;

  function ownKey(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  function normalizeLook(look) {
    var l = look && typeof look === 'object' ? look : {};
    return {
      gender: WORKER_GENDERS.indexOf(l.gender) >= 0 ? l.gender : WORKER_DEFAULT_LOOK.gender,
      hair: ownKey(WORKER_LOOKS.hair, l.hair) ? l.hair : WORKER_DEFAULT_LOOK.hair,
      skin: ownKey(WORKER_LOOKS.skin, l.skin) ? l.skin : WORKER_DEFAULT_LOOK.skin,
      shirt: ownKey(WORKER_LOOKS.shirt, l.shirt) ? l.shirt : WORKER_DEFAULT_LOOK.shirt,
      hat: WORKER_LOOKS.hat.indexOf(l.hat) >= 0 ? l.hat : WORKER_DEFAULT_LOOK.hat
    };
  }

  function lodgeCenter(state) {
    var l = state && state.lodge ? state.lodge : { x: 0, y: 0, w: 1, h: 1 };
    return { col: l.x + l.w / 2, row: l.y + l.h / 2 };
  }

  function makeWorker(state, look) {
    var c = lodgeCenter(state);
    return {
      look: normalizeLook(look), energy: 100, hunger: 0, thirst: 0,
      phase: 'idle', phaseLeft: 0, phaseTotal: 0, orderId: null,
      resumePhase: null, resumeLeft: 0, resumeTotal: 0,
      col: c.col, row: c.row
    };
  }

  function normalizeWorker(raw, state) {
    var base = makeWorker(state, raw && raw.look);
    if (raw && typeof raw === 'object') {
      base.energy = clamp(isFiniteNumber(raw.energy) ? raw.energy : 100, 0, 100);
      base.hunger = clamp(isFiniteNumber(raw.hunger) ? raw.hunger : 0, 0, 100);
      base.thirst = clamp(isFiniteNumber(raw.thirst) ? raw.thirst : 0, 0, 100);
      if (['idle', 'walk', 'work', 'rest', 'sleep', 'eat', 'drink'].indexOf(raw.phase) >= 0) {
        base.phase = raw.phase;
      }
      base.phaseLeft = isFiniteNumber(raw.phaseLeft) && raw.phaseLeft > 0 ? raw.phaseLeft : 0;
      base.phaseTotal = isFiniteNumber(raw.phaseTotal) && raw.phaseTotal > 0 ? raw.phaseTotal : 0;
      base.orderId = isFiniteNumber(raw.orderId) ? raw.orderId : null;
      if (['walk', 'work'].indexOf(raw.resumePhase) >= 0) {
        base.resumePhase = raw.resumePhase;
        base.resumeLeft = isFiniteNumber(raw.resumeLeft) && raw.resumeLeft > 0 ? raw.resumeLeft : 0;
        base.resumeTotal = isFiniteNumber(raw.resumeTotal) && raw.resumeTotal > 0 ? raw.resumeTotal : 0;
      }
    }
    if (base.phase !== 'idle' && base.phaseLeft <= 0) {
      base.phase = 'idle';
    }
    return base;
  }

  function ensureWorker(state) {
    if (!state.worker || typeof state.worker !== 'object') {
      state.worker = makeWorker(state, null);
    }
    return state.worker;
  }

  function ordersOf(state) {
    if (!Array.isArray(state.orders)) {
      state.orders = [];
    }
    return state.orders;
  }

  function normalizeOrders(raw, state) {
    var list = [];
    if (Array.isArray(raw)) {
      for (var i = 0; i < raw.length; i += 1) {
        var r = raw[i];
        if (!r || typeof r !== 'object' || ORDER_MINUTES[r.action] === undefined) {
          continue;
        }
        var opts = {};
        var src = r.options && typeof r.options === 'object' ? r.options : {};
        for (var k = 0; k < ORDER_OPTION_KEYS.length; k += 1) {
          var key = ORDER_OPTION_KEYS[k];
          if (typeof src[key] === 'string') {
            opts[key] = src[key];
          }
        }
        list.push({
          id: isInt(r.id) && r.id > 0 ? r.id : i + 1,
          action: r.action,
          idx: isInt(r.idx) ? r.idx : null,
          options: opts,
          minutes: ORDER_MINUTES[r.action]
        });
      }
    }
    var maxId = 0;
    for (var j = 0; j < list.length; j += 1) {
      maxId = Math.max(maxId, list[j].id);
    }
    state.nextOrderId = Math.max(isInt(state.nextOrderId) ? state.nextOrderId : 1, maxId + 1);
    return list;
  }

  function orderMinutes(action) {
    return ORDER_MINUTES[action] || 0;
  }

  // Tool in the hand for an order action ('hands' when no tool is needed).
  function orderTool(action) {
    return ownKey(ORDER_TOOLS, action) ? ORDER_TOOLS[action] : 'hands';
  }

  // Motion that the figure shows while it works on an order.
  function orderMotion(action) {
    return ownKey(ORDER_MOTIONS, action) ? ORDER_MOTIONS[action] : 'idle';
  }

  // Hair style depends on the gender: long hair or short hair.
  function workerHairStyle(look) {
    var l = normalizeLook(look);
    return l.gender === 'male' ? 'short' : 'long';
  }

  // The order the figure is working on right now, with its tool and motion.
  // Returns null while the figure walks or rests.
  function orderAct(state) {
    var worker = state && state.worker;
    var list = state && Array.isArray(state.orders) ? state.orders : [];
    if (!worker || worker.phase !== 'work' || list.length === 0 || worker.orderId !== list[0].id) {
      return null;
    }
    var action = list[0].action;
    return { id: list[0].id, action: action, tool: orderTool(action), motion: orderMotion(action) };
  }

  // A view switch never selects a field by itself. Only a selected field that
  // lies in the new view stays selected; all other cases leave no selection.
  function selectionForView(selected, view) {
    if (!isInt(selected)) {
      return null;
    }
    return Math.floor(colOf(selected) / 6) === Number(view) ? selected : null;
  }

  function orderTarget(state, order) {
    if (order.idx === null || order.idx === undefined) {
      return lodgeCenter(state);
    }
    return { col: colOf(order.idx) + 0.5, row: rowOf(order.idx) + 0.5 };
  }

  function walkSecondsTo(state, target) {
    var c = lodgeCenter(state);
    var dist = Math.abs(target.col - c.col) + Math.abs(target.row - c.row);
    return Math.max(60, Math.round(dist * WALK_SECONDS_PER_CELL));
  }

  function isNightHour(state) {
    var h = state && state.clock && isFiniteNumber(state.clock.hour) ? state.clock.hour : 12;
    return h >= NIGHT_START_HOUR || h < NIGHT_END_HOUR;
  }

  function secondsUntilMorning(state) {
    var sec = clockSecondsOfDay(state);
    var morning = NIGHT_END_HOUR * 3600;
    var diff = sec < morning ? morning - sec : 24 * 3600 - sec + morning;
    return Math.max(60, diff);
  }

  function hasFoodStock(state) {
    if (goodCount(state, 'pantry_food') > 0) {
      return true;
    }
    var prod = produceOf(state);
    var ids = Object.keys(prod);
    for (var i = 0; i < ids.length; i += 1) {
      if (isFiniteNumber(prod[ids[i]]) && prod[ids[i]] >= 1) {
        return true;
      }
    }
    return false;
  }

  function takeFoodRation(state) {
    if (goodCount(state, 'pantry_food') > 0) {
      takeGood(state, 'pantry_food', 1);
      return true;
    }
    var prod = produceOf(state);
    var ids = Object.keys(prod);
    var best = null;
    var bestVal = 0;
    for (var i = 0; i < ids.length; i += 1) {
      if (isFiniteNumber(prod[ids[i]]) && prod[ids[i]] > bestVal) {
        best = ids[i];
        bestVal = prod[ids[i]];
      }
    }
    if (!best) {
      return false;
    }
    prod[best] = round2(Math.max(0, prod[best] - 1));
    if (prod[best] <= 0) {
      delete prod[best];
    }
    return true;
  }

  function hasDrinkStock(state) {
    return state.supply === 'tap' || goodCount(state, 'pantry_drinks') > 0;
  }

  function takeDrinkRation(state) {
    if (state.supply === 'tap') {
      return true;
    }
    if (goodCount(state, 'pantry_drinks') > 0) {
      takeGood(state, 'pantry_drinks', 1);
      return true;
    }
    return false;
  }

  // One order action on the real state. The same function runs on a copy to
  // check an order before it is queued.
  function runOrderAction(state, order) {
    var o = order.options || {};
    var idx = order.idx;
    switch (order.action) {
      case 'build-flat': return buildBed(state, idx, false, o.material || null);
      case 'build-raised': return buildBed(state, idx, true, o.material || null);
      case 'sow-meadow': return sowCover(state, idx, 'meadow');
      case 'sow-lawn': return sowCover(state, idx, 'lawn');
      case 'mow': return mowLawn(state, idx);
      case 'clear-cover': return clearCover(state, idx);
      case 'mulch': return mulchBed(state, idx);
      case 'prune': return pruneTree(state, idx);
      case 'build-structure': return buildStructure(state, idx, o.structure);
      case 'extend-greenhouse': return extendGreenhouse(state, idx);
      case 'cover-net': return applyBedCover(state, idx, 'net');
      case 'cover-tarp': return applyBedCover(state, idx, 'tarp');
      case 'remove-cover': return removeBedCover(state, idx);
      case 'whitewash': return whitewashTree(state, idx);
      case 'lay-path': return buildPath(state, idx, o.path);
      case 'lay-irrigation': return buildIrrigation(state, idx, o.irrigation);
      case 'water': return waterBedByHand(state, idx);
      case 'plant': return plantCrop(state, idx, o.crop, o.method);
      case 'sow-green': return sowGreenManure(state, idx);
      case 'harvest': return harvest(state, idx);
      case 'dig-in': return harvest(state, idx);
      case 'harvest-tree': return harvest(state, idx);
      case 'compost': return applyCompost(state, idx);
      case 'trim': return trimHedge(state, idx);
      case 'remove': return clearCell(state, idx);
      case 'chip-wood': return chipWood(state);
      case 'compost-leaves': return compostLeaves(state);
      case 'collect-snails': return collectSnails(state);
      case 'slug-pellets': return spreadSlugPellets(state);
    }
    return fail('unknown');
  }

  // Queue an order for the gardener. The action is checked on a copy of the
  // state, so a bad order fails at once and changes nothing.
  function orderAction(state, idx, action, options) {
    if (!state || state.finished) {
      return fail('finished');
    }
    if (!state.clock || !state.clock.running) {
      return fail('roundClosed');
    }
    var minutes = ORDER_MINUTES[action];
    if (!minutes) {
      return fail('unknown');
    }
    var opts = {};
    if (options && typeof options === 'object') {
      for (var i = 0; i < ORDER_OPTION_KEYS.length; i += 1) {
        var key = ORDER_OPTION_KEYS[i];
        if (typeof options[key] === 'string') {
          opts[key] = options[key];
        }
      }
    }
    var order = { id: 0, action: action, idx: isInt(idx) ? idx : null, options: opts, minutes: minutes };
    var probe = null;
    try {
      probe = JSON.parse(JSON.stringify(state));
    } catch (err) {
      probe = null;
    }
    if (!probe) {
      return fail('unknown');
    }
    var check = runOrderAction(probe, order);
    if (!check || !check.ok) {
      return check || fail('unknown');
    }
    var list = ordersOf(state);
    if (!isInt(state.nextOrderId) || state.nextOrderId < 1) {
      state.nextOrderId = 1;
    }
    order.id = state.nextOrderId;
    state.nextOrderId += 1;
    list.push(order);
    return { ok: true, kind: 'ordered', action: action, idx: order.idx, minutes: minutes, id: order.id };
  }

  function resetWorkerIdle(state, worker) {
    var c = lodgeCenter(state);
    worker.phase = 'idle';
    worker.phaseLeft = 0;
    worker.phaseTotal = 0;
    worker.orderId = null;
    worker.resumePhase = null;
    worker.resumeLeft = 0;
    worker.resumeTotal = 0;
    worker.col = c.col;
    worker.row = c.row;
  }

  function cancelOrder(state, id) {
    if (!state || state.finished) {
      return fail('finished');
    }
    var list = ordersOf(state);
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].id === id) {
        var ord = list.splice(i, 1)[0];
        var worker = ensureWorker(state);
        if (worker.orderId === id || i === 0) {
          resetWorkerIdle(state, worker);
        }
        return { ok: true, kind: 'orderCancelled', action: ord.action, idx: ord.idx, minutes: ord.minutes, id: id, options: ord.options };
      }
    }
    return fail('unknown');
  }

  function moveOrder(state, id, delta) {
    if (!state || state.finished) {
      return fail('finished');
    }
    var list = ordersOf(state);
    var at = -1;
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].id === id) {
        at = i;
        break;
      }
    }
    if (at < 0) {
      return fail('unknown');
    }
    var to = at + (delta < 0 ? -1 : 1);
    if (to < 0 || to >= list.length) {
      return fail('unknown');
    }
    var tmp = list[to];
    list[to] = list[at];
    list[at] = tmp;
    if (at === 0) {
      var worker = ensureWorker(state);
      if (worker.orderId === id) {
        resetWorkerIdle(state, worker);
      }
    }
    return { ok: true, kind: 'orderMoved', id: id };
  }

  function applyWorkerNeeds(worker, sec, mode) {
    var h = Math.max(0, sec) / 3600;
    if (mode === 'work') {
      worker.energy -= NEED_ENERGY_WORK_PER_HOUR * h;
      worker.hunger += 12 * h;
      worker.thirst += 16 * h;
    } else if (mode === 'walk') {
      worker.energy -= NEED_ENERGY_WALK_PER_HOUR * h;
      worker.hunger += NEED_HUNGER_PER_HOUR * h;
      worker.thirst += NEED_THIRST_PER_HOUR * h;
    } else if (mode === 'rest' || mode === 'sleep') {
      worker.energy += NEED_ENERGY_REST_PER_HOUR * h;
      worker.hunger += 5 * h;
      worker.thirst += 7 * h;
    } else if (mode === 'eat' || mode === 'drink') {
      /* eating and drinking pause the needs */
    } else {
      worker.energy -= NEED_ENERGY_IDLE_PER_HOUR * h;
      worker.hunger += NEED_HUNGER_PER_HOUR * h;
      worker.thirst += NEED_THIRST_PER_HOUR * h;
    }
    worker.energy = clamp(worker.energy, 0, 100);
    worker.hunger = clamp(worker.hunger, 0, 100);
    worker.thirst = clamp(worker.thirst, 0, 100);
  }

  function chooseBreak(state, worker) {
    if (isNightHour(state)) {
      return worker.phase === 'sleep' ? null : 'sleep';
    }
    if (worker.energy <= 10) {
      return worker.phase === 'rest' ? null : 'rest';
    }
    if (worker.hunger >= 85 && hasFoodStock(state)) {
      return worker.phase === 'eat' ? null : 'eat';
    }
    if (worker.thirst >= 85 && hasDrinkStock(state)) {
      return worker.phase === 'drink' ? null : 'drink';
    }
    return null;
  }

  function startBreak(state, worker, phase) {
    var secs = 0;
    if (phase === 'sleep') {
      secs = secondsUntilMorning(state);
    } else if (phase === 'rest') {
      secs = Math.max(60, Math.ceil((100 - worker.energy) / NEED_ENERGY_REST_PER_HOUR * 3600));
    } else if (phase === 'eat') {
      if (!takeFoodRation(state)) {
        return false;
      }
      secs = EAT_SECONDS;
    } else if (phase === 'drink') {
      if (!takeDrinkRation(state)) {
        return false;
      }
      secs = DRINK_SECONDS;
    }
    if (worker.phase === 'walk' || worker.phase === 'work') {
      worker.resumePhase = worker.phase;
      worker.resumeLeft = worker.phaseLeft;
      worker.resumeTotal = worker.phaseTotal;
    }
    worker.phase = phase;
    worker.phaseLeft = secs;
    worker.phaseTotal = secs;
    return true;
  }

  function finishBreakPhase(worker) {
    if (worker.phase === 'sleep' || worker.phase === 'rest') {
      worker.energy = 100;
    } else if (worker.phase === 'eat') {
      worker.hunger = 5;
    } else if (worker.phase === 'drink') {
      worker.thirst = 5;
    }
    if (worker.resumePhase) {
      worker.phase = worker.resumePhase;
      worker.phaseLeft = worker.resumeLeft;
      worker.phaseTotal = worker.resumeTotal || worker.resumeLeft;
      worker.resumePhase = null;
      worker.resumeLeft = 0;
      worker.resumeTotal = 0;
    } else {
      worker.phase = 'idle';
      worker.phaseLeft = 0;
      worker.phaseTotal = 0;
    }
  }

  // Move the game time forward for the gardener: walking, work breaks, food
  // and drink from the pantry, rest at night. Returns finished orders.
  function advanceWorker(state, seconds) {
    var events = [];
    var left = Math.max(0, seconds);
    if (left <= 0 || !state || state.finished) {
      return events;
    }
    var worker = ensureWorker(state);
    var list = ordersOf(state);
    var guard = 0;
    while (left > 0.0001 && guard < 120) {
      guard += 1;
      if (worker.phase === 'idle') {
        if (list.length === 0) {
          worker.orderId = null;
          var idleBreak = chooseBreak(state, worker);
          if (idleBreak && startBreak(state, worker, idleBreak)) {
            continue;
          }
          applyWorkerNeeds(worker, left, 'idle');
          left = 0;
          break;
        }
        var first = list[0];
        if (worker.orderId !== first.id) {
          worker.orderId = first.id;
          worker.phase = 'walk';
          worker.phaseTotal = walkSecondsTo(state, orderTarget(state, first));
          worker.phaseLeft = worker.phaseTotal;
        }
        continue;
      }
      if (worker.phase === 'walk' || worker.phase === 'work') {
        if (!list.length || list[0].id !== worker.orderId) {
          resetWorkerIdle(state, worker);
          continue;
        }
        var active = list[0];
        var wantBreak = chooseBreak(state, worker);
        if (wantBreak) {
          if (!startBreak(state, worker, wantBreak)) {
            applyWorkerNeeds(worker, left, worker.phase);
            left = 0;
          }
          continue;
        }
        var step = Math.min(left, worker.phaseLeft);
        var eff = 1;
        if (worker.phase === 'work') {
          if (worker.hunger >= 85 && !hasFoodStock(state)) {
            eff *= 0.5;
          }
          if (worker.thirst >= 85 && !hasDrinkStock(state)) {
            eff *= 0.5;
          }
        }
        applyWorkerNeeds(worker, step, worker.phase);
        worker.phaseLeft -= step * eff;
        left -= step;
        if (worker.phaseLeft > 0.0001) {
          break;
        }
        if (worker.phase === 'walk') {
          worker.phase = 'work';
          worker.phaseTotal = active.minutes * 60;
          worker.phaseLeft = worker.phaseTotal;
          continue;
        }
        var done = list.shift();
        var res = runOrderAction(state, done) || fail('unknown');
        events.push({ orderId: done.id, action: done.action, idx: done.idx, ok: Boolean(res.ok), result: res, order: done });
        resetWorkerIdle(state, worker);
        continue;
      }
      var tstep = Math.min(left, worker.phaseLeft);
      applyWorkerNeeds(worker, tstep, worker.phase);
      worker.phaseLeft -= tstep;
      left -= tstep;
      if (worker.phaseLeft > 0.0001) {
        break;
      }
      finishBreakPhase(worker);
    }
    return events;
  }

  // Where the gardener stands right now, in grid cell coordinates (columns
  // and rows, 0-based, fractional). The renderer draws the figure there.
  function workerPosition(state) {
    var worker = ensureWorker(state);
    var c = lodgeCenter(state);
    var list = ordersOf(state);
    var phase = worker.phase;
    if (list.length && worker.orderId === list[0].id) {
      var target = orderTarget(state, list[0]);
      if (phase === 'walk') {
        var total = worker.phaseTotal > 0 ? worker.phaseTotal : 1;
        var frac = clamp(1 - worker.phaseLeft / total, 0, 1);
        return { col: c.col + (target.col - c.col) * frac, row: c.row + (target.row - c.row) * frac, phase: phase, moving: true };
      }
      if (phase === 'work') {
        return { col: target.col, row: target.row, phase: phase, moving: false };
      }
    }
    return { col: c.col, row: c.row, phase: phase, moving: false };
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
    TOOLS: TOOLS,
    USED_TOOL_CONDITION: USED_TOOL_CONDITION,
    LOAN_DAYS: LOAN_DAYS,
    BED_RAISED_COST: BED_RAISED_COST,
    BED_CLEAR_COST: BED_CLEAR_COST,
    TILE_DIVISOR: TILE_DIVISOR,
    START_WEEK: START_WEEK,
    END_WEEK: END_WEEK,
    DAYS_PER_WEEK: DAYS_PER_WEEK,
    gameDate: gameDate,
    DAY_HOURS: DAY_HOURS,
    DAY_MINUTES: DAY_MINUTES,
    DAY_SECONDS: DAY_SECONDS,
    SPEED_REALTIME: SPEED_REALTIME,
    SPEED_MINUTE: SPEED_MINUTE,
    SPEED_HOUR: SPEED_HOUR,
    SPEED_DAY: SPEED_DAY,
    DAY_START_HOUR: DAY_START_HOUR,
    SHOP_OPEN_HOUR: SHOP_OPEN_HOUR,
    SHOP_CLOSE_HOUR: SHOP_CLOSE_HOUR,
    SHOP_DAYS: SHOP_DAYS,
    shopWeekday: shopWeekday,
    shopIsOpen: shopIsOpen,
    shopNextOpen: shopNextOpen,
    requireShopOpen: requireShopOpen,
    NOISY_WINDOWS: NOISY_WINDOWS,
    GREENHOUSE_GROW: GREENHOUSE_GROW,
    GREENHOUSE_WINDOW: GREENHOUSE_WINDOW,
    GREENHOUSE_WATER: GREENHOUSE_WATER,
    GREENHOUSE_SUN_SHARE: GREENHOUSE_SUN_SHARE,
    GREENHOUSE_SUN_GROW: GREENHOUSE_SUN_GROW,
    GREENHOUSE_SUN_WATER: GREENHOUSE_SUN_WATER,
    greenhouseAffinity: greenhouseAffinity,
    greenhouseSun: greenhouseSun,
    BED_COVERS: BED_COVERS,
    SLUG_PELLETS_COST: SLUG_PELLETS_COST,
    WHITEWASH_COST: WHITEWASH_COST,
    SNAIL_INVASION_WEEKS: SNAIL_INVASION_WEEKS,
    applyBedCover: applyBedCover,
    removeBedCover: removeBedCover,
    whitewashTree: whitewashTree,
    collectSnails: collectSnails,
    spreadSlugPellets: spreadSlugPellets,
    lateFrostEvents: lateFrostEvents,
    GREENHOUSE_MAX_TILES: GREENHOUSE_MAX_TILES,
    GREENHOUSE_MIN_TILES: GREENHOUSE_MIN_TILES,
    greenhouseSize: greenhouseSize,
    canExtendGreenhouse: canExtendGreenhouse,
    extendGreenhouse: extendGreenhouse,
    CLOCK_SPEEDS: CLOCK_SPEEDS,
    DEFAULT_SPEED: DEFAULT_SPEED,
    SUN_TIMES: SUN_TIMES,
    SUN_PHASES: SUN_PHASES,
    START_BUDGET: START_BUDGET,
    BUDGET_PERIOD_WEEKS: BUDGET_PERIOD_WEEKS,
    BUDGET_PRESETS: BUDGET_PRESETS,
    CUSTOM_BUDGET_MIN: CUSTOM_BUDGET_MIN,
    CUSTOM_BUDGET_MAX: CUSTOM_BUDGET_MAX,
    CUSTOM_MONTHLY_MAX: CUSTOM_MONTHLY_MAX,
    CAMPAIGN_IDS: CAMPAIGN_IDS,
    CAMPAIGNS: CAMPAIGNS,
    FIRST_WEEK_GOAL_KEYS: FIRST_WEEK_GOAL_KEYS,
    firstWeekStatus: firstWeekStatus,
    skipFirstWeekGuide: skipFirstWeekGuide,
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
    LODGE_EXPAND_COST: LODGE_EXPAND_COST,
    LODGE_ITEMS: LODGE_ITEMS,
    LODGE_ITEM_IDS: LODGE_ITEM_IDS,
    LODGE_SEED_BONUS: LODGE_SEED_BONUS,
    LODGE_TOOL_RACK_CAPACITY: LODGE_TOOL_RACK_CAPACITY,
    lodgeInterior: lodgeInterior,
    lodgeFloorSlots: lodgeFloorSlots,
    lodgeUsedSlots: lodgeUsedSlots,
    toolStorage: toolStorage,
    seedCapacity: seedCapacity,
    nextLodgeKind: nextLodgeKind,
    buyLodgeItem: buyLodgeItem,
    expandLodge: expandLodge,
    lodgeExpansionPlan: lodgeExpansionPlan,
    toggleRest: toggleRest,
    SUPPLIES: SUPPLIES,
    SEASONS: SEASONS,
    WEATHER: WEATHER,
    LIGHT_PROFILES: LIGHT_PROFILES,
    SHADE_SAMPLE_STEP: SHADE_SAMPLE_STEP,
    LIGHT_HEALTH_THRESHOLD: LIGHT_HEALTH_THRESHOLD,
    HEAT_STRESS_HEALTH: HEAT_STRESS_HEALTH,
    COLD_THRESHOLD: COLD_THRESHOLD,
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
    speedTextKey: speedTextKey,
    pauseClock: pauseClock,
    isGameRunning: isGameRunning,
    weatherFor: weatherFor,
    budgetPlanFor: budgetPlanFor,
    createCampaignGame: createCampaignGame,
    campaignMetrics: campaignMetrics,
    campaignStatus: campaignStatus,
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
    fieldLight: fieldLight,
    fieldLightAt: fieldLightAt,
    lightQuality: lightQuality,
    lightAlertFor: lightAlertFor,
    nutrientGrowth: nutrientGrowth,
    weatherSnapshot: weatherSnapshot,
    isInWindow: isInWindow,
    isInWindowAt: isInWindowAt,
    plantingCalendar: plantingCalendar,
    PLANTING_HORIZON: PLANTING_HORIZON,
    nextToGreenhouse: nextToGreenhouse,
    isNoisyTime: isNoisyTime,
    isWorkTime: isWorkTime,
    availableMethods: availableMethods,
    methodAllowed: methodAllowed,
    waterNeedFor: waterNeedFor,
    PATH_MATERIALS: PATH_MATERIALS,
    IRRIGATION_TYPES: IRRIGATION_TYPES,
    MAX_SEALED_CELLS: MAX_SEALED_CELLS,
    MAX_LEISURE_CELLS: MAX_LEISURE_CELLS,
    SPRINKLER_RANGE: SPRINKLER_RANGE,
    IRRIGATION_WATER_FACTOR: IRRIGATION_WATER_FACTOR,
    areaShares: areaShares,
    irrigationConnected: irrigationConnected,
    canConnectIrrigation: canConnectIrrigation,
    sprinklerConnected: sprinklerConnected,
    isIrrigated: isIrrigated,
    buildPath: buildPath,
    buildIrrigation: buildIrrigation,
    waterBedByHand: waterBedByHand,
    computeYield: computeYield,
    noisyCost: noisyCost,
    clearCost: clearCost,
    buildBed: buildBed,
    bedBaseCost: bedBaseCost,
    buyTool: buyTool,
    borrowTool: borrowTool,
    advanceLoans: advanceLoans,
    buyBarrel: buyBarrel,
    GOODS: GOODS,
    GOOD_CATEGORIES: GOOD_CATEGORIES,
    MAX_GOODS: MAX_GOODS,
    goodsOf: goodsOf,
    goodCount: goodCount,
    ORDER_MINUTES: ORDER_MINUTES,
    ORDER_TOOLS: ORDER_TOOLS,
    ORDER_MOTIONS: ORDER_MOTIONS,
    WORKER_GENDERS: WORKER_GENDERS,
    WORKER_FACE: WORKER_FACE,
    WORKER_LOOKS: WORKER_LOOKS,
    WORKER_DEFAULT_LOOK: WORKER_DEFAULT_LOOK,
    normalizeLook: normalizeLook,
    orderMinutes: orderMinutes,
    orderTool: orderTool,
    orderMotion: orderMotion,
    workerHairStyle: workerHairStyle,
    orderAct: orderAct,
    selectionForView: selectionForView,
    orderAction: orderAction,
    cancelOrder: cancelOrder,
    moveOrder: moveOrder,
    hasFoodStock: hasFoodStock,
    hasDrinkStock: hasDrinkStock,
    isNightHour: isNightHour,
    workerPosition: workerPosition,
    lodgeCenter: lodgeCenter,
    addGood: addGood,
    takeGood: takeGood,
    goodFailure: goodFailure,
    buyGood: buyGood,
    toolRepairCost: toolRepairCost,
    repairTool: repairTool,
    emptyTools: emptyTools,
    starterTools: starterTools,
    countStructures: countStructures,
    buildStructure: buildStructure,
    clearCell: clearCell,
    measureGarden: measureGarden,
    seedCount: seedCount,
    totalSeeds: totalSeeds,
    usesOwnSeed: usesOwnSeed,
    plantCostFor: plantCostFor,
    seedPrice: seedPrice,
    buySeed: buySeed,
    generateClassifieds: generateClassifieds,
    ensureClassifieds: ensureClassifieds,
    buyClassified: buyClassified,
    sellTool: sellTool,
    sellSeed: sellSeed,
    sellProduce: sellProduce,
    fulfillRequest: fulfillRequest,
    requestReward: requestReward,
    REQUEST_BONUS: REQUEST_BONUS,
    INSURANCE: INSURANCE,
    INSURANCE_COVER: INSURANCE_COVER,
    insuranceActive: insuranceActive,
    insuranceMonthly: insuranceMonthly,
    isInsuranceDueWeek: isInsuranceDueWeek,
    buyInsurance: buyInsurance,
    cancelInsurance: cancelInsurance,
    toolSalePrice: toolSalePrice,
    toolRemainingUses: toolRemainingUses,
    markClassifiedsSeen: markClassifiedsSeen,
    hasNewClassifieds: hasNewClassifieds,
    seedSellPrice: seedSellPrice,
    producePrice: producePrice,
    produceOf: produceOf,
    sparesOf: sparesOf,
    MAX_SPARE_TOOLS: MAX_SPARE_TOOLS,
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
    normalizeState: normalizeState,
    UNDO_WINDOW_MS: UNDO_WINDOW_MS,
    buildChronicleEntry: buildChronicleEntry,
    createUndoEntry: createUndoEntry,
    undoRemainingSeconds: undoRemainingSeconds,
    restoreUndo: restoreUndo
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.SM = root.SM || {};
  root.SM.Core = api;
})(typeof window !== 'undefined' ? window : globalThis);
