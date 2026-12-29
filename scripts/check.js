/*
 * Schreber-Manager – Prüfskript ohne Zusatzpakete
 * Copyright (c) 2026 Schreber-Manager Contributors
 * SPDX-License-Identifier: GPL-3.0-only
 *
 * Aufruf: node scripts/check.js
 * Prüft Syntax, Sprachpakete, HTML-/Code-Texte, Anleitungen, Versionen,
 * Build-Ausgabe, Service Worker, PWA-Dateien und das Sprachmodul in einem
 * nachgebauten Browser. Endet mit Zusammenfassung und Fehlercode bei Fehlern.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const LANGS = ['en', 'de', 'fr', 'es', 'it', 'pl', 'tr', 'ru', 'ja', 'ar'];
const RTL_LANGS = ['ar'];
const REQUIRED_DOC_TOKENS = ['BKleingG', '§ 1', '§ 3', '§ 5', '24 × 16', '400 m²', '24 m²', 'GPL-3.0-only', 'JSON', '44 × 44', '0.8'];
const SRC_KEY_FILES = ['src/app.js', 'src/render.js', 'src/core.js', 'src/storage.js'];
const PLACEHOLDER = /\{([A-Za-z0-9_]+)\}/g;

const results = [];
let currentSection = 'Allgemein';

function section(name) {
  currentSection = name;
}

function check(name, fn) {
  try {
    const detail = fn();
    results.push({ section: currentSection, name, ok: true, detail: detail || '' });
  } catch (err) {
    results.push({ section: currentSection, name, ok: false, detail: err && err.message ? err.message : String(err) });
  }
}

async function checkAsync(name, fn) {
  try {
    const detail = await fn();
    results.push({ section: currentSection, name, ok: true, detail: detail || '' });
  } catch (err) {
    results.push({ section: currentSection, name, ok: false, detail: err && err.message ? err.message : String(err) });
  }
}

function fail(message) {
  throw new Error(message);
}

function assert(condition, message) {
  if (!condition) {
    fail(message);
  }
}

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function exists(rel) {
  return fs.existsSync(path.join(ROOT, rel));
}

function listJsFiles(dir) {
  const result = [];
  const base = path.join(ROOT, dir);
  if (!fs.existsSync(base)) {
    return result;
  }
  for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') {
      continue;
    }
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      result.push(...listJsFiles(rel));
    } else if (entry.name.endsWith('.js')) {
      result.push(rel.split(path.sep).join('/'));
    }
  }
  return result;
}

function extractObjectLiteral(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert(start >= 0, 'Objekt ' + startMarker + ' nicht gefunden');
  const contentStart = start + startMarker.length;
  const end = source.indexOf(endMarker, contentStart);
  assert(end >= 0, 'Ende von ' + startMarker + ' nicht gefunden');
  let literal = source.slice(contentStart, end).trim();
  if (literal.endsWith(';')) {
    literal = literal.slice(0, -1);
  }
  return vm.runInNewContext('(' + literal + ')', Object.create(null), { timeout: 1000 });
}

function loadEnglish() {
  return extractObjectLiteral(read('src/i18n.js'), '  var EN = ', '\n\n  var DE = {');
}

function loadGermanObject() {
  return extractObjectLiteral(read('src/i18n.js'), '  var DE = ', '\n\n  var data = {');
}

function loadLocaleFile(code) {
  const source = read('locales/' + code + '.js');
  let captured = null;
  const sandbox = {
    window: {
      SM: {
        I18n: {
          registerLocale: function (localeCode, dict) {
            if (localeCode === code) {
              captured = dict;
            }
          }
        }
      }
    }
  };
  vm.runInNewContext(source, sandbox, { filename: 'locales/' + code + '.js', timeout: 1000 });
  assert(captured && typeof captured === 'object' && !Array.isArray(captured), 'locales/' + code + '.js ruft registerLocale("' + code + '", …) nicht korrekt auf');
  return captured;
}

function categoryList(lang) {
  return new Intl.PluralRules(lang).resolvedOptions().pluralCategories.slice().sort();
}

function valueForms(value) {
  if (typeof value === 'string') {
    return [value];
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return Object.keys(value).map(function (key) { return value[key]; });
  }
  return [];
}

function placeholderNames(text) {
  const names = [];
  String(text).replace(PLACEHOLDER, function (match, name) {
    names.push(name);
    return '';
  });
  return names;
}

function placeholderSet(value) {
  const set = new Set();
  for (const form of valueForms(value)) {
    for (const name of placeholderNames(form)) {
      set.add(name);
    }
  }
  return Array.from(set).sort();
}

function strayBraces(text) {
  const stripped = String(text).replace(PLACEHOLDER, '');
  return /[{}]/.test(stripped);
}

function validateEnglishValue(key, value) {
  if (typeof value === 'string') {
    assert(value.trim().length > 0, 'EN-Text ist leer: ' + key);
    assert(!strayBraces(value), 'EN-Text hat eine unpaarige geschweifte Klammer: ' + key);
    return;
  }
  assert(value && typeof value === 'object' && !Array.isArray(value), 'EN-Wert ist weder Text noch Pluralobjekt: ' + key);
  const categories = categoryList('en');
  for (const category of categories) {
    assert(typeof value[category] === 'string' && value[category].trim().length > 0, 'EN-Pluralform fehlt oder ist leer: ' + key + '.' + category);
  }
  for (const formKey of Object.keys(value)) {
    assert(categories.indexOf(formKey) >= 0, 'EN-Pluralform ist für Englisch ungültig: ' + key + '.' + formKey);
    const text = value[formKey];
    assert(typeof text === 'string' && text.trim().length > 0, 'EN-Pluralform ist leer: ' + key + '.' + formKey);
    assert(!strayBraces(text), 'EN-Pluralform hat eine unpaarige Klammer: ' + key + '.' + formKey);
  }
}

function validateLocale(code, dict, en) {
  const enKeys = Object.keys(en).sort();
  const keys = Object.keys(dict).sort();
  const missing = enKeys.filter(function (k) { return keys.indexOf(k) < 0; });
  const extra = keys.filter(function (k) { return enKeys.indexOf(k) < 0; });
  assert(missing.length === 0, code + ': fehlende Schlüssel: ' + missing.join(', '));
  assert(extra.length === 0, code + ': zusätzliche Schlüssel: ' + extra.join(', '));
  const categories = categoryList(code);
  for (const key of enKeys) {
    const value = dict[key];
    const enValue = en[key];
    const expectedPlaceholders = placeholderSet(enValue);
    const enIsPlural = typeof enValue === 'object';
    const isPlural = value && typeof value === 'object' && !Array.isArray(value);
    if (enIsPlural) {
      assert(isPlural, code + ': ' + key + ' muss ein Pluralobjekt sein');
      assert(categories.every(function (cat) { return Object.prototype.hasOwnProperty.call(value, cat); }), code + ': Pluralformen fehlen für ' + key + ' (' + categories.join('/') + ')');
      for (const formKey of Object.keys(value)) {
        assert(categories.indexOf(formKey) >= 0, code + ': ungültige Pluralform ' + key + '.' + formKey);
        const text = value[formKey];
        assert(typeof text === 'string' && text.trim().length > 0, code + ': leere Pluralform ' + key + '.' + formKey);
        assert(!strayBraces(text), code + ': unpaarige Klammer in ' + key + '.' + formKey);
        const placeholders = Array.from(new Set(placeholderNames(text))).sort();
        assert(JSON.stringify(placeholders) === JSON.stringify(expectedPlaceholders), code + ': Platzhalter in ' + key + '.' + formKey + ' sind ' + placeholders.join(',') + ' statt ' + expectedPlaceholders.join(','));
      }
    } else {
      assert(typeof value === 'string', code + ': ' + key + ' muss ein Text sein');
      assert(value.trim().length > 0, code + ': leerer Text bei ' + key);
      assert(!strayBraces(value), code + ': unpaarige Klammer bei ' + key);
      const placeholders = Array.from(new Set(placeholderNames(value))).sort();
      assert(JSON.stringify(placeholders) === JSON.stringify(expectedPlaceholders), code + ': Platzhalter bei ' + key + ' sind ' + placeholders.join(',') + ' statt ' + expectedPlaceholders.join(','));
      assert(!/<[a-zA-Z][^>]*>/.test(value), code + ': HTML-Tag im Text bei ' + key);
    }
  }
}

function extractHtmlI18nKeys(html) {
  const keys = [];
  const re = /data-i18n(?:-aria)?="([^"]+)"/g;
  let match;
  while ((match = re.exec(html)) !== null) {
    keys.push(match[1]);
  }
  return keys;
}

function codeLiteralKeys(sources) {
  const keys = [];
  for (const source of sources) {
    const re = /\bt\(\s*'([^']+)'/g;
    let match;
    while ((match = re.exec(source)) !== null) {
      if (match[1].endsWith('.')) {
        continue;
      }
      keys.push(match[1]);
    }
  }
  return keys;
}

function dynamicKeys(Core) {
  const keys = [];
  const add = function (prefix, list) {
    for (const item of list) {
      keys.push(prefix + item);
    }
  };
  for (const id of Object.keys(Core.CROPS)) {
    keys.push('crop.' + id);
    keys.push('family.' + Core.CROPS[id].family);
  }
  for (const id of Object.keys(Core.METHODS)) {
    keys.push('method.' + id);
    keys.push('method.desc.' + id);
  }
  for (const id of Object.keys(Core.STRUCTURES)) {
    keys.push('structure.' + id);
    keys.push('structure.desc.' + id);
  }
  for (const id of Object.keys(Core.PATH_MATERIALS)) {
    keys.push('path.' + id);
  }
  for (const id of Object.keys(Core.IRRIGATION_TYPES)) {
    keys.push('irrigation.' + id);
  }
  for (const id of Object.keys(Core.TOOLS)) {
    keys.push('tool.' + id);
  }
  add('tool.quality.', ['new', 'used']);
  add('family.', ['root', 'leafy', 'brassica', 'fruiting', 'legume', 'herb', 'flower', 'green_manure']);
  add('season.', Core.SEASONS);
  add('weather.', Object.keys(Core.WEATHER));
  add('sun.phase.', Core.SUN_PHASES);
  add('error.', ['notGrass', 'noMoney', 'noSpace', 'notBed', 'bedOccupied', 'noCrop', 'outOfSeason', 'methodNotAllowed', 'methodNeedsNeighbor', 'notMature', 'noStructure', 'rainOnly', 'oneCompostOnly', 'noCompost', 'fertilityMax', 'notTallHedge', 'notHarvestable', 'finished', 'invalidLodge', 'saveFull', 'storage', 'importInvalid', 'importVersion', 'importRead', 'loadFailed', 'roundClosed', 'roundRunning', 'unknown', 'coverOccupied', 'noCover', 'notLawn', 'notGrown', 'noWood', 'noChips', 'noLeaves', 'chipsRaisedOnly', 'notTree', 'pruneSeason', 'alreadyPruned', 'alreadyMulched', 'noCompostPlace', 'compostFull', 'noisyHours', 'oneGreenhouseOnly', 'greenhouseMax', 'greenhouseNotAdjacent', 'structureNotAllowed', 'rainBarrelDownpipe', 'alreadyWatered', 'sprinklerNeedsWater', 'noWaterConnection', 'noWater', 'sealedLimit', 'leisureLimit', 'toolMissing', 'toolBroken', 'toolAlreadyOwned', 'toolFull', 'noWorkbench', 'restHours', 'alreadyCovered', 'noBedCover', 'alreadyWhitewashed', 'noFruitThisYear', 'noSnails', 'lodgeMaxArea', 'lodgeExpandBlocked', 'noLodgeSpace', 'itemOwned', 'noSofa', 'resting', 'seedStorageFull', 'listingGone', 'nothingToSell', 'invalidAmount', 'notEnoughToSell', 'requestGone', 'insuranceOwned', 'insuranceNotActive', 'shopClosed']);
  add('date.weekday.', ['1', '2', '3', '4', '5', '6', '7']);
  add('event.', ['neighbor_water', 'neighbor_seed_gift', 'neighbor_compost', 'board_praise', 'board_warning', 'snail_mitigated', 'snail_birds', 'snail_damage', 'storm_damage', 'crop_died', 'light_low', 'light_high', 'heat_stress', 'cold_stress']);
  add('insurance.', Object.keys(Core.INSURANCE));
  add('insurance.desc.', Object.keys(Core.INSURANCE));
  add('light.short.', Core.LIGHT_PROFILES);
  add('info.lightPref.', Core.LIGHT_PROFILES);
  add('result.breakdown.', ['harvest', 'design', 'care', 'rules']);
  add('result.verdict.', ['win', 'good', 'weak']);
  add('result.rival.', Core.RIVAL_IDS);
  add('result.medal.', Core.MEDAL_IDS);
  add('rules.issue.', ['hedge', 'quiet', 'productive']);
  add('info.lodgeKind.', ['small', 'medium', 'large']);
  add('plant.stage.', Core.PLANT_STAGES.concat(['withered']));
  add('plant.alert.', ['health', 'drought', 'nutrients', 'lightLow', 'lightHigh', 'withered']);
  add('budget.preset.', ['saving', 'hobby', 'rich', 'custom', 'savingHint', 'hobbyHint', 'richHint', 'customHint']);
  add('campaign.difficulty.', ['easy', 'medium', 'hard']);
  add('campaign.goal.', ['beds', 'harvests', 'design', 'productive', 'tallHedges', 'withered', 'alive', 'insects', 'waterShortageWeeks']);
  add('campaign.result.', ['subtitle', 'success', 'failure']);
  add('campaign.tip.tutorial.', ['build', 'plant', 'grow', 'harvest']);
  add('firstWeek.goal.', Core.FIRST_WEEK_GOAL_KEYS);
  add('firstWeek.tip.', Core.FIRST_WEEK_GOAL_KEYS);
  const scenarioKeys = [];
  for (const id of Core.CAMPAIGN_IDS) {
    scenarioKeys.push(id + '.title', id + '.desc', id + '.tip');
  }
  add('campaign.scenario.', scenarioKeys);
  return keys;
}

function stripHtmlForTextCheck(html) {
  return html
    .replace(/<!doctype[^>]*>/gi, ' ')
    .replace(/<head\b[\s\S]*?<\/head>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<template\b[\s\S]*?<\/template>/gi, ' ')
    .replace(/<\/?[a-zA-Z][^>]*>/g, ' ');
}

function checkDocFile(code) {
  const rel = 'docs/manual.' + code + '.md';
  assert(exists(rel), rel + ' fehlt');
  const text = read(rel);
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  assert(lines[0].trim().indexOf('# ') === 0, rel + ': erste Zeile muss die H1-Überschrift sein');
  const h1 = lines.filter(function (line) { return line.indexOf('# ') === 0; });
  assert(h1.length === 1, rel + ': genau eine H1 erwartet, gefunden ' + h1.length);
  const h2 = lines.filter(function (line) { return line.indexOf('## ') === 0; });
  assert(h2.length === 8, rel + ': genau acht H2-Abschnitte erwartet, gefunden ' + h2.length);
  for (let i = 0; i < 8; i += 1) {
    const prefix = '## ' + (i + 1) + '. ';
    assert(h2[i].indexOf(prefix) === 0, rel + ': H2 ' + (i + 1) + ' muss mit "' + prefix + '" beginnen');
  }
  assert(!lines.some(function (line) { return line.indexOf('### ') === 0; }), rel + ': unerwartete H3-Überschrift');
  for (const token of REQUIRED_DOC_TOKENS) {
    assert(text.indexOf(token) >= 0, rel + ': Pflichtmerkmal fehlt: ' + token);
  }
  const parts = text.split(/^## \d+\. /m);
  assert(parts.length === 9, rel + ': Abschnittsteile konnten nicht gelesen werden');
  for (let s = 1; s < parts.length; s += 1) {
    assert(parts[s].trim().length > 120, rel + ': Abschnitt ' + s + ' ist zu kurz');
  }
  return h2.length + ' Abschnitte';
}

/* ---------- Prüfungen ---------- */

