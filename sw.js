/* Tasky service worker — offline app shell caching */
const CACHE = "tasky-v3.9.2";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png",
  "./favicon.png"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  // Navigations (including share-target / shortcut URLs with query strings):
  // serve the cached app shell, ignoring the query string, so they work offline.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).catch(() =>
        caches.match(req, { ignoreSearch: true }).then(c => c || caches.match("./index.html"))
      )
    );
    return;
  }
  // Cache-first for our own assets, with network fallback + runtime caching.
  e.respondWith(
    caches.match(req).then(cached => {
      if (cached) return cached;
      return fetch(req).then(resp => {
        try {
          const copy = resp.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        } catch (_) {}
        return resp;
      }).catch(() => caches.match("./index.html"));
    })
  );
});
