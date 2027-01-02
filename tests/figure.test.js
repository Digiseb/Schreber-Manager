/*
 * Schreber-Manager – Tests für die Figur (Gesicht, Geschlecht, Werkzeug, Animationen)
 * Copyright (c) 2026 Schreber-Manager Contributors
 * SPDX-License-Identifier: GPL-3.0-only
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../src/core.js');
const I18n = require('../src/i18n.js');

/* ---------- Small DOM stub for the renderer ---------- */

function makeNode(tag) {
  const node = {
    tagName: String(tag).toUpperCase(),
    className: '',
    textContent: '',
    hidden: false,
    children: [],
    parentNode: null,
    attributes: {},
    dataset: {},
    style: {
      setProperty(name, value) { this[name] = value; },
      getPropertyValue(name) { return this[name] || ''; }
    },
    classList: null,
    appendChild(child) {
      if (child.parentNode) {
        child.parentNode.removeChild(child);
      }
      this.children.push(child);
      child.parentNode = this;
      return child;
    },
    removeChild(child) {
      const at = this.children.indexOf(child);
      if (at >= 0) {
        this.children.splice(at, 1);
        child.parentNode = null;
      }
      return child;
    },
    setAttribute(name, value) { this.attributes[name] = String(value); },
    getAttribute(name) { return Object.prototype.hasOwnProperty.call(this.attributes, name) ? this.attributes[name] : null; }
  };
  const tokens = new Set();
  node.classList = {
    add() { for (let i = 0; i < arguments.length; i += 1) { tokens.add(arguments[i]); } },
    remove() { for (let i = 0; i < arguments.length; i += 1) { tokens.delete(arguments[i]); } },
    contains(name) { return tokens.has(name); },
    toArray() { return Array.from(tokens); }
  };
  Object.defineProperty(node, 'firstChild', {
    get() { return this.children.length ? this.children[0] : null; }
  });
  return node;
}

const nodes = {
  worker: makeNode('div'),
  'cell-actions': makeNode('div')
};

global.document = {
  createElement(tag) { return makeNode(tag); },
  createElementNS(ns, tag) { return makeNode(tag); },
  getElementById(id) { return nodes[id] || null; }
};
global.window = { SM: { Core: C, I18n: I18n } };
require('../src/render.js');
const R = global.window.SM.Render;

function classes(node) {
  const list = String(node.className || '').split(/\s+/).filter(Boolean);
  return list.concat(node.classList.toArray());
}

function findAll(node, cls) {
  const hits = [];
  (function walk(cur) {
    if (classes(cur).indexOf(cls) >= 0) {
      hits.push(cur);
    }
    for (let i = 0; i < cur.children.length; i += 1) {
      walk(cur.children[i]);
    }
  })(node);
  return hits;
}

function find(node, cls) {
  const hits = findAll(node, cls);
  return hits.length ? hits[0] : null;
}

function newGame(overrides) {
  const state = C.createGame(Object.assign({
    seed: 42,
    supply: 'tap',
    lodgeKind: 'medium',
    lodgeX: 4,
    lodgeY: 2,
    rotated: false
  }, overrides || {}));
  state.tools = C.starterTools('new');
  state.goods = {};
  for (const gid of Object.keys(C.GOODS)) {
    state.goods[gid] = 20;
  }
  state.seeds = {};
  for (const cid of Object.keys(C.CROPS)) {
    state.seeds[cid] = 5;
  }
  return state;
}

/* ---------- Figure and face ---------- */

test('Figur: freundliches Gesicht mit Augen, Brauen, Wangen und Lächeln', () => {
  const fig = R.buildWorkerFigure({ gender: 'female', hair: 'brown', skin: 'medium', shirt: 'blue', hat: 'straw' });
  assert.ok(find(fig, 'worker-face'), 'face area');
  for (const part of C.WORKER_FACE) {
    assert.ok(find(fig, 'worker-' + part), 'face part ' + part);
  }
  assert.equal(findAll(fig, 'worker-eye').length, 2, 'two eyes');
  assert.equal(findAll(fig, 'worker-eye-shine').length, 2, 'both eyes have a shine');
  assert.equal(findAll(fig, 'worker-brow').length, 2, 'two brows');
  assert.equal(findAll(fig, 'worker-cheek').length, 2, 'two cheeks');
  assert.ok(find(fig, 'worker-smile'), 'smile');
  assert.ok(find(fig, 'worker-head'), 'head');
  assert.equal(findAll(fig, 'worker-leg').length, 2, 'two legs');
  assert.equal(findAll(fig, 'worker-arm').length, 2, 'two arms');
  assert.equal(findAll(fig, 'worker-hand').length, 2, 'two hands');
});