function checkSyntax() {
  section('Syntax');
  const files = [];
  for (const dir of ['src', 'locales', 'scripts', 'tests']) {
    files.push(...listJsFiles(dir));
  }
  files.push('server.js');
  files.push('sw.js');
  files.push('dist/game.min.js');
  const unique = Array.from(new Set(files.filter(function (f) { return f !== 'src/sw.template.js'; }))).sort();
  for (const file of unique) {
    check('Syntax ' + file, function () {
      execFileSync(process.execPath, ['--check', path.join(ROOT, file)], { stdio: 'pipe' });
      return 'ok';
    });
  }
}

function checkVersions() {
  section('Version und Build');
  let version = '';
  check('VERSION ist semantisch', function () {
    version = read('VERSION').trim();
    assert(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version), 'Ungültige Version: ' + version);
    return version;
  });
  if (!version) {
    return;
  }
  check('Versionsnummer in index.html', function () {
    const html = read('index.html');
    const match = /<meta name="app-version" content="([^"]+)">/.exec(html);
    assert(match, 'meta app-version fehlt');
    assert(match[1] === version, 'index.html hat ' + match[1] + ', VERSION ist ' + version);
    return version;
  });
  check('Build-Ausgabe ist aktuell', function () {
    const build = require('./build.js');
    const built = build.buildAll({ write: false });
    assert(built.version === version, 'Build nutzt eine andere Version');
    assert(exists('dist/game.min.js'), 'dist/game.min.js fehlt');
    assert(exists('sw.js'), 'sw.js fehlt');
    assert(read('dist/game.min.js') === built.js, 'dist/game.min.js ist veraltet; bitte node scripts/build.js ausführen');
    assert(read('sw.js') === built.sw, 'sw.js ist veraltet; bitte node scripts/build.js ausführen');
    return Buffer.byteLength(built.js) + ' Bytes';
  });
  check('index.html lädt genau das Bündel', function () {
    const html = read('index.html');
    const scripts = html.match(/<script\b[^>]*>/g) || [];
    assert(scripts.length === 1, 'Genau ein Script-Tag erwartet, gefunden ' + scripts.length);
    assert(/src="dist\/game\.min\.js"/.test(scripts[0]), 'index.html muss dist/game.min.js laden');
    assert(!/\ssrc="(?:src|https?:)/.test(scripts[0]), 'index.html darf weder src/ noch fremde Skripte laden');
    return 'dist/game.min.js';
  });
  check('Build entfernt Kommentare aus dem Bündel', function () {
    const bundle = read('dist/game.min.js');
    assert(bundle.indexOf('/*') < 0 && bundle.indexOf('*/') < 0, 'Kommentarblock im Bündel gefunden');
    assert(!/(^|\n)\s*\/\//.test(bundle), 'Zeilenkommentar im Bündel gefunden');
    assert(!/(^|\n)\s*\n/.test(bundle), 'Leerzeilen im Bündel gefunden');
    return 'ok';
  });
}

function checkLanguages() {
  section('Sprachen');
  let en = null;
  try {
    en = loadEnglish();
  } catch (err) {
    check('Englische Texte lesbar', function () { fail(err.message); });
    return null;
  }
  let de = null;
  try {
    de = loadGermanObject();
  } catch (err) {
    check('Deutsche Texte in src/i18n.js lesbar', function () { fail(err.message); });
  }
  check('Englische Texte sind vollständig', function () {
    const keys = Object.keys(en);
    assert(keys.length > 100, 'Zu wenige englische Schlüssel: ' + keys.length);
    for (const key of keys) {
      validateEnglishValue(key, en[key]);
    }
    return keys.length + ' Schlüssel';
  });
  check('Deutsch in src/i18n.js und locales/de.js gleich', function () {
    assert(de, 'Deutsch nicht lesbar');
    const fileDe = loadLocaleFile('de');
    validateLocale('de', fileDe, en);
    assert(JSON.stringify(fileDe) === JSON.stringify(de), 'locales/de.js weicht von DE in src/i18n.js ab');
    return Object.keys(fileDe).length + ' Schlüssel';
  });
  const locales = {};
  for (const code of LANGS) {
    if (code === 'en') {
      continue;
    }
    check('Sprachdatei ' + code + ' passt zu Englisch', function () {
      assert(exists('locales/' + code + '.js'), 'locales/' + code + '.js fehlt');
      const dict = loadLocaleFile(code);
      validateLocale(code, dict, en);
      locales[code] = dict;
      return Object.keys(dict).length + ' Schlüssel';
    });
  }
  check('Sprachdateien haben Lizenzkopf', function () {
    for (const code of LANGS) {
      if (code === 'en') {
        continue;
      }
      const head = read('locales/' + code + '.js').slice(0, 400);
      assert(head.indexOf('SPDX-License-Identifier: GPL-3.0-only') >= 0, 'locales/' + code + '.js hat keinen SPDX-Kopf');
      assert(head.indexOf('Copyright (c) 2026 Schreber-Manager Contributors') >= 0, 'locales/' + code + '.js hat keinen Copyright-Kopf');
    }
    return '9 Dateien';
  });
  return en;
}

function checkHtmlAndCode(en) {
  section('Texte in HTML und Code');
  if (!en) {
    check('Texte prüfbar', function () { fail('Englische Texte fehlen'); });
    return;
  }
  check('HTML hat keine fest eingebauten sichtbaren Wörter', function () {
    const html = read('index.html');
    const text = stripHtmlForTextCheck(html);
    const matches = text.match(/[\p{L}\p{N}]/gu);
    assert(!matches, 'Sichtbarer Text im HTML gefunden: ' + (matches ? matches.slice(0, 20).join('') : ''));
    return 'nur Symbole und Platzhalter';
  });
  check('HTML enthält keine Inline-Skripte, Inline-Styles oder Event-Attribute', function () {
    const html = read('index.html');
    assert(!/<script\b(?![^>]*\bsrc=)[^>]*>/i.test(html), 'Inline-Script gefunden');
    assert(!/<style\b/i.test(html), 'Style-Block gefunden');
    assert(!/\son[a-z]+\s*=/i.test(html), 'Inline-Event-Attribut gefunden');
    assert(!/\sstyle\s*=/i.test(html), 'style-Attribut gefunden');
    return 'ok';
  });
  check('HTML-Attribute nutzen nur bekannte Sprachschlüssel', function () {
    const html = read('index.html');
    const keys = extractHtmlI18nKeys(html);
    const missing = keys.filter(function (key) { return !Object.prototype.hasOwnProperty.call(en, key); });
    assert(missing.length === 0, 'Unbekannte data-i18n-Schlüssel: ' + Array.from(new Set(missing)).join(', '));
    const staticAria = html.match(/\saria-label="[^"]+"/g) || [];
    assert(staticAria.length === 0, 'Feste aria-label-Texte gefunden: ' + staticAria.join(' '));
    return keys.length + ' Stellen';
  });
  check('Alle Texte aus dem Code stehen im englischen Paket', function () {
    const Core = require('../src/core.js');
    const sources = SRC_KEY_FILES.filter(function (f) { return exists(f); }).map(function (f) { return read(f); });
    const literal = codeLiteralKeys(sources);
    const dynamic = dynamicKeys(Core);
    const all = Array.from(new Set(literal.concat(dynamic)));
    const missing = all.filter(function (key) { return !Object.prototype.hasOwnProperty.call(en, key); });
    assert(missing.length === 0, 'Fehlende englische Schlüssel: ' + missing.join(', '));
    return all.length + ' Schlüssel geprüft';
  });
  check('Update-Hinweis ist im HTML vorbereitet', function () {
    const html = read('index.html');
    assert(/id="update-banner"[^>]*role="status"[^>]*hidden/.test(html), 'Update-Banner fehlt oder ist anfangs nicht versteckt');
    assert(/data-i18n="update\.available"/.test(html), 'Text update.available fehlt im Banner');
    assert(/id="btn-update-reload"[^>]*data-i18n="update\.reload"/.test(html), 'Neu-laden-Knopf update.reload fehlt');
    return 'Banner mit Knopf';
  });
  check('Rückgängig-Knopf ist im HTML vorbereitet', function () {
    const html = read('index.html');
    assert(/id="btn-undo"[^>]*data-i18n="undo\.action"[^>]*hidden/.test(html), 'Rückgängig-Knopf fehlt oder ist anfangs nicht versteckt');
    return 'Knopf im Rundenfeld';
  });
  check('Englische Texte nutzen nur bekannte Platzhalternamen', function () {
    const allowed = new Set(['name', 'count', 'amount', 'crop', 'cell', 'weeks', 'water', 'family', 'percent', 'need', 'points', 'score', 'rank', 'max', 'stored', 'capacity', 'liters', 'temp', 'rain', 'weather', 'next', 'week', 'bedType', 'sun', 'fertility', 'progress', 'health', 'method', 'description', 'structure', 'units', 'from', 'to', 'date', 'language', 'version', 'fee', 'price', 'width', 'height', 'area', 'cost', 'cells', 'kind', 'bed', 'beds', 'planted', 'ready', 'shaded', 'trees', 'day', 'days', 'phase', 'rise', 'set', 'speed', 'seconds', 'time', 'age', 'compost', 'leaves', 'wood', 'chips', 'insects', 'birds', 'value', 'target', 'harvests', 'saved', 'used', 'bought', 'total', 'applied', 'mowings', 'composted', 'woodBeds', 'chipBeds', 'mulched', 'maxCompost', 'maxMaterial', 'seeds', 'sunHours', 'daylight', 'shadePercent', 'start', 'monthly', 'difficulty', 'number', 'title', 'done', 'path', 'type', 'grow', 'sealed', 'leisure', 'tool', 'quality', 'cover', 'day', 'month', 'year', 'item', 'desc', 'slots', 'expenses', 'garden', 'stock', 'names', 'medals', 'earned', 'budget', 'policy', 'weekday', 'tools', 'section', 'items', 'have']);
    for (const key of Object.keys(en)) {
      for (const form of valueForms(en[key])) {
        for (const name of placeholderNames(form)) {
          assert(allowed.has(name), 'Unbekannter Platzhalter {' + name + '} in ' + key);
        }
      }
    }
    return allowed.size + ' Platzhalter erlaubt';
  });
}

async function checkBrowserLanguageModule() {
  section('Sprachmodul im nachgebauten Browser');
  await checkAsync('Start lädt nur die gewählte Sprache, Wechsel nur die neue, Fehler fällt auf Englisch zurück', async function () {
    const loaded = [];
    const consoleErrors = [];
    let failNextLocale = false;
    const documentElement = { lang: 'en', dir: 'ltr' };
    const sandbox = {
      console: {
        error: function () { consoleErrors.push(Array.prototype.join.call(arguments, ' ')); },
        warn: function () { consoleErrors.push(Array.prototype.join.call(arguments, ' ')); }
      },
      Intl: Intl,
      Promise: Promise,
      setTimeout: setTimeout,
      clearTimeout: clearTimeout
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    const head = {
      appendChild: function (script) {
        loaded.push(script.src);
        if (failNextLocale) {
          failNextLocale = false;
          if (typeof script.onerror === 'function') {
            script.onerror();
          }
          return script;
        }
        const rel = script.src;
        const file = path.join(ROOT, rel);
        if (!fs.existsSync(file)) {
          if (typeof script.onerror === 'function') {
            script.onerror();
          }
          return script;
        }
        try {
          vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: rel });
          if (typeof script.onload === 'function') {
            script.onload();
          }
        } catch (err) {
          consoleErrors.push('Laden ' + rel + ': ' + err.message);
          if (typeof script.onerror === 'function') {
            script.onerror();
          }
        }
        return script;
      }
    };
    sandbox.document = {
      documentElement: documentElement,
      head: head,
      createElement: function (tag) {
        return { tagName: String(tag).toUpperCase(), src: '', async: false, onload: null, onerror: null };
      }
    };
    vm.createContext(sandbox);
    vm.runInContext(read('src/i18n.js'), sandbox, { filename: 'src/i18n.js' });
    const i18n = sandbox.SM && sandbox.SM.I18n;
    assert(i18n, 'Sprachmodul wurde nicht geladen');

    let actual = await i18n.setLanguage('de');
    assert(actual === 'de' && i18n.getLanguage() === 'de', 'Deutsch wurde nicht aktiv');
    assert(JSON.stringify(loaded) === JSON.stringify(['locales/de.js']), 'Beim Start wurden andere Dateien geladen: ' + loaded.join(', '));
    assert(documentElement.lang === 'de' && documentElement.dir === 'ltr', 'lang/dir nach Deutsch falsch');
    assert(i18n.t('start.start') === 'Spiel starten', 'Deutscher Text fehlt');

    const afterFirst = loaded.length;
    actual = await i18n.setLanguage('fr');
    assert(actual === 'fr' && i18n.getLanguage() === 'fr', 'Französisch wurde nicht aktiv');
    assert(loaded.length === afterFirst + 1 && loaded[loaded.length - 1] === 'locales/fr.js', 'Beim Wechsel nach Französisch wurde nicht nur die neue Datei geladen: ' + loaded.join(', '));
    assert(i18n.t('start.start') !== 'Spiel starten' && i18n.t('start.start') !== 'Start game', 'Französischer Text fehlt');

    actual = await i18n.setLanguage('en');
    assert(actual === 'en' && i18n.getLanguage() === 'en', 'Englisch wurde nicht aktiv');
    assert(loaded.length === afterFirst + 1, 'Englisch darf keine Datei nachladen');
    assert(documentElement.lang === 'en' && documentElement.dir === 'ltr', 'lang/dir nach Englisch falsch');
    assert(i18n.t('start.start') === 'Start game', 'Englischer Basistext fehlt');
    assert(i18n.t('hud.rulesIssues', { count: 1 }) === '1 open issue', 'Englische Pluralform one falsch');
    assert(i18n.t('hud.rulesIssues', { count: 2 }) === '2 open issues', 'Englische Pluralform other falsch');

    actual = await i18n.setLanguage('ar');
    assert(actual === 'ar' && i18n.getLanguage() === 'ar', 'Arabisch wurde nicht aktiv');
    assert(loaded[loaded.length - 1] === 'locales/ar.js', 'Arabische Datei wurde nicht geladen');
    assert(documentElement.lang === 'ar' && documentElement.dir === 'rtl', 'Arabisch muss lang="ar" und dir="rtl" setzen');
    assert(i18n.t('start.start') !== 'Start game', 'Arabischer Text fehlt');

    const beforeFailure = loaded.length;
    failNextLocale = true;
    actual = await i18n.setLanguage('ja');
    assert(actual === 'en' && i18n.getLanguage() === 'en', 'Fehlerfall muss auf Englisch zurückfallen');
    assert(loaded.length === beforeFailure + 1 && loaded[loaded.length - 1] === 'locales/ja.js', 'Fehlerfall hat die falsche Datei angefordert');
    assert(documentElement.lang === 'en' && documentElement.dir === 'ltr', 'Nach Rückfall müssen lang/dir auf Englisch stehen');
    assert(i18n.t('start.start') === 'Start game', 'Nach Rückfall fehlt der englische Text');

    actual = await i18n.setLanguage('ja');
    assert(actual === 'ja' && i18n.getLanguage() === 'ja', 'Japanisch muss nach einem Fehler erneut ladbar sein');
    assert(loaded[loaded.length - 1] === 'locales/ja.js', 'Japanische Datei wurde beim zweiten Versuch nicht geladen');

    assert(consoleErrors.length === 0, 'Konsolenfehler: ' + consoleErrors.join(' | '));
    return 'Dateien: ' + loaded.join(', ');
  });
}

