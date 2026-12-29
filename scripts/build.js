/*
 * Schreber-Manager – Build ohne Zusatzpakete
 * Copyright (c) 2026 Schreber-Manager Contributors
 * SPDX-License-Identifier: GPL-3.0-only
 *
 * bündelt die Browser-Skripte in dist/game.min.js, entfernt Kommentare und
 * überflüssige Leerzeichen und schreibt Version und Build-Stand in sw.js.
 * Aufruf: node scripts/build.js
 */
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const BUNDLE_FILES = ['core.js', 'storage.js', 'i18n.js', 'render.js', 'app.js'];
const BASE_PRECACHE = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './dist/game.min.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './docs/titelbild.jpg'
];
const LANGS = ['en', 'de', 'fr', 'es', 'it', 'pl', 'tr', 'ru', 'ja', 'ar'];

function readVersion(root) {
  const version = fs.readFileSync(path.join(root || ROOT, 'VERSION'), 'utf8').trim();
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) {
    throw new Error('VERSION ist keine gültige semantische Version: ' + version);
  }
  return version;
}

function isWordChar(ch) {
  return /[A-Za-z0-9_$]/.test(ch);
}

function isRegexPrefix(prevChar, prevWord) {
  if (prevChar === '') {
    return true;
  }
  if ('([{,;:=!?&|+-*%^~<>'.indexOf(prevChar) >= 0) {
    return true;
  }
  return /^(return|typeof|case|in|of|new|delete|void|throw|else|do|yield|await)$/.test(prevWord);
}

/*
 * Entfernt Kommentare und überflüssige Leerzeichen. Zeichenketten, Template-
 * Literale und Reguläre Ausdrücke bleiben unverändert. Zeilenumbrüche bleiben
 * erhalten, damit die automatische Semikolon-Einfügung sicher bleibt.
 */
function minifyJs(source) {
  let out = '';
  let i = 0;
  let prevChar = '';
  let prevWord = '';
  const n = source.length;

  while (i < n) {
    const ch = source[i];
    const next = source[i + 1];

    if (ch === '/' && next === '/') {
      i += 2;
      while (i < n && source[i] !== '\n') {
        i += 1;
      }
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) {
        i += 1;
      }
      i += 2;
      out += ' ';
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      out += ch;
      i += 1;
      while (i < n) {
        const c = source[i];
        out += c;
        if (c === '\\') {
          i += 1;
          if (i < n) {
            out += source[i];
            i += 1;
          }
          continue;
        }
        i += 1;
        if (c === quote) {
          break;
        }
      }
      prevChar = quote;
      prevWord = '';
      continue;
    }
    if (ch === '`') {
      out += ch;
      i += 1;
      let depth = 0;
      while (i < n) {
        const c = source[i];
        out += c;
        if (c === '\\') {
          i += 1;
          if (i < n) {
            out += source[i];
            i += 1;
          }
          continue;
        }
        if (c === '$' && source[i + 1] === '{') {
          depth += 1;
          out += source[i + 1];
          i += 2;
          continue;
        }
        if (c === '}' && depth > 0) {
          depth -= 1;
        }
        i += 1;
        if (c === '`' && depth === 0) {
          break;
        }
      }
      prevChar = '`';
      prevWord = '';
      continue;
    }
    if (ch === '/' && isRegexPrefix(prevChar, prevWord)) {
      out += ch;
      i += 1;
      let inClass = false;
      while (i < n) {
        const c = source[i];
        out += c;
        if (c === '\\') {
          i += 1;
          if (i < n) {
            out += source[i];
            i += 1;
          }
          continue;
        }
        i += 1;
        if (c === '[') {
          inClass = true;
        } else if (c === ']') {
          inClass = false;
        } else if (c === '/' && !inClass) {
          break;
        }
      }
      while (i < n && /[a-z]/i.test(source[i])) {
        out += source[i];
        i += 1;
      }
      prevChar = '/';
      prevWord = '';
      continue;
    }
    if (/\s/.test(ch)) {
      if (ch === '\n') {
        if (out.length > 0 && out[out.length - 1] !== '\n') {
          out += '\n';
        }
        i += 1;
        continue;
      }
      const last = out[out.length - 1];
      if (last && last !== ' ' && last !== '\n') {
        out += ' ';
      }
      i += 1;
      while (i < n && /[ \t\r]/.test(source[i])) {
        i += 1;
      }
      continue;
    }
    if (isWordChar(ch)) {
      let word = '';
      while (i < n && isWordChar(source[i])) {
        out += source[i];
        word += source[i];
        i += 1;
      }
      prevWord = word;
      prevChar = 'w';
      continue;
    }
    out += ch;
    prevChar = ch;
    if (ch !== ')' && ch !== ']' && ch !== '}') {
      prevWord = '';
    }
    i += 1;
  }

  return out
    .split('\n')
    .map(function (line) { return line.replace(/[ \t]+$/g, '').replace(/^[ \t]+/g, ''); })
    .filter(function (line) { return line.length > 0; })
    .join('\n') + '\n';
}