test('Figur: weiblich und männlich sind sichtbar unterschieden', () => {
  const female = R.buildWorkerFigure({ gender: 'female', hair: 'red', skin: 'light', shirt: 'green', hat: 'none' });
  const male = R.buildWorkerFigure({ gender: 'male', hair: 'red', skin: 'light', shirt: 'green', hat: 'none' });
  assert.equal(female.dataset.gender, 'female');
  assert.equal(male.dataset.gender, 'male');
  assert.ok(classes(female).indexOf('worker-figure-female') >= 0);
  assert.ok(classes(male).indexOf('worker-figure-male') >= 0);
  assert.ok(find(female, 'worker-hair-long'), 'long hair for female');
  assert.ok(find(male, 'worker-hair-short'), 'short hair for male');
  assert.ok(find(female, 'worker-hair-back'), 'back hair for long hair');
  assert.equal(find(male, 'worker-hair-back'), null, 'no back hair for short hair');
  // The colours of the chosen look are set on the figure.
  assert.equal(female.style.getPropertyValue('--worker-shirt'), C.WORKER_LOOKS.shirt.green);
  assert.equal(male.style.getPropertyValue('--worker-skin'), C.WORKER_LOOKS.skin.light);
  assert.equal(female.style.getPropertyValue('--worker-hair'), C.WORKER_LOOKS.hair.red);
});

test('Figur: freundliches Gesicht und Frisur sind im Stylesheet gestaltet', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');
  for (const sel of ['.worker-face', '.worker-brow', '.worker-eye', '.worker-eye-shine', '.worker-cheek', '.worker-smile', '.worker-hair-long', '.worker-hair-short', '.worker-hair-back', '.worker-figure-female', '.worker-figure-male']) {
    assert.ok(css.indexOf(sel) >= 0, 'styles for ' + sel);
  }
  assert.ok(/\.worker-smile\s*\{[^}]*border-bottom/.test(css), 'smile is a curved mouth');
  assert.ok(/\.worker-eye-shine\s*\{[^}]*background:\s*#fff/.test(css), 'eye shine makes the face friendly');
});

/* ---------- Tool in the hand and action motion ---------- */

test('Figur: jedes Werkzeug hat eine eigene Gestalt und nur arbeitende Figuren halten es', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');
  const tools = new Set(Object.values(C.ORDER_TOOLS));
  tools.delete('hands');
  assert.ok(tools.size >= 12, 'tool set: ' + tools.size);
  for (const tool of tools) {
    assert.ok(css.indexOf('.worker-tool-' + tool + '::before') >= 0, 'tool shape for ' + tool);
  }
  // Working figure with spade: tool is in the right hand.
  const withTool = R.buildWorkerFigure({ gender: 'female' }, { tool: 'spade', motion: 'dig' });
  const armRight = find(withTool, 'worker-arm-right');
  assert.ok(armRight, 'right arm');
  const tool = find(armRight, 'worker-tool-spade');
  assert.ok(tool, 'spade sits in the right hand');
  assert.equal(classes(withTool).indexOf('motion-dig') >= 0, true);
  assert.equal(withTool.dataset.motion, 'dig');
  // Hands only: no tool.
  const hands = R.buildWorkerFigure({ gender: 'male' }, { tool: 'hands', motion: 'spread' });
  assert.equal(find(hands, 'worker-tool'), null);
});