function checkDocs() {
  section('Anleitungen');
  for (const code of LANGS) {
    check('Anleitung docs/manual.' + code + '.md', function () {
      return checkDocFile(code);
    });
  }
}

function checkPwaFiles() {
  section('PWA und Icons');
  check('manifest.webmanifest ist gültig', function () {
    const manifest = JSON.parse(read('manifest.webmanifest'));
    assert(manifest.name === 'Schreber-Manager by Digiseb', 'manifest.name falsch');
    assert(manifest.short_name === 'Schreber-Manager', 'manifest.short_name falsch');
    assert(manifest.start_url === './' && manifest.scope === './', 'manifest muss start_url und scope relativ halten');
    assert(manifest.display === 'standalone', 'manifest.display muss standalone sein');
    const sizes = new Set();
    for (const icon of manifest.icons) {
      assert(exists(icon.src), 'Manifest-Icon fehlt: ' + icon.src);
      sizes.add(icon.sizes + ':' + icon.purpose);
    }
    assert(sizes.has('192x192:any') && sizes.has('512x512:any') && sizes.has('512x512:maskable'), 'Manifest-Icons unvollständig');
    return '192, 512, maskable';
  });
  check('PNG-Icons haben die erwartete Größe', function () {
    const expected = { 'icons/icon-192.png': 192, 'icons/icon-512.png': 512, 'icons/icon-maskable-512.png': 512, 'icons/apple-touch-icon.png': 180 };
    for (const rel of Object.keys(expected)) {
      assert(exists(rel), rel + ' fehlt');
      const buf = fs.readFileSync(path.join(ROOT, rel));
      assert(buf.slice(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), rel + ' ist kein PNG');
      const width = buf.readUInt32BE(16);
      const height = buf.readUInt32BE(20);
      assert(width === expected[rel] && height === expected[rel], rel + ' hat ' + width + 'x' + height + ' statt ' + expected[rel]);
    }
    return '4 Icons';
  });
  check('index.html bindet Manifest und Icons ein', function () {
    const html = read('index.html');
    assert(/rel="manifest" href="manifest\.webmanifest"/.test(html), 'Manifest-Link fehlt');
    assert(/rel="apple-touch-icon" href="icons\/apple-touch-icon\.png"/.test(html), 'apple-touch-icon fehlt');
    assert(/rel="icon"[^>]*href="icons\/icon-192\.png"/.test(html), 'Favicon fehlt');
    return 'ok';
  });
}

