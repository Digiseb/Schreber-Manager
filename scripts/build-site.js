/*
 * Schreber-Manager – baut das Upload-Verzeichnis für Freebuff Sites
 * Copyright (c) 2026 Schreber-Manager Contributors
 * SPDX-License-Identifier: GPL-3.0-only
 *
 * Kopiert nur die öffentlichen Dateien nach site-dist/ und baut vorher
 * Bündel und Service Worker neu. Aufruf: node scripts/build-site.js
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const build = require('./build.js');

const ROOT = path.join(__dirname, '..');
const OUT = 'site-dist';
const ICONS = ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
const BASE_FILES = [
  'index.html',
  'styles.css',
  'manifest.webmanifest',
  'sw.js',
  'dist/game.min.js',
  'docs/titelbild.jpg',
  'LICENSE'
];

function publicFiles() {
  const files = BASE_FILES.slice();
  for (const icon of ICONS) {
    files.push('icons/' + icon);
  }
  for (const code of build.LANGS) {
    if (code !== 'en') {
      files.push('locales/' + code + '.js');
    }
    files.push('docs/manual.' + code + '.md');
  }
  return files;
}

function buildSite(root) {
  const base = root || ROOT;
  const outDir = path.join(base, OUT);
  const result = build.buildAll({ root: base, write: true });
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  const files = publicFiles();
  for (const rel of files) {
    const src = path.join(base, rel);
    if (!fs.existsSync(src)) {
      throw new Error('Öffentliche Datei fehlt: ' + rel);
    }
    const dest = path.join(outDir, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
  return { version: result.version, files: files, outDir: outDir };
}

if (require.main === module) {
  const result = buildSite();
  process.stdout.write('Site-Build fertig: Version ' + result.version + ', ' + result.files.length + ' Dateien in ' + OUT + '/.\n');
}

module.exports = { OUT, BASE_FILES, ICONS, publicFiles, buildSite };
