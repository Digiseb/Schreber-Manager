/*
 * Schreber-Manager – kleiner statischer Server (nur Node-Bordmodule)
 * Copyright (c) 2026 Schreber-Manager Contributors
 * SPDX-License-Identifier: GPL-3.0-only
 *
 * Aufruf: node server.js       (Port über PORT änderbar, Standard 3000)
 * Liefert nur die öffentlichen Dateien aus und setzt sichere Kopfzeilen.
 */
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const LANGS = ['en', 'de', 'fr', 'es', 'it', 'pl', 'tr', 'ru', 'ja', 'ar'];
const ICONS = ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
const ROOT_FILES = {
  '/': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/index.html': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/styles.css': { file: 'styles.css', type: 'text/css; charset=utf-8' },
  '/manifest.webmanifest': { file: 'manifest.webmanifest', type: 'application/manifest+json; charset=utf-8' },
  '/sw.js': { file: 'sw.js', type: 'text/javascript; charset=utf-8' },
  '/LICENSE': { file: 'LICENSE', type: 'text/plain; charset=utf-8' }
};

const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Cache-Control': 'no-cache'
};

/*
 * Bildet einen URL-Pfad auf eine erlaubte Datei ab. Alles, was nicht in der
 * kleinen Liste steht, wird abgelehnt. So bleiben server.js, scripts/, tests/,
 * .github/ und andere interne Dateien unerreichbar; Pfadausbrüche scheitern.
 */
function resolvePublic(pathname) {
  if (typeof pathname !== 'string' || pathname.length === 0 || pathname.length > 300) {
    return null;
  }
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch (err) {
    return null;
  }
  if (decoded.indexOf('\0') >= 0 || decoded.indexOf('\\') >= 0) {
    return null;
  }
  const parts = decoded.split('/');
  for (const part of parts) {
    if (part === '..' || part === '.') {
      return null;
    }
  }
  if (ROOT_FILES[decoded]) {
    return ROOT_FILES[decoded];
  }
  if (decoded === '/dist/game.min.js') {
    return { file: 'dist/game.min.js', type: 'text/javascript; charset=utf-8' };
  }
  if (decoded === '/docs/titelbild.jpg') {
    return { file: 'docs/titelbild.jpg', type: 'image/jpeg' };
  }
  let match = /^\/locales\/([a-z]{2})\.js$/.exec(decoded);
  if (match && match[1] !== 'en' && LANGS.indexOf(match[1]) >= 0) {
    return { file: 'locales/' + match[1] + '.js', type: 'text/javascript; charset=utf-8' };
  }
  match = /^\/docs\/manual\.([a-z]{2})\.md$/.exec(decoded);
  if (match && LANGS.indexOf(match[1]) >= 0) {
    return { file: 'docs/manual.' + match[1] + '.md', type: 'text/markdown; charset=utf-8' };
  }
  match = /^\/icons\/([a-z0-9-]+\.png)$/.exec(decoded);
  if (match && ICONS.indexOf(match[1]) >= 0) {
    return { file: 'icons/' + match[1], type: 'image/png' };
  }
  return null;
}

function send(res, status, headers, body, method) {
  const allHeaders = Object.assign({}, SECURITY_HEADERS, headers);
  res.writeHead(status, allHeaders);
  if (method === 'HEAD') {
    res.end();
  } else {
    res.end(body);
  }
}

function createServer() {
  return http.createServer(function (req, res) {
    const method = req.method || 'GET';
    if (method !== 'GET' && method !== 'HEAD') {
      send(res, 405, { 'Content-Type': 'text/plain; charset=utf-8', Allow: 'GET, HEAD' }, 'Method Not Allowed', method);
      return;
    }
    let pathname;
    try {
      pathname = new URL(req.url, 'http://localhost').pathname;
    } catch (err) {
      send(res, 400, { 'Content-Type': 'text/plain; charset=utf-8' }, 'Bad Request', method);
      return;
    }
    const entry = resolvePublic(pathname);
    if (!entry) {
      send(res, 404, { 'Content-Type': 'text/plain; charset=utf-8' }, 'Not Found', method);
      return;
    }
    const filePath = path.join(ROOT, entry.file);
    const relative = path.relative(ROOT, filePath);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      send(res, 404, { 'Content-Type': 'text/plain; charset=utf-8' }, 'Not Found', method);
      return;
    }
    fs.readFile(filePath, function (err, data) {
      if (err) {
        send(res, 404, { 'Content-Type': 'text/plain; charset=utf-8' }, 'Not Found', method);
        return;
      }
      const headers = { 'Content-Type': entry.type, 'Cache-Control': 'no-cache' };
      send(res, 200, headers, data, method);
    });
  });
}

function start() {
  const port = Number(process.env.PORT) || 3000;
  const host = process.env.HOST || '0.0.0.0';
  const server = createServer();
  server.listen(port, host, function () {
    process.stdout.write('Schreber-Manager läuft auf http://localhost:' + port + '\n');
  });
  return server;
}

if (require.main === module) {
  start();
}

module.exports = { createServer, resolvePublic, SECURITY_HEADERS };