function expectedPrecache() {
  const expected = ['index.html', 'styles.css', 'manifest.webmanifest', 'dist/game.min.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'docs/titelbild.jpg'];
  for (const code of LANGS) {
    expected.push('docs/manual.' + code + '.md');
    if (code !== 'en') {
      expected.push('locales/' + code + '.js');
    }
  }
  return expected;
}

function normalizePath(url) {
  return new URL(url, 'https://example.test/').pathname;
}

function resolvePrecacheFile(item) {
  if (item === './') {
    return 'index.html';
  }
  return String(item).replace(/^\.\//, '');
}

function createServiceWorkerSandbox(swSource) {
  const ORIGIN = 'https://example.test';
  const cachesMap = new Map();
  let online = true;
  let skipWaitingCalls = 0;
  const consoleErrors = [];
  class FakeResponse {
    constructor(body, init) {
      this.body = body;
      this.status = init && init.status ? init.status : 200;
      this.statusText = init && init.statusText ? init.statusText : '';
      this.ok = this.status >= 200 && this.status < 300;
      this.type = init && init.type ? init.type : 'default';
    }
    clone() {
      const copy = new FakeResponse(this.body, { status: this.status, statusText: this.statusText, type: this.type });
      return copy;
    }
  }
  function makeCache(name) {
    if (!cachesMap.has(name)) {
      cachesMap.set(name, new Map());
    }
    const store = cachesMap.get(name);
    return {
      addAll: async function (items) {
        for (const item of items) {
          const rel = resolvePrecacheFile(item);
          if (!fs.existsSync(path.join(ROOT, rel))) {
            throw new Error('Precache-Datei fehlt: ' + item);
          }
          store.set(normalizePath(item), new FakeResponse('file:' + rel, { status: 200, type: 'basic' }));
        }
      },
      match: async function (request) {
        const url = typeof request === 'string' ? request : request.url;
        return store.get(normalizePath(url));
      },
      put: async function (request, response) {
        const url = typeof request === 'string' ? request : request.url;
        store.set(normalizePath(url), response);
      }
    };
  }
  const caches = {
    open: async function (name) {
      return makeCache(name);
    },
    keys: async function () {
      return Array.from(cachesMap.keys());
    },
    delete: async function (name) {
      return cachesMap.delete(name);
    },
    match: async function (request) {
      for (const store of cachesMap.values()) {
        const url = typeof request === 'string' ? request : request.url;
        if (store.has(normalizePath(url))) {
          return store.get(normalizePath(url));
        }
      }
      return undefined;
    }
  };
  async function fakeFetch(request) {
    if (!online) {
      throw new Error('offline');
    }
    return new FakeResponse('network:' + (typeof request === 'string' ? request : request.url), { status: 200, type: 'basic' });
  }
  const handlers = {};
  const sandbox = {
    location: { origin: ORIGIN },
    caches: caches,
    fetch: fakeFetch,
    Response: FakeResponse,
    URL: URL,
    Promise: Promise,
    console: {
      error: function () { consoleErrors.push(Array.prototype.join.call(arguments, ' ')); },
      warn: function () { consoleErrors.push(Array.prototype.join.call(arguments, ' ')); }
    },
    skipWaiting: async function () { skipWaitingCalls += 1; return undefined; },
    clients: { claim: async function () { return undefined; } },
    addEventListener: function (type, handler) {
      handlers[type] = handler;
    }
  };
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(swSource, sandbox, { filename: 'sw.js' });
  return {
    ORIGIN,
    cachesMap,
    handlers,
    consoleErrors,
    FakeResponse,
    setOnline: function (value) { online = value; },
    getSkipWaitingCalls: function () { return skipWaitingCalls; },
    cacheName: function (version, stamp) { return 'parzellen-profi-' + version + '-' + stamp; }
  };
}

async function dispatchFetch(sandbox, request) {
  let responded = null;
  let waited = null;
  const event = {
    request: request,
    respondWith: function (promise) { responded = promise; },
    waitUntil: function (promise) { waited = promise; }
  };
  sandbox.handlers.fetch(event);
  if (responded) {
    await waited;
    return await responded;
  }
  return null;
}

async function checkServiceWorker() {
  section('Service Worker');
  const build = require('./build.js');
  let version = '';
  try {
    version = read('VERSION').trim();
  } catch (err) {
    version = '';
  }
  await checkAsync('sw.js trägt Cache-Version, Build-Stand und listet vorhandene Dateien', async function () {
    const swSource = read('sw.js');
    const match = /var CACHE_VERSION = ("(?:[^"\\]|\\.)*");/.exec(swSource);
    assert(match, 'CACHE_VERSION nicht in sw.js gefunden');
    const cacheVersion = JSON.parse(match[1]);
    assert(cacheVersion === version, 'Cache-Version ' + cacheVersion + ' passt nicht zu VERSION ' + version);
    const stampMatch = /var BUILD_STAMP = ("(?:[^"\\]|\\.)*");/.exec(swSource);
    assert(stampMatch, 'BUILD_STAMP nicht in sw.js gefunden');
    const buildStamp = JSON.parse(stampMatch[1]);
    assert(/^[0-9a-f]{12}$/.test(buildStamp), 'Build-Stand hat ein ungültiges Format: ' + buildStamp);
    assert(/var CACHE_PREFIX = 'parzellen-profi-';/.test(swSource), 'CACHE_PREFIX fehlt in sw.js');
    assert(/var CACHE_NAME = CACHE_PREFIX \+ CACHE_VERSION \+ '-' \+ BUILD_STAMP;/.test(swSource), 'CACHE_NAME enthält nicht Version und Build-Stand');
    const built = build.buildServiceWorker(ROOT);
    assert(built.buildStamp === buildStamp, 'Build-Stand ' + buildStamp + ' passt nicht zum aktuellen Build ' + built.buildStamp);
    assert(swSource === built.sw, 'sw.js entspricht nicht der Vorlage mit aktuellem Build-Stand');
    const listMatch = /var PRECACHE = (\[[\s\S]*?\]);/.exec(swSource);
    assert(listMatch, 'PRECACHE nicht in sw.js gefunden');
    const list = JSON.parse(listMatch[1]);
    const files = list.map(resolvePrecacheFile);
    for (const item of list) {
      const rel = resolvePrecacheFile(item);
      assert(exists(rel), 'Precache-Datei fehlt: ' + item);
    }
    for (const rel of expectedPrecache()) {
      assert(files.indexOf(rel) >= 0, 'Precache enthält ' + rel + ' nicht');
    }
    return list.length + ' Dateien, Version ' + cacheVersion + ', Stand ' + buildStamp;
  });
  await checkAsync('Service Worker: Installation, Alterung und Antworten erfolgreich', async function () {
    const swSource = read('sw.js');
    const list = JSON.parse(/var PRECACHE = (\[[\s\S]*?\]);/.exec(swSource)[1]);
    const stamp = JSON.parse(/var BUILD_STAMP = ("(?:[^"\\]|\\.)*");/.exec(swSource)[1]);
    const sandbox = createServiceWorkerSandbox(swSource);
    sandbox.cachesMap.set('parzellen-profi-0.0.1', new Map());
    assert(typeof sandbox.handlers.install === 'function' && typeof sandbox.handlers.activate === 'function' && typeof sandbox.handlers.fetch === 'function' && typeof sandbox.handlers.message === 'function', 'Service-Worker-Ereignisse fehlen');
    let waited = null;
    sandbox.handlers.install({ waitUntil: function (promise) { waited = promise; } });
    await waited;
    const cacheName = sandbox.cacheName(version, stamp);
    assert(sandbox.cachesMap.has(cacheName), 'Installation hat den Cache ' + cacheName + ' nicht angelegt');
    assert(sandbox.cachesMap.get(cacheName).size === list.length, 'Cache enthält ' + sandbox.cachesMap.get(cacheName).size + ' statt ' + list.length + ' Einträge');
    assert(sandbox.getSkipWaitingCalls() === 0, 'Neuer Service Worker darf nicht von selbst uebernehmen, bevor der Nutzer neu laden will');
    sandbox.handlers.message({ data: { type: 'SKIP_WAITING' } });
    await Promise.resolve();
    assert(sandbox.getSkipWaitingCalls() === 1, 'SKIP_WAITING-Botschaft schaltet den neuen Service Worker nicht frei');
    waited = null;
    sandbox.handlers.activate({ waitUntil: function (promise) { waited = promise; } });
    await waited;
    assert(!sandbox.cachesMap.has('parzellen-profi-0.0.1'), 'Alter Cache wurde nicht gelöscht');
    assert(sandbox.cachesMap.has(cacheName), 'Aktueller Cache fehlt nach Activation');

    sandbox.setOnline(true);
    let response = await dispatchFetch(sandbox, { method: 'GET', url: sandbox.ORIGIN + '/index.html', mode: 'navigate' });
    assert(response && response.ok && response.status === 200, 'Online-Antwort für index.html ist nicht erfolgreich');
    assert(response.body === 'network:' + sandbox.ORIGIN + '/index.html', 'HTML muss zuerst aus dem Netz kommen, erhalten: ' + response.body);
    assert(sandbox.cachesMap.get(cacheName).get('/index.html').body === response.body, 'Netz-HTML wurde nicht im Cache abgelegt');

    sandbox.setOnline(false);
    response = await dispatchFetch(sandbox, { method: 'GET', url: sandbox.ORIGIN + '/index.html', mode: 'navigate' });
    assert(response && response.ok && response.status === 200, 'Offline-Antwort für index.html ist nicht erfolgreich');
    assert(response.body === 'network:' + sandbox.ORIGIN + '/index.html', 'Offline muss die zuletzt aus dem Netz geladene HTML-Seite liefern');
    response = await dispatchFetch(sandbox, { method: 'GET', url: sandbox.ORIGIN + '/eine/andere/route', mode: 'navigate' });
    assert(response && response.ok && response.status === 200, 'Offline-Rückfall auf index.html funktioniert nicht');
    response = await dispatchFetch(sandbox, { method: 'GET', url: sandbox.ORIGIN + '/nicht-im-cache.js', mode: 'cors' });
    assert(response && !response.ok && response.status === 503, 'Offline-Anfrage ohne Cache muss 503 liefern');

    const ignored = await dispatchFetch(sandbox, { method: 'GET', url: 'https://fremd.example/app.js', mode: 'cors' });
    assert(ignored === null, 'Fremde Quelle darf nicht vom Service Worker beantwortet werden');
    const post = await dispatchFetch(sandbox, { method: 'POST', url: sandbox.ORIGIN + '/index.html', mode: 'navigate' });
    assert(post === null, 'POST darf nicht vom Service Worker beantwortet werden');

    sandbox.setOnline(true);
    response = await dispatchFetch(sandbox, { method: 'GET', url: sandbox.ORIGIN + '/extra.js', mode: 'cors' });
    assert(response && response.ok, 'Online-Anfrage ohne Cache ist fehlgeschlagen');
    assert(sandbox.cachesMap.get(cacheName).has('/extra.js'), 'Online-Antwort wurde nicht in den Cache gelegt');
    assert(sandbox.consoleErrors.length === 0, 'Konsolenfehler im Service Worker: ' + sandbox.consoleErrors.join(' | '));
    return 'Cache ' + cacheName + ', ' + list.length + ' Einträge, HTML netz-zuerst, Offline-Rückfall ok';
  });
}

