"use strict";

const cachePrefix = "beauty-express:" + self.registration.scope + ":";
const cacheName = cachePrefix + "v1";
const appPath = new URL(self.registration.scope).pathname;
const shell = [
  "./", "./index.html", "./manifest.webmanifest", "./icon-192.png",
  "./icon-512.png", "./icon-maskable.png", "./apple-touch-icon.png"
];
const assets = new Set(shell.map((path) => new URL(path, self.registration.scope).href));

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(shell)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(cachePrefix) && key !== cacheName).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate" && (url.pathname === appPath || url.pathname === appPath + "index.html")) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      try {
        const response = await fetch(request);
        if (response.ok) {
          await cache.put("./", response.clone());
          return response;
        }
        return (await cache.match("./")) || response;
      } catch {
        return (await cache.match("./")) || Response.error();
      }
    })());
  } else if (assets.has(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(request)) || fetch(request);
    })());
  }
});
