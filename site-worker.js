/*
 * Schreber-Manager – Worker für Freebuff Sites (nur öffentliche Dateien, sichere Kopfzeilen)
 * Copyright (c) 2026 Schreber-Manager Contributors
 * SPDX-License-Identifier: GPL-3.0-only
 */
'use strict';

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

function textResponse(status, text, extra) {
  return new Response(text, {
    status: status,
    headers: Object.assign({}, SECURITY_HEADERS, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache'
    }, extra || {})
  });
}

export default {
  async fetch(request, env) {
    const method = request.method || 'GET';
    if (method !== 'GET' && method !== 'HEAD') {
      return textResponse(405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
    }
    let pathname;
    try {
      pathname = new URL(request.url).pathname;
    } catch (err) {
      return textResponse(400, 'Bad Request');
    }
    const entry = resolvePublic(pathname);
    if (!entry) {
      return textResponse(404, 'Not Found');
    }
    const assetUrl = new URL(request.url);
    assetUrl.pathname = '/' + entry.file;
    assetUrl.search = '';
    let assetResponse;
    try {
      assetResponse = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: 'GET' }));
    } catch (err) {
      return textResponse(404, 'Not Found');
    }
    if (!assetResponse || !assetResponse.ok) {
      return textResponse(404, 'Not Found');
    }
    const headers = new Headers(assetResponse.headers);
    for (const name of Object.keys(SECURITY_HEADERS)) {
      headers.set(name, SECURITY_HEADERS[name]);
    }
    headers.set('Content-Type', entry.type);
    headers.set('Cache-Control', 'no-cache');
    return new Response(method === 'HEAD' ? null : assetResponse.body, {
      status: 200,
      headers: headers
    });
  }
};