function checkServerSafety() {
  section('Server');
  check('Server erlaubt nur öffentliche Dateien', function () {
    const server = require('../server.js');
    assert(server.resolvePublic('/') && server.resolvePublic('/') !== null, '/ muss erlaubt sein');
    assert(server.resolvePublic('/index.html'), '/index.html muss erlaubt sein');
    assert(server.resolvePublic('/locales/de.js'), '/locales/de.js muss erlaubt sein');
    assert(server.resolvePublic('/docs/manual.en.md'), '/docs/manual.en.md muss erlaubt sein');
    assert(server.resolvePublic('/docs/titelbild.jpg'), '/docs/titelbild.jpg muss erlaubt sein');
    assert(server.resolvePublic('/icons/icon-192.png'), '/icons/icon-192.png muss erlaubt sein');
    assert(server.resolvePublic('/dist/game.min.js'), '/dist/game.min.js muss erlaubt sein');
    for (const blocked of ['/server.js', '/scripts/check.js', '/src/core.js', '/tests/logic.test.js', '/../server.js', '/%2e%2e/server.js', '/locales/../server.js', '/.git/config', '/README.md', '/VERSION', '/locales/en.js', '/icons/other.png', '/docs/../server.js', '/foo/bar']) {
      assert(server.resolvePublic(blocked) === null, 'Pfad muss blockiert sein: ' + blocked);
    }
    const headers = server.SECURITY_HEADERS;
    assert(/default-src 'self'/.test(headers['Content-Security-Policy']), 'CSP ohne default-src self');
    assert(headers['Content-Security-Policy'].indexOf('unsafe-inline') < 0, 'CSP enthält unsafe-inline');
    assert(headers['Content-Security-Policy'].indexOf('http:') < 0 && headers['Content-Security-Policy'].indexOf('https:') < 0, 'CSP erlaubt fremde Quellen');
    assert(headers['X-Content-Type-Options'] === 'nosniff', 'nosniff fehlt');
    assert(/no-cache/.test(headers['Cache-Control']), 'Cache-Control no-cache fehlt');
    return 'Whitelist und Kopfzeilen ok';
  });
}

