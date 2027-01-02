/*!
 * Schreber-Manager – Zeichnen und Oberflächenbausteine (nur DOM, keine Spiellogik)
 * Copyright (c) 2026 Schreber-Manager Contributors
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

  function plantStatusLabel(state, idx, profile, status) {
    status = status || Core.plantStatus(state, idx, profile);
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

  function describeField(state, idx, shadeArr, lightProfile, status) {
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
      if (Core.isHarvestable(state, idx)) {
        return t('cell.treeReady', { cell: cellId, structure: sname, sun: sun });
      }
      if (sdef.tree) {
        return t('cell.tree', { cell: cellId, structure: sname, sun: sun });
      }
      return t('cell.structure', { cell: cellId, structure: sname, sun: sun });
    }
    if (cell.kind === 'path') {
      var pdef = Core.PATH_MATERIALS[cell.path];
      var pname = pdef ? t('path.' + cell.path) : t('cell.path');
      var sunCap = sun.charAt(0).toUpperCase() + sun.slice(1);
      return t('cell.path', { cell: cellId, path: pname, sun: sunCap });
    }
    if (cell.kind === 'irrigation') {
      var iname = Core.IRRIGATION_TYPES[cell.irrigation] ? t('irrigation.' + cell.irrigation) : t('cell.irrigation');
      var sunCap = sun.charAt(0).toUpperCase() + sun.slice(1);
      return t('cell.irrigation', { cell: cellId, type: iname, sun: sunCap });
    }
    if (cell.kind === 'bed') {
      var ghSuffix = (cell.greenhouse ? ' · ' + t('bed.greenhouse') : '') + (cell.bedCover ? ' · ' + t('bedCover.' + cell.bedCover) : '');
      if (cell.method === 'green_manure') {
        if (cell.withered) {
          return t('cell.withered', { cell: cellId, crop: t('method.green_manure'), sun: sun }) + ghSuffix;
        }
        var gmProgress = Math.min(100, Math.round(cell.growth / 8 * 100));
        var gmText = t(cell.growth >= 8 ? 'cell.greenManureReady' : 'cell.greenManure', { cell: cellId, progress: gmProgress, sun: sun });
        return gmText + plantStatusLabel(state, idx, lightProfile, status) + ghSuffix;
      }
      if (cell.crop) {
        if (cell.withered) {
          return t('cell.withered', { cell: cellId, crop: t('crop.' + cell.crop), sun: sun }) + ghSuffix;
        }
        var crop = Core.CROPS[cell.crop];
        var progress = Math.min(100, Math.round(cell.growth / crop.growWeeks * 100));
        var cropText;
        if (Core.isHarvestable(state, idx)) {
          cropText = t('cell.ready', { cell: cellId, crop: t('crop.' + cell.crop), health: Math.round(cell.health), sun: sun });
        } else {
          cropText = t('cell.growing', { cell: cellId, crop: t('crop.' + cell.crop), method: t('method.' + cell.method), progress: progress, health: Math.round(cell.health), sun: sun });
        }
        return cropText + plantStatusLabel(state, idx, lightProfile, status) + ghSuffix;
      }
      var bedTypeKey = cell.greenhouse ? 'bed.greenhouse' : (cell.raised ? 'bed.raised' : 'bed.flat');
      return t('cell.emptyBed', { cell: cellId, bedType: t(bedTypeKey), sun: sun, fertility: cell.fertility }) + (cell.bedCover ? ' · ' + t('bedCover.' + cell.bedCover) : '');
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
    if (cell.kind === 'bed' && cell.greenhouse) {
      if (cell.structureAnchor !== null && cell.structureAnchor !== undefined && cell.structureAnchor !== idx) {
        return '';
      }
      return cell.crop || cell.method ? '' : Core.STRUCTURES.greenhouse.icon;
    }
    if (cell.kind === 'structure' && Core.STRUCTURES[cell.structure]) {
      if (cell.structureAnchor !== null && cell.structureAnchor !== undefined && cell.structureAnchor !== idx) {
        return '';
      }
      if (Core.STRUCTURES[cell.structure].tree) {
        return '';
      }
      return Core.STRUCTURES[cell.structure].icon;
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

  var PLANT_TYPES = {
    radish: 'root', carrot: 'root', potato: 'root', onion: 'root', kohlrabi: 'root',
    lettuce: 'leafy', spinach: 'leafy',
    tomato: 'fruiting', bush_bean: 'fruiting',
    cucumber: 'vining', zucchini: 'vining', pea: 'vining', pumpkin: 'vining',
    herbs: 'herb', marigold: 'flower', green_manure: 'flower',
    physalis: 'fruiting', chili: 'fruiting'
  };

  function plantLeaf(svg, cx, cy, rx, ry, deg, shade) {
    svg.appendChild(svgNode('ellipse', {
      cx: cx, cy: cy, rx: rx, ry: ry,
      transform: 'rotate(' + deg + ' ' + cx + ' ' + cy + ')',
      class: 'plant-leaf' + (shade ? ' plant-leaf-' + shade : '')
    }));
  }

  function plantFruit(svg, cx, cy, r, blossom) {
    svg.appendChild(svgNode('circle', { cx: cx, cy: cy, r: r, class: blossom ? 'plant-blossom' : 'plant-fruit' }));
  }

  function plantFlower(svg, cx, cy, r) {
    for (var p = 0; p < 5; p += 1) {
      var angle = (-90 + p * 72) * Math.PI / 180;
      svg.appendChild(svgNode('circle', {
        cx: cx + Math.cos(angle) * r * 0.76,
        cy: cy + Math.sin(angle) * r * 0.76,
        r: r * 0.54,
        class: 'plant-blossom'
      }));
    }
    svg.appendChild(svgNode('circle', { cx: cx, cy: cy, r: r * 0.45, class: 'plant-core' }));
  }

  function plantGlint(svg) {
    svg.appendChild(svgNode('path', {
      d: 'M26.4 3.2 L27.3 5.5 L29.6 6.4 L27.3 7.3 L26.4 9.6 L25.5 7.3 L23.2 6.4 L25.5 5.5 Z',
      class: 'plant-glint'
    }));
  }

  function plantLeafShade(i) {
    return i % 3 === 0 ? 'light' : (i % 3 === 1 ? null : 'dark');
  }

  function rootArt(svg, level) {
    var top = [22, 18, 15, 14, 12.6][level];
    svg.appendChild(svgNode('path', { d: 'M16 28 L16 ' + top, class: 'plant-stem' }));
    var leaves = [
      [11.2, 23.2, 3.4, 2.2, -32],
      [20.8, 23.2, 3.4, 2.2, 32],
      [10.4, 18.6, 3.3, 2.1, -42],
      [21.6, 18.6, 3.3, 2.1, 42],
      [13.2, 14.6, 2.9, 1.9, -24],
      [18.8, 14.6, 2.9, 1.9, 24],
      [16, 12.8, 2.4, 2.1, 90]
    ];
    var count = [2, 4, 5, 6, 7][level];
    for (var i = 0; i < count; i += 1) {
      plantLeaf(svg, leaves[i][0], leaves[i][1], leaves[i][2], leaves[i][3], leaves[i][4], plantLeafShade(i));
    }
    if (level >= 2) {
      var r = [0, 0, 1.7, 2.4, 3.1][level];
      plantFruit(svg, 16, 25.4, r, false);
      if (level >= 3) {
        plantFruit(svg, 12.9, 26.2, r * 0.72, false);
      }
      if (level >= 4) {
        plantFruit(svg, 19.1, 26.2, r * 0.72, false);
      }
    }
  }

  function leafyArt(svg, level) {
    var rings = [
      { n: 3, r: 4.4, rx: 2.9, ry: 2.2 },
      { n: 5, r: 6.2, rx: 3.4, ry: 2.6 },
      { n: 6, r: 7.2, rx: 3.6, ry: 2.8 },
      { n: 8, r: 8, rx: 3.9, ry: 3 },
      { n: 10, r: 8.6, rx: 4.2, ry: 3.2 }
    ][level];
    var cyCenter = 20 - level * 0.35;
    for (var i = 0; i < rings.n; i += 1) {
      var angle = (-90 + i * 360 / rings.n) * Math.PI / 180;
      var cx = 16 + Math.cos(angle) * rings.r;
      var cy = cyCenter + Math.sin(angle) * rings.r * 0.78;
      plantLeaf(svg, cx, cy, rings.rx, rings.ry, angle * 180 / Math.PI + 90, plantLeafShade(i));
    }
    if (level >= 1) {
      plantLeaf(svg, 16, cyCenter, 2.3 + level * 0.22, 2 + level * 0.18, 70, 'light');
      plantLeaf(svg, 16, cyCenter + 0.5, 2.1 + level * 0.2, 1.9 + level * 0.16, -50, null);
    }
    if (level >= 2) {
      plantFruit(svg, 16, cyCenter, [0, 0, 1.4, 2, 2.6][level], false);
    }
  }

  function fruitingArt(svg, level) {
    var top = [22, 15, 12, 11, 9.4][level];
    svg.appendChild(svgNode('path', { d: 'M16 28 Q14.6 20 16 ' + top, class: 'plant-stem' }));
    svg.appendChild(svgNode('path', { d: 'M16 22 Q12.6 20 11 19', class: 'plant-stem plant-stem-thin' }));
    svg.appendChild(svgNode('path', { d: 'M16 22 Q19.4 20 21 19', class: 'plant-stem plant-stem-thin' }));
    var leaves = [
      [11.4, 23, 3.3, 2.1, -28],
      [20.6, 23, 3.3, 2.1, 28],
      [10.8, 18.4, 3.6, 2.2, -34],
      [21.2, 18.4, 3.6, 2.2, 34],
      [12.2, 14.4, 3.2, 2, -30],
      [19.8, 14.4, 3.2, 2, 30],
      [15.8, 11.5, 2.5, 2, 80],
      [13.8, 20.4, 2.2, 1.5, -18],
      [18.2, 20.4, 2.2, 1.5, 18]
    ];
    var count = [2, 4, 5, 7, 9][level];
    for (var i = 0; i < count; i += 1) {
      plantLeaf(svg, leaves[i][0], leaves[i][1], leaves[i][2], leaves[i][3], leaves[i][4], plantLeafShade(i));
    }
    var spots = [[10.6, 19.6], [21.4, 19.6], [16, 14.2], [11.4, 24.2], [20.6, 24.2]];
    if (level === 2) {
      for (var b = 0; b < 2; b += 1) {
        plantFruit(svg, spots[b][0], spots[b][1], 1.5, true);
      }
    } else if (level === 3) {
      for (var m = 0; m < 3; m += 1) {
        plantFruit(svg, spots[m][0], spots[m][1], 2.2, false);
      }
      plantFruit(svg, 16, 10.6, 1.3, true);
    } else if (level === 4) {
      for (var f = 0; f < spots.length; f += 1) {
        plantFruit(svg, spots[f][0], spots[f][1], f < 3 ? 2.9 : 2.2, false);
      }
    }
  }

  function viningArt(svg, level) {
    var top = [22, 19, 17, 16, 15][level];
    svg.appendChild(svgNode('path', { d: 'M16 28 L16 ' + top, class: 'plant-stem' }));
    svg.appendChild(svgNode('path', { d: 'M16 27 Q9 24 6.4 17.4', class: 'plant-stem' }));
    svg.appendChild(svgNode('path', { d: 'M16 27 Q23 24 25.6 17.4', class: 'plant-stem' }));
    var leaves = [
      [9.6, 21.4, 3.2, 2.1, -36],
      [22.4, 21.4, 3.2, 2.1, 36],
      [7.2, 16.8, 3, 2, -50],
      [24.8, 16.8, 3, 2, 50],
      [12.6, 15.4, 2.8, 1.9, -28],
      [19.4, 15.4, 2.8, 1.9, 28],
      [16, 12.4, 2.6, 2, 80],
      [11.2, 25.6, 2.4, 1.7, -18],
      [20.8, 25.6, 2.4, 1.7, 18]
    ];
    var count = [2, 4, 5, 7, 9][level];
    for (var i = 0; i < count; i += 1) {
      plantLeaf(svg, leaves[i][0], leaves[i][1], leaves[i][2], leaves[i][3], leaves[i][4], plantLeafShade(i));
    }
    var spots = [[8.6, 22.8], [23.4, 22.8], [16, 24.2], [12, 26.4], [20, 26.4]];
    if (level === 2) {
      for (var b = 0; b < 2; b += 1) {
        plantFruit(svg, spots[b][0], spots[b][1], 1.5, true);
      }
    } else if (level === 3) {
      for (var m = 0; m < 3; m += 1) {
        plantFruit(svg, spots[m][0], spots[m][1], 2.3, false);
      }
    } else if (level === 4) {
      for (var f = 0; f < spots.length; f += 1) {
        plantFruit(svg, spots[f][0], spots[f][1], f < 3 ? 3.1 : 2.4, false);
      }
    }
  }

  function herbArt(svg, level) {
    svg.appendChild(svgNode('path', { d: 'M16 28 Q13 21 9.8 15.6', class: 'plant-stem' }));
    svg.appendChild(svgNode('path', { d: 'M16 28 Q19 21 22.2 15.6', class: 'plant-stem' }));
    svg.appendChild(svgNode('path', { d: 'M16 28 Q15.4 19 16 11.8', class: 'plant-stem' }));
    var leaves = [
      [11, 22, 2.5, 1.8, -35], [21, 22, 2.5, 1.8, 35],
      [13.6, 18, 2.4, 1.7, -25], [18.4, 18, 2.4, 1.7, 25],
      [16, 15.4, 2.3, 1.8, 80], [9.6, 17.6, 2.2, 1.5, -48],
      [22.4, 17.6, 2.2, 1.5, 48], [12.2, 24, 2.3, 1.6, -18],
      [19.8, 24, 2.3, 1.6, 18], [16, 11.6, 2.2, 1.6, 85],
      [10.4, 13.2, 2, 1.5, -42], [21.6, 13.2, 2, 1.5, 42],
      [14.2, 9.4, 2, 1.5, -25], [17.8, 9.4, 2, 1.5, 25]
    ];
    var count = [4, 7, 9, 11, 14][level];
    for (var i = 0; i < count; i += 1) {
      plantLeaf(svg, leaves[i][0], leaves[i][1], leaves[i][2], leaves[i][3], leaves[i][4], plantLeafShade(i));
    }
    if (level >= 3) {
      plantFruit(svg, 13, 12.2, 1.25, false);
      plantFruit(svg, 19, 12.2, 1.25, false);
    }
    if (level >= 4) {
      plantFruit(svg, 16, 8.4, 1.35, false);
    }
  }

  function flowerArt(svg, level) {
    var top = [22, 16, 13, 12, 10.4][level];
    svg.appendChild(svgNode('path', { d: 'M16 28 Q15 20 16 ' + top, class: 'plant-stem' }));
    svg.appendChild(svgNode('path', { d: 'M16 21 Q12 18 10.6 15.8', class: 'plant-stem plant-stem-thin' }));
    svg.appendChild(svgNode('path', { d: 'M16 21 Q20 18 21.4 15.8', class: 'plant-stem plant-stem-thin' }));
    var leaves = [
      [12, 23.4, 3.1, 2, -30], [20, 23.4, 3.1, 2, 30],
      [11.4, 19, 3.2, 2, -36], [20.6, 19, 3.2, 2, 36],
      [13, 15.4, 2.8, 1.8, -30], [19, 15.4, 2.8, 1.8, 30]
    ];
    var count = [2, 4, 4, 5, 6][level];
    for (var i = 0; i < count; i += 1) {
      plantLeaf(svg, leaves[i][0], leaves[i][1], leaves[i][2], leaves[i][3], leaves[i][4], plantLeafShade(i));
    }
    if (level === 1) {
      plantFruit(svg, 16, 13.4, 1.6, true);
    } else if (level === 2) {
      plantFlower(svg, 16, 12, 2.2);
      plantFlower(svg, 11, 15.4, 1.6);
    } else if (level === 3) {
      plantFlower(svg, 16, 11, 2.7);
      plantFlower(svg, 10.4, 14.8, 2);
      plantFlower(svg, 21.6, 14.8, 2);
    } else {
      plantFlower(svg, 16, 9.8, 3.2);
      plantFlower(svg, 10.2, 14.6, 2.3);
      plantFlower(svg, 21.8, 14.6, 2.3);
      plantFlower(svg, 16, 16.4, 1.9);
    }
  }

  // Drawn plant for one field, seen from above: crop-specific leaves, round
  // leaves, small fruit, growing size, ripe glint, or a brown withered skeleton.
  function plantArt(stage, cropId) {
    var svg = svgNode('svg', { viewBox: '0 0 32 32', 'aria-hidden': 'true', focusable: 'false' });
    var type = PLANT_TYPES[cropId] || 'herb';
    var bloom = cropId === 'green_manure';
    if (stage === 'withered') {
      svg.setAttribute('class', 'plant-art plant-withered-art');
      svg.appendChild(svgNode('path', { d: 'M16 28 Q13 22 9.8 18', class: 'plant-stem' }));
      svg.appendChild(svgNode('path', { d: 'M16 28 Q19 22 22.2 18', class: 'plant-stem' }));
      plantLeaf(svg, 9.4, 18.2, 3.4, 1.6, 42);
      plantLeaf(svg, 22.6, 18.2, 3.4, 1.6, -42);
      plantLeaf(svg, 13.2, 23.2, 2.7, 1.3, 30);
      plantLeaf(svg, 18.8, 23.2, 2.7, 1.3, -30);
      plantFruit(svg, 11, 21.4, 1.4, false);
      plantFruit(svg, 21, 21.4, 1.4, false);
      return svg;
    }
    var level = { seedling: 0, growing: 1, fruiting: 2, filling: 3, ripe: 4 }[stage] || 0;
    svg.setAttribute('class', 'plant-art plant-art-' + stage + ' plant-type-' + type + (bloom ? ' plant-art-bloom' : ''));
    if (type === 'root') {
      rootArt(svg, level);
    } else if (type === 'leafy') {
      leafyArt(svg, level);
    } else if (type === 'fruiting') {
      fruitingArt(svg, level);
    } else if (type === 'vining') {
      viningArt(svg, level);
    } else if (type === 'flower') {
      flowerArt(svg, level);
    } else {
      herbArt(svg, level);
    }
    if (stage === 'ripe') {
      plantGlint(svg);
    }
    return svg;
  }

  function coverFlower(svg, cx, cy, r, tone) {
    svg.appendChild(svgNode('circle', { cx: cx, cy: cy, r: r, class: 'cover-petal cover-petal-' + tone }));
    svg.appendChild(svgNode('circle', { cx: cx, cy: cy, r: r * 0.38, class: 'cover-flower-center' }));
  }

  // Small drawn cover for meadow and lawn tiles: grass tufts, clover and flowers.
  function coverArt(cover, blooming) {
    var svg = svgNode('svg', { viewBox: '0 0 32 32', class: 'cover-art cover-art-' + cover + (blooming ? ' is-blooming' : ''), 'aria-hidden': 'true', focusable: 'false' });
    var blades = [
      'M5 27 Q4 21 7 16 Q7 22 8 27 Z',
      'M12 28 Q11 20 14 14 Q14 21 15 28 Z',
      'M20 28 Q21 21 19 15 Q23 21 23 28 Z',
      'M26 27 Q28 21 25 17 Q29 21 29 27 Z'
    ];
    for (var b = 0; b < blades.length; b += 1) {
      svg.appendChild(svgNode('path', { d: blades[b], class: b % 2 === 0 ? 'cover-grass' : 'cover-grass cover-grass-light' }));
    }
    if (cover === 'meadow') {
      if (blooming) {
        coverFlower(svg, 8.4, 13, 2.7, 'coral');
        coverFlower(svg, 16.8, 8.6, 3, 'yellow');
        coverFlower(svg, 24.2, 13.4, 2.6, 'white');
        coverFlower(svg, 15.2, 18.4, 2.1, 'coral');
      } else {
        coverFlower(svg, 10, 15, 1.7, 'yellow');
        coverFlower(svg, 22, 16, 1.6, 'white');
      }
    } else {
      svg.appendChild(svgNode('circle', { cx: 9.4, cy: 15.4, r: 2.1, class: 'cover-clover' }));
      svg.appendChild(svgNode('circle', { cx: 22.4, cy: 15, r: 2, class: 'cover-clover cover-clover-light' }));
      svg.appendChild(svgNode('circle', { cx: 14.8, cy: 9.8, r: 1.8, class: 'cover-clover' }));
      if (blooming) {
        coverFlower(svg, 11, 12.6, 1.6, 'white');
        coverFlower(svg, 22.8, 10.6, 1.7, 'yellow');
        coverFlower(svg, 17.6, 19, 1.5, 'white');
      }
    }
    return svg;
  }

  function cropIconNode(cropId) {
    var wrap = el('span', 'crop-art crop-' + cropId);
    wrap.setAttribute('aria-hidden', 'true');
    wrap.appendChild(plantArt('ripe', cropId));
    return wrap;
  }

  // Drawn tree for a structure tile: round canopy, trunk, blossoms or fruit.
  function treeArt(kind, ready) {
    var svg = svgNode('svg', { viewBox: '0 0 32 32', class: 'tree-art tree-art-' + kind + (ready ? ' is-ready' : ''), 'aria-hidden': 'true', focusable: 'false' });
    svg.appendChild(svgNode('ellipse', { cx: 16, cy: 28, rx: 8.6, ry: 2.2, class: 'tree-shadow' }));
    svg.appendChild(svgNode('path', { d: 'M13.8 28 L14.3 21 Q15 19 16 19 Q17 19 17.7 21 L18.2 28 Z', class: 'tree-trunk' }));
    svg.appendChild(svgNode('circle', { cx: 11.6, cy: 17.6, r: 6.2, class: 'tree-canopy tree-canopy-dark' }));
    svg.appendChild(svgNode('circle', { cx: 20.4, cy: 17.6, r: 6.2, class: 'tree-canopy tree-canopy-dark' }));
    svg.appendChild(svgNode('circle', { cx: 16, cy: 13.8, r: 7.2, class: 'tree-canopy' }));
    svg.appendChild(svgNode('circle', { cx: 16, cy: 19.6, r: 5.8, class: 'tree-canopy' }));
    svg.appendChild(svgNode('circle', { cx: 12.1, cy: 12.6, r: 3.1, class: 'tree-canopy-light' }));
    svg.appendChild(svgNode('circle', { cx: 20.3, cy: 14.8, r: 2.6, class: 'tree-canopy-light' }));
    svg.appendChild(svgNode('circle', { cx: 15.4, cy: 20.8, r: 2.2, class: 'tree-canopy-light' }));
    if (kind === 'tree_apple' || kind === 'tree_pear') {
      if (ready) {
        if (kind === 'tree_apple') {
          plantFruit(svg, 11.2, 16.8, 2.2, false);
          plantFruit(svg, 20.6, 18, 2.2, false);
          plantFruit(svg, 15.4, 22.2, 2, false);
        } else {
          svg.appendChild(svgNode('ellipse', { cx: 11.2, cy: 17.4, rx: 1.9, ry: 2.5, class: 'plant-fruit' }));
          svg.appendChild(svgNode('ellipse', { cx: 20.4, cy: 18.6, rx: 1.9, ry: 2.5, class: 'plant-fruit' }));
          svg.appendChild(svgNode('ellipse', { cx: 15.6, cy: 22.2, rx: 1.8, ry: 2.3, class: 'plant-fruit' }));
        }
        plantGlint(svg);
      } else {
        svg.appendChild(svgNode('circle', { cx: 11.8, cy: 16.8, r: 1.5, class: 'tree-blossom' }));
        svg.appendChild(svgNode('circle', { cx: 20.2, cy: 18.2, r: 1.5, class: 'tree-blossom' }));
        svg.appendChild(svgNode('circle', { cx: 15.6, cy: 21.8, r: 1.4, class: 'tree-blossom' }));
        svg.appendChild(svgNode('circle', { cx: 16.2, cy: 11.8, r: 1.3, class: 'tree-blossom' }));
      }
    }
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
      btn.appendChild(el('span', 'cell-preview'));
      btn.lastChild.setAttribute('aria-hidden', 'true');
      btn.appendChild(el('span', 'cell-bee'));
      btn.lastChild.setAttribute('aria-hidden', 'true');
      btn.appendChild(el('span', 'cell-butterfly'));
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

  function refreshGameGrid(container, state, ui, profile) {
    var hour = state.clock ? state.clock.hour : undefined;
    var shade = Core.computeShade(state, hour);
    var lightProfile = profile || Core.fieldLight(state);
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
      var ready = cell.kind === 'bed' && Core.isHarvestable(state, idx);
      var treeReady = cell.kind === 'structure' && (cell.structure === 'tree_apple' || cell.structure === 'tree_pear') && Core.isHarvestable(state, idx);
      var status = cell.kind === 'bed' ? Core.plantStatus(state, idx, lightProfile) : null;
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
      if (cell.kind === 'path') {
        classes.push('cell-path', 'cell-path-' + cell.path);
      }
      if (cell.kind === 'irrigation') {
        classes.push('cell-irrigation', 'cell-' + cell.irrigation);
        classes.push(Core.irrigationConnected(state, idx) ? 'is-connected' : 'is-disconnected');
      }
      if (cell.kind === 'bed' && cell.raised) {
        classes.push('cell-raised');
      }
      if (cell.kind === 'bed' && cell.greenhouse) {
        classes.push('cell-greenhouse');
        classes.push(cell.structureAnchor === idx ? 'cell-greenhouse-anchor' : 'cell-greenhouse-part');
      }
      if (cell.kind === 'bed' && cell.bedCover) {
        classes.push('cell-bed-cover', 'cell-bed-cover-' + cell.bedCover);
      }
      if (cell.kind === 'structure' && cell.whitewashed && Core.STRUCTURES[cell.structure] && Core.STRUCTURES[cell.structure].tree) {
        classes.push('cell-whitewashed');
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
      if (cell.kind === 'bed' && status && (cell.crop === 'marigold' || cell.method === 'green_manure') && (status.stage === 'fruiting' || status.stage === 'filling' || status.stage === 'ripe')) {
        classes.push('is-blooming');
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
      btn.setAttribute('aria-label', describeField(state, idx, shade, lightProfile, status));
      btn.setAttribute('aria-pressed', selected === idx ? 'true' : 'false');
      setCellTab(btn, selected === idx || (selected === null && idx === 0));
      var icon = btn.querySelector('.cell-icon');
      var badge = btn.querySelector('.cell-badge');
      var plantEl = btn.querySelector('.cell-plant');
      var previewEl = btn.querySelector('.cell-preview');
      var waterEl = btn.querySelector('.cell-water');
      var alertEl = btn.querySelector('.cell-alert');
      clear(icon);
      if (cell.kind === 'grass' && cell.cover) {
        var bloomCover = (cell.cover === 'meadow' && cell.coverAge >= Core.MEADOW_BLOOM_WEEKS) || (cell.cover === 'lawn' && cell.coverAge >= Core.LAWN_FLOWER_WEEKS);
        icon.appendChild(coverArt(cell.cover, bloomCover));
      } else if (cell.kind === 'structure' && Core.STRUCTURES[cell.structure] && Core.STRUCTURES[cell.structure].tree && (cell.structureAnchor === null || cell.structureAnchor === undefined || cell.structureAnchor === idx)) {
        icon.appendChild(treeArt(cell.structure, treeReady));
      } else {
        icon.textContent = cellIcon(cell, idx, state);
      }
      if (previewEl) {
        previewEl.textContent = selected === idx ? '+' : '';
      }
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
    renderWorker(state, container);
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
      clear(btn.querySelector('.cell-icon'));
      btn.querySelector('.cell-badge').textContent = isAnchor && !preview.valid ? '!' : '';
      var setupPreview = btn.querySelector('.cell-preview');
      if (setupPreview) {
        setupPreview.textContent = isAnchor && preview.valid ? '+' : '';
      }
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
      if (Core.isHarvestable(state, i)) {
        ready += 1;
      }
    }
    return t('garden.summary', { beds: beds, planted: planted, trees: trees, shaded: shaded, ready: ready });
  }

  // Weekly light overview for the whole plot: sun hours from the weather and
  // the time-weighted shade share averaged over all garden fields.
  function gardenLightSummary(state, profile) {
    profile = profile || Core.fieldLight(state);
    var sum = 0;
    var count = 0;
    for (var i = 0; i < state.grid.length; i += 1) {
      if (state.grid[i].kind === 'lodge') {
        continue;
      }
      sum += profile.shadeRatio[i];
      count += 1;
    }
    var shadePercent = count > 0 ? Math.round(sum / count * 100) : 0;
    return t('garden.lightSummary', {
      sunHours: I18n.formatNumber(profile.sunHours),
      shadePercent: I18n.formatNumber(shadePercent)
    });
  }

  function budgetSummary(plan) {
    return t('budget.summary', {
      start: I18n.formatMoney(plan.start),
      monthly: I18n.formatMoney(plan.monthly),
      weeks: I18n.formatNumber(Core.BUDGET_PERIOD_WEEKS)
    });
  }

  function goalText(goal) {
    return t('campaign.goal.' + goal.key, { target: I18n.formatNumber(goal.target) });
  }

  function goalProgress(goal) {
    if (goal.atMost && goal.target === 0) {
      return I18n.formatNumber(goal.value);
    }
    return t('campaign.goalProgress', {
      value: I18n.formatNumber(goal.value),
      target: I18n.formatNumber(goal.target)
    });
  }

  function renderCampaignList(container, completed) {
    if (!container) {
      return;
    }
    clear(container);
    var doneMap = completed || {};
    var doneCount = 0;
    for (var c = 0; c < Core.CAMPAIGN_IDS.length; c += 1) {
      var id = Core.CAMPAIGN_IDS[c];
      var sc = Core.CAMPAIGNS[id];
      var done = Boolean(doneMap[id]);
      if (done) {
        doneCount += 1;
      }
      var unlocked = c === 0 || Boolean(doneMap[Core.CAMPAIGN_IDS[c - 1]]);
      var card = el('article', 'campaign-card' + (done ? ' is-done' : '') + (unlocked ? '' : ' is-locked'));
      card.dataset.scenario = id;
      var head = el('div', 'campaign-card-head');
      var num = el('span', 'campaign-number', String(sc.number));
      num.setAttribute('aria-hidden', 'true');
      head.appendChild(num);
      var headText = el('div', 'campaign-card-titles');
      headText.appendChild(el('p', 'campaign-difficulty difficulty-' + sc.difficulty, t('campaign.difficulty.' + sc.difficulty)));
      headText.appendChild(el('h2', null, t('campaign.scenario.' + id + '.title')));
      head.appendChild(headText);
      if (done) {
        head.appendChild(el('span', 'campaign-done-badge', t('campaign.completed')));
      }
      card.appendChild(head);
      card.appendChild(el('p', 'campaign-desc', t('campaign.scenario.' + id + '.desc')));
      card.appendChild(el('p', 'campaign-meta', t('campaign.meta', {
        start: I18n.formatMoney(sc.budget.start),
        monthly: I18n.formatMoney(sc.budget.monthly),
        from: I18n.formatNumber(sc.startWeek),
        to: I18n.formatNumber(sc.endWeek)
      })));
      var goalList = el('ul', 'campaign-card-goals');
      for (var g = 0; g < sc.goals.length; g += 1) {
        goalList.appendChild(el('li', null, goalText(sc.goals[g])));
      }
      card.appendChild(goalList);
      var btn = makeButton('campaign-start-' + id, null, unlocked ? t(done ? 'campaign.replay' : 'campaign.start') : t('campaign.locked'), unlocked ? 'btn-primary' : 'btn-quiet');
      if (unlocked) {
        btn.dataset.campaignStart = id;
      } else {
        btn.disabled = true;
      }
      card.appendChild(btn);
      container.appendChild(card);
    }
    setText('campaign-progress', t('campaign.progress', {
      done: I18n.formatNumber(doneCount),
      total: I18n.formatNumber(Core.CAMPAIGN_IDS.length)
    }));
  }

  function renderCampaignPanel(state) {
    var panel = document.getElementById('campaign-panel');
    if (!panel) {
      return;
    }
    var status = Core.campaignStatus(state);
    if (!status) {
      panel.hidden = true;
      return;
    }
    panel.hidden = false;
    setText('campaign-panel-title', t('campaign.panelTitle', {
      number: I18n.formatNumber(status.number),
      title: t('campaign.scenario.' + status.id + '.title')
    }));
    setText('campaign-panel-meta', t('campaign.panelMeta', {
      difficulty: t('campaign.difficulty.' + status.difficulty),
      week: I18n.formatNumber(status.endWeek)
    }));
    var list = document.getElementById('campaign-panel-goals');
    if (list) {
      clear(list);
      for (var i = 0; i < status.goals.length; i += 1) {
        var goal = status.goals[i];
        var item = el('li', 'campaign-goal ' + (goal.done ? 'goal-done' : 'goal-open'));
        var check = el('span', 'goal-check', goal.done ? '✓' : '○');
        check.setAttribute('aria-hidden', 'true');
        item.appendChild(check);
        item.appendChild(el('span', 'goal-text', goalText(goal) + ' – ' + goalProgress(goal)));
        list.appendChild(item);
      }
    }
    var tip = '';
    if (status.complete && status.earlyFinish) {
      tip = t('campaign.tip.finish');
    } else if (status.complete) {
      tip = t('campaign.tip.hold', { week: I18n.formatNumber(status.endWeek) });
    } else if (status.id === 'tutorial') {
      var beds = 0;
      var planted = 0;
      var ripe = false;
      for (var k = 0; k < state.grid.length; k += 1) {
        var cell = state.grid[k];
        if (cell.kind !== 'bed') {
          continue;
        }
        beds += 1;
        if (cell.crop || cell.method === 'green_manure') {
          planted += 1;
        }
        if (cell.crop && !cell.withered && Core.isHarvestable(state, k)) {
          ripe = true;
        }
      }
      if (beds === 0) {
        tip = t('campaign.tip.tutorial.build');
      } else if (planted === 0) {
        tip = t('campaign.tip.tutorial.plant');
      } else if (ripe) {
        tip = t('campaign.tip.tutorial.harvest');
      } else {
        tip = t('campaign.tip.tutorial.grow');
      }
    } else {
      tip = t('campaign.scenario.' + status.id + '.tip');
    }
    setText('campaign-panel-tip', tip);
  }

  function renderFirstWeekPanel(state) {
    var panel = document.getElementById('first-week-panel');
    if (!panel) {
      return;
    }
    var status = Core.firstWeekStatus(state);
    if (!status) {
      panel.hidden = true;
      return;
    }
    panel.hidden = false;
    setText('first-week-progress', t('firstWeek.progress', {
      done: I18n.formatNumber(status.doneCount),
      total: I18n.formatNumber(status.total)
    }));
    var list = document.getElementById('first-week-goals');
    var nextGoal = null;
    if (list) {
      clear(list);
      for (var i = 0; i < status.goals.length; i += 1) {
        var goal = status.goals[i];
        if (!goal.done && !nextGoal) {
          nextGoal = goal;
        }
        var item = el('li', 'campaign-goal first-week-goal ' + (goal.done ? 'goal-done' : 'goal-open'));
        var check = el('span', 'goal-check', goal.done ? '✓' : '○');
        check.setAttribute('aria-hidden', 'true');
        item.appendChild(check);
        item.appendChild(el('span', 'goal-text', t('firstWeek.goal.' + goal.key)));
        list.appendChild(item);
      }
    }
    setText('first-week-tip', nextGoal ? t('firstWeek.tip.' + nextGoal.key) : '');
  }

  function renderHud(state) {
    var score = Core.scoreState(state);
    var rules = score.rules;
    setText('hud-season', t('season.' + Core.seasonForWeek(state.week)));
    var maxWeek = Core.END_WEEK;
    if (state.mode === 'campaign' && state.campaign && Core.CAMPAIGNS[state.campaign.id]) {
      maxWeek = Core.CAMPAIGNS[state.campaign.id].endWeek;
    }
    setText('hud-week', t('hud.week', { week: state.week, max: maxWeek }));
    setText('hud-weather', t('weather.' + state.weather.type));
    setText('hud-weather-detail', t('hud.tempRain', {
      temp: I18n.formatNumber(state.weather.temp),
      rain: I18n.formatNumber(state.weather.rain),
      sunHours: I18n.formatNumber(state.weather.sunHours)
    }));
    setText('hud-budget', I18n.formatMoney(state.budget));
    setText('hud-budget-detail', budgetSummary(state.budgetPlan || Core.budgetPlanFor('hobby')));
    if (state.supply === 'tap') {
      setText('hud-water', t('setup.supplyTap'));
      if (state.water.capacity > 0) {
        setText('hud-water-detail', t('hud.tapDetailRain', { liters: I18n.formatNumber(state.water.used), stored: I18n.formatNumber(state.water.stored) }));
      } else {
        setText('hud-water-detail', t('hud.tapDetail', { liters: I18n.formatNumber(state.water.used) }));
      }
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
    var areas = rules.areas || Core.areaShares(state);
    setText('hud-rules-detail', t('rules.areaLine', {
      grow: I18n.formatNumber(areas.growingPercent),
      sealed: I18n.formatNumber(areas.sealedPercent),
      leisure: I18n.formatNumber(areas.leisurePercent)
    }));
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
        } else if (issue.code === 'sealed' || issue.code === 'leisure') {
          text = t('error.' + issue.code + 'Limit');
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

  function addPlantStatusLines(container, status) {
    if (!status) {
      return;
    }
    addInfoLine(container, t('plant.stage.' + status.stage));
    for (var i = 0; i < status.alerts.length; i += 1) {
      var alert = status.alerts[i];
      addInfoLine(container, '! ' + t('plant.alert.' + alert.code), alert.level === 'problem' ? 'info-problem' : 'info-warn');
    }
  }

  function renderInfo(state, idx, shade, profile, status) {
    var info = document.getElementById('cell-info');
    clear(info);
    if (idx === null) {
      info.appendChild(el('p', 'info-empty', t('info.empty')));
      return;
    }
    var cell = state.grid[idx];
    var lightProfile = profile || Core.fieldLight(state);
    var fieldLight = cell.kind !== 'lodge' ? Core.fieldLightAt(state, idx, lightProfile) : null;
    if (cell.kind === 'bed') {
      status = status || Core.plantStatus(state, idx, lightProfile);
    }
    var sun = sunLabelFor(state, shade[idx]);
    function addBedWaterInfo(cell) {
      var connected = Core.isIrrigated(state, idx);
      if (connected) {
        addInfoLine(info, t('info.irrigated'), 'info-ok');
      } else if (cell.manualWater === state.week) {
        addInfoLine(info, t('info.wateredNow'), 'info-ok');
      } else {
        addInfoLine(info, t('info.waterByHand'));
      }
    }
    info.appendChild(el('p', 'info-main', describeField(state, idx, shade, lightProfile, status)));
    if (cell.kind === 'bed' && cell.bedCover) {
      addInfoLine(info, t('info.cover.' + cell.bedCover), 'info-ok');
    }
    if (cell.kind === 'path') {
      addInfoLine(info, t(cell.path === 'gravel' ? 'path.desc.gravel' : 'path.desc.concrete'));
      return;
    }
    if (cell.kind === 'irrigation') {
      var irrOn = Core.irrigationConnected(state, idx);
      addInfoLine(info, t('irrigation.desc'));
      addInfoLine(info, t(irrOn ? 'info.irrigationConnected' : 'info.irrigationDisconnected'), irrOn ? 'info-ok' : 'info-warn');
      return;
    }
    if (fieldLight) {
      addInfoLine(info, t('info.fieldLight', {
        sunHours: I18n.formatNumber(fieldLight.sunHours),
        shadePercent: I18n.formatNumber(Math.round(fieldLight.shadeRatio * 100))
      }));
    }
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
      addInfoLine(info, t('info.lodge', { kind: t('info.lodgeKind.' + state.lodge.kind), area: I18n.formatNumber(state.lodge.area) }));
      if (state.supply === 'rain' || state.water.capacity > 0) {
        addInfoLine(info, t('info.waterStore', { stored: I18n.formatNumber(state.water.stored), capacity: I18n.formatNumber(state.water.capacity) }));
      }
      return;
    }
    if (cell.kind === 'bed') {
      if (cell.withered) {
        addInfoLine(info, t('plant.stage.withered'), 'info-problem');
        addInfoLine(info, '! ' + t('plant.alert.withered'), 'info-problem');
        if (cell.greenhouse) {
          addInfoLine(info, t('info.greenhouse') + ' · ' + Core.greenhouseSize(state) + '/' + Core.STRUCTURES.greenhouse.maxTiles + ' m²');
        }
        return;
      }
      if (!cell.crop && cell.method !== 'green_manure') {
        addInfoLine(info, t('info.fertility', { fertility: cell.fertility }));
        addInfoLine(info, t('info.sun', { sun: sun }));
        if (cell.greenhouse) {
          addInfoLine(info, t('info.greenhouse') + ' · ' + Core.greenhouseSize(state) + '/' + Core.STRUCTURES.greenhouse.maxTiles + ' m²');
        } else if (cell.raised) {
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
        addPlantStatusLines(info, status);
        addInfoLine(info, t('info.progress', { progress: Math.min(100, Math.round(cell.growth / 8 * 100)) }));
        if (cell.growth >= 8) {
          addInfoLine(info, t('info.ready'), 'info-ok');
        }
        addInfoLine(info, t('info.greenManure'));
        if (cell.greenhouse) {
          addInfoLine(info, t('info.greenhouse') + ' · ' + Core.greenhouseSize(state) + '/' + Core.STRUCTURES.greenhouse.maxTiles + ' m²');
        }
        addBedWaterInfo(cell);
        addInfoLine(info, t('info.waterNeed', { liters: I18n.formatNumber(status.waterNeed) }));
        return;
      }
      var crop = Core.CROPS[cell.crop];
      addPlantStatusLines(info, status);
      addInfoLine(info, t('info.lightPref.' + crop.light, {
        percent: I18n.formatNumber(Math.round(fieldLight.quality * 100))
      }), fieldLight.alert ? 'info-warn' : 'info-ok');
      addInfoLine(info, t('info.progress', { progress: Math.min(100, Math.round(cell.growth / crop.growWeeks * 100)) }));
      if (cell.growth >= crop.growWeeks) {
        addInfoLine(info, t('info.ready'), 'info-ok');
      }
      addInfoLine(info, t('info.health', { health: Math.round(cell.health) }));
      addInfoLine(info, t('info.method', { method: t('method.' + cell.method), description: t('method.desc.' + cell.method) }));
      if (cell.greenhouse) {
        addInfoLine(info, t('info.greenhouse'));
      } else if (cell.raised) {
        addInfoLine(info, t('info.raised'));
      }
      if (cell.bedMaterial) {
        addInfoLine(info, t('info.bedMaterial'));
      }
      if (cell.leafMulch) {
        addInfoLine(info, t('info.leafMulch'));
      }
      addBedWaterInfo(cell);
      addInfoLine(info, t('info.waterNeed', { liters: I18n.formatNumber(status.waterNeed) }));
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
          if (cell.frostLost) {
            addInfoLine(info, t('info.frostLost'), 'info-problem');
          } else {
            addInfoLine(info, cell.harvested ? t('info.treeHarvested') : t('info.treeHarvest', { from: sdef.harvest[0], to: sdef.harvest[1] }));
            addInfoLine(info, cell.whitewashed ? t('info.whitewashed') : t('info.notWhitewashed'), cell.whitewashed ? 'info-ok' : 'info-warn');
          }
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
      if (id === 'sprinkler') {
        var sprOn = Core.sprinklerConnected(state, idx);
        addInfoLine(info, t(sprOn ? 'info.irrigationConnected' : 'info.irrigationDisconnected'), sprOn ? 'info-ok' : 'info-warn');
      }
      if (sdef.capacity) {
        addInfoLine(info, t('info.structureRain', { capacity: I18n.formatNumber(sdef.capacity) }));
        if (state.supply === 'rain' || state.water.capacity > 0) {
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

  function stockShort(state, goodId) {
    return t('goods.stockShort', { count: I18n.formatNumber(Core.goodCount(state, goodId)) });
  }

  function toolHint(state, id) {
    var ts = state.tools && state.tools[id];
    if (ts && ts.owned && !ts.broken) {
      return '';
    }
    return t('hint.missingTool', { tool: t('tool.' + id) });
  }

  function goodHint(state, id, need) {
    var def = Core.GOODS[id];
    if (!def) {
      return '';
    }
    var want = need || 1;
    var have = Core.goodCount(state, id);
    if (have >= want) {
      return '';
    }
    return t('hint.missingGood', {
      item: t(def.nameKey),
      need: I18n.formatNumber(want),
      have: I18n.formatNumber(have),
      section: t('goods.cat.' + def.category)
    });
  }

  function seedHint(state, crop) {
    var def = Core.CROPS[crop];
    if (!def || Core.seedCount(state, crop) >= 1) {
      return '';
    }
    return t(def.special ? 'hint.missingSeedClassifieds' : 'hint.missingSeedMarket', { crop: t('crop.' + crop) });
  }

  // Why an action button is greyed out: the missing tool, good or seed with
  // the hint that says what is missing and where to get it.
  function optionHint(state, action, ds) {
    var d = ds || {};
    var mats = state.materials || { leaves: 0, wood: 0, chips: 0 };
    if (action === 'build-flat') {
      return toolHint(state, 'spade');
    }
    if (action === 'build-raised') {
      if (toolHint(state, 'spade')) {
        return toolHint(state, 'spade');
      }
      if (toolHint(state, 'wheelbarrow')) {
        return toolHint(state, 'wheelbarrow');
      }
      if (d.material === 'wood') {
        return mats.wood >= Core.WOOD_PER_BED ? '' : t('error.noWood');
      }
      if (d.material === 'chips') {
        return mats.chips >= Core.CHIPS_PER_RAISED_BED ? '' : t('error.noChips');
      }
      return goodHint(state, 'raised_bed');
    }
    if (action === 'build-structure') {
      if (d.structure === 'rain_barrel') {
        return isFiniteNumber(state.barrels) && state.barrels > 0 ? '' : t('error.noBarrel');
      }
      if (d.structure === 'greenhouse') {
        return goodHint(state, 'greenhouse_tile');
      }
      return goodHint(state, 'structure_' + d.structure);
    }
    if (action === 'extend-greenhouse') {
      return goodHint(state, 'greenhouse_tile');
    }
    if (action === 'lay-path') {
      return toolHint(state, 'spade') || goodHint(state, 'path_' + d.path);
    }
    if (action === 'lay-irrigation') {
      if (d.irrigation === 'pipe' && toolHint(state, 'spade')) {
        return toolHint(state, 'spade');
      }
      return goodHint(state, d.irrigation);
    }
    if (action === 'sow-meadow') {
      return toolHint(state, 'rake') || goodHint(state, 'meadow_seed');
    }
    if (action === 'sow-lawn') {
      return toolHint(state, 'rake') || goodHint(state, 'lawn_seed');
    }
    if (action === 'mow') {
      return toolHint(state, 'mower');
    }
    if (action === 'pick-crop') {
      return seedHint(state, d.crop);
    }
    if (action === 'plant') {
      return toolHint(state, 'rake') || seedHint(state, d.crop);
    }
    if (action === 'sow-green') {
      return toolHint(state, 'rake') || goodHint(state, 'green_manure_seed');
    }
    if (action === 'compost' || action === 'mulch') {
      return toolHint(state, 'wheelbarrow');
    }
    if (action === 'cover-net') {
      return goodHint(state, 'net');
    }
    if (action === 'cover-tarp') {
      return goodHint(state, 'tarp');
    }
    if (action === 'clear-cover') {
      return '';
    }
    if (action === 'remove') {
      return toolHint(state, 'spade');
    }
    if (action === 'trim') {
      return toolHint(state, 'shears');
    }
    if (action === 'whitewash') {
      return goodHint(state, 'lime');
    }
    if (action === 'prune') {
      return toolHint(state, 'saw');
    }
    return '';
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
    var ico = el('span', 'option-icon');
    ico.setAttribute('aria-hidden', 'true');
    if (icon && icon.nodeType === 1) {
      ico.appendChild(icon);
    } else {
      ico.textContent = icon || '';
    }
    btn.appendChild(ico);
    btn.appendChild(el('span', 'option-label', label));
    var orderMins = Core.orderMinutes(action);
    if (orderMins > 0) {
      var dur = el('span', 'option-duration', formatDuration(orderMins * 60));
      dur.setAttribute('aria-hidden', 'true');
      btn.appendChild(dur);
    }
    if (o.hint) {
      btn.classList.add('is-disabled');
      btn.setAttribute('aria-disabled', 'true');
      btn.dataset.hint = o.hint;
      btn.title = o.hint;
    }
    return btn;
  }

  // Bed covers offer the same choices on empty and planted beds.
  function pushBedCoverItems(list, cell, workOk, state) {
    if (!workOk || cell.greenhouse) {
      return;
    }
    if (cell.bedCover) {
      list.push({ icon: '🧹', label: t('action.removeCover'), action: 'remove-cover', quiet: true });
      return;
    }
    list.push({ icon: Core.BED_COVERS.net.icon, label: t('bedCover.net') + ' · ' + stockShort(state, 'net'), action: 'cover-net', quiet: true });
    list.push({ icon: Core.BED_COVERS.tarp.icon, label: t('bedCover.tarp') + ' · ' + stockShort(state, 'tarp'), action: 'cover-tarp', quiet: true });
  }

  // Renders every action that is possible on this field right now as a direct
  // button: filtered by season/week and by the permitted hours for noisy work.
  function renderFieldOptions(state, idx, ui, profile) {
    var lightProfile = profile || Core.fieldLight(state);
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
    if (!state.clock || !state.clock.running) {
      box.appendChild(el('p', 'hint opt-hint', t('error.roundClosed')));
      return;
    }
    var cell = state.grid[idx];
    if (cell.kind === 'lodge') {
      return;
    }
    var week = state.week;
    var workOk = Core.isWorkTime(state);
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
        it.hint = optionHint(state, it.action, it.dataset);
        list.appendChild(optionBtn(it.icon, it.label, it.action, it));
        added += 1;
      }
      group.appendChild(list);
      box.appendChild(group);
    }

    function hint(text) {
      box.appendChild(el('p', 'hint opt-hint', text));
    }

    if (!workOk) {
      hint(t('field.restNow'));
      return;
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
            lawnItems.push({ icon: '✂️', label: t('action.mow', { cost: t('common.free') }), action: 'mow', primary: true });
          }
        } else {
          hint(t('error.notGrown'));
        }
        lawnItems.push({ icon: '🧹', label: t('action.clearCover'), action: 'clear-cover', quiet: true });
        addGroup('group.care', lawnItems);
      } else {
        if (workOk) {
          var buildItems = [];
          var kit = Core.GOODS.raised_bed;
          buildItems.push({ icon: '🟫', label: t('action.buildFlat', { cost: t('common.free') }), action: 'build-flat' });
          if (mats.wood >= Core.WOOD_PER_BED) {
            buildItems.push({
              icon: '🪵',
              label: t('action.buildFlat', { cost: '1× ' + t('res.wood') }) + ' · ' + t('build.material.wood'),
              action: 'build-flat',
              dataset: { material: 'wood' }
            });
          }
          buildItems.push({ icon: '🪴', label: t('action.buildRaised', { cost: '1× ' + t(kit.nameKey) }) + ' · ' + stockShort(state, 'raised_bed'), action: 'build-raised' });
          if (mats.wood >= Core.WOOD_PER_BED) {
            buildItems.push({
              icon: '🪵',
              label: t('action.buildRaised', { cost: '1× ' + t('res.wood') }) + ' · ' + t('build.material.wood'),
              action: 'build-raised',
              dataset: { material: 'wood' }
            });
          }
          if (mats.chips >= Core.CHIPS_PER_RAISED_BED) {
            buildItems.push({
              icon: '🪓',
              label: t('action.buildRaised', { cost: '1× ' + t('res.chips') }) + ' · ' + t('build.material.chips'),
              action: 'build-raised',
              dataset: { material: 'chips' }
            });
          }
          if (Core.countStructures(state, 'greenhouse') === 0) {
            var gh = Core.STRUCTURES.greenhouse;
            buildItems.push({
              icon: gh.icon,
              label: t('structure.greenhouse') + ' · ' + stockShort(state, 'greenhouse_tile'),
              action: 'build-structure',
              dataset: { structure: 'greenhouse' }
            });
          }
          if (Core.canExtendGreenhouse(state, idx)) {
            var ghDef = Core.STRUCTURES.greenhouse;
            buildItems.push({
              icon: ghDef.icon,
              label: t('action.extendGreenhouse', { cost: '1× ' + t('good.greenhouse_tile') }) + ' · ' + Core.greenhouseSize(state) + '/' + ghDef.maxTiles + ' m² · ' + stockShort(state, 'greenhouse_tile'),
              action: 'extend-greenhouse'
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
            var structLabel = sid === 'rain_barrel'
              ? t('structure.' + sid) + ' · ' + t('barrel.stockShort', { count: I18n.formatNumber(isFiniteNumber(state.barrels) ? state.barrels : 0) })
              : t('structure.' + sid) + ' · ' + stockShort(state, 'structure_' + sid);
            structItems.push({
              icon: sdef.icon,
              label: structLabel,
              action: 'build-structure',
              dataset: { structure: sid }
            });
          }
          addGroup('group.structures', structItems);

          var pathItems = [];
          var pathIds = Object.keys(Core.PATH_MATERIALS);
          for (var pi = 0; pi < pathIds.length; pi += 1) {
            var pid = pathIds[pi];
            pathItems.push({
              icon: '🧱',
              label: t('path.' + pid) + ' · ' + stockShort(state, 'path_' + pid),
              action: 'lay-path',
              dataset: { path: pid }
            });
          }
          addGroup('group.paths', pathItems);

          var irrItems = [];
          var irrIds = Object.keys(Core.IRRIGATION_TYPES);
          for (var ii = 0; ii < irrIds.length; ii += 1) {
            var iid = irrIds[ii];
            irrItems.push({
              icon: iid === 'hose' ? '🪢' : '⚙️',
              label: t('irrigation.' + iid) + ' · ' + stockShort(state, iid),
              action: 'lay-irrigation',
              dataset: { irrigation: iid }
            });
          }
          addGroup('group.irrigation', irrItems);
        }
        var sowItems = [];
        if (week >= 10 && week <= 36) {
          sowItems.push({ icon: '🌼', label: t('action.sowMeadow', { cost: '1× ' + t('good.meadow_seed') }) + ' · ' + stockShort(state, 'meadow_seed'), action: 'sow-meadow' });
        }
        if (week >= 10 && week <= 40) {
          sowItems.push({ icon: '🌿', label: t('action.sowLawn', { cost: '1× ' + t('good.lawn_seed') }) + ' · ' + stockShort(state, 'lawn_seed'), action: 'sow-lawn' });
        }
        addGroup('group.sow', sowItems);
      }
    } else if (cell.kind === 'path' || cell.kind === 'irrigation') {
      var wayItems = [];
      if (workOk) {
        wayItems.push({ icon: '🧹', label: t('action.remove', { cost: t('common.free') }), action: 'remove', quiet: true });
      }
      addGroup('group.care', wayItems);
    } else if (cell.kind === 'bed') {
      if (cell.withered) {
        if (workOk) {
          addGroup('group.care', [{ icon: '🧹', label: t('action.remove', { cost: t('common.free') }), action: 'remove', quiet: true }]);
        } else {
          hint(t('field.restNow'));
        }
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
              icon: own ? '✨' : cropIconNode(chosen),
              label: t('method.' + mid) + ' · ' + t('goods.stockShort', { count: I18n.formatNumber(Core.seedCount(state, chosen)) }),
              action: 'plant',
              dataset: { crop: chosen, method: mid },
              hint: optionHint(state, 'plant', { crop: chosen, method: mid }),
              primary: m === 0
            });
          }
          var cropGroup = el('div', 'opt-group');
          cropGroup.appendChild(el('h3', 'opt-group-title', t('group.crops')));
          var currentCrop = el('p', 'opt-current');
          currentCrop.appendChild(cropIconNode(chosen));
          currentCrop.appendChild(el('span', null, ' ' + t('crop.' + chosen) + ' · ' + t('light.short.' + cropDef.light)));
          cropGroup.appendChild(currentCrop);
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
            cropItems.push({
              icon: cropIconNode(cid),
              label: t('crop.' + cid) + ' · ' + t('light.short.' + Core.CROPS[cid].light) + ' · ' + t('goods.stockShort', { count: I18n.formatNumber(Core.seedCount(state, cid)) }),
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
          soilItems.push({ icon: cropIconNode('green_manure'), label: t('action.sowGreen', { cost: '1× ' + t('good.green_manure_seed') }) + ' · ' + stockShort(state, 'green_manure_seed'), action: 'sow-green' });
        }
        if (state.compost > 0 && cell.fertility < 5) {
          soilItems.push({ icon: '♻️', label: t('action.compost'), action: 'compost' });
        }
        if (!cell.leafMulch && mats.leaves >= 1) {
          soilItems.push({ icon: '🍂', label: t('action.mulch'), action: 'mulch' });
        }
        pushBedCoverItems(soilItems, cell, workOk, state);
        if (workOk) {
          soilItems.push({ icon: '🧹', label: t('action.remove', { cost: t('common.free') }), action: 'remove', quiet: true });
        }
        addGroup('group.care', soilItems);
      } else {
        var careItems = [];
        if (!Core.isIrrigated(state, idx) && cell.manualWater !== state.week) {
          var handNeed = Core.waterNeedFor(state, idx, state.weather, lightProfile);
          if (handNeed > 0) {
            careItems.push({ icon: '💧', label: t('action.water', { liters: I18n.formatNumber(handNeed) }), action: 'water', primary: true });
          }
        }
        if (cell.method === 'green_manure') {
          if (cell.growth >= 8) {
            careItems.push({ icon: cropIconNode('green_manure'), label: t('action.digIn'), action: 'dig-in', primary: true });
          }
        } else if (cell.crop && Core.isHarvestable(state, idx)) {
          careItems.push({ icon: cropIconNode(cell.crop), label: t('action.harvest'), action: 'harvest', primary: true });
        }
        if (state.compost > 0 && cell.fertility < 5) {
          careItems.push({ icon: '♻️', label: t('action.compost'), action: 'compost' });
        }
        if (cell.method !== 'green_manure' && !cell.leafMulch && mats.leaves >= 1) {
          careItems.push({ icon: '🍂', label: t('action.mulch'), action: 'mulch' });
        }
        pushBedCoverItems(careItems, cell, workOk, state);
        if (workOk) {
          careItems.push({ icon: '🧹', label: t('action.remove', { cost: t('common.free') }), action: 'remove', quiet: true });
        }
        addGroup('group.care', careItems);
      }
    } else if (cell.kind === 'structure') {
      var sItems = [];
      if (cell.structure === 'hedge_tall' && noisyOk) {
        sItems.push({ icon: '✂️', label: t('action.trimHedge', { cost: t('common.free') }), action: 'trim', primary: true });
      }
      if ((cell.structure === 'tree_apple' || cell.structure === 'tree_pear') && Core.isHarvestable(state, idx)) {
        sItems.push({ icon: '🧺', label: t('action.harvestTree'), action: 'harvest-tree', primary: true });
      }
      var treeDef = Core.STRUCTURES[cell.structure];
      if (treeDef && treeDef.harvest && !cell.whitewashed && !cell.frostLost) {
        sItems.push({ icon: '🪣', label: t('action.whitewash', { cost: '1× ' + t('good.lime') }) + ' · ' + stockShort(state, 'lime'), action: 'whitewash' });
      }
      if (treeDef && treeDef.tree && Core.isPruneWindow(week) && !cell.pruned) {
        sItems.push({ icon: '🪚', label: t('action.prune'), action: 'prune' });
      }
      if (workOk) {
        sItems.push({ icon: '🧹', label: t('action.remove', { cost: t('common.free') }), action: 'remove', quiet: true });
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
    grid.appendChild(resCard('🐌', t('res.snails'), state.snails > 0 ? t('res.snailsActive') + ' (' + state.snails + ')' : t('res.snailsClear'), state.snails / Core.SNAIL_INVASION_WEEKS, 'snails'));
    info.appendChild(grid);
    if (seedItems.length > 0) {
      var seedChips = el('div', 'seed-chips');
      for (var si = 0; si < seedItems.length; si += 1) {
        var seedNow = Core.isInWindow(seedItems[si].id, state.week);
        var cropDef = Core.CROPS[seedItems[si].id];
        var chip = el('div', 'seed-chip' + (seedNow ? ' is-now' : ''));
        var chipIcon = el('span', 'seed-chip-icon');
        chipIcon.setAttribute('aria-hidden', 'true');
        chipIcon.appendChild(cropIconNode(seedItems[si].id));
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
    addInfoLine(helpBody, t('cycle.snailsHint'));
    help.appendChild(helpBody);
    info.appendChild(help);
    if (state.finished) {
      actions.appendChild(el('p', 'hint', t('error.finished')));
      return;
    }
    if (!state.clock || !state.clock.running) {
      actions.appendChild(el('p', 'hint', t('error.roundClosed')));
      return;
    }
    function markCycleDisabled(btn, hintText) {
      if (!hintText) {
        return btn;
      }
      btn.classList.add('is-disabled');
      btn.setAttribute('aria-disabled', 'true');
      btn.dataset.hint = hintText;
      btn.title = hintText;
      return btn;
    }
    var chipBtn = makeButton('btn-chip-wood', null, t('action.chipWood'));
    chipBtn.dataset.cycleAction = 'chip-wood';
    actions.appendChild(markCycleDisabled(chipBtn, mats.wood < 1 ? t('error.noWood') : ''));
    var leafHint = '';
    if (Core.countStructures(state, 'compost') < 1) {
      leafHint = t('error.noCompostPlace');
    } else if (mats.leaves < Core.LEAVES_PER_COMPOST) {
      leafHint = t('error.noLeaves');
    } else if (state.compost >= Core.MAX_COMPOST) {
      leafHint = t('error.compostFull');
    }
    var leafBtn = makeButton('btn-compost-leaves', null, t('action.compostLeaves'));
    leafBtn.dataset.cycleAction = 'compost-leaves';
    actions.appendChild(markCycleDisabled(leafBtn, leafHint));
    if (state.snails > 0) {
      var collectBtn = makeButton('btn-collect-snails', null, t('action.collectSnails'));
      collectBtn.dataset.cycleAction = 'collect-snails';
      actions.appendChild(collectBtn);
      var pelletBtn = makeButton('btn-slug-pellets', null, t('action.slugPellets', { cost: '1× ' + t('good.slug_pellets') }));
      pelletBtn.dataset.cycleAction = 'slug-pellets';
      actions.appendChild(markCycleDisabled(pelletBtn, goodHint(state, 'slug_pellets')));
    }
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

  // Simple line icons for the six tools, so the shop never depends on emoji
  // fonts that may show a different or missing glyph.
  var TOOL_ICON_PATHS = {
    spade: '<path d="M12 3v10M9.5 3h5M8 13h8l-1.2 4.5L12 21l-2.8-3.5z"/>',
    rake: '<path d="M12 3v8M6.5 11h11M8.5 11v4M12 11v4M15.5 11v4"/>',
    wheelbarrow: '<path d="M4 8h12l-2 6H7zM3 6l1 2M16 9l4-4M13 14l2 3"/><circle cx="9.5" cy="18" r="2"/>',
    shears: '<path d="M8.2 15.2L17 4M15.8 15.2L7 4"/><circle cx="6.5" cy="17" r="2.5"/><circle cx="17.5" cy="17" r="2.5"/>',
    saw: '<path d="M3 8h4v8H3zM7 10h11l3 2-3 2H7zM9 14l1.5 1.5M12 14l1.5 1.5M15 14l1.5 1.5"/>',
    mower: '<path d="M4 12h10v5H4zM14 12l4-7M2 12h2"/><circle cx="7" cy="19" r="2"/><circle cx="14" cy="19" r="2"/>'
  };

  function toolIconNode(id, extraClass) {
    var span = el('span', extraClass || 'tool-icon');
    span.setAttribute('aria-hidden', 'true');
    var paths = TOOL_ICON_PATHS[id] || '<circle cx="12" cy="12" r="8"/>';
    span.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false">' + paths + '</svg>';
    return span;
  }

  // Text for the market opening hours: open all day or the next opening.
  function shopHoursText(state) {
    if (!state || !state.clock) {
      return '';
    }
    if (Core.shopIsOpen(state)) {
      return t('shop.open');
    }
    var next = Core.shopNextOpen(state);
    return t('shop.closed', {
      weekday: t('date.weekday.' + next.weekday),
      time: next.hour + ':' + '00'
    });
  }

  function renderShopHours(state) {
    var box = document.getElementById('shop-hours');
    if (!box) {
      return;
    }
    box.textContent = shopHoursText(state);
    box.dataset.state = state && Core.shopIsOpen(state) ? 'open' : 'closed';
  }

  function renderTools(state) {
    var box = document.getElementById('tool-info');
    if (!box) {
      return;
    }
    clear(box);
    if (!state || !state.tools) {
      return;
    }
    var shopOpen = !state.finished && Core.shopIsOpen(state);
    var ids = Object.keys(Core.TOOLS);
    var allOwned = true;
    for (var i = 0; i < ids.length; i += 1) {
      var id = ids[i];
      var def = Core.TOOLS[id];
      var ts = state.tools[id] || { owned: false, condition: 0, quality: null, broken: false };
      if (!ts.owned) {
        allOwned = false;
      }
      var row = el('div', 'tool-row' + (ts.owned ? ' is-owned' : '') + (!ts.owned && ts.broken ? ' is-broken' : ''));
      var icon = toolIconNode(id);
      row.appendChild(icon);
      var body = el('div', 'tool-body');
      body.appendChild(el('strong', 'tool-name', t('tool.' + id)));
      var statusText;
      if (ts.owned) {
        var qualityText = ts.loanDays > 0
          ? t('tool.loaned', { days: I18n.formatNumber(ts.loanDays) })
          : t('tool.quality.' + (ts.quality === 'used' ? 'used' : 'new'));
        statusText = qualityText + ' · ' + t('tool.condition', { percent: Math.round(ts.condition) }) + ' · ' + t(Core.toolStorage(state, id) === 'rack' ? 'tool.onRack' : 'tool.onFloor');
      } else {
        statusText = ts.broken ? t('tool.broken') : t('tool.none');
      }
      body.appendChild(el('span', 'tool-status', statusText));
      if (ts.owned) {
        var bar = el('div', 'tool-bar');
        bar.setAttribute('aria-hidden', 'true');
        var fill = el('span', 'tool-bar-fill');
        fill.style.width = Math.max(0, Math.min(100, ts.condition)) + '%';
        bar.appendChild(fill);
        body.appendChild(bar);
      }
      row.appendChild(body);
      if (!ts.owned) {
        var buys = el('div', 'tool-buy');
        // Only new tools are for sale; used tools are lent for a limited time.
        var btn = el('button', 'btn btn-small tool-buy-btn', t('tool.new', { cost: money(def.newCost) }));
        btn.type = 'button';
        btn.dataset.toolBuy = id;
        btn.dataset.toolQuality = 'new';
        btn.disabled = !shopOpen;
        btn.setAttribute('aria-label', t('tool.' + id) + ' – ' + btn.textContent);
        buys.appendChild(btn);
        var loanBtn = el('button', 'btn btn-small btn-secondary tool-loan-btn', t('tool.loan', { cost: money(def.loanFee), days: I18n.formatNumber(Core.LOAN_DAYS) }));
        loanBtn.type = 'button';
        loanBtn.dataset.toolLoan = id;
        loanBtn.disabled = !shopOpen;
        loanBtn.setAttribute('aria-label', t('tool.' + id) + ' – ' + loanBtn.textContent);
        buys.appendChild(loanBtn);
        row.appendChild(buys);
      }
      box.appendChild(row);
    }
    if (allOwned) {
      box.appendChild(el('p', 'hint tool-all-owned', t('shop.allToolsOwned')));
    }
  }

  function renderBarrelShop(state) {
    var box = document.getElementById('barrel-shop');
    if (!box) {
      return;
    }
    clear(box);
    if (!state) {
      return;
    }
    var def = Core.STRUCTURES.rain_barrel;
    if (!def) {
      return;
    }
    var shopOpen = !state.finished && Core.shopIsOpen(state);
    var stock = isFiniteNumber(state.barrels) ? state.barrels : 0;
    var card = el('article', 'barrel-card');
    var head = el('div', 'barrel-head');
    head.appendChild(el('strong', 'barrel-name', t('structure.rain_barrel')));
    head.appendChild(el('span', 'barrel-stock', t('barrel.stock', { count: I18n.formatNumber(stock) })));
    card.appendChild(head);
    card.appendChild(el('p', 'hint barrel-desc', t('structure.desc.rain_barrel')));
    var foot = el('div', 'barrel-foot');
    foot.appendChild(el('span', 'barrel-price', money(def.cost)));
    var btn = el('button', 'btn btn-small barrel-buy-btn', t('barrel.buy', { cost: money(def.cost) }));
    btn.type = 'button';
    btn.dataset.barrelBuy = 'true';
    btn.disabled = !shopOpen;
    btn.setAttribute('aria-label', t('structure.rain_barrel') + ' – ' + btn.textContent);
    foot.appendChild(btn);
    card.appendChild(foot);
    box.appendChild(card);
  }

  function renderInsurance(state) {
    var box = document.getElementById('insurance-list');
    if (!box) {
      return;
    }
    clear(box);
    if (!state) {
      return;
    }
    var shopOpen = !state.finished && Core.shopIsOpen(state);
    var ids = Object.keys(Core.INSURANCE);
    for (var i = 0; i < ids.length; i += 1) {
      var id = ids[i];
      var def = Core.INSURANCE[id];
      var active = Core.insuranceActive(state, id);
      var name = t('insurance.' + id);
      var card = el('article', 'insurance-card' + (active ? ' is-active' : ''));
      var head = el('div', 'insurance-head');
      head.appendChild(el('h3', 'insurance-name', name));
      head.appendChild(el('span', 'insurance-tag' + (active ? ' is-active' : ''), t(active ? 'insurance.active' : 'insurance.inactive')));
      card.appendChild(head);
      card.appendChild(el('p', 'insurance-desc', t('insurance.desc.' + id)));
      var foot = el('div', 'insurance-foot');
      foot.appendChild(el('span', 'insurance-price', t('insurance.monthly', { cost: money(def.monthly) })));
      var btn;
      if (active) {
        btn = el('button', 'btn btn-secondary btn-small insurance-btn', t('insurance.cancel'));
        btn.dataset.insuranceCancel = id;
        btn.setAttribute('aria-label', t('insurance.cancelAria', { policy: name }));
      } else {
        btn = el('button', 'btn btn-primary btn-small insurance-btn', t('insurance.buy', { cost: money(def.monthly) }));
        btn.dataset.insuranceBuy = id;
        btn.setAttribute('aria-label', t('insurance.buyAria', { policy: name, cost: money(def.monthly) }));
      }
      btn.type = 'button';
      btn.disabled = !shopOpen;
      foot.appendChild(btn);
      card.appendChild(foot);
      box.appendChild(card);
    }
    var totalEl = document.getElementById('insurance-total');
    if (totalEl) {
      totalEl.textContent = t('insurance.total', { cost: money(Core.insuranceMonthly(state)) });
    }
  }

  function renderPlantShop(state) {
    var box = document.getElementById('plant-shop');
    if (!box) {
      return;
    }
    clear(box);
    if (!state) {
      return;
    }
    var shopOpen = !state.finished && Core.shopIsOpen(state);
    var cropIds = Object.keys(Core.CROPS);
    var capacity = Core.seedCapacity(state);
    for (var i = 0; i < cropIds.length; i += 1) {
      var cropId = cropIds[i];
      var cropDef = Core.CROPS[cropId];
      if (cropDef.special) {
        continue;
      }
      var stock = Core.seedCount(state, cropId);
      var price = Core.seedPrice(cropId);
      var inSeason = Core.isInWindow(cropId, state.week);
      var card = el('article', 'plant-shop-card');
      var head = el('div', 'plant-shop-head');
      var ico = el('span', 'plant-shop-icon', cropDef.icon);
      ico.setAttribute('aria-hidden', 'true');
      head.appendChild(ico);
      head.appendChild(el('h3', 'plant-shop-name', t('crop.' + cropId)));
      card.appendChild(head);
      var meta = el('div', 'plant-shop-meta');
      meta.appendChild(el('span', 'plant-shop-tag' + (inSeason ? ' is-now' : ''), t(inSeason ? 'cycle.seedNow' : 'cycle.seedLater')));
      meta.appendChild(el('span', 'plant-shop-stock', t('plantShop.stock', { count: I18n.formatNumber(stock), max: I18n.formatNumber(capacity) })));
      card.appendChild(meta);
      var btn = el('button', 'btn btn-primary btn-small plant-shop-buy', stock >= capacity ? t('plantShop.full') : t('plantShop.buy', { cost: money(price) }));
      btn.type = 'button';
      btn.dataset.seedBuy = cropId;
      btn.disabled = !shopOpen || stock >= capacity;
      btn.setAttribute('aria-label', stock >= capacity
        ? t('crop.' + cropId) + ' – ' + t('plantShop.full')
        : t('plantShop.buyAria', { crop: t('crop.' + cropId), cost: money(price) }));
      card.appendChild(btn);
      box.appendChild(card);
    }
  }

  // Hardware store section "Stock goods": everything garden and lodge actions use.
  function renderGoodsShop(state) {
    var box = document.getElementById('good-shop');
    if (!box) {
      return;
    }
    clear(box);
    if (!state) {
      return;
    }
    var shopOpen = !state.finished && Core.shopIsOpen(state);
    for (var c = 0; c < Core.GOOD_CATEGORIES.length; c += 1) {
      var cat = Core.GOOD_CATEGORIES[c];
      var ids = Object.keys(Core.GOODS).filter(function (id) {
        return Core.GOODS[id].category === cat;
      });
      if (ids.length === 0) {
        continue;
      }
      var group = el('div', 'good-cat');
      group.appendChild(el('h4', 'good-cat-title', t('goods.cat.' + cat)));
      var grid = el('div', 'good-grid');
      for (var i = 0; i < ids.length; i += 1) {
        var gid = ids[i];
        var def = Core.GOODS[gid];
        var stock = Core.goodCount(state, gid);
        var card = el('article', 'good-card');
        var head = el('div', 'good-head');
        var ico = el('span', 'good-icon', def.icon);
        ico.setAttribute('aria-hidden', 'true');
        head.appendChild(ico);
        head.appendChild(el('h3', 'good-name', t(def.nameKey)));
        card.appendChild(head);
        card.appendChild(el('span', 'good-stock', t('goods.stock', { count: I18n.formatNumber(stock) })));
        var foot = el('div', 'good-foot');
        foot.appendChild(el('span', 'good-price', money(def.cost)));
        var btn = el('button', 'btn btn-small good-buy-btn', t('goods.buy', { cost: money(def.cost) }));
        btn.type = 'button';
        btn.dataset.goodBuy = gid;
        btn.disabled = !shopOpen;
        btn.setAttribute('aria-label', t('goods.buyAria', { item: t(def.nameKey), cost: money(def.cost) }));
        foot.appendChild(btn);
        card.appendChild(foot);
        grid.appendChild(card);
      }
      group.appendChild(grid);
      box.appendChild(group);
    }
  }

  function classifiedProduceName(itemId) {
    if (itemId === 'tree_apple' || itemId === 'tree_pear') {
      return t('structure.' + itemId);
    }
    return t('crop.' + itemId);
  }

  function renderClassifieds(state) {
    var listBox = document.getElementById('classified-list');
    var requestsBox = document.getElementById('classified-requests');
    var sellBox = document.getElementById('classified-sell');
    if (!listBox || !sellBox || !state) {
      return;
    }
    clear(listBox);
    clear(sellBox);
    if (requestsBox) {
      clear(requestsBox);
    }
    var running = state.clock && state.clock.running && !state.finished;
    var data = Core.ensureClassifieds(state);
    var active = [];
    for (var i = 0; i < data.listings.length; i += 1) {
      if (!data.listings[i].sold) {
        active.push(data.listings[i]);
      }
    }
    if (!active.length) {
      listBox.appendChild(el('p', 'hint classified-empty', t('classifieds.emptyOffers')));
    }
    for (var a = 0; a < active.length; a += 1) {
      var listing = active[a];
      var isTool = listing.type === 'tool';
      var def = isTool ? Core.TOOLS[listing.tool] : null;
      var cropDef = isTool ? null : Core.CROPS[listing.crop];
      if ((isTool && !def) || (!isTool && !cropDef)) {
        continue;
      }
      var itemName = isTool ? t('tool.' + listing.tool) : t('crop.' + listing.crop);
      var card = el('article', 'classified-card' + (isTool ? ' classified-card-tool' : ' classified-card-plant'));
      var head = el('div', 'classified-head');
      var ico = isTool ? toolIconNode(listing.tool, 'classified-icon') : el('span', 'classified-icon', cropDef.icon);
      if (!isTool) {
        ico.setAttribute('aria-hidden', 'true');
      }
      head.appendChild(ico);
      head.appendChild(el('h3', 'classified-name', itemName));
      card.appendChild(head);
      var meta = el('div', 'classified-meta');
      if (isTool) {
        var worn = listing.condition < 30;
        meta.appendChild(el('span', 'classified-tag' + (worn ? ' is-worn' : ''), worn ? t('classifieds.worn') : t('tool.quality.used')));
        meta.appendChild(el('span', 'classified-sub', t('tool.condition', { percent: I18n.formatNumber(listing.condition) })));
      } else {
        meta.appendChild(el('span', 'classified-tag is-special', t('classifieds.plantTag')));
        meta.appendChild(el('span', 'classified-sub', t('classifieds.seedCount', { count: I18n.formatNumber(listing.quantity || 1) })));
      }
      card.appendChild(meta);
      if (isTool) {
        var saving = Math.max(0, Math.round((def.newCost - listing.price) * 100) / 100);
        var usesLeft = Core.toolRemainingUses(listing.tool, listing.condition);
        var details = el('div', 'classified-details');
        details.appendChild(el('span', 'classified-detail', t('classifieds.newPrice', { cost: money(def.newCost) })));
        details.appendChild(el('span', 'classified-detail is-saving', t('classifieds.saving', { amount: money(saving) })));
        details.appendChild(el('span', 'classified-detail', t('classifieds.usesLeft', { count: I18n.formatNumber(usesLeft) })));
        card.appendChild(details);
      }
      var buy = el('button', 'btn btn-primary btn-small classified-buy', t('plantShop.buy', { cost: money(listing.price) }));
      buy.type = 'button';
      buy.dataset.classifiedBuy = listing.id;
      buy.disabled = !running;
      buy.setAttribute('aria-label', t('classifieds.buyAria', { item: itemName, cost: money(listing.price) }));
      card.appendChild(buy);
      listBox.appendChild(card);
    }

    if (requestsBox) {
      var requests = data.requests || [];
      var activeRequests = 0;
      for (var ri = 0; ri < requests.length; ri += 1) {
        var request = requests[ri];
        if (request.done) {
          continue;
        }
        var isProduceReq = request.type === 'produce' && (Core.CROPS[request.target] || request.target === 'tree_apple' || request.target === 'tree_pear');
        var isSeedReq = request.type === 'seed' && Core.CROPS[request.target];
        var isToolReq = request.type === 'tool' && Core.TOOLS[request.tool];
        if (!isProduceReq && !isSeedReq && !isToolReq) {
          continue;
        }
        var reqName = '';
        var reqTitle = '';
        var reqIcon = '';
        if (isProduceReq) {
          reqName = classifiedProduceName(request.target);
          reqTitle = t('classifieds.requestProduce', { units: I18n.formatNumber(request.quantity), crop: reqName });
          reqIcon = Core.CROPS[request.target] ? Core.CROPS[request.target].icon : (request.target === 'tree_apple' ? '🍎' : '🍐');
        } else if (isSeedReq) {
          reqName = t('crop.' + request.target);
          reqTitle = t('classifieds.requestSeed', { count: I18n.formatNumber(request.quantity), crop: reqName });
          reqIcon = Core.CROPS[request.target].icon;
        } else {
          reqName = t('tool.' + request.tool);
          reqTitle = t('classifieds.requestTool', { tool: reqName });
          reqIcon = Core.TOOLS[request.tool].icon;
        }
        activeRequests += 1;
        var reqCard = el('article', 'classified-card classified-card-request');
        var reqHead = el('div', 'classified-head');
        var reqIco = isToolReq ? toolIconNode(request.tool, 'classified-icon') : el('span', 'classified-icon', reqIcon);
        if (!isToolReq) {
          reqIco.setAttribute('aria-hidden', 'true');
        }
        reqHead.appendChild(reqIco);
        reqHead.appendChild(el('h3', 'classified-name', reqTitle));
        reqCard.appendChild(reqHead);
        var reqMeta = el('div', 'classified-meta');
        reqMeta.appendChild(el('span', 'classified-tag is-bonus', t('classifieds.requestBonus', { percent: I18n.formatNumber(Math.round(Core.REQUEST_BONUS * 100)) })));
        reqMeta.appendChild(el('span', 'classified-sub', t('classifieds.requestExpires')));
        reqCard.appendChild(reqMeta);
        if (isToolReq) {
          var ownedTool = state.tools && state.tools[request.tool] && state.tools[request.tool].owned;
          if (ownedTool) {
            var toolTs = state.tools[request.tool];
            var toolReward = Core.requestReward(request, toolTs.condition, toolTs.quality);
            var toolFulfillBtn = el('button', 'btn btn-primary btn-small classified-fulfill', t('classifieds.fulfill', { cost: money(toolReward) }));
            toolFulfillBtn.type = 'button';
            toolFulfillBtn.dataset.fulfillRequest = request.id;
            toolFulfillBtn.disabled = !running;
            toolFulfillBtn.setAttribute('aria-label', t('classifieds.fulfillAria', { item: reqName, cost: money(toolReward) }));
            reqCard.appendChild(toolFulfillBtn);
          } else {
            reqCard.appendChild(el('p', 'hint classified-need', t('classifieds.requestToolNeeded')));
          }
        } else {
          var reqReward = Core.requestReward(request);
          var fulfillBtn = el('button', 'btn btn-primary btn-small classified-fulfill', t('classifieds.fulfill', { cost: money(reqReward) }));
          fulfillBtn.type = 'button';
          fulfillBtn.dataset.fulfillRequest = request.id;
          fulfillBtn.disabled = !running;
          fulfillBtn.setAttribute('aria-label', t('classifieds.fulfillAria', { item: reqName, cost: money(reqReward) }));
          reqCard.appendChild(fulfillBtn);
        }
        requestsBox.appendChild(reqCard);
      }
      if (!activeRequests) {
        requestsBox.appendChild(el('p', 'hint classified-empty', t('classifieds.requestsEmpty')));
      }
    }

    var sellCount = 0;
    var toolGroup = el('div', 'classified-sell-group');
    toolGroup.appendChild(el('h4', 'classified-sell-title', t('tools.title')));
    var toolRows = 0;
    if (state.tools) {
      var toolIds = Object.keys(state.tools);
      for (var ti = 0; ti < toolIds.length; ti += 1) {
        var tid = toolIds[ti];
        var ts = state.tools[tid];
        if (!ts || !ts.owned || !Core.TOOLS[tid] || ts.loanDays > 0) {
          continue;
        }
        var tPrice = Core.toolSalePrice(tid, ts.condition, ts.quality);
        var tName = t('tool.' + tid);
        var tRow = el('div', 'sell-row');
        var tMain = el('div', 'sell-row-main');
        tMain.appendChild(el('span', 'sell-row-name', tName));
        tMain.appendChild(el('span', 'sell-row-sub', t('tool.condition', { percent: I18n.formatNumber(ts.condition) })));
        tRow.appendChild(tMain);
        var tAct = el('div', 'sell-row-actions');
        var tBtn = el('button', 'btn btn-chip btn-small', t('classifieds.sellTool', { tool: tName, cost: money(tPrice) }));
        tBtn.type = 'button';
        tBtn.dataset.sellTool = tid;
        tBtn.disabled = !running;
        tAct.appendChild(tBtn);
        tRow.appendChild(tAct);
        toolGroup.appendChild(tRow);
        toolRows += 1;
      }
    }
    var spares = Core.sparesOf(state);
    for (var si = 0; si < spares.length; si += 1) {
      var spare = spares[si];
      if (!Core.TOOLS[spare.id]) {
        continue;
      }
      var sName = t('tool.' + spare.id);
      var sPrice = Core.toolSalePrice(spare.id, spare.condition, 'used');
      var sRow = el('div', 'sell-row');
      var sMain = el('div', 'sell-row-main');
      sMain.appendChild(el('span', 'sell-row-name', t('classifieds.spareName', { tool: sName })));
      sMain.appendChild(el('span', 'sell-row-sub', t('tool.condition', { percent: I18n.formatNumber(spare.condition) })));
      sRow.appendChild(sMain);
      var sAct = el('div', 'sell-row-actions');
      var sBtn = el('button', 'btn btn-chip btn-small', t('classifieds.sellSpare', { tool: sName, cost: money(sPrice) }));
      sBtn.type = 'button';
      sBtn.dataset.sellSpare = String(si);
      sBtn.disabled = !running;
      sAct.appendChild(sBtn);
      sRow.appendChild(sAct);
      toolGroup.appendChild(sRow);
      toolRows += 1;
    }
    if (toolRows > 0) {
      sellBox.appendChild(toolGroup);
      sellCount += toolRows;
    }

    var seedGroup = el('div', 'classified-sell-group');
    seedGroup.appendChild(el('h4', 'classified-sell-title', t('classifieds.sellSeeds')));
    var seedRows = 0;
    var seedIds = Object.keys(state.seeds || {});
    for (var sdi = 0; sdi < seedIds.length; sdi += 1) {
      var cid = seedIds[sdi];
      var count = Core.seedCount(state, cid);
      if (count < 1 || !Core.CROPS[cid]) {
        continue;
      }
      var seedName = t('crop.' + cid);
      var seedUnitPrice = Core.seedSellPrice(cid);
      var seedRow = el('div', 'sell-row');
      var seedMain = el('div', 'sell-row-main');
      seedMain.appendChild(el('span', 'sell-row-name', seedName));
      seedMain.appendChild(el('span', 'sell-row-sub', t('classifieds.seedStock', { count: I18n.formatNumber(count) }) + ' · ' + t('classifieds.seedPriceEach', { price: money(seedUnitPrice) })));
      seedRow.appendChild(seedMain);
      var seedAct = el('div', 'sell-row-actions');
      var seedInput = el('input', 'sell-amount-input');
      seedInput.type = 'number';
      seedInput.min = '1';
      seedInput.max = String(count);
      seedInput.step = '1';
      seedInput.value = '1';
      seedInput.inputMode = 'numeric';
      seedInput.disabled = !running;
      seedInput.dataset.seedAmount = cid;
      seedInput.setAttribute('aria-label', t('classifieds.amountAria', { item: seedName }));
      seedAct.appendChild(seedInput);
      var seedBtn = el('button', 'btn btn-chip btn-small', t('classifieds.sellAmount'));
      seedBtn.type = 'button';
      seedBtn.dataset.sellSeed = cid;
      seedBtn.disabled = !running;
      seedAct.appendChild(seedBtn);
      var seedAllBtn = el('button', 'btn btn-chip btn-small', t('classifieds.sellProduceAll', { cost: money(Math.round(seedUnitPrice * count * 100) / 100) }));
      seedAllBtn.type = 'button';
      seedAllBtn.dataset.sellSeedAll = cid;
      seedAllBtn.disabled = !running;
      seedAct.appendChild(seedAllBtn);
      seedRow.appendChild(seedAct);
      seedGroup.appendChild(seedRow);
      seedRows += 1;
    }
    if (seedRows > 0) {
      sellBox.appendChild(seedGroup);
      sellCount += seedRows;
    }

    var produce = Core.produceOf(state);
    var produceIds = Object.keys(produce);
    var produceGroup = el('div', 'classified-sell-group');
    produceGroup.appendChild(el('h4', 'classified-sell-title', t('classifieds.sellProduce')));
    var produceRows = 0;
    for (var pi = 0; pi < produceIds.length; pi += 1) {
      var pid = produceIds[pi];
      var units = produce[pid];
      var unitPrice = Core.producePrice(pid);
      if (typeof units !== 'number' || !isFinite(units) || units <= 0 || unitPrice <= 0) {
        continue;
      }
      var total = Math.round(unitPrice * units * 100) / 100;
      var pName = classifiedProduceName(pid);
      var pRow = el('div', 'sell-row');
      var pMain = el('div', 'sell-row-main');
      pMain.appendChild(el('span', 'sell-row-name', pName));
      pMain.appendChild(el('span', 'sell-row-sub', t('classifieds.produceStock', { units: I18n.formatNumber(units) }) + ' · ' + t('classifieds.producePriceEach', { price: money(unitPrice) })));
      pRow.appendChild(pMain);
      var pAct = el('div', 'sell-row-actions');
      var pInput = el('input', 'sell-amount-input');
      pInput.type = 'number';
      pInput.min = '0.01';
      pInput.max = String(units);
      pInput.step = 'any';
      pInput.value = String(units >= 1 ? 1 : units);
      pInput.inputMode = 'decimal';
      pInput.disabled = !running;
      pInput.dataset.produceAmount = pid;
      pInput.setAttribute('aria-label', t('classifieds.amountAria', { item: pName }));
      pAct.appendChild(pInput);
      var pBtn = el('button', 'btn btn-chip btn-small', t('classifieds.sellAmount'));
      pBtn.type = 'button';
      pBtn.dataset.sellProduce = pid;
      pBtn.disabled = !running;
      pAct.appendChild(pBtn);
      var pAllBtn = el('button', 'btn btn-chip btn-small', t('classifieds.sellProduceAll', { cost: money(total) }));
      pAllBtn.type = 'button';
      pAllBtn.dataset.sellProduceAll = pid;
      pAllBtn.disabled = !running;
      pAct.appendChild(pAllBtn);
      pRow.appendChild(pAct);
      produceGroup.appendChild(pRow);
      produceRows += 1;
    }
    if (produceRows > 0) {
      sellBox.appendChild(produceGroup);
      sellCount += produceRows;
    }
    if (sellCount === 0) {
      sellBox.appendChild(el('p', 'hint classified-empty', t('classifieds.emptySell')));
    }
  }

  function lodgeButton(id, label, action, disabled, hint) {
    var btn = el('button', 'btn btn-secondary', label);
    btn.type = 'button';
    btn.id = id;
    btn.dataset.lodgeAction = action;
    btn.disabled = Boolean(disabled);
    if (hint && !disabled) {
      btn.classList.add('is-disabled');
      btn.setAttribute('aria-disabled', 'true');
      btn.dataset.hint = hint;
      btn.title = hint;
    }
    return btn;
  }

  function renderLodge(state) {
    var info = document.getElementById('lodge-info');
    var actions = document.getElementById('lodge-actions');
    if (!info || !actions) {
      return;
    }
    clear(info);
    clear(actions);
    if (!state || !state.lodge) {
      return;
    }
    var lodge = state.lodge;
    var running = state.clock && state.clock.running && !state.finished;
    var interior = Core.lodgeInterior(state);
    addInfoLine(info, t('lodge.areaNow', { area: I18n.formatNumber(lodge.area), max: I18n.formatNumber(Core.MAX_LODGE_AREA) }));
    addInfoLine(info, t('lodge.space', { used: I18n.formatNumber(Core.lodgeUsedSlots(state)), slots: I18n.formatNumber(Core.lodgeFloorSlots(state)) }));
    if (lodge.resting) {
      addInfoLine(info, t('lodge.resting'), 'info-ok');
    }
    addInfoLine(info, t('lodge.hint'));
    for (var i = 0; i < Core.LODGE_ITEM_IDS.length; i += 1) {
      var item = Core.LODGE_ITEM_IDS[i];
      var itemDef = Core.LODGE_ITEMS[item];
      if (interior[item]) {
        addInfoLine(info, t('lodge.itemOwned', { item: t('lodge.item.' + item), desc: t('lodge.itemDesc.' + item) }));
      } else {
        actions.appendChild(lodgeButton('btn-lodge-' + item, t('action.buyLodgeItem', { item: t('lodge.item.' + item), cost: t('common.free') }), 'buy-' + item, !running, goodHint(state, 'lodge_' + item)));
      }
    }
    var nextKind = Core.nextLodgeKind(lodge.kind);
    if (nextKind) {
      actions.appendChild(lodgeButton('btn-expand-lodge', t('action.expandLodge', { cost: '1× ' + t('good.lodge_expand'), area: I18n.formatNumber(Core.LODGES[nextKind].area) }), 'expand', !running, goodHint(state, 'lodge_expand')));
    }
    if (interior.sofa) {
      actions.appendChild(lodgeButton('btn-rest-sofa', t(lodge.resting ? 'action.endRest' : 'action.startRest'), 'rest', Boolean(state.finished)));
    }
    var benchPanel = document.getElementById('workbench-panel');
    var benchTools = document.getElementById('workbench-tools');
    if (benchPanel && benchTools) {
      clear(benchTools);
      var hasBench = Boolean(interior.workbench);
      benchPanel.hidden = !hasBench;
      if (hasBench) {
        var repairRows = 0;
        var repairIds = Object.keys(Core.TOOLS);
        for (var ri = 0; ri < repairIds.length; ri += 1) {
          var rid = repairIds[ri];
          var rts = state.tools ? state.tools[rid] : null;
          if (!rts || (!rts.owned && !rts.broken)) {
            continue;
          }
          if (rts.owned && rts.condition >= 100) {
            continue;
          }
          var rName = t('tool.' + rid);
          var rRow = el('div', 'sell-row');
          var rMain = el('div', 'sell-row-main');
          rMain.appendChild(el('span', 'sell-row-name', rName));
          rMain.appendChild(el('span', 'sell-row-sub', rts.owned ? t('tool.condition', { percent: I18n.formatNumber(Math.round(rts.condition)) }) : t('tool.broken')));
          rRow.appendChild(rMain);
          var rAct = el('div', 'sell-row-actions');
          var rBtn = el('button', 'btn btn-chip btn-small', t('workbench.repair', { tool: rName, cost: t('common.free') }));
          rBtn.type = 'button';
          rBtn.dataset.toolRepair = rid;
          rBtn.disabled = !running;
          rAct.appendChild(rBtn);
          rRow.appendChild(rAct);
          benchTools.appendChild(rRow);
          repairRows += 1;
        }
        if (repairRows === 0) {
          benchTools.appendChild(el('p', 'hint', t('workbench.none')));
        }
      }
    }
  }

  function plantingItem(item) {
    var li = el('li', 'planting-item planting-item-' + item.kind);
    var icon = el('span', 'planting-icon', item.icon);
    icon.setAttribute('aria-hidden', 'true');
    li.appendChild(icon);
    var main = el('div', 'planting-main');
    main.appendChild(el('span', 'planting-name', item.kind === 'tree' ? t('structure.' + item.id) : t('crop.' + item.id)));
    var badges = el('span', 'planting-badges');
    for (var i = 0; i < item.actions.length; i += 1) {
      var action = item.actions[i];
      badges.appendChild(el('span', 'planting-badge planting-badge-' + action, t('calendar.' + action)));
    }
    main.appendChild(badges);
    li.appendChild(main);
    var times = el('div', 'planting-times');
    if (item.kind === 'tree' && item.harvestFrom) {
      times.appendChild(el('span', 'planting-when planting-when-tree', t('calendar.harvestFrom', { week: item.harvestFrom })));
    } else if (item.startWeek) {
      times.appendChild(el('span', 'planting-when planting-when-soon', t('calendar.fromWeek', { week: item.startWeek })));
    }
    var harvestText;
    if (item.harvestIn === 0) {
      harvestText = t('calendar.harvestNow');
    } else if (item.harvestIn === 1) {
      harvestText = t('calendar.harvestInOne', { weeks: 1 });
    } else {
      harvestText = t('calendar.harvestIn', { weeks: item.harvestIn });
    }
    times.appendChild(el('span', 'planting-when planting-when-harvest', harvestText));
    li.appendChild(times);
    return li;
  }

  function plantingGroup(titleKey, hintKey, items, emptyKey, emptyParams) {
    var group = el('section', 'planting-group');
    var title = el('h3', 'planting-group-title');
    title.appendChild(el('span', null, t(titleKey)));
    title.appendChild(el('span', 'planting-count', String(items.length)));
    group.appendChild(title);
    if (hintKey) {
      group.appendChild(el('p', 'planting-group-hint', t(hintKey)));
    }
    if (items.length === 0) {
      group.appendChild(el('p', 'planting-empty hint', t(emptyKey, emptyParams)));
      return group;
    }
    var list = el('ul', 'planting-items');
    for (var i = 0; i < items.length; i += 1) {
      list.appendChild(plantingItem(items[i]));
    }
    group.appendChild(list);
    return group;
  }

  function renderPlantingCalendar(container, state) {
    if (!container) {
      return;
    }
    clear(container);
    var calendar = Core.plantingCalendar(state);
    setText('planting-week', t('calendar.week', { week: calendar.week }));
    container.appendChild(plantingGroup('calendar.now', null, calendar.now, 'calendar.nowEmpty'));
    container.appendChild(plantingGroup('calendar.soon', 'calendar.soonHint', calendar.soon, 'calendar.soonEmpty', { weeks: calendar.horizon }));
  }

  function renderSidePanel(state, ui, profile) {
    var shade = Core.computeShade(state, state.clock ? state.clock.hour : undefined);
    var lightProfile = profile || Core.fieldLight(state);
    var status = ui.selected !== null ? Core.plantStatus(state, ui.selected, lightProfile) : null;
    renderInfo(state, ui.selected, shade, lightProfile, status);
    renderFieldOptions(state, ui.selected, ui, lightProfile);
    renderCycle(state);
    renderLodge(state);
    renderShopHours(state);
    renderTools(state);
    renderBarrelShop(state);
    renderGoodsShop(state);
    renderInsurance(state);
    renderPlantShop(state);
    renderClassifieds(state);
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
      case 'pest_cabbage':
      case 'pest_net':
        return t('event.' + ev.code, { crop: t('crop.' + ev.crop), cell: ev.cell, amount: I18n.formatNumber(ev.amount) });
      case 'snail_invasion':
        return t('event.snail_invasion');
      case 'ladybugs':
      case 'mild_rain':
        return t('event.' + ev.code, { amount: I18n.formatNumber(ev.amount) });
      case 'snails_damage':
      case 'snails_contained':
        return t('event.' + ev.code, { count: ev.count, cells: ev.cells || '', amount: I18n.formatNumber(ev.amount || 0) });
      case 'late_frost':
      case 'frost_protected':
        return t('event.' + ev.code, { structure: t('structure.' + ev.structure), cell: ev.cell });
      case 'crop_died':
        return t('event.crop_died', { crop: t('crop.' + ev.crop), cell: ev.cell });
      case 'light_low':
      case 'light_high':
      case 'heat_stress':
      case 'cold_stress':
        return t('event.' + ev.code, { count: ev.count, cells: ev.cells, amount: I18n.formatNumber(ev.amount || 0) });
      case 'storm_lodge':
        return t('event.storm_lodge', { cost: I18n.formatMoney(ev.amount || 0) });
      case 'storm_greenhouse':
        return t('event.storm_greenhouse', { cost: I18n.formatMoney(ev.amount || 0) });
      case 'storm_equipment':
        return t('event.storm_equipment', { cost: I18n.formatMoney(ev.amount || 0) });
      case 'liability_damage':
        return t('event.liability_damage', { cost: I18n.formatMoney(ev.amount || 0) });
      case 'tool_stolen':
        var stolenText = t('event.tool_stolen', { tool: t('tool.' + ev.tool) });
        if (ev.spare) {
          stolenText += ' ' + t('status.replacedTool', { tool: t('tool.' + ev.tool), percent: I18n.formatNumber(ev.spareCondition || 0) });
        }
        return stolenText;
      case 'insurance_claim':
        return t('event.insurance_claim', { policy: t('insurance.' + ev.policy), amount: I18n.formatMoney(ev.amount || 0) });
      case 'insurance_lapsed':
        return t('event.insurance_lapsed', { policy: t('insurance.' + ev.policy) });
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
    } else if (report.yearEnded && report.result) {
      items.push(t('report.yearEnded', {
        year: I18n.formatNumber(report.result.year || 1),
        score: I18n.formatNumber(report.result.total || 0),
        rank: I18n.formatNumber(report.result.rank || 4),
        next: I18n.formatNumber(report.year || (report.result.year || 1) + 1),
        week: I18n.formatNumber(report.newWeek)
      }));
    } else {
      items.push(t('turn.reportSummary', {
        week: report.resolvedWeek,
        next: report.newWeek,
        weather: t('weather.' + report.newWeather.type)
      }));
    }
    if (report.resolvedWeather) {
      items.push(t('report.weather', {
        sunHours: I18n.formatNumber(report.resolvedWeather.sunHours || 0),
        daylight: I18n.formatNumber(report.resolvedWeather.daylightHours || 0),
        rain: I18n.formatNumber(report.resolvedWeather.rain || 0)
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
    if (report.monthlyGrant > 0) {
      items.push(t('report.monthlyGrant', { amount: I18n.formatMoney(report.monthlyGrant) }));
    }
    if (report.insuranceCost > 0) {
      items.push(t('report.insuranceCost', { amount: I18n.formatMoney(report.insuranceCost) }));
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
    if (!report.finished && !report.yearEnded && !hadEvent && !(report.shortageCells && report.shortageCells.length) && !(report.waterCost > 0) && !(report.monthlyGrant > 0) && !(report.rainCollected > 0) && !(report.leavesGained > 0)) {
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

  function fallbackYearReview(result) {
    var stats = result.stats || {};
    return {
      year: result.year || 1,
      startWeek: Core.START_WEEK,
      endWeek: Core.END_WEEK,
      score: result.total || 0,
      rank: result.rank || 4,
      prize: result.prize || 0,
      harvests: stats.harvests || 0,
      harvestUnits: stats.harvestUnits || 0,
      harvestValue: stats.harvestValue || 0,
      expensesTotal: stats.spentTotal || 0,
      expensesWater: stats.spentWater || 0,
      expensesGarden: stats.spentGarden || 0,
      budgetEnd: 0,
      medals: Array.isArray(result.medals) ? result.medals : [],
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
        waterUsed: stats.waterUsed || 0
      }
    };
  }

  function renderResultBody(result, chronicle, options) {
    var fragment = document.createDocumentFragment();
    if (result.campaign && Core.CAMPAIGNS[result.campaign.id]) {
      var camp = result.campaign;
      var success = Boolean(camp.success);
      fragment.appendChild(el('p', 'lead', t('campaign.result.subtitle')));
      fragment.appendChild(el('p', 'result-verdict ' + (success ? 'verdict-win' : 'verdict-weak'), t('campaign.result.' + (success ? 'success' : 'failure'))));
      fragment.appendChild(el('p', 'result-score', t('result.score', { score: I18n.formatNumber(result.total) })));
      fragment.appendChild(el('h3', 'result-subtitle', t('campaign.goalsTitle')));
      var campGoals = el('ul', 'result-breakdown campaign-result-goals');
      for (var cg = 0; cg < camp.goals.length; cg += 1) {
        var campGoal = camp.goals[cg];
        var goalLine = (campGoal.done ? '✓ ' : '✗ ') + goalText(campGoal) + ' – ' + goalProgress(campGoal);
        campGoals.appendChild(el('li', campGoal.done ? 'goal-done' : 'goal-open', goalLine));
      }
      fragment.appendChild(campGoals);
      var retryBtn = makeButton('campaign-retry', null, t('campaign.retry'), 'btn-secondary');
      retryBtn.dataset.campaignStart = camp.id;
      fragment.appendChild(retryBtn);
      var toCampaignBtn = makeButton('campaign-to-list', null, t('campaign.toList'), 'btn-primary btn-large');
      toCampaignBtn.dataset.campaignBack = 'true';
      fragment.appendChild(toCampaignBtn);
      var campCloseBtn = makeButton('campaign-result-close', null, t('result.close'), 'btn-quiet');
      campCloseBtn.dataset.modalClose = 'true';
      fragment.appendChild(campCloseBtn);
      return fragment;
    }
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
    var entries = Array.isArray(chronicle) ? chronicle.filter(function (entry) {
      return entry && typeof entry === 'object' && isFiniteNumber(entry.year);
    }).slice().sort(function (a, b) { return a.year - b.year; }) : [];
    var review = null;
    for (var cr = entries.length - 1; cr >= 0; cr -= 1) {
      if (entries[cr].year === result.year) {
        review = entries[cr];
        break;
      }
    }
    if (!review && entries.length > 0) {
      review = entries[entries.length - 1];
    }
    if (!review) {
      review = fallbackYearReview(result);
    }
    var reviewCyc = review.cycle || {};
    fragment.appendChild(el('h3', 'result-subtitle year-review-title', t('yearReview.title')));
    fragment.appendChild(el('p', 'year-review-sub', t('yearReview.subtitle', {
      year: I18n.formatNumber(review.year),
      from: I18n.formatNumber(review.startWeek),
      to: I18n.formatNumber(review.endWeek)
    })));
    var reviewGrid = el('div', 'year-review-grid');
    var harvestCard = el('div', 'year-review-card');
    harvestCard.appendChild(el('h4', 'year-review-card-title', t('yearReview.harvestTitle')));
    harvestCard.appendChild(el('p', null, t('yearReview.harvestLine', {
      harvests: I18n.formatNumber(review.harvests),
      units: I18n.formatNumber(review.harvestUnits),
      value: I18n.formatNumber(review.harvestValue)
    })));
    reviewGrid.appendChild(harvestCard);
    var expensesCard = el('div', 'year-review-card');
    expensesCard.appendChild(el('h4', 'year-review-card-title', t('yearReview.expensesTitle')));
    expensesCard.appendChild(el('p', null, t('yearReview.expensesLine', {
      total: money(review.expensesTotal),
      water: money(review.expensesWater),
      garden: money(review.expensesGarden)
    })));
    expensesCard.appendChild(el('p', 'hint', t('yearReview.budgetEnd', { budget: money(review.budgetEnd) })));
    reviewGrid.appendChild(expensesCard);
    var cycleCard = el('div', 'year-review-card year-review-card-wide');
    cycleCard.appendChild(el('h4', 'year-review-card-title', t('yearReview.cycleTitle')));
    cycleCard.appendChild(el('p', null, t('yearReview.cycleCompost', {
      count: I18n.formatNumber(reviewCyc.compostApplied),
      leaves: I18n.formatNumber(reviewCyc.leavesComposted),
      mowings: I18n.formatNumber(reviewCyc.mowings)
    })));
    cycleCard.appendChild(el('p', null, t('yearReview.cycleBeds', {
      wood: I18n.formatNumber(reviewCyc.woodBeds),
      chips: I18n.formatNumber(reviewCyc.chipBeds),
      mulched: I18n.formatNumber(reviewCyc.mulchedBeds)
    })));
    cycleCard.appendChild(el('p', null, t('yearReview.cycleSeeds', {
      saved: I18n.formatNumber(reviewCyc.seedsSaved),
      used: I18n.formatNumber(reviewCyc.seedsUsed),
      bought: I18n.formatNumber(reviewCyc.seedsBought),
      stock: I18n.formatNumber(reviewCyc.seedStock)
    })));
    cycleCard.appendChild(el('p', null, t('yearReview.cycleWater', { liters: I18n.formatNumber(reviewCyc.waterUsed) })));
    reviewGrid.appendChild(cycleCard);
    fragment.appendChild(reviewGrid);
    fragment.appendChild(el('h3', 'result-subtitle', t('result.medalsTitle')));
    var medals = Array.isArray(review.medals) ? review.medals : [];
    var earnedMedals = medals.filter(function (medal) { return medal && medal.earned; });
    var medalSummary = earnedMedals.length > 0
      ? t('yearReview.medalsLine', {
        earned: I18n.formatNumber(earnedMedals.length),
        total: I18n.formatNumber(medals.length),
        names: earnedMedals.map(function (medal) { return t('result.medal.' + medal.id); }).join(', ')
      })
      : t('yearReview.medalsNone');
    fragment.appendChild(el('p', 'year-review-medals-summary', medalSummary));
    var medalList = el('ul', 'result-medals');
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
    fragment.appendChild(el('h3', 'result-subtitle year-review-title', t('yearReview.chronicleTitle')));
    var chronicleList = el('ol', 'result-chronicle');
    var chronicleEntries = entries.length > 0 ? entries : [review];
    for (var ce = 0; ce < chronicleEntries.length; ce += 1) {
      var chronEntry = chronicleEntries[ce];
      var chronMedals = 0;
      if (Array.isArray(chronEntry.medals)) {
        for (var cm = 0; cm < chronEntry.medals.length; cm += 1) {
          if (chronEntry.medals[cm] && chronEntry.medals[cm].earned) {
            chronMedals += 1;
          }
        }
      }
      var chronClass = chronEntry.year === review.year ? 'chronicle-current' : null;
      chronicleList.appendChild(el('li', chronClass, t('yearReview.chronicleLine', {
        year: I18n.formatNumber(chronEntry.year),
        score: I18n.formatNumber(chronEntry.score),
        rank: I18n.formatNumber(chronEntry.rank),
        medals: I18n.formatNumber(chronMedals),
        units: I18n.formatNumber(chronEntry.harvestUnits),
        expenses: money(chronEntry.expensesTotal)
      })));
    }
    fragment.appendChild(chronicleList);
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
    var nextYear = options && isFiniteNumber(options.nextYear) ? options.nextYear : 0;
    var closeLabel = t('result.close');
    if (nextYear > 0) {
      fragment.appendChild(el('p', 'lead result-next-year', t('result.nextYear', {
        year: I18n.formatNumber(result.year || 1),
        next: I18n.formatNumber(nextYear),
        week: I18n.formatNumber(isFiniteNumber(options.week) ? options.week : Core.START_WEEK)
      })));
      closeLabel = t('result.continue', { year: I18n.formatNumber(nextYear) });
    }
    var closeBtn = makeButton('result-close', null, closeLabel, 'btn-primary btn-large');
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

  function formatTime(hour, minute, second) {
    return formatHour(hour, minute) + ':' + pad2(isFiniteNumber(second) ? second : 0);
  }

  function speedLabel(speed) {
    return t(Core.speedTextKey(speed));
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
      var label = speedLabel(speed);
      var btn = el('button', 'btn btn-chip speed-btn', label);
      btn.type = 'button';
      btn.id = 'btn-speed-' + speed;
      btn.dataset.speed = String(speed);
      btn.setAttribute('aria-label', t('sun.speedAria', { speed: label }));
      container.appendChild(btn);
    }
  }

  // Weather and time of day on the garden stage: the sun follows its position
  // in the sky, rain and clouds follow the weekly weather, and the phase adds
  // warm morning/evening light or cool night blue (all in CSS).
  function updatePlotWeather(state) {
    var frame = document.getElementById('game-plot-frame');
    var overlay = document.getElementById('plot-weather');
    if (!frame || !overlay || !state || !state.clock) {
      return;
    }
    var hour = state.clock.hour;
    var info = Core.sunInfo(state, hour);
    var weather = state.weather && state.weather.type ? state.weather.type : 'cloudy';
    if (!Core.WEATHER[weather]) {
      weather = 'cloudy';
    }
    frame.dataset.phase = info.phase;
    frame.dataset.weather = weather;
    overlay.dataset.phase = info.phase;
    overlay.dataset.weather = weather;
    overlay.dataset.running = state.clock.running && !state.finished ? 'true' : 'false';
    overlay.style.setProperty('--sun-x', info.sunX + '%');
    overlay.style.setProperty('--sun-y', (2.5 + (1 - info.elevation) * 5.5).toFixed(1) + '%');
    var vis = info.daylight ? (info.phase === 'sunrise' || info.phase === 'sunset' ? 0.95 : 0.9) : 0;
    if (weather === 'cloudy') {
      vis *= 0.45;
    } else if (weather === 'rain') {
      vis *= 0.15;
    } else if (weather === 'storm') {
      vis *= 0.1;
    } else if (weather === 'dry') {
      vis *= 0.95;
    }
    overlay.style.setProperty('--sun-opacity', vis.toFixed(2));
  }

  function renderSunPanel(state) {
    if (!state || !state.clock) {
      return;
    }
    updatePlotWeather(state);
    var hour = state.clock.hour;
    var minute = isFiniteNumber(state.clock.minute) ? state.clock.minute : 0;
    var second = isFiniteNumber(state.clock.second) ? state.clock.second : 0;
    var info = Core.sunInfo(state, hour);
    var timeText = formatTime(hour, minute, second);
    var riseText = formatHour(info.sunrise);
    var sunsetText = formatHour(info.sunset);
    var phaseText = t('sun.phase.' + info.phase);
    var dayText = t('sun.day', { day: I18n.formatNumber(state.clock.day), days: I18n.formatNumber(Core.DAYS_PER_WEEK) });
    var gameDate = Core.gameDate(state);
    var dateText = t('date.format', { day: I18n.formatNumber(gameDate.day), month: t('date.month.' + gameDate.month), year: I18n.formatNumber(gameDate.year) });
    var panel = document.getElementById('sun-panel');
    if (panel) {
      panel.dataset.phase = info.phase;
      panel.dataset.state = state.finished ? 'closed' : (state.clock.running ? 'running' : 'paused');
    }
    setText('sun-clock', timeText);
    setText('sun-date', dateText);
    setText('sun-day', dayText);
    setText('sun-phase', phaseText);
    setText('sun-times', t('sun.times', { rise: riseText, set: sunsetText }));
    var track = document.getElementById('sun-track');
    if (track) {
      track.dataset.phase = info.phase;
      track.dataset.pos = String(info.daylight ? info.pos : 0);
      track.setAttribute('aria-label', t('sun.track', { time: timeText, phase: phaseText, rise: riseText, set: sunsetText }));
    }
    var closed = state.finished;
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
        hint.textContent = t('sun.runningHint', { speed: speedLabel(state.clock.speed) });
      } else {
        hint.textContent = t('sun.pausedHint', { time: timeText });
      }
    }
    renderWorkerPanel(state);
  }

  /* ---------- Gardener, needs and orders ---------- */

  function orderTitle(state, order) {
    var o = order.options || {};
    switch (order.action) {
      case 'build-flat': return t('task.buildFlat');
      case 'build-raised': return t('task.buildRaised');
      case 'sow-meadow': return t('task.sowMeadow');
      case 'sow-lawn': return t('task.sowLawn');
      case 'mow': return t('task.mow');
      case 'clear-cover': return t('task.clearCover');
      case 'mulch': return t('task.mulch');
      case 'prune': return t('task.prune');
      case 'build-structure': return t('task.buildStructure', { name: t('structure.' + o.structure) });
      case 'extend-greenhouse': return t('task.extendGreenhouse');
      case 'cover-net': return t('task.coverNet');
      case 'cover-tarp': return t('task.coverTarp');
      case 'remove-cover': return t('task.removeCover');
      case 'whitewash': return t('task.whitewash');
      case 'lay-path': return t('task.layPath', { name: t('path.' + o.path) });
      case 'lay-irrigation': return t('task.layIrrigation', { name: t('irrigation.' + o.irrigation) });
      case 'water': return t('task.water');
      case 'plant': return t('task.plant', { name: t('crop.' + o.crop) });
      case 'sow-green': return t('task.sowGreen');
      case 'harvest': return t('task.harvest');
      case 'dig-in': return t('task.digIn');
      case 'harvest-tree': return t('task.harvestTree');
      case 'compost': return t('task.compost');
      case 'trim': return t('task.trim');
      case 'remove': return t('task.remove');
      case 'chip-wood': return t('task.chipWood');
      case 'compost-leaves': return t('task.compostLeaves');
      case 'collect-snails': return t('task.collectSnails');
      case 'slug-pellets': return t('task.slugPellets');
    }
    return t('error.unknown');
  }

  function formatDuration(seconds) {
    var mins = Math.max(1, Math.ceil((seconds || 0) / 60));
    var h = Math.floor(mins / 60);
    var m = mins % 60;
    if (h > 0) {
      return t('time.hours', { count: I18n.formatNumber(h) }) + (m > 0 ? ' ' + t('time.minutes', { count: I18n.formatNumber(m) }) : '');
    }
    return t('time.minutes', { count: I18n.formatNumber(m) });
  }

  function workerToolNode(tool) {
    if (!tool || tool === 'hands') {
      return null;
    }
    var node = el('span', 'worker-tool worker-tool-' + tool);
    node.setAttribute('aria-hidden', 'true');
    return node;
  }

  // Friendly gardener figure from CSS shapes. The act (from Core.orderAct)
  // adds the tool in the hand and the motion class while the figure works.
  function buildWorkerFigure(look, act) {
    var colors = Core.WORKER_LOOKS;
    var l = Core.normalizeLook(look);
    var gender = l.gender === 'male' ? 'male' : 'female';
    var hairStyle = Core.workerHairStyle(l);
    var fig = el('div', 'worker-figure worker-figure-' + gender);
    fig.dataset.gender = gender;
    fig.style.setProperty('--worker-shirt', colors.shirt[l.shirt]);
    fig.style.setProperty('--worker-skin', colors.skin[l.skin]);
    fig.style.setProperty('--worker-hair', colors.hair[l.hair]);
    fig.appendChild(el('span', 'worker-shadow'));
    if (hairStyle === 'long') {
      fig.appendChild(el('span', 'worker-hair-back'));
    }
    var body = el('span', 'worker-body');
    body.appendChild(el('span', 'worker-apron'));
    fig.appendChild(body);
    fig.appendChild(el('span', 'worker-leg worker-leg-left'));
    fig.appendChild(el('span', 'worker-leg worker-leg-right'));
    var armLeft = el('span', 'worker-arm worker-arm-left');
    armLeft.appendChild(el('span', 'worker-hand'));
    fig.appendChild(armLeft);
    var armRight = el('span', 'worker-arm worker-arm-right');
    armRight.appendChild(el('span', 'worker-hand'));
    var tool = act ? workerToolNode(act.tool) : null;
    if (tool) {
      armRight.appendChild(tool);
    }
    fig.appendChild(armRight);
    var head = el('span', 'worker-head');
    var face = el('span', 'worker-face');
    face.appendChild(el('span', 'worker-brow worker-brow-left'));
    face.appendChild(el('span', 'worker-brow worker-brow-right'));
    var eyeLeft = el('span', 'worker-eye worker-eye-left');
    eyeLeft.appendChild(el('span', 'worker-eye-shine'));
    face.appendChild(eyeLeft);
    var eyeRight = el('span', 'worker-eye worker-eye-right');
    eyeRight.appendChild(el('span', 'worker-eye-shine'));
    face.appendChild(eyeRight);
    face.appendChild(el('span', 'worker-cheek worker-cheek-left'));
    face.appendChild(el('span', 'worker-cheek worker-cheek-right'));
    face.appendChild(el('span', 'worker-smile'));
    head.appendChild(face);
    head.appendChild(el('span', 'worker-hair worker-hair-' + hairStyle));
    fig.appendChild(head);
    if (l.hat !== 'none') {
      fig.appendChild(el('span', 'worker-hat worker-hat-' + l.hat));
    }
    if (act && act.motion) {
      fig.dataset.motion = act.motion;
      fig.classList.add('is-working', 'motion-' + act.motion);
    }
    return fig;
  }

  function renderWorkerPreview(container, look) {
    if (!container) {
      return;
    }
    clear(container);
    container.appendChild(buildWorkerFigure(look));
  }

  // Draw the gardener on the plot while walking or working. Inside the shed
  // the figure is not shown. While working it holds the tool of the order and
  // shows the motion that belongs to the action.
  function renderWorker(state) {
    var workerEl = document.getElementById('worker');
    if (!workerEl || !state || !state.worker) {
      return;
    }
    var pos = Core.workerPosition(state);
    var outdoors = pos.phase === 'walk' || pos.phase === 'work';
    workerEl.hidden = !outdoors;
    if (!outdoors) {
      return;
    }
    var act = pos.phase === 'work' ? Core.orderAct(state) : null;
    var look = Core.normalizeLook(state.worker.look);
    var tool = act ? act.tool : '';
    var motion = pos.phase === 'walk' ? 'walk' : (act ? act.motion : 'idle');
    var figKey = JSON.stringify(look) + '|' + tool + '|' + motion;
    if (workerEl.dataset.fig !== figKey) {
      clear(workerEl);
      workerEl.appendChild(buildWorkerFigure(look, act));
      workerEl.dataset.fig = figKey;
    }
    workerEl.style.left = ((pos.col / Core.COLS) * 100) + '%';
    workerEl.style.top = ((pos.row / Core.ROWS) * 100) + '%';
    workerEl.dataset.phase = pos.phase;
    workerEl.dataset.motion = motion;
    if (tool && tool !== 'hands') {
      workerEl.dataset.tool = tool;
    } else {
      delete workerEl.dataset.tool;
    }
    if (pos.moving) {
      workerEl.dataset.moving = 'true';
    } else {
      delete workerEl.dataset.moving;
    }
  }

  function renderWorkerPanel(state) {
    var box = document.getElementById('worker-status');
    var listBox = document.getElementById('orders-list');
    if (!box || !listBox || !state || !state.worker) {
      return;
    }
    var worker = state.worker;
    var orders = Array.isArray(state.orders) ? state.orders : [];
    clear(box);
    clear(listBox);
    var figBox = el('div', 'worker-status-figure');
    figBox.appendChild(buildWorkerFigure(worker.look, phase === 'work' ? Core.orderAct(state) : null));
    box.appendChild(figBox);
    var info = el('div', 'worker-status-info');
    var active = orders.length ? orders[0] : null;
    var phase = worker.phase;
    var statusText;
    if (active && (phase === 'walk' || phase === 'work')) {
      statusText = t(phase === 'walk' ? 'worker.phase.walk' : 'worker.phase.work', { name: orderTitle(state, active), time: formatDuration(worker.phaseLeft) });
    } else if (phase === 'rest') {
      statusText = t('worker.phase.rest');
    } else if (phase === 'sleep') {
      statusText = t('worker.phase.sleep');
    } else if (phase === 'eat') {
      statusText = t('worker.phase.eat');
    } else if (phase === 'drink') {
      statusText = t('worker.phase.drink');
    } else {
      statusText = t('worker.phase.idle');
    }
    info.appendChild(el('p', 'worker-phase', statusText));
    var needs = [
      { key: 'worker.energy', value: worker.energy, badHigh: false },
      { key: 'worker.hunger', value: worker.hunger, badHigh: true },
      { key: 'worker.thirst', value: worker.thirst, badHigh: true }
    ];
    for (var i = 0; i < needs.length; i += 1) {
      var n = needs[i];
      var row = el('div', 'need-row');
      row.appendChild(el('span', 'need-label', t(n.key)));
      var bar = el('span', 'need-bar');
      var fill = el('span', 'need-fill');
      var pct = Math.max(0, Math.min(100, Math.round(n.value)));
      fill.style.width = pct + '%';
      if ((n.badHigh && pct >= 85) || (!n.badHigh && pct <= 20)) {
        fill.classList.add('is-warn');
      }
      bar.appendChild(fill);
      row.appendChild(bar);
      row.appendChild(el('span', 'need-value', I18n.formatNumber(pct)));
      info.appendChild(row);
    }
    info.appendChild(el('p', 'hint worker-stock', t('worker.foodStock', { count: I18n.formatNumber(Core.goodCount(state, 'pantry_food')) }) + ' · ' + t('worker.drinkStock', { count: I18n.formatNumber(Core.goodCount(state, 'pantry_drinks')) })));
    if (state.supply === 'tap') {
      info.appendChild(el('p', 'hint worker-stock', t('worker.tapNote')));
    }
    if (!Core.hasFoodStock(state)) {
      info.appendChild(el('p', 'hint worker-warn', t('worker.noFood')));
    }
    if (!Core.hasDrinkStock(state)) {
      info.appendChild(el('p', 'hint worker-warn', t('worker.noDrinks')));
    }
    if (phase === 'work' && ((worker.hunger >= 85 && !Core.hasFoodStock(state)) || (worker.thirst >= 85 && !Core.hasDrinkStock(state)))) {
      info.appendChild(el('p', 'hint worker-warn', t('worker.slowed')));
    }
    box.appendChild(info);
    if (orders.length === 0) {
      listBox.appendChild(el('p', 'hint', t('worker.noOrders')));
      return;
    }
    for (var oi = 0; oi < orders.length; oi += 1) {
      var ord = orders[oi];
      var orow = el('div', 'order-row' + (oi === 0 ? ' is-active' : ''));
      orow.dataset.orderId = String(ord.id);
      var omain = el('div', 'order-main');
      omain.appendChild(el('span', 'order-title', orderTitle(state, ord)));
      var ometa = formatDuration(ord.minutes * 60);
      if (oi === 0 && (phase === 'walk' || phase === 'work')) {
        ometa = formatDuration(worker.phaseLeft);
      }
      omain.appendChild(el('span', 'order-meta', ometa));
      orow.appendChild(omain);
      var oact = el('div', 'order-actions');
      var up = el('button', 'btn btn-chip btn-small', '↑');
      up.type = 'button';
      up.dataset.orderUp = String(ord.id);
      up.disabled = oi === 0;
      up.setAttribute('aria-label', t('worker.up'));
      up.title = t('worker.up');
      oact.appendChild(up);
      var down = el('button', 'btn btn-chip btn-small', '↓');
      down.type = 'button';
      down.dataset.orderDown = String(ord.id);
      down.disabled = oi === orders.length - 1;
      down.setAttribute('aria-label', t('worker.down'));
      down.title = t('worker.down');
      oact.appendChild(down);
      var cancel = el('button', 'btn btn-chip btn-small', t('worker.cancel'));
      cancel.type = 'button';
      cancel.dataset.orderCancel = String(ord.id);
      oact.appendChild(cancel);
      orow.appendChild(oact);
      listBox.appendChild(orow);
    }
  }

  var api = {
    el: el,
    clear: clear,
    renderSunPanel: renderSunPanel,
    renderWorker: renderWorker,
    renderWorkerPanel: renderWorkerPanel,
    renderWorkerPreview: renderWorkerPreview,
    renderFieldOptions: renderFieldOptions,
    buildWorkerFigure: buildWorkerFigure,
    orderTitle: orderTitle,
    formatDuration: formatDuration,
    describeField: describeField,
    buildGardenGrid: buildGardenGrid,
    refreshGameGrid: refreshGameGrid,
    refreshSetupGrid: refreshSetupGrid,
    setViewButtons: setViewButtons,
    gardenSummary: gardenSummary,
    gardenLightSummary: gardenLightSummary,
    renderCampaignList: renderCampaignList,
    renderCampaignPanel: renderCampaignPanel,
    renderFirstWeekPanel: renderFirstWeekPanel,
    renderHud: renderHud,
    renderPlantingCalendar: renderPlantingCalendar,
    renderRules: renderRules,
    renderInsurance: renderInsurance,
    renderShopHours: renderShopHours,
    shopHoursText: shopHoursText,
    renderPlantShop: renderPlantShop,
    renderClassifieds: renderClassifieds,
    renderSidePanel: renderSidePanel,
    reportItems: reportItems,
    renderReport: renderReport,
    renderResultBody: renderResultBody
  };

  root.SM = root.SM || {};
  root.SM.Render = api;
})(window);