test('Figur: die Figur im Garten hält das Werkzeug der laufenden Arbeit und wechselt die Animation', () => {
  const workerEl = nodes.worker;
  while (workerEl.firstChild) {
    workerEl.removeChild(workerEl.firstChild);
  }
  delete workerEl.dataset.fig;
  delete workerEl.dataset.tool;
  delete workerEl.dataset.motion;
  delete workerEl.dataset.moving;
  const state = newGame();
  state.clock.hour = 10;
  C.setClockSpeed(state, C.SPEED_MINUTE);
  assert.equal(C.orderAction(state, C.idxOf(0, 0), 'build-flat').ok, true);

  // While walking there is no tool and the walk animation runs.
  C.tickClock(state);
  assert.equal(state.worker.phase, 'walk');
  R.renderWorker(state);
  assert.equal(workerEl.hidden, false);
  assert.equal(workerEl.dataset.phase, 'walk');
  assert.equal(workerEl.dataset.motion, 'walk');
  assert.equal(workerEl.dataset.moving, 'true');
  assert.equal(workerEl.dataset.tool, undefined);
  assert.equal(find(workerEl.firstChild, 'worker-tool'), null);

  // While working it holds the spade of the bed building order.
  let guard = 0;
  while (state.worker.phase !== 'work' && guard < 100) {
    C.tickClock(state);
    guard += 1;
  }
  assert.equal(state.worker.phase, 'work');
  R.renderWorker(state);
  assert.equal(workerEl.dataset.phase, 'work');
  assert.equal(workerEl.dataset.moving, undefined);
  assert.equal(workerEl.dataset.tool, 'spade');
  assert.equal(workerEl.dataset.motion, 'dig');
  assert.ok(find(workerEl.firstChild, 'worker-tool-spade'), 'spade in the hand');
  assert.ok(find(workerEl.firstChild, 'worker-arm-right'), 'tool is part of the arm');

  // A watering order swaps tool and animation.
  state.orders[0].action = 'water';
  R.renderWorker(state);
  assert.equal(workerEl.dataset.tool, 'watercan');
  assert.equal(workerEl.dataset.motion, 'water');
  assert.ok(find(workerEl.firstChild, 'worker-tool-watercan'), 'watercan in the hand');
  assert.equal(find(workerEl.firstChild, 'worker-tool-spade'), null, 'old tool is gone');
  assert.ok(classes(workerEl.firstChild).indexOf('motion-water') >= 0);

  // Mowing holds the mower; the walk takes its tool away again.
  state.orders[0].action = 'mow';
  R.renderWorker(state);
  assert.equal(workerEl.dataset.tool, 'mower');
  assert.equal(workerEl.dataset.motion, 'mow');
  assert.ok(find(workerEl.firstChild, 'worker-tool-mower'));
  state.worker.phase = 'walk';
  R.renderWorker(state);
  assert.equal(workerEl.dataset.motion, 'walk');
  assert.equal(workerEl.dataset.tool, undefined);
  assert.equal(find(workerEl.firstChild, 'worker-tool'), null);
});

test('Figur: jede Arbeit hat eine eigene Animation, die Arme, Beine und Körper bewegt', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');
  const keyframeFor = {
    dig: 'worker-dig',
    rake: 'worker-rake',
    chop: 'worker-chop',
    snip: 'worker-snip',
    water: 'worker-water',
    pick: 'worker-pick',
    push: 'worker-push',
    build: 'worker-build',
    paint: 'worker-paint',
    spread: 'worker-spread'
  };
  const motions = new Set(Object.values(C.ORDER_MOTIONS));
  for (const motion of motions) {
    assert.ok(css.indexOf('.worker[data-motion="' + motion + '"]') >= 0, 'rule for motion ' + motion);
    if (keyframeFor[motion]) {
      assert.ok(css.indexOf('@keyframes ' + keyframeFor[motion] + ' ') >= 0, 'keyframes for ' + motion);
    }
  }
  // Mowing moves the legs and pushes the mower.
  assert.ok(/\.worker\[data-motion="mow"\] \.worker-leg-left\s*\{[^}]*animation:\s*worker-step-left/.test(css));
  assert.ok(/\.worker\[data-motion="mow"\] \.worker-figure\s*\{[^}]*animation:\s*worker-push/.test(css));
  // Walking swings both legs, both arms and bobs the body.
  assert.ok(/\.worker\[data-moving="true"\] \.worker-figure\s*\{[^}]*animation:\s*worker-bob/.test(css));
  assert.ok(/\.worker\[data-moving="true"\] \.worker-leg-left\s*\{[^}]*animation:\s*worker-step-left/.test(css));
  assert.ok(/\.worker\[data-moving="true"\] \.worker-leg-right\s*\{[^}]*animation:\s*worker-step-right/.test(css));
  assert.ok(/\.worker\[data-moving="true"\] \.worker-arm-left\s*\{[^}]*animation:\s*worker-swing-left/.test(css));
  assert.ok(/\.worker\[data-moving="true"\] \.worker-arm-right\s*\{[^}]*animation:\s*worker-swing-right/.test(css));
  for (const name of ['worker-bob', 'worker-step-left', 'worker-step-right', 'worker-swing-left', 'worker-swing-right', 'worker-work', 'worker-lean']) {
    assert.ok(css.indexOf('@keyframes ' + name + ' ') >= 0, 'keyframes ' + name);
  }
  // Reduced motion stops every figure animation.
  assert.ok(/@media \(prefers-reduced-motion: reduce\)[\s\S]*\.worker-figure[\s\S]*animation:\s*none/.test(css));
});

test('Ansicht: ohne angeklicktes Feld erscheinen keine Arbeitsknöpfe', () => {
  const box = nodes['cell-actions'];
  while (box.firstChild) {
    box.removeChild(box.firstChild);
  }
  const state = newGame();
  R.renderFieldOptions(state, null, { selected: null });
  assert.equal(box.children.length, 0, 'no buttons without a selected field');
});