function checkLicenses() {
  section('Lizenz und Köpfe');
  check('Lizenzdatei enthält GPL v3', function () {
    const license = read('LICENSE');
    assert(license.indexOf('GNU GENERAL PUBLIC LICENSE') >= 0, 'GPL-Text fehlt');
    assert(license.indexOf('Version 3, 29 June 2007') >= 0, 'Falsche GPL-Version');
    assert(license.length > 30000, 'Lizenztext wirkt unvollständig');
    return Math.round(license.length / 1024) + ' KiB';
  });
  check('Quelldateien tragen Copyright und SPDX-Kennung', function () {
    const files = ['index.html', 'styles.css', 'server.js', 'src/core.js', 'src/storage.js', 'src/i18n.js', 'src/render.js', 'src/app.js', 'src/sw.template.js', 'scripts/build.js', 'scripts/check.js', 'scripts/gen-icons.js'];
    for (const dir of ['locales', 'tests']) {
      for (const rel of fs.readdirSync(path.join(ROOT, dir))) {
        if (rel.endsWith('.js')) {
          files.push(dir + '/' + rel);
        }
      }
    }
    for (const name of fs.readdirSync(path.join(ROOT, '.github', 'workflows'))) {
      if (name.endsWith('.yml') || name.endsWith('.yaml')) {
        files.push('.github/workflows/' + name);
      }
    }
    for (const file of files) {
      assert(exists(file), file + ' fehlt');
      const head = read(file).slice(0, 700);
      assert(head.indexOf('SPDX-License-Identifier: GPL-3.0-only') >= 0, file + ': SPDX-Kennung fehlt im Kopf');
      assert(head.indexOf('Copyright (c) 2026 Schreber-Manager Contributors') >= 0, file + ': Copyright-Zeile fehlt im Kopf');
    }
    return files.length + ' Dateien';
  });
}

