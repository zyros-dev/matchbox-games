// Built from src/sw.js. Do not edit.
const FILES = {
  "index.html": "7eeff5c0b734",
  "assets/menu.css": "58fee40bb94c",
  "assets/menu.js": "0c33a9e67c65",
  "assets/nunito-latin-800-normal.woff2": "c67319f41da5",
  "assets/nunito-latin-900-normal.woff2": "0b8fd77cb2bc",
  "games/liquid.html": "d5fbadad9e5b",
  "assets/liquid.css": "b54d1839002e",
  "assets/liquid.js": "e2cbe93a601b",
  "manifest.webmanifest": "58148385db54",
  "icon-192.png": "17a705a5f049",
  "kit.js": "aab11678afe8",
  "kit.css": "6551233875f3",
  "games/ants.html": "8d0b8f4c14d9",
  "games/bookshelf.html": "e3862a4c00b8",
  "games/dungeon.html": "7a70489fe713",
  "games/island.html": "b05f2ec67157",
  "games/knots.html": "6b305af3ae06",
  "games/lettergarden.html": "b0284855724e",
  "games/lightbeam.html": "3107984556f8",
  "games/nighttrain.html": "18843a196d08",
  "games/numbermerge.html": "ef217e3e819b",
  "games/parking.html": "4c5ce2dcd8d0",
  "games/seating.html": "0f29f6f7ec47",
  "games/suitcase.html": "80ec1a55d018",
  "games/terrarium.html": "74c65b4a9407",
  "games/trainyard.html": "1421a19ea0db",
  "games/wordladder.html": "6c8383a5a18b"
};
/* Built by tools/build.mjs into sw.js. FILES maps each file to a hash of its contents. */
/* global FILES */
// Games open from the copy on the phone, with no waiting for the network. A new release is fetched in the background,
// one changed file at a time, and used only when every file has arrived intact.
const STORE = 'matchbox-files';
const FONTS = 'matchbox-fonts';
const root = new URL('./', self.location.href);
const key = (path) => new URL(`${path}?h=${FILES[path]}`, root).href;

async function hashOf(data) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return [...digest.slice(0, 6)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function keep(cache, path) {
  if (await cache.match(key(path))) return;
  const response = await fetch(key(path), { cache: 'no-store' });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  const data = await response.arrayBuffer();
  // Right after a release the server can still send an old file. Give up and try again next visit.
  if ((await hashOf(data)) !== FILES[path]) throw new Error(`${path} is not the new version yet`);
  await cache.put(
    key(path),
    new Response(data, { headers: { 'content-type': response.headers.get('content-type') ?? '' } }),
  );
}

self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      const cache = await caches.open(STORE);
      const queue = Object.keys(FILES);
      const worker = async () => {
        for (let path = queue.shift(); path !== undefined; path = queue.shift()) await keep(cache, path);
      };
      await Promise.all([worker(), worker(), worker()]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      const current = new Set(Object.keys(FILES).map(key));
      const cache = await caches.open(STORE);
      for (const request of await cache.keys()) if (!current.has(request.url)) await cache.delete(request);
      await caches.delete('matchbox'); // the store used before December 2026
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(
      (async () => {
        const cache = await caches.open(FONTS);
        const saved = await cache.match(e.request);
        if (saved) return saved;
        const response = await fetch(e.request);
        if (response.ok || response.type === 'opaque') e.waitUntil(cache.put(e.request, response.clone()));
        return response;
      })(),
    );
    return;
  }
  if (!url.href.startsWith(root.href)) return;
  const path = url.pathname.slice(root.pathname.length) || 'index.html';
  if (!Object.hasOwn(FILES, path)) return;
  e.respondWith((async () => (await (await caches.open(STORE)).match(key(path))) ?? fetch(e.request))());
});
