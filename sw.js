// Offline play: use the network when there is one, and the saved copy when there isn't.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url),
    font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !font)) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open('matchbox');
      try {
        const r = await fetch(e.request);
        if (r.ok || r.type === 'opaque') cache.put(e.request, r.clone());
        return r;
      } catch (err) {
        const r = await cache.match(e.request, { ignoreSearch: !font });
        if (r) return r;
        throw err;
      }
    })(),
  );
});
