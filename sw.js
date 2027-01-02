/*
 * Schreber-Manager – Service Worker (Vorlage; der Build setzt Version, Build-Stand und Dateiliste ein)
 * Copyright (c) 2026 Schreber-Manager Contributors
 * SPDX-License-Identifier: GPL-3.0-only
 */
'use strict';

var CACHE_VERSION = "1.2.0";
var BUILD_STAMP = "8735b6fd26a2";
var PRECACHE = ["./","./index.html","./styles.css","./manifest.webmanifest","./dist/game.min.js","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable-512.png","./icons/apple-touch-icon.png","./docs/titelbild.jpg","./docs/manual.en.md","./locales/de.js","./docs/manual.de.md","./locales/fr.js","./docs/manual.fr.md","./locales/es.js","./docs/manual.es.md","./locales/it.js","./docs/manual.it.md","./locales/pl.js","./docs/manual.pl.md","./locales/tr.js","./docs/manual.tr.md","./locales/ru.js","./docs/manual.ru.md","./locales/ja.js","./docs/manual.ja.md","./locales/ar.js","./docs/manual.ar.md"];
var CACHE_PREFIX = 'parzellen-profi-';
var CACHE_NAME = CACHE_PREFIX + CACHE_VERSION + '-' + BUILD_STAMP;

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(PRECACHE);
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE_NAME;
      }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function isHtmlRequest(request, url) {
  if (request.mode === 'navigate') {
    return true;
  }
  var accept = request.headers && typeof request.headers.get === 'function' ? (request.headers.get('accept') || '') : '';
  if (accept.indexOf('text/html') >= 0) {
    return true;
  }
  return url.pathname === '/' || /\/index\.html$/.test(url.pathname);
}

function networkFirstHtml(request, cache) {
  return fetch(request).then(function (response) {
    if (response && response.ok && response.type === 'basic') {
      cache.put('./index.html', response.clone());
    }
    return response;
  }).catch(function () {
    return cache.match('./index.html', { ignoreSearch: true }).then(function (cached) {
      if (cached) {
        return cached;
      }
      return cache.match(request, { ignoreSearch: true }).then(function (byRequest) {
        if (byRequest) {
          return byRequest;
        }
        return new Response('', { status: 503, statusText: 'Offline' });
      });
    });
  });
}

function cacheFirst(request, cache) {
  return cache.match(request, { ignoreSearch: true }).then(function (cached) {
    if (cached) {
      return cached;
    }
    return fetch(request).then(function (response) {
      if (response && response.ok && response.type === 'basic') {
        var copy = response.clone();
        cache.put(request, copy);
      }
      return response;
    }).catch(function () {
      return new Response('', { status: 503, statusText: 'Offline' });
    });
  });
}

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') {
    return;
  }
  var url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }
  event.respondWith(
    caches.open(CACHE_NAME).then(function (cache) {
      if (isHtmlRequest(request, url)) {
        return networkFirstHtml(request, cache);
      }
      return cacheFirst(request, cache);
    })
  );
});
