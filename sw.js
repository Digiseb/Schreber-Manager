/*
 * Schreber-Manager – Service Worker (Vorlage; der Build setzt Version und Dateiliste ein)
 * Copyright (c) 2026 Schreber-Manager Contributors
 * SPDX-License-Identifier: GPL-3.0-only
 */
'use strict';

var CACHE_VERSION = "1.0.0";
var PRECACHE = ["./","./index.html","./styles.css","./manifest.webmanifest","./dist/game.min.js","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable-512.png","./icons/apple-touch-icon.png","./docs/manual.en.md","./locales/de.js","./docs/manual.de.md","./locales/fr.js","./docs/manual.fr.md","./locales/es.js","./docs/manual.es.md","./locales/it.js","./docs/manual.it.md","./locales/pl.js","./docs/manual.pl.md","./locales/tr.js","./docs/manual.tr.md","./locales/ru.js","./docs/manual.ru.md","./locales/ja.js","./docs/manual.ja.md","./locales/ar.js","./docs/manual.ar.md"];
var CACHE_NAME = 'parzellen-profi-' + CACHE_VERSION;

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(PRECACHE);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key.indexOf('parzellen-profi-') === 0 && key !== CACHE_NAME;
      }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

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
          if (request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('', { status: 503, statusText: 'Offline' });
        });
      });
    })
  );
});
