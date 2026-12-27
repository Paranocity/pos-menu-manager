/* POS Menu Manager service worker — offline app shell only.
   Precaches the static shell (HTML/CSS/JS/manifest/icons) so the app
   opens with no network after the first load. There is no API and no
   sync: all data lives in localStorage on this device, untouched by
   this worker. Moving data between devices is the backup JSON file
   (Admin > Data). Bump CACHE_NAME when the shell list changes; the
   stale-while-revalidate fetch below refreshes cached files in the
   background, so updates apply on the next load. */
"use strict";

const CACHE_NAME = "pos-menu-manager-v1";
const SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

const isShellPath = (pathname) =>
  SHELL.some((entry) => pathname.endsWith(entry.replace("./", "/")));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Stale-while-revalidate: serve the cached shell instantly (works
  // offline), refresh it from the network in the background.
  const network = fetch(request).then((response) => {
    if (response.ok && isShellPath(url.pathname)) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
    }
    return response;
  });
  event.waitUntil(network.catch(() => { /* offline: cache already served */ }));
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) =>
      cached || network.catch(() =>
        request.mode === "navigate"
          ? caches.match("./index.html")
          : Response.error()))
  );
});
