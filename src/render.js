/*!
 * Parzellen-Profi – Zeichnen und Oberflächenbausteine (nur DOM, keine Spiellogik)
 * Copyright (c) 2026 Parzellen-Profi Contributors
 * SPDX-License-Identifier: GPL-3.0-only
 */
(function (root) {
  'use strict';

  var Core = root.SM.Core;
  var I18n = root.SM.I18n;

  function t(key, params) {
    return I18n.t(key, params);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text !== undefined && text !== null) {
      node.textContent = text;
    }
    return node;
  }

  function clear(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function setText(id, text) {
    var node = document.getElementById(id);
    if (node) {
      node.textContent = text;
    }
  }

  function shadeKey(shade) {
    return shade >= 2 ? 'heavy' : (shade === 1 ? 'some' : 'none');
  }

  function sunLabel(shade) {
    return t('garden.sun.' + shadeKey(shade));
  }

  function sunLabelFor(state, shade) {
    if (state && state.clock && !Core.sunInfo(state, state.clock.hour).daylight) {
      return t('garden.sun.night');
    }
    return sunLabel(shade);
  }

  function plantStatusLabel(state, idx, shadeArr) {
    var status = Core.plantStatus(state, idx, shadeArr);
    if (!status) {
      return '';
    }
    var parts = [t('plant.stage.' + status.stage)];
    if (status.waterNeed > 0) {
      parts.push(t('plant.waterNeed', { liters: I18n.formatNumber(status.waterNeed) }));
    }
    for (var i = 0; i < status.alerts.length; i += 1) {
      parts.push(t('plant.alert.' + status.alerts[i].code));
    }
    return ' ' + parts.join('. ') + '.';
  }

  function describeField(state, idx, shadeArr) {
    var cell = state.grid[idx];
    var shade = shadeArr[idx];
    var sun = sunLabelFor(state, shade);
    var cellId = Core.cellName(idx);
    if (cell.kind === 'lodge') {
      return t('cell.lodge', { cell: cellId, area: I18n.formatNumber(state.lodge.area), sun: sun });
    }
    if (cell.kind === 'structure') {
      var sdef = Core.STRUCTURES[cell.structure];
      if (!sdef) {
        return t('cell.emptyGrass', { cell: cellId, sun: sun });
      }
      var sname = t('structure.' + cell.structure);
      if (Core.isHarvestable(state, idx, shadeArr)) {
        return t('cell.treeReady', { cell: cellId, structure: sname, sun: sun });
      }
      if (sdef.tree) {
        return t('cell.tree', { cell: cellId, structure: sname, sun: sun });
      }
      return t('cell.structure', { cell: cellId, structure: sname, sun: sun });
    }
    if (cell.kind === 'bed') {
      if (cell.method === 'green_manure') {
        if (cell.withered) {
          return t('cell.withered', { cell: cellId, crop: t('method.green_manure'), sun: sun });
        }
        var gmProgress = Math.min(100, Math.round(cell.growth / 8 * 100));
        var gmText = t(cell.growth >= 8 ? 'cell.greenManureReady' : 'cell.greenManure', { cell: cellId, progress: gmProgress, sun: sun });
        return gmText + plantStatusLabel(state, idx, shadeArr);
      }
      if (cell.crop) {
        if (cell.withered) {
          return t('cell.withered', { cell: cellId, crop: t('crop.' + cell.crop), sun: sun });
        }
        var crop = Core.CROPS[cell.crop];
        var progress = Math.min(100, Math.round(cell.growth / crop.growWeeks * 100));
        var cropText;
        if (Core.isHarvestable(state, idx, shadeArr)) {
          cropText = t('cell.ready', { cell: cellId, crop: t('crop.' + cell.crop), health: Math.round(cell.health), sun: sun });
        } else {
          cropText = t('cell.growing', { cell: cellId, crop: t('crop.' + cell.crop), method: t('method.' + cell.method), progress: progress, health: Math.round(cell.health), sun: sun });
        }
        return cropText + plantStatusLabel(state, idx, shadeArr);
      }
      return t('cell.emptyBed', { cell: cellId, bedType: t(cell.raised ? 'bed.raised' : 'bed.flat'), sun: sun, fertility: cell.fertility });
    }
    if (cell.cover === 'meadow') {
      return t('cell.coverMeadow', { cell: cellId, sun: sun });
    }
    if (cell.cover === 'lawn') {
      return t('cell.coverLawn', { cell: cellId, sun: sun });
    }
    return t('cell.emptyGrass', { cell: cellId, sun: sun });
  }

  function cellIcon(cell, idx, state) {
    if (cell.kind === 'lodge') {
      return '';
    }
    if (cell.kind === 'structure' && Core.STRUCTURES[cell.structure]) {
      if (cell.structureAnchor !== null && cell.structureAnchor !== undefined && cell.structureAnchor !== idx) {
        return '';
      }
      return Core.STRUCTURES[cell.structure].icon;
    }
    if (cell.kind === 'grass' && cell.cover === 'meadow') {
      return cell.coverAge >= Core.MEADOW_BLOOM_WEEKS ? '🌸' : '🌱';
    }
    if (cell.kind === 'grass' && cell.cover === 'lawn') {
      return cell.coverAge >= Core.LAWN_FLOWER_WEEKS ? '🍀' : '🌿';
    }
    return '';
  }

  var SVG_NS = 'http://www.w3.org/2000/svg';

  function svgNode(tag, attrs) {
    var node = document.createElementNS(SVG_NS, tag);
    for (var key in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, key)) {
        node.setAttribute(key, attrs[key]);
      }
    }
    return node;
  }

  function plantLeaf(svg, cx, cy, rx, ry, deg) {
    svg.appendChild(svgNode('ellipse', {
      cx: cx, cy: cy, rx: rx, ry: ry,
      transform: 'rotate(' + deg + ' ' + cx + ' ' + cy + ')',
      class: 'plant-leaf'
    }));
  }

  function plantFruit(svg, cx, cy, r, blossom) {
    svg.appendChild(svgNode('circle', { cx: cx, cy: cy, r: r, class: blossom ? 'plant-blossom' : 'plant-fruit' }));
  }

  // Drawn plant for one field, seen from above: sprout, growing leaves,
  // small then bigger fruit, ripe, or a brown withered skeleton.
  function plantArt(stage, cropId) {
    var svg = svgNode('svg', { viewBox: '4 4 24 24', 'aria-hidden': 'true', focusable: 'false' });
    var bloom = cropId === 'green_manure';
    if (stage === 'withered') {
      svg.setAttribute('class', 'plant-art plant-withered-art');
      svg.appendChild(svgNode('path', { d: 'M16 27 Q13 22 10 18', class: 'plant-stem' }));
      svg.appendChild(svgNode('path', { d: 'M16 27 Q19 22 22 18', class: 'plant-stem' }));
      plantLeaf(svg, 9.6, 18, 3.4, 1.5, 38);
      plantLeaf(svg, 22.4, 18, 3.4, 1.5, -38);
      plantLeaf(svg, 13.4, 23, 2.6, 1.2, 30);
      plantLeaf(svg, 18.6, 23, 2.6, 1.2, -30);
      plantFruit(svg, 11, 21, 1.3, false);
      plantFruit(svg, 21, 21, 1.3, false);
      return svg;
    }
    svg.setAttribute('class', 'plant-art plant-art-' + stage + (bloom ? ' plant-art-bloom' : ''));
    if (stage === 'seedling') {
      svg.appendChild(svgNode('path', { d: 'M16 27 L16 21', class: 'plant-stem' }));
      plantLeaf(svg, 12.8, 21.6, 2.9, 1.7, -28);
      plantLeaf(svg, 19.2, 21.6, 2.9, 1.7, 28);
      svg.appendChild(svgNode('circle', { cx: 16, cy: 20, r: 1.5, class: 'plant-leaf' }));
      return svg;
    }
    if (stage === 'growing') {
      svg.appendChild(svgNode('path', { d: 'M16 27 L16 13', class: 'plant-stem' }));
      plantLeaf(svg, 11.6, 21, 3.8, 2, -25);
      plantLeaf(svg, 20.4, 21, 3.8, 2, 25);
      plantLeaf(svg, 12.4, 16.4, 3.3, 1.8, -32);
      plantLeaf(svg, 19.6, 16.4, 3.3, 1.8, 32);
      svg.appendChild(svgNode('circle', { cx: 16, cy: 12.1, r: 1.7, class: 'plant-leaf' }));
      return svg;
    }
    if (stage === 'fruiting') {
      svg.appendChild(svgNode('path', { d: 'M16 27 L16 12.6', class: 'plant-stem' }));
      plantLeaf(svg, 11.4, 21, 4, 2.1, -24);
      plantLeaf(svg, 20.6, 21, 4, 2.1, 24);
      plantLeaf(svg, 12, 16.2, 3.5, 1.9, -30);
      plantLeaf(svg, 20, 16.2, 3.5, 1.9, 30);
      svg.appendChild(svgNode('circle', { cx: 16, cy: 11.4, r: 1.9, class: 'plant-leaf' }));
      var rSmall = bloom ? 1.5 : 2;
      plantFruit(svg, 9.8, 15.4, rSmall, bloom);
      plantFruit(svg, 22.2, 15.4, rSmall, bloom);
      return svg;
    }
    if (stage === 'filling') {
      svg.appendChild(svgNode('path', { d: 'M16 27 L16 11.4', class: 'plant-stem' }));
      plantLeaf(svg, 11, 21.4, 4.2, 2.2, -24);
      plantLeaf(svg, 21, 21.4, 4.2, 2.2, 24);
      plantLeaf(svg, 11.4, 16.2, 3.8, 2, -30);
      plantLeaf(svg, 20.6, 16.2, 3.8, 2, 30);
      svg.appendChild(svgNode('circle', { cx: 16, cy: 10.4, r: 2.1, class: 'plant-leaf' }));
      var rMid = bloom ? 2.2 : 3;
      plantFruit(svg, 9.4, 17.4, rMid, bloom);
      plantFruit(svg, 22.6, 17.4, rMid, bloom);
      plantFruit(svg, 16, 13.6, rMid, bloom);
      return svg;
    }
    // ripe
    svg.appendChild(svgNode('path', { d: 'M16 27 L16 10.6', class: 'plant-stem' }));
    plantLeaf(svg, 10.6, 21.6, 4.4, 2.3, -24);
    plantLeaf(svg, 21.4, 21.6, 4.4, 2.3, 24);
    plantLeaf(svg, 10.8, 16.2, 4, 2.1, -30);
    plantLeaf(svg, 21.2, 16.2, 4, 2.1, 30);
    svg.appendChild(svgNode('circle', { cx: 16, cy: 9.6, r: 2.1, class: 'plant-leaf' }));
    var rBig = bloom ? 2.7 : 3.8;
    plantFruit(svg, 8.8, 18, rBig, bloom);
    plantFruit(svg, 23.2, 18, rBig, bloom);
    plantFruit(svg, 16, 14.6, rBig, bloom);
    plantFruit(svg, 12.6, 23.2, rBig * 0.82, bloom);
    plantFruit(svg, 19.4, 23.2, rBig * 0.82, bloom);
    return svg;
  }

  // Roof seen from above: two slopes, ridge, eaves and a chimney on the sun side.
  function lodgeRoofClasses(lodge, col, row) {
    if (!lodge) {
      return [];
    }
    var lx = col - lodge.x;
    var ly = row - lodge.y;
    if (lx < 0 || ly < 0 || lx >= lodge.w || ly >= lodge.h) {
      return [];
    }
    var classes = ['cell-roof'];
    var horizontal = lodge.w >= lodge.h;
    var size = horizontal ? lodge.h : lodge.w;
    var pos = horizontal ? ly : lx;
    var half = Math.floor(size / 2);
    var sunSide = pos < half;
    classes.push(horizontal ? 'roof-h' : 'roof-v');
    classes.push(sunSide ? 'roof-plane-a' : 'roof-plane-b');
    if (sunSide && pos === half - 1) {
      classes.push('roof-ridge-a');
    }
    if (!sunSide && pos === half) {
      classes.push('roof-ridge-b');
    }
    if (ly === 0) {
      classes.push('roof-edge-n');
    }
    if (ly === lodge.h - 1) {
      classes.push('roof-edge-s');
    }
    if (lx === 0) {
      classes.push('roof-edge-w');
    }
    if (lx === lodge.w - 1) {
      classes.push('roof-edge-e');
    }
    if (horizontal && (lx === 0 || lx === lodge.w - 1)) {
      classes.push('roof-verge');
    }
    if (!horizontal && (ly === 0 || ly === lodge.h - 1)) {
      classes.push('roof-verge');
    }
    if (horizontal && sunSide && lx === Math.max(0, lodge.w - 2) && ly === half - 1) {
      classes.push('roof-chimney');
    }
    if (!horizontal && sunSide && ly === Math.max(0, lodge.h - 2) && lx === half - 1) {
      classes.push('roof-chimney');
    }
    if (lx === lodge.w - 1 && ly === lodge.h - 1) {
      classes.push('roof-downpipe');
    }
    return classes;
  }

  function grassTone(col, row) {
    return (col * 3 + row * 5 + ((col * row) % 3)) % 4;
  }

  function buildGardenGrid(container) {
    clear(container);
    for (var idx = 0; idx < Core.CELL_COUNT; idx += 1) {
      var col = Core.colOf(idx);
      var row = Core.rowOf(idx);
      var btn = el('button', 'cell');
      btn.type = 'button';
      btn.dataset.idx = String(idx);
      btn.dataset.col = String(col);
      btn.dataset.row = String(row);
      btn.tabIndex = -1;
      btn.appendChild(el('span', 'cell-icon'));
      btn.lastChild.setAttribute('aria-hidden', 'true');
      btn.appendChild(el('span', 'cell-plant'));
      btn.lastChild.setAttribute('aria-hidden', 'true');
      btn.appendChild(el('span', 'cell-water'));
      btn.lastChild.setAttribute('aria-hidden', 'true');
      btn.appendChild(el('span', 'cell-alert'));
      btn.lastChild.setAttribute('aria-hidden', 'true');
      btn.appendChild(el('span', 'cell-badge'));
      btn.lastChild.setAttribute('aria-hidden', 'true');
      container.appendChild(btn);
    }
  }

  function viewClass(col) {
    if (col < 6) {
      return 'view-0';
    }
    if (col < 12) {
      return 'view-1';
    }
    if (col < 18) {
      return 'view-2';
    }
    return 'view-3';
  }

  function setCellTab(btn, focusable) {
    btn.tabIndex = focusable ? 0 : -1;
  }

  function refreshGameGrid(container, state, ui) {
    var hour = state.clock ? state.clock.hour : undefined;
    var shade = Core.computeShade(state, hour);
    container.dataset.view = String(ui.view);
    if (state.clock) {
      container.dataset.phase = Core.sunInfo(state, hour).phase;
    }
    var selected = ui.selected;
    var buttons = container.querySelectorAll('.cell');
    for (var idx = 0; idx < buttons.length; idx += 1) {
      var btn = buttons[idx];
      var cell = state.grid[idx];
      var col = Core.colOf(idx);
      var ready = cell.kind === 'bed' && Core.isHarvestable(state, idx, shade);
      var treeReady = cell.kind === 'structure' && (cell.structure === 'tree_apple' || cell.structure === 'tree_pear') && Core.isHarvestable(state, idx, shade);
      var status = cell.kind === 'bed' ? Core.plantStatus(state, idx, shade) : null;
      var classes = ['cell', 'cell-kind-' + cell.kind, viewClass(col), 'shade-' + shade[idx]];
      if (cell.kind === 'structure' && cell.structureAnchor !== null && cell.structureAnchor !== undefined && cell.structureAnchor !== idx) {
        classes.push('cell-structure-part');
      }
      if (cell.kind === 'lodge' && state.lodge) {
        classes = classes.concat(lodgeRoofClasses(state.lodge, col, Core.rowOf(idx)));
      }
      if (cell.kind === 'grass') {
        classes.push('grass-tone-' + grassTone(col, Core.rowOf(idx)));
        if (Core.rainBarrelSpot(state, idx)) {
          classes.push('barrel-spot');
        }
      }
      if (cell.kind === 'bed' && cell.raised) {
        classes.push('cell-raised');
      }
      if (cell.kind === 'grass' && cell.cover) {
        classes.push('cell-cover', 'cell-cover-' + cell.cover);
        if ((cell.cover === 'meadow' && cell.coverAge >= Core.MEADOW_BLOOM_WEEKS) || (cell.cover === 'lawn' && cell.coverAge >= Core.LAWN_FLOWER_WEEKS)) {
          classes.push('is-blooming');
        }
      }
      if (cell.kind === 'bed' && cell.leafMulch) {
        classes.push('cell-leaf-mulch');
      }
      if (cell.kind === 'bed' && cell.crop) {
        classes.push('cell-crop', 'crop-' + cell.crop);
      }
      if (cell.kind === 'bed' && cell.method === 'green_manure') {
        classes.push('cell-green-manure', 'crop-green_manure');
      }
      if (cell.kind === 'bed' && !cell.crop && !cell.method) {
        classes.push('cell-bed-empty');
      }
      if (status) {
        classes.push('has-plant', 'stage-' + status.stage);
        if (status.level === 'warning') {
          classes.push('has-warning');
        } else if (status.level === 'problem') {
          classes.push('has-problem');
        }
      }
      if (ready || treeReady) {
        classes.push('is-ready');
      }
      if (selected === idx) {
        classes.push('is-selected');
      }
      if (selected === null && idx === 0) {
        classes.push('is-tab-start');
      }
      btn.className = classes.join(' ');
      btn.setAttribute('aria-label', describeField(state, idx, shade));
      btn.setAttribute('aria-pressed', selected === idx ? 'true' : 'false');
      setCellTab(btn, selected === idx || (selected === null && idx === 0));
      var icon = btn.querySelector('.cell-icon');
      var badge = btn.querySelector('.cell-badge');
      var plantEl = btn.querySelector('.cell-plant');
      var waterEl = btn.querySelector('.cell-water');
      var alertEl = btn.querySelector('.cell-alert');
      icon.textContent = cellIcon(cell, idx, state);
      clear(plantEl);
      if (status) {
        plantEl.appendChild(plantArt(status.stage, cell.crop || 'green_manure'));
      }
      waterEl.textContent = status && status.waterNeed > 0 ? '💧' + I18n.formatNumber(status.waterNeed) : '';
      if (status && status.level !== 'none') {
        alertEl.textContent = '!';
        alertEl.className = 'cell-alert alert-' + status.level;
      } else {
        alertEl.textContent = '';
        alertEl.className = 'cell-alert';
      }
      badge.textContent = ready || treeReady ? '✓' : '';
    }
  }

  function refreshSetupGrid(container, preview, view) {
    var state = preview.state;
    var shade = state ? Core.computeShade(state) : new Array(Core.CELL_COUNT).fill(0);
    container.dataset.view = String(view);
    var buttons = container.querySelectorAll('.cell');
    for (var idx = 0; idx < buttons.length; idx += 1) {
      var btn = buttons[idx];
      var cell = state ? state.grid[idx] : null;
      var col = Core.colOf(idx);
      var isLodge = Boolean(cell && cell.kind === 'lodge');
      var isAnchor = preview.anchorIdx === idx;
      var classes = ['cell', viewClass(col), 'shade-' + shade[idx]];
      if (isLodge) {
        classes.push('cell-kind-lodge', 'is-footprint');
        classes = classes.concat(lodgeRoofClasses(state && state.lodge, col, Core.rowOf(idx)));
      } else {
        classes.push('cell-kind-grass', 'grass-tone-' + grassTone(col, Core.rowOf(idx)));
      }
      if (isAnchor) {
        classes.push('is-anchor');
        if (!preview.valid) {
          classes.push('is-invalid');
        }
      }
      btn.className = classes.join(' ');
      var label;
      if (isLodge) {
        label = describeField(state, idx, shade);
      } else if (isAnchor && !preview.valid) {
        label = t('setup.invalidPlace');
      } else {
        label = t('cell.emptyGrass', { cell: Core.cellName(idx), sun: sunLabel(shade[idx]) });
      }
      btn.setAttribute('aria-label', label);
      btn.setAttribute('aria-pressed', isAnchor ? 'true' : 'false');
      setCellTab(btn, isAnchor || (preview.anchorIdx === null && idx === 0));
      btn.querySelector('.cell-icon').textContent = '';
      btn.querySelector('.cell-badge').textContent = isAnchor && !preview.valid ? '!' : '';
    }
  }

  function setViewButtons(buttons, view) {
    if (!buttons) {
      return;
    }
    for (var i = 0; i < buttons.length; i += 1) {
      var btn = buttons[i];
      var on = i === view;
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function gardenSummary(state) {
    var shade = Core.computeShade(state, state.clock ? state.clock.hour : undefined);
    var beds = 0;
    var planted = 0;
    var trees = 0;
    var shaded = 0;
    var ready = 0;
    for (var i = 0; i < state.grid.length; i += 1) {
      var cell = state.grid[i];
      if (cell.kind === 'lodge') {
        continue;
      }
      if (shade[i] > 0) {
        shaded += 1;
      }
      if (cell.kind === 'bed') {
        beds += 1;
        if (cell.crop || cell.method === 'green_manure') {
          planted += 1;
        }
      }
      if (cell.kind === 'structure' && Core.STRUCTURES[cell.structure] && Core.STRUCTURES[cell.structure].tree && (cell.structureAnchor === null || cell.structureAnchor === undefined || cell.structureAnchor === i)) {
        trees += 1;
      }
      if (Core.isHarvestable(state, i, shade)) {
        ready += 1;
      }
    }
    return t('garden.summary', { beds: beds, planted: planted, trees: trees, shaded: shaded, ready: ready });
  }

  function renderHud(state) {
    var score = Core.scoreState(state);
    var rules = score.rules;
    setText('hud-season', t('season.' + Core.seasonForWeek(state.week)));
    setText('hud-week', t('hud.week', { week: state.week, max: Core.END_WEEK }));
    setText('hud-weather', t('weather.' + state.weather.type));
    setText('hud-weather-detail', t('hud.tempRain', { temp: I18n.formatNumber(state.weather.temp), rain: I18n.formatNumber(state.weather.rain) }));
    setText('hud-budget', I18n.formatMoney(state.budget));
    if (state.supply === 'tap') {
      setText('hud-water', t('setup.supplyTap'));
      setText('hud-water-detail', t('hud.tapDetail', { liters: I18n.formatNumber(state.water.used) }));
    } else {
      setText('hud-water', t('hud.rainDetail', { stored: I18n.formatNumber(state.water.stored), capacity: I18n.formatNumber(state.water.capacity) }));
      setText('hud-water-detail', t('setup.supplyRain'));
    }
    setText('hud-score', I18n.formatNumber(score.total) + ' / 100');
    setText('hud-score-detail', t('hud.scoreDetail', { score: I18n.formatNumber(score.total) }));
    if (rules.issues.length > 0) {
      setText('hud-rules', t('hud.rulesIssues', { count: rules.issues.length }));
    } else {
      setText('hud-rules', t('hud.rulesOk'));
    }
    setText('hud-rules-detail', t('rules.productive', { percent: I18n.formatNumber(rules.productivePercent), need: I18n.formatNumber(Core.MIN_PRODUCTIVE_PERCENT) }));
    renderRules(state);
  }

  function renderRules(state) {
    var rules = Core.inspectRules(state);
    var summary = document.getElementById('rules-summary');
    var issuesList = document.getElementById('rules-issues');
    if (!summary || !issuesList) {
      return;
    }
    clear(summary);
    summary.appendChild(el('h3', 'opt-group-title', t('rules.legalTitle')));
    summary.appendChild(el('p', 'info-line info-ok', '✓ ' + t('rules.checkUse')));
    summary.appendChild(el('p', 'info-line info-ok', '✓ ' + t('rules.parcel', { area: I18n.formatNumber(Core.PARCEL_AREA) })));
    summary.appendChild(el('p', 'info-line info-ok', '✓ ' + t('rules.lodge', { area: I18n.formatNumber(state.lodge.area) })));
    summary.appendChild(el('h3', 'opt-group-title', t('rules.heading')));
    var productiveOk = rules.productive >= Core.MIN_PRODUCTIVE_CELLS;
    summary.appendChild(el('p', 'info-line ' + (productiveOk ? 'info-ok' : 'info-warn'), (productiveOk ? '✓ ' : '! ') + t('rules.productive', { percent: I18n.formatNumber(rules.productivePercent), need: I18n.formatNumber(Core.MIN_PRODUCTIVE_PERCENT) })));
    var hedgeOk = rules.tallHedges === 0;
    summary.appendChild(el('p', 'info-line ' + (hedgeOk ? 'info-ok' : 'info-warn'), (hedgeOk ? '✓ ' : '! ') + (hedgeOk ? t('rules.hedgeRule') : t('rules.hedge', { count: rules.tallHedges }))));
    if (state.stats.quietViolations > 0) {
      summary.appendChild(el('p', 'info-line info-warn', '! ' + t('rules.quiet', { count: state.stats.quietViolations })));
    } else {
      summary.appendChild(el('p', 'info-line info-ok', '✓ ' + t('turn.quietLabel') + ': ' + t('turn.quietOn')));
    }
    clear(issuesList);
    if (rules.issues.length === 0) {
      issuesList.appendChild(el('li', 'rule-ok', t('rules.ok')));
    } else {
      for (var i = 0; i < rules.issues.length; i += 1) {
        var issue = rules.issues[i];
        var text;
        if (issue.code === 'hedge' || issue.code === 'quiet') {
          text = t('rules.issue.' + issue.code, { count: issue.count });
        } else {
          text = t('rules.issue.' + issue.code, { percent: I18n.formatNumber(issue.percent), need: I18n.formatNumber(Core.MIN_PRODUCTIVE_PERCENT) });
        }
        issuesList.appendChild(el('li', 'rule-warn', text));
      }
    }
  }

  function addInfoLine(container, text, extraClass) {
    container.appendChild(el('p', 'info-line' + (extraClass ? ' ' + extraClass : ''), text));
  }

  function addPlantStatusLines(container, state, idx, shade) {
    var status = Core.plantStatus(state, idx, shade);
    if (!status) {
      return;
    }
    addInfoLine(container, t('plant.stage.' + status.stage));
    for (var i = 0; i < status.alerts.length; i += 1) {
      var alert = status.alerts[i];
      addInfoLine(container, '! ' + t('plant.alert.' + alert.code), alert.level === 'problem' ? 'info-problem' : 'info-warn');
    }
  }

  function renderInfo(state, idx, shade) {
    var info = document.getElementById('cell-info');
    clear(info);
    if (idx === null) {
      info.appendChild(el('p', 'info-empty', t('info.empty')));
      return;
    }
    var cell = state.grid[idx];
    var sun = sunLabelFor(state, shade[idx]);
    info.appendChild(el('p', 'info-main', describeField(state, idx, shade)));
    if (cell.kind === 'grass') {
      if (cell.cover === 'meadow') {
        addInfoLine(info, t('info.meadow', { age: I18n.formatNumber(cell.coverAge) }));
      } else if (cell.cover === 'lawn') {
        addInfoLine(info, t('info.lawn', { age: I18n.formatNumber(cell.coverAge) }));
      } else {
        addInfoLine(info, t('info.grass'));
      }
      return;
    }
    if (cell.kind === 'lodge') {
      addInfoLine(info, t('info.area', { area: I18n.formatNumber(state.lodge.area) }));
      addInfoLine(info, t('info.lodge', { kind: t('info.lodgeKind.' + state.lodge.kind), area: I18n.formatNumber(state.lodge.area) }));
      if (state.supply === 'rain') {
        addInfoLine(info, t('info.waterStore', { stored: I18n.formatNumber(state.water.stored), capacity: I18n.formatNumber(state.water.capacity) }));
      }
      return;
    }
    if (cell.kind === 'bed') {
      if (cell.withered) {
        addInfoLine(info, t('plant.stage.withered'), 'info-problem');
        addInfoLine(info, '! ' + t('plant.alert.withered'), 'info-problem');
        return;
      }
      if (!cell.crop && cell.method !== 'green_manure') {
        addInfoLine(info, t('info.fertility', { fertility: cell.fertility }));
        addInfoLine(info, t('info.sun', { sun: sun }));
        if (cell.raised) {
          addInfoLine(info, t('info.raised'));
        }
        if (cell.bedMaterial) {
          addInfoLine(info, t('info.bedMaterial'));
        }
        if (cell.leafMulch) {
          addInfoLine(info, t('info.leafMulch'));
        }
        if (cell.lastFamily) {
          addInfoLine(info, t('info.rotationWarning', { family: t('family.' + cell.lastFamily) }), 'info-warn');
        }
        return;
      }
      if (cell.method === 'green_manure') {
        addPlantStatusLines(info, state, idx, shade);
        addInfoLine(info, t('info.progress', { progress: Math.min(100, Math.round(cell.growth / 8 * 100)) }));
        if (cell.growth >= 8) {
          addInfoLine(info, t('info.ready'), 'info-ok');
        }
        addInfoLine(info, t('info.greenManure'));
        addInfoLine(info, t('info.waterNeed', { liters: I18n.formatNumber(Core.waterNeedFor(state, idx, state.weather, shade)) }));
        return;
      }
      var crop = Core.CROPS[cell.crop];
      addPlantStatusLines(info, state, idx, shade);
      addInfoLine(info, t('info.progress', { progress: Math.min(100, Math.round(cell.growth / crop.growWeeks * 100)) }));
      if (cell.growth >= crop.growWeeks) {
        addInfoLine(info, t('info.ready'), 'info-ok');
      }
      addInfoLine(info, t('info.health', { health: Math.round(cell.health) }));
      addInfoLine(info, t('info.method', { method: t('method.' + cell.method), description: t('method.desc.' + cell.method) }));
      if (cell.raised) {
        addInfoLine(info, t('info.raised'));
      }
      if (cell.bedMaterial) {
        addInfoLine(info, t('info.bedMaterial'));
      }
      if (cell.leafMulch) {
        addInfoLine(info, t('info.leafMulch'));
      }
      addInfoLine(info, t('info.waterNeed', { liters: I18n.formatNumber(Core.waterNeedFor(state, idx, state.weather, shade)) }));
      addInfoLine(info, t('info.fertility', { fertility: cell.fertility }));
      if (cell.lastFamily === crop.family) {
        addInfoLine(info, t('info.rotationWarning', { family: t('family.' + crop.family) }), 'info-warn');
      }
      return;
    }
    if (cell.kind === 'structure') {
      var id = cell.structure;
      var sdef = Core.STRUCTURES[id];
      if (!sdef) {
        return;
      }
      addInfoLine(info, t('structure.desc.' + id));
      if (!sdef.tree) {
        addInfoLine(info, t('info.beauty', { points: I18n.formatNumber(sdef.beauty) }));
      }
      if (id === 'hedge_tall') {
        addInfoLine(info, t('info.hedgeTall'), 'info-warn');
      } else if (id === 'hedge_low') {
        addInfoLine(info, t('info.hedgeLow'), 'info-ok');
      }
      if (sdef.tree) {
        if (sdef.harvest) {
          addInfoLine(info, cell.harvested ? t('info.treeHarvested') : t('info.treeHarvest', { from: sdef.harvest[0], to: sdef.harvest[1] }));
        }
        addInfoLine(info, t('info.treeShade'), 'info-warn');
        addInfoLine(info, t('info.treeLeaves'));
        if (cell.pruned) {
          addInfoLine(info, t('info.pruned'));
        }
      }
      if (id === 'compost') {
        addInfoLine(info, t('info.compostBin', { amount: state.compost }));
      }
      if (sdef.capacity) {
        addInfoLine(info, t('info.structureRain', { capacity: I18n.formatNumber(sdef.capacity) }));
        if (state.supply === 'rain') {
          addInfoLine(info, t('info.waterStore', { stored: I18n.formatNumber(state.water.stored), capacity: I18n.formatNumber(state.water.capacity) }));
        }
      }
    }
  }

  function makeButton(id, action, label, className) {
    var btn = el('button', 'btn ' + (className || 'btn-secondary'), label);
    btn.type = 'button';
    if (id) {
      btn.id = id;
    }
    if (action) {
      btn.dataset.action = action;
    }
    return btn;
  }

  function money(value) {
    return I18n.formatMoney(value);
  }

  function optionBtn(icon, label, action, opts) {
    var o = opts || {};
    var btn = el('button', 'btn option-btn' + (o.primary ? ' btn-primary' : ' btn-secondary') + (o.quiet ? ' btn-quiet' : ''));
    btn.type = 'button';
    btn.dataset.action = action;
    if (o.id) {
      btn.id = o.id;
    }
    if (o.dataset) {
      for (var key in o.dataset) {
        if (Object.prototype.hasOwnProperty.call(o.dataset, key)) {
          btn.dataset[key] = o.dataset[key];
        }
      }
    }
    var ico = el('span', 'option-icon', icon);
    ico.setAttribute('aria-hidden', 'true');
    btn.appendChild(ico);
    btn.appendChild(el('span', 'option-label', label));
    return btn;
  }

  // Renders every action that is possible on this field right now as a direct
  // button: filtered by season/week and by the permitted hours for noisy work.
  function renderFieldOptions(state, idx, ui) {
    var box = document.getElementById('cell-actions');
    if (!box) {
      return;
    }
    clear(box);
    if (idx === null) {
      return;
    }
    box.setAttribute('aria-label', t('field.actions'));
    if (state.finished) {
      box.appendChild(el('p', 'hint opt-hint', t('error.finished')));
      return;
    }
    if (state.clock && state.clock.hour >= Core.DAY_HOURS) {
      box.appendChild(el('p', 'hint opt-hint', t('error.roundClosed')));
      return;
    }
    var cell = state.grid[idx];
    if (cell.kind === 'lodge') {
      return;
    }
    var shade = Core.computeShade(state, state.clock ? state.clock.hour : undefined);
    var week = state.week;
    var noisyOk = Core.isNoisyTime(state);
    var mats = state.materials || { leaves: 0, wood: 0, chips: 0 };
    var added = 0;

    function addGroup(titleKey, items) {
      if (!items || items.length === 0) {
        return;
      }
      var group = el('div', 'opt-group');
      group.appendChild(el('h3', 'opt-group-title', t(titleKey)));
      var list = el('div', 'opt-list');
      for (var i = 0; i < items.length; i += 1) {
        var it = items[i];
        list.appendChild(optionBtn(it.icon, it.label, it.action, it));
        added += 1;
      }
      group.appendChild(list);
      box.appendChild(group);
    }

    function hint(text) {
      box.appendChild(el('p', 'hint opt-hint', text));
    }

    if (cell.kind === 'grass') {
      if (cell.cover === 'meadow') {
        addGroup('group.care', [
          { icon: '🧹', label: t('action.clearCover'), action: 'clear-cover', quiet: true }
        ]);
      } else if (cell.cover === 'lawn') {
        var lawnItems = [];
        if (cell.coverAge >= Core.LAWN_MOW_WEEKS) {
          if (noisyOk) {
            lawnItems.push({ icon: '✂️', label: t('action.mow', { cost: money(Core.noisyCost(state, Core.MOW_COST)) }), action: 'mow', primary: true });
          }
        } else {
          hint(t('error.notGrown'));
        }
        lawnItems.push({ icon: '🧹', label: t('action.clearCover'), action: 'clear-cover', quiet: true });
        addGroup('group.care', lawnItems);
      } else {
        if (noisyOk) {
          var buildItems = [];
          var flatCost = Core.noisyCost(state, Core.bedBaseCost(false, null));
          buildItems.push({ icon: '🟫', label: t('action.buildFlat', { cost: money(flatCost) }), action: 'build-flat' });
          if (mats.wood >= Core.WOOD_PER_BED) {
            buildItems.push({
              icon: '🪵',
              label: t('action.buildFlat', { cost: money(Core.noisyCost(state, Core.bedBaseCost(false, 'wood'))) }) + ' · ' + t('build.material.wood'),
              action: 'build-flat',
              dataset: { material: 'wood' }
            });
          }
          buildItems.push({ icon: '🪴', label: t('action.buildRaised', { cost: money(Core.noisyCost(state, Core.bedBaseCost(true, null))) }), action: 'build-raised' });
          if (mats.wood >= Core.WOOD_PER_BED) {
            buildItems.push({
              icon: '🪵',
              label: t('action.buildRaised', { cost: money(Core.noisyCost(state, Core.bedBaseCost(true, 'wood'))) }) + ' · ' + t('build.material.wood'),
              action: 'build-raised',
              dataset: { material: 'wood' }
            });
          }
          if (mats.chips >= Core.CHIPS_PER_RAISED_BED) {
            buildItems.push({
              icon: '🪓',
              label: t('action.buildRaised', { cost: money(Core.noisyCost(state, Core.bedBaseCost(true, 'chips'))) }) + ' · ' + t('build.material.chips'),
              action: 'build-raised',
              dataset: { material: 'chips' }
            });
          }
          if (Core.countStructures(state, 'greenhouse') === 0) {
            var gh = Core.STRUCTURES.greenhouse;
            buildItems.push({
              icon: gh.icon,
              label: t('structure.greenhouse') + ' · ' + money(Core.noisyCost(state, gh.cost)),
              action: 'build-structure',
              dataset: { structure: 'greenhouse' }
            });
          }
          addGroup('group.build', buildItems);

          var structItems = [];
          var sids = Object.keys(Core.STRUCTURES);
          for (var si = 0; si < sids.length; si += 1) {
            var sid = sids[si];
            var sdef = Core.STRUCTURES[sid];
            if (sid === 'greenhouse' || sdef.buildable === false) {
              continue;
            }
            if (sdef.rainOnly && state.supply !== 'rain') {
              continue;
            }
            if (sid === 'rain_barrel' && !Core.rainBarrelSpot(state, idx)) {
              continue;
            }
            if (sid === 'compost' && Core.countStructures(state, 'compost') > 0) {
              continue;
            }
            structItems.push({
              icon: sdef.icon,
              label: t('structure.' + sid) + ' · ' + money(Core.noisyCost(state, sdef.cost)),
              action: 'build-structure',
              dataset: { structure: sid }
            });
          }
          addGroup('group.structures', structItems);
        }
        var sowItems = [];
        if (week >= 10 && week <= 36) {
          sowItems.push({ icon: '🌼', label: t('action.sowMeadow', { cost: money(Core.MEADOW_COST) }), action: 'sow-meadow' });
        }
        if (week >= 10 && week <= 40) {
          sowItems.push({ icon: '🌿', label: t('action.sowLawn', { cost: money(Core.LAWN_COST) }), action: 'sow-lawn' });
        }
        addGroup('group.sow', sowItems);
      }
    } else if (cell.kind === 'bed') {
      if (cell.withered) {
        addGroup('group.care', [{ icon: '🧹', label: t('action.remove', { cost: money(Core.clearCost(state, idx)) }), action: 'remove', quiet: true }]);
        return;
      }
      if (!cell.crop && cell.method !== 'green_manure') {
        var chosen = ui && ui.buildCrop && Core.CROPS[ui.buildCrop] && Core.isInWindowAt(state, idx, ui.buildCrop) ? ui.buildCrop : '';
        if (chosen) {
          var methods = Core.availableMethods(state, idx, chosen);
          var cropDef = Core.CROPS[chosen];
          var methodItems = [];
          for (var m = 0; m < methods.length; m += 1) {
            var mid = methods[m];
            var own = Core.usesOwnSeed(state, chosen, mid);
            methodItems.push({
              icon: own ? '✨' : cropDef.icon,
              label: t('method.' + mid) + ' · ' + money(Core.plantCostFor(state, chosen, mid)),
              action: 'plant',
              dataset: { crop: chosen, method: mid },
              primary: m === 0
            });
          }
          var cropGroup = el('div', 'opt-group');
          cropGroup.appendChild(el('h3', 'opt-group-title', t('group.crops')));
          cropGroup.appendChild(el('p', 'opt-current', cropDef.icon + ' ' + t('crop.' + chosen)));
          var mlist = el('div', 'opt-list');
          for (var mi = 0; mi < methodItems.length; mi += 1) {
            mlist.appendChild(optionBtn(methodItems[mi].icon, methodItems[mi].label, 'plant', methodItems[mi]));
            added += 1;
          }
          cropGroup.appendChild(mlist);
          var backBtn = optionBtn('↩️', t('field.backToCrops'), 'back-to-crops', { quiet: true });
          cropGroup.appendChild(backBtn);
          box.appendChild(cropGroup);
        } else {
          var cropItems = [];
          var cropIds = Object.keys(Core.CROPS);
          for (var ci = 0; ci < cropIds.length; ci += 1) {
            var cid = cropIds[ci];
            if (!Core.isInWindowAt(state, idx, cid)) {
              continue;
            }
            var cMethods = Core.availableMethods(state, idx, cid);
            if (cMethods.length === 0) {
              continue;
            }
            var best = null;
            for (var cm = 0; cm < cMethods.length; cm += 1) {
              var cst = Core.plantCostFor(state, cid, cMethods[cm]);
              if (best === null || cst < best) {
                best = cst;
              }
            }
            cropItems.push({
              icon: Core.CROPS[cid].icon,
              label: t('crop.' + cid) + ' · ' + money(best),
              action: 'pick-crop',
              dataset: { crop: cid }
            });
          }
          if (cropItems.length === 0) {
            hint(t('field.noCropInSeason'));
          } else {
            addGroup('group.crops', cropItems);
          }
        }
        var soilItems = [];
        if (week >= 10 && week <= 44) {
          soilItems.push({ icon: '🌱', label: t('action.sowGreen', { cost: money(Core.METHODS.green_manure.cost) }), action: 'sow-green' });
        }
        if (state.compost > 0 && cell.fertility < 5) {
          soilItems.push({ icon: '♻️', label: t('action.compost'), action: 'compost' });
        }
        if (!cell.leafMulch && mats.leaves >= 1) {
          soilItems.push({ icon: '🍂', label: t('action.mulch'), action: 'mulch' });
        }
        if (noisyOk) {
          soilItems.push({ icon: '🧹', label: t('action.remove', { cost: money(Core.clearCost(state, idx)) }), action: 'remove', quiet: true });
        }
        addGroup('group.care', soilItems);
      } else {
        var careItems = [];
        if (cell.method === 'green_manure') {
          if (cell.growth >= 8) {
            careItems.push({ icon: '🌿', label: t('action.digIn'), action: 'dig-in', primary: true });
          }
        } else if (cell.crop && Core.isHarvestable(state, idx, shade)) {
          careItems.push({ icon: Core.CROPS[cell.crop].icon, label: t('action.harvest'), action: 'harvest', primary: true });
        }
        if (state.compost > 0 && cell.fertility < 5) {
          careItems.push({ icon: '♻️', label: t('action.compost'), action: 'compost' });
        }
        if (cell.method !== 'green_manure' && !cell.leafMulch && mats.leaves >= 1) {
          careItems.push({ icon: '🍂', label: t('action.mulch'), action: 'mulch' });
        }
        if (noisyOk) {
          careItems.push({ icon: '🧹', label: t('action.remove', { cost: money(Core.clearCost(state, idx)) }), action: 'remove', quiet: true });
        }
        addGroup('group.care', careItems);
      }
    } else if (cell.kind === 'structure') {
      var sItems = [];
      if (cell.structure === 'hedge_tall' && noisyOk) {
        sItems.push({ icon: '✂️', label: t('action.trimHedge', { cost: money(Core.noisyCost(state, 15)) }), action: 'trim', primary: true });
      }
      if ((cell.structure === 'tree_apple' || cell.structure === 'tree_pear') && Core.isHarvestable(state, idx, shade)) {
        sItems.push({ icon: '🧺', label: t('action.harvestTree'), action: 'harvest-tree', primary: true });
      }
      var treeDef = Core.STRUCTURES[cell.structure];
      if (treeDef && treeDef.tree && Core.isPruneWindow(week) && !cell.pruned) {
        sItems.push({ icon: '🪚', label: t('action.prune'), action: 'prune' });
      }
      if (noisyOk) {
        sItems.push({ icon: '🧹', label: t('action.remove', { cost: money(Core.clearCost(state, idx)) }), action: 'remove', quiet: true });
      }
      addGroup('group.care', sItems);
    }

    if (added === 0) {
      hint(t('field.noneNow'));
    }
    if (!noisyOk) {
      hint(t('field.noisyNow'));
    }
  }

  function resCard(icon, label, valueText, ratio, kind) {
    var card = el('div', 'res-card res-' + kind);
    var ico = el('span', 'res-icon', icon);
    ico.setAttribute('aria-hidden', 'true');
    card.appendChild(ico);
    var body = el('div', 'res-body');
    body.appendChild(el('span', 'res-label', label));
    body.appendChild(el('span', 'res-value', valueText));
    var bar = el('span', 'res-bar');
    var fill = el('span', 'res-fill');
    fill.style.width = Math.max(0, Math.min(100, Math.round(ratio * 100))) + '%';
    bar.appendChild(fill);
    body.appendChild(bar);
    card.appendChild(body);
    return card;
  }

  function renderCycle(state) {
    var info = document.getElementById('cycle-info');
    var actions = document.getElementById('cycle-actions');
    if (!info || !actions) {
      return;
    }
    clear(info);
    clear(actions);
    if (!state) {
      return;
    }
    var mats = state.materials || { leaves: 0, wood: 0, chips: 0 };
    var garden = state.garden || { insects: 0, birds: 0 };
    var seedIds = Object.keys(Core.CROPS);
    var seedItems = [];
    var seedTotal = 0;
    for (var s = 0; s < seedIds.length; s += 1) {
      var seedN = Core.seedCount(state, seedIds[s]);
      if (seedN > 0) {
        seedTotal += seedN;
        seedItems.push({ id: seedIds[s], count: seedN });
      }
    }
    var grid = el('div', 'res-grid');
    grid.appendChild(resCard('♻️', t('res.compost'), I18n.formatNumber(state.compost) + ' / ' + I18n.formatNumber(Core.MAX_COMPOST), state.compost / Core.MAX_COMPOST, 'compost'));
    grid.appendChild(resCard('🌱', t('res.seeds'), I18n.formatNumber(seedTotal), seedTotal / (Core.MAX_SEEDS_PER_CROP * seedIds.length), 'seeds'));
    grid.appendChild(resCard('🍂', t('res.leaves'), I18n.formatNumber(mats.leaves) + ' / ' + I18n.formatNumber(Core.MAX_MATERIAL), mats.leaves / Core.MAX_MATERIAL, 'leaves'));
    grid.appendChild(resCard('🪵', t('res.wood'), I18n.formatNumber(mats.wood) + ' / ' + I18n.formatNumber(Core.MAX_MATERIAL), mats.wood / Core.MAX_MATERIAL, 'wood'));
    grid.appendChild(resCard('🪓', t('res.chips'), I18n.formatNumber(mats.chips) + ' / ' + I18n.formatNumber(Core.MAX_MATERIAL), mats.chips / Core.MAX_MATERIAL, 'chips'));
    grid.appendChild(resCard('🐝', t('res.insects'), I18n.formatNumber(garden.insects), garden.insects / Core.ECO_MEDAL_TARGET, 'insects'));
    grid.appendChild(resCard('🐦', t('res.birds'), I18n.formatNumber(garden.birds), garden.birds / Core.ECO_MEDAL_TARGET, 'birds'));
    info.appendChild(grid);
    if (seedItems.length > 0) {
      var seedChips = el('div', 'seed-chips');
      for (var si = 0; si < seedItems.length; si += 1) {
        var seedNow = Core.isInWindow(seedItems[si].id, state.week);
        var cropDef = Core.CROPS[seedItems[si].id];
        var chip = el('div', 'seed-chip' + (seedNow ? ' is-now' : ''));
        var chipIcon = el('span', 'seed-chip-icon', cropDef.icon);
        chipIcon.setAttribute('aria-hidden', 'true');
        chip.appendChild(chipIcon);
        chip.appendChild(el('span', 'seed-chip-name', t('crop.' + seedItems[si].id)));
        chip.appendChild(el('span', 'seed-count', I18n.formatNumber(seedItems[si].count)));
        var dot = el('span', 'seed-when-dot');
        dot.setAttribute('aria-hidden', 'true');
        chip.appendChild(dot);
        chip.appendChild(el('span', 'sr-only', t(seedNow ? 'cycle.seedNow' : 'cycle.seedLater')));
        seedChips.appendChild(chip);
      }
      info.appendChild(seedChips);
    }
    var help = el('details', 'mini-help');
    var sum = el('summary', 'mini-help-summary', 'ℹ️');
    sum.setAttribute('aria-label', t('cycle.help'));
    help.appendChild(sum);
    var helpBody = el('div', 'mini-help-body');
    if (seedItems.length === 0) {
      addInfoLine(helpBody, t('cycle.seedsNone'));
    }
    addInfoLine(helpBody, t('cycle.seedHint'));
    addInfoLine(helpBody, t('cycle.hint'));
    help.appendChild(helpBody);
    info.appendChild(help);
    if (state.finished) {
      actions.appendChild(el('p', 'hint', t('error.finished')));
      return;
    }
    if (state.clock && state.clock.hour >= Core.DAY_HOURS) {
      actions.appendChild(el('p', 'hint', t('error.roundClosed')));
      return;
    }
    var chipBtn = makeButton('btn-chip-wood', null, t('action.chipWood'));
    chipBtn.dataset.cycleAction = 'chip-wood';
    actions.appendChild(chipBtn);
    var leafBtn = makeButton('btn-compost-leaves', null, t('action.compostLeaves'));
    leafBtn.dataset.cycleAction = 'compost-leaves';
    actions.appendChild(leafBtn);
  }

  function statsLines(stats, seedTotal) {
    return [
      t('stats.harvest', {
        harvests: I18n.formatNumber(stats.harvests),
        units: I18n.formatNumber(stats.harvestUnits),
        value: I18n.formatNumber(stats.harvestValue)
      }),
      t('stats.seeds', {
        saved: I18n.formatNumber(stats.seedsSaved),
        used: I18n.formatNumber(stats.seedsUsed),
        bought: I18n.formatNumber(stats.seedsBought),
        total: I18n.formatNumber(seedTotal)
      }),
      t('stats.cycle', {
        applied: I18n.formatNumber(stats.compostApplied),
        mowings: I18n.formatNumber(stats.mowings),
        composted: I18n.formatNumber(stats.leavesComposted)
      }),
      t('stats.beds', {
        woodBeds: I18n.formatNumber(stats.woodBeds),
        chipBeds: I18n.formatNumber(stats.chipBeds),
        mulched: I18n.formatNumber(stats.mulchedBeds)
      }),
      t('stats.water', {
        liters: I18n.formatNumber(stats.waterUsed),
        cost: I18n.formatMoney(stats.waterCost)
      })
    ];
  }

  function renderStats(state) {
    var info = document.getElementById('stats-info');
    if (!info) {
      return;
    }
    clear(info);
    if (!state) {
      return;
    }
    var stats = state.stats || {};
    var view = {
      harvests: stats.harvests || 0,
      harvestUnits: stats.harvestUnits || 0,
      harvestValue: stats.harvestValue || 0,
      seedsSaved: stats.seedsSaved || 0,
      seedsUsed: stats.seedsUsed || 0,
      seedsBought: stats.seedsBought || 0,
      compostApplied: stats.compostApplied || 0,
      mowings: stats.mowings || 0,
      leavesComposted: stats.leavesComposted || 0,
      woodBeds: stats.woodBeds || 0,
      chipBeds: stats.chipBeds || 0,
      mulchedBeds: stats.mulchedBeds || 0,
      waterUsed: state.water ? state.water.used : 0,
      waterCost: state.water ? state.water.cost : 0
    };
    var lines = statsLines(view, Core.totalSeeds(state));
    for (var i = 0; i < lines.length; i += 1) {
      addInfoLine(info, lines[i]);
    }
  }

  function renderSidePanel(state, ui) {
    var shade = Core.computeShade(state, state.clock ? state.clock.hour : undefined);
    renderInfo(state, ui.selected, shade);
    renderFieldOptions(state, ui.selected, ui);
    renderCycle(state);
    renderStats(state);
  }

  function eventText(ev) {
    if (!ev || !ev.code) {
      return null;
    }
    switch (ev.code) {
      case 'neighbor_water':
      case 'neighbor_compost':
      case 'board_praise':
        return t('event.' + ev.code, { amount: I18n.formatNumber(ev.amount) });
      case 'neighbor_seed_gift':
        return t('event.neighbor_seed_gift', { amount: I18n.formatMoney(ev.amount) });
      case 'board_warning':
        return t('event.board_warning');
      case 'snail_mitigated':
      case 'snail_birds':
      case 'snail_damage':
      case 'storm_damage':
        return t('event.' + ev.code, { crop: t('crop.' + ev.crop), cell: ev.cell, amount: I18n.formatNumber(ev.amount) });
      case 'crop_died':
        return t('event.crop_died', { crop: t('crop.' + ev.crop), cell: ev.cell });
      default:
        return null;
    }
  }

  function reportItems(report) {
    if (!report) {
      return [];
    }
    var items = [];
    if (report.finished) {
      items.push(t('error.finished'));
    } else {
      items.push(t('turn.reportSummary', {
        week: report.resolvedWeek,
        next: report.newWeek,
        weather: t('weather.' + report.newWeather.type)
      }));
    }
    if (report.shortageCells && report.shortageCells.length > 0) {
      var cells = [];
      for (var s = 0; s < report.shortageCells.length; s += 1) {
        cells.push(Core.cellName(report.shortageCells[s]));
      }
      items.push(t('report.shortage', { count: report.shortageCells.length, cells: cells.join(', ') }));
    }
    if (report.waterCost > 0) {
      items.push(t('report.waterBill', { amount: I18n.formatMoney(report.waterCost) }));
    }
    var hadEvent = false;
    if (report.events) {
      for (var e = 0; e < report.events.length; e += 1) {
        var line = eventText(report.events[e]);
        if (line) {
          items.push(line);
          hadEvent = true;
        }
      }
    }
    if (report.rainCollected > 0) {
      items.push(t('report.rain', { amount: I18n.formatNumber(report.rainCollected) }));
    }
    if (report.leavesGained > 0) {
      items.push(t('report.leaves', { amount: I18n.formatNumber(report.leavesGained) }));
    }
    if (!report.finished && !hadEvent && !(report.shortageCells && report.shortageCells.length) && !(report.waterCost > 0) && !(report.rainCollected > 0) && !(report.leavesGained > 0)) {
      items.push(t('report.noEvents'));
    }
    return items;
  }

  function renderReport(reportEl, report) {
    clear(reportEl);
    var items = reportItems(report);
    if (items.length === 0) {
      reportEl.appendChild(el('li', 'hint', t('turn.reportEmpty')));
      return [];
    }
    for (var i = 0; i < items.length; i += 1) {
      reportEl.appendChild(el('li', null, items[i]));
    }
    return items;
  }

  function renderResultBody(result) {
    var fragment = document.createDocumentFragment();
    fragment.appendChild(el('p', 'lead', t('result.subtitle')));
    fragment.appendChild(el('p', 'result-score', t('result.score', { score: I18n.formatNumber(result.total) })));
    fragment.appendChild(el('p', 'result-rank', t('result.rank', { rank: I18n.formatNumber(result.rank), count: 4 })));
    var verdict = el('p', 'result-verdict verdict-' + result.verdict, t('result.verdict.' + result.verdict));
    fragment.appendChild(verdict);
    var list = el('ul', 'result-breakdown');
    var parts = ['harvest', 'design', 'care', 'rules'];
    for (var i = 0; i < parts.length; i += 1) {
      var value = parts[i] === 'rules' ? result.compliance : result[parts[i]];
      list.appendChild(el('li', null, t('result.breakdown.' + parts[i], { points: I18n.formatNumber(value) })));
    }
    fragment.appendChild(list);
    fragment.appendChild(el('h3', 'result-subtitle', t('result.medalsTitle')));
    var medalList = el('ul', 'result-medals');
    var medals = Array.isArray(result.medals) ? result.medals : [];
    for (var md = 0; md < medals.length; md += 1) {
      var medal = medals[md];
      var earned = Boolean(medal.earned);
      var medalItem = el('li', 'result-medal ' + (earned ? 'medal-earned' : 'medal-missed'));
      var medalIcon = el('span', 'medal-icon', earned ? '🏅' : '·');
      medalIcon.setAttribute('aria-hidden', 'true');
      medalItem.appendChild(medalIcon);
      var medalLine = t('result.medal.' + medal.id) + ': ' + t('result.medal.progress', {
        value: I18n.formatNumber(medal.value),
        target: I18n.formatNumber(medal.target)
      }) + ' – ' + t(earned ? 'result.medal.earned' : 'result.medal.missed');
      medalItem.appendChild(el('span', 'medal-text', medalLine));
      medalList.appendChild(medalItem);
    }
    fragment.appendChild(medalList);
    fragment.appendChild(el('h3', 'result-subtitle', t('stats.title')));
    var statsList = el('ul', 'result-stats');
    var resultStats = result.stats || {};
    var resultLines = statsLines(resultStats, resultStats.seedStock || 0);
    for (var st = 0; st < resultLines.length; st += 1) {
      statsList.appendChild(el('li', null, resultLines[st]));
    }
    fragment.appendChild(statsList);
    fragment.appendChild(el('h3', 'result-subtitle', t('result.rivalsTitle')));
    var rivals = el('ol', 'result-rivals');
    rivals.appendChild(el('li', 'result-you', t('result.youLine', { score: I18n.formatNumber(result.total), rank: I18n.formatNumber(result.rank) })));
    for (var r = 0; r < result.rivals.length; r += 1) {
      rivals.appendChild(el('li', null, t('result.rivalLine', {
        name: t('result.rival.' + result.rivals[r].id),
        score: I18n.formatNumber(result.rivals[r].score)
      })));
    }
    fragment.appendChild(rivals);
    fragment.appendChild(el('p', 'result-prize', t('result.prize', { amount: I18n.formatMoney(result.prize) })));
    var closeBtn = makeButton('result-close', null, t('result.close'), 'btn-primary btn-large');
    closeBtn.dataset.modalClose = 'true';
    fragment.appendChild(closeBtn);
    return fragment;
  }

  function pad2(value) {
    return value < 10 ? '0' + value : String(value);
  }

  function isFiniteNumber(value) {
    return typeof value === 'number' && isFinite(value);
  }

  function formatHour(hour, minute) {
    return pad2(hour) + ':' + pad2(isFiniteNumber(minute) ? minute : 0);
  }

  function ensureSpeedControls(container) {
    if (!container) {
      return;
    }
    if (container.children.length > 0) {
      var existing = container.querySelectorAll('button[data-speed]');
      if (existing.length === Core.CLOCK_SPEEDS.length + 1) {
        return;
      }
      clear(container);
    }
    var pause = el('button', 'btn btn-chip speed-btn', t('sun.pause'));
    pause.type = 'button';
    pause.id = 'btn-speed-pause';
    pause.dataset.speed = 'pause';
    container.appendChild(pause);
    for (var i = 0; i < Core.CLOCK_SPEEDS.length; i += 1) {
      var speed = Core.CLOCK_SPEEDS[i];
      var btn = el('button', 'btn btn-chip speed-btn', t('sun.speedOption', { speed: speed }));
      btn.type = 'button';
      btn.id = 'btn-speed-' + speed;
      btn.dataset.speed = String(speed);
      btn.setAttribute('aria-label', t('sun.speedAria', { speed: t('sun.speedOption', { speed: speed }) }));
      container.appendChild(btn);
    }
  }

  function renderSunPanel(state) {
    if (!state || !state.clock) {
      return;
    }
    var hour = state.clock.hour;
    var minute = isFiniteNumber(state.clock.minute) ? state.clock.minute : 0;
    var info = Core.sunInfo(state, hour);
    var timeText = formatHour(hour, minute);
    var riseText = formatHour(info.sunrise);
    var sunsetText = formatHour(info.sunset);
    var phaseText = t('sun.phase.' + info.phase);
    var dayText = t('sun.day', { day: I18n.formatNumber(state.clock.day), days: I18n.formatNumber(Core.DAYS_PER_WEEK) });
    var panel = document.getElementById('sun-panel');
    if (panel) {
      panel.dataset.phase = info.phase;
      panel.dataset.state = state.finished || hour >= Core.DAY_HOURS ? 'closed' : (state.clock.running ? 'running' : 'paused');
    }
    setText('sun-clock', timeText);
    setText('sun-day', dayText);
    setText('sun-phase', phaseText);
    setText('sun-times', t('sun.times', { rise: riseText, set: sunsetText }));
    var track = document.getElementById('sun-track');
    if (track) {
      track.dataset.phase = info.phase;
      track.dataset.pos = String(info.daylight ? info.pos : 0);
      track.setAttribute('aria-label', t('sun.track', { time: timeText, phase: phaseText, rise: riseText, set: sunsetText }));
    }
    var closed = state.finished || hour >= Core.DAY_HOURS;
    var controls = document.getElementById('speed-controls');
    ensureSpeedControls(controls);
    if (controls) {
      var buttons = controls.querySelectorAll('button[data-speed]');
      for (var i = 0; i < buttons.length; i += 1) {
        var btn = buttons[i];
        var isPause = btn.dataset.speed === 'pause';
        var pressed = isPause ? !state.clock.running : (state.clock.running && Number(btn.dataset.speed) === state.clock.speed);
        btn.setAttribute('aria-pressed', pressed ? 'true' : 'false');
        btn.disabled = closed;
      }
    }
    var hint = document.getElementById('sun-hint');
    if (hint) {
      if (closed) {
        hint.textContent = t('sun.closedHint');
      } else if (state.clock.running) {
        hint.textContent = t('sun.runningHint', {
          speed: t('sun.speedOption', { speed: I18n.formatNumber(state.clock.speed) }),
          seconds: I18n.formatNumber(Math.round(Core.DAY_MINUTES / state.clock.speed))
        });
      } else {
        hint.textContent = t('sun.pausedHint', { time: timeText });
      }
    }
    var nextBtn = document.getElementById('btn-next-round');
    if (nextBtn) {
      nextBtn.disabled = state.finished || hour < Core.DAY_HOURS;
    }
  }

  var api = {
    el: el,
    clear: clear,
    renderSunPanel: renderSunPanel,
    describeField: describeField,
    buildGardenGrid: buildGardenGrid,
    refreshGameGrid: refreshGameGrid,
    refreshSetupGrid: refreshSetupGrid,
    setViewButtons: setViewButtons,
    gardenSummary: gardenSummary,
    renderHud: renderHud,
    renderRules: renderRules,
    renderSidePanel: renderSidePanel,
    reportItems: reportItems,
    renderReport: renderReport,
    renderResultBody: renderResultBody
  };

  root.SM = root.SM || {};
  root.SM.Render = api;
})(window);
