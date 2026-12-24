// revision and assets are generated from the production build.
const prefix = "hdb-explorer-shell-";
const current = prefix + revision;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(current);
      await cache.addAll(
        assets.map((path) => new Request(path, { cache: "reload" })),
      );
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "activate") event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((n) => n.startsWith(prefix) && n !== current)
          .map((n) => caches.delete(n)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  const path = url.pathname === "/index.html" ? "/" : url.pathname;
  if (!assets.includes(path)) return;
  event.respondWith(
    (async () => {
      const response = await caches.match(path, { cacheName: current });
      return response ?? fetch(request);
    })(),
  );
});
