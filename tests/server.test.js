/*
 * Schreber-Manager – Tests für den statischen Server und seine Schutz-Kopfzeilen
 * Copyright (c) 2026 Schreber-Manager Contributors
 * SPDX-License-Identifier: GPL-3.0-only
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../server.js');

let server;
let base;

test.before(async () => {
  server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  base = 'http://127.0.0.1:' + address.port;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('Startseite wird mit sicheren Kopfzeilen ausgeliefert', async () => {
  const res = await fetch(base + '/');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /^text\/html/);
  const csp = res.headers.get('content-security-policy');
  assert.ok(csp.includes("default-src 'self'"));
  assert.ok(csp.includes("script-src 'self'"));
  assert.ok(!csp.includes('unsafe-inline'));
  assert.ok(!csp.includes('http:') && !csp.includes('https:'));
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
  assert.match(res.headers.get('cache-control'), /no-cache/);
  const html = await res.text();
  assert.ok(html.includes('dist/game.min.js'));
});

test('Service Worker wird mit no-cache ausgeliefert', async () => {
  const res = await fetch(base + '/sw.js');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /javascript/);
  assert.equal(res.headers.get('cache-control'), 'no-cache');
  const text = await res.text();
  assert.ok(text.includes('CACHE_VERSION'));
});

test('Öffentliche Dateien sind erreichbar, interne Dateien nicht', async () => {
  for (const pathname of ['/styles.css', '/manifest.webmanifest', '/dist/game.min.js', '/locales/de.js', '/docs/manual.en.md', '/docs/titelbild.jpg', '/icons/icon-192.png', '/LICENSE']) {
    const res = await fetch(base + pathname);
    assert.equal(res.status, 200, pathname);
    await res.arrayBuffer();
  }
  const blocked = ['/server.js', '/scripts/check.js', '/src/core.js', '/tests/logic.test.js', '/../server.js', '/%2e%2e/server.js', '/locales/../server.js', '/.git/config', '/README.md', '/VERSION', '/locales/en.js', '/icons/andere.png', '/.github/workflows/check.yml'];
  for (const pathname of blocked) {
    const res = await fetch(base + pathname);
    assert.equal(res.status, 404, pathname);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    await res.arrayBuffer();
  }
});

test('Nur GET und HEAD sind erlaubt', async () => {
  const post = await fetch(base + '/', { method: 'POST' });
  assert.equal(post.status, 405);
  assert.equal(post.headers.get('allow'), 'GET, HEAD');
  await post.arrayBuffer();
  const head = await fetch(base + '/index.html', { method: 'HEAD' });
  assert.equal(head.status, 200);
  const body = await head.text();
  assert.equal(body, '');
});