function buildBundle(root) {
  const base = root || ROOT;
  const parts = BUNDLE_FILES.map(function (file) {
    const source = fs.readFileSync(path.join(base, 'src', file), 'utf8');
    return minifyJs(source);
  });
  return parts.join('');
}

function precacheList(base) {
  const list = BASE_PRECACHE.slice();
  for (const code of LANGS) {
    if (code !== 'en' && fs.existsSync(path.join(base, 'locales', code + '.js'))) {
      list.push('./locales/' + code + '.js');
    }
    if (fs.existsSync(path.join(base, 'docs', 'manual.' + code + '.md'))) {
      list.push('./docs/manual.' + code + '.md');
    }
  }
  return list;
}

function resolvePrecacheFile(item) {
  return item === './' ? 'index.html' : item.replace(/^\.\//, '');
}

function computeBuildStamp(base, version, list, bundle) {
  const hash = crypto.createHash('sha256');
  hash.update('version:' + version + '\n');
  for (const item of list) {
    const rel = resolvePrecacheFile(item);
    hash.update(rel + '\n');
    if (rel === 'dist/game.min.js' && typeof bundle === 'string') {
      hash.update(bundle);
    } else {
      hash.update(fs.readFileSync(path.join(base, rel)));
    }
    hash.update('\n');
  }
  return hash.digest('hex').slice(0, 12);
}

function buildServiceWorker(root, js) {
  const base = root || ROOT;
  const version = readVersion(base);
  const template = fs.readFileSync(path.join(base, 'src', 'sw.template.js'), 'utf8');
  const list = precacheList(base);
  const bundle = typeof js === 'string' ? js : buildBundle(base);
  const buildStamp = computeBuildStamp(base, version, list, bundle);
  const sw = template
    .replace('__CACHE_VERSION__', JSON.stringify(version))
    .replace('__BUILD_STAMP__', JSON.stringify(buildStamp))
    .replace('__PRECACHE__', JSON.stringify(list));
  return { version, buildStamp, sw, precache: list };
}

function buildAll(options) {
  const opts = options || {};
  const base = opts.root || ROOT;
  const js = buildBundle(base);
  const built = buildServiceWorker(base, js);
  if (opts.write !== false) {
    fs.writeFileSync(path.join(base, 'dist', 'game.min.js'), js);
    fs.writeFileSync(path.join(base, 'sw.js'), built.sw);
  }
  return { version: built.version, buildStamp: built.buildStamp, js, sw: built.sw, precache: built.precache };
}

if (require.main === module) {
  const result = buildAll({ write: true });
  process.stdout.write('Build fertig: Version ' + result.version + ', Stand ' + result.buildStamp + ', dist/game.min.js ' + Buffer.byteLength(result.js) + ' Bytes, ' + result.precache.length + ' Dateien im Cache.\n');
}

module.exports = { BUNDLE_FILES, LANGS, readVersion, minifyJs, buildBundle, precacheList, computeBuildStamp, buildServiceWorker, buildAll };