async function main() {
  checkLicenses();
  checkSyntax();
  checkVersions();
  const en = checkLanguages();
  checkHtmlAndCode(en);
  await checkBrowserLanguageModule();
  checkDocs();
  checkPwaFiles();
  await checkServiceWorker();
  checkServerSafety();

  let lastSection = '';
  let passed = 0;
  let failed = 0;
  for (const result of results) {
    if (result.section !== lastSection) {
      process.stdout.write('\n[' + result.section + ']\n');
      lastSection = result.section;
    }
    if (result.ok) {
      passed += 1;
      process.stdout.write('  OK   ' + result.name + (result.detail ? ' – ' + result.detail : '') + '\n');
    } else {
      failed += 1;
      process.stdout.write('  FEHL ' + result.name + ' – ' + result.detail + '\n');
    }
  }
  process.stdout.write('\nZusammenfassung: ' + passed + ' Prüfungen bestanden, ' + failed + ' fehlgeschlagen.\n');
  if (failed > 0) {
    process.stdout.write('Prüfung fehlgeschlagen.\n');
    process.exitCode = 1;
  } else {
    process.stdout.write('Prüfung bestanden.\n');
  }
}

main().catch(function (err) {
  process.stdout.write('Prüfskript abgebrochen: ' + (err && err.stack ? err.stack : String(err)) + '\n');
  process.exitCode = 1;
});
