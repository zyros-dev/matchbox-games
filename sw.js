// Built from src/sw.js. Do not edit.
const FILES = {
  "index.html": "7eeff5c0b734",
  "assets/menu.css": "20fecf690abc",
  "assets/menu.js": "9b51e9bbfc01",
  "assets/nunito-latin-800-normal.woff2": "c67319f41da5",
  "assets/nunito-latin-900-normal.woff2": "0b8fd77cb2bc",
  "games/liquid.html": "d5fbadad9e5b",
  "assets/liquid.css": "d14d8d346e6c",
  "assets/liquid.js": "691482eacd4a",
  "manifest.webmanifest": "58148385db54",
  "icon-192.png": "a8a16a62796c",
  "assets/ants.css": "ac967cc0f2c8",
  "assets/ants.js": "a809c1a55d73",
  "assets/bookshelf.css": "45591b608c6d",
  "assets/bookshelf.js": "4336c8c6b4c3",
  "assets/dungeon.css": "8e7f0087ed51",
  "assets/dungeon.js": "d33821acfc72",
  "assets/island.css": "fc7a847b8b10",
  "assets/island.js": "7f4c5bcfdf26",
  "assets/knots.css": "af0902a6a0e2",
  "assets/knots.js": "91b7e18733a1",
  "assets/lettergarden.css": "fbcfe7205e17",
  "assets/lettergarden.js": "876eac3b0d11",
  "assets/lightbeam.css": "26c04b1f6f6c",
  "assets/lightbeam.js": "7876566f965b",
  "assets/nighttrain.css": "72874ae0327c",
  "assets/nighttrain.js": "7240e6e2a96b",
  "assets/numbermerge.css": "fcfa39c4fa25",
  "assets/numbermerge.js": "e567f7e35682",
  "assets/parking.css": "6918c10b7052",
  "assets/parking.js": "40d149755564",
  "assets/seating.css": "3cfd13e6af56",
  "assets/seating.js": "3b564d03344a",
  "assets/suitcase.css": "1668dd0bc698",
  "assets/suitcase.js": "19432b5c25a5",
  "assets/terrarium.css": "6fb66a687dfc",
  "assets/terrarium.js": "f6d8b1b18586",
  "assets/trainyard.css": "b2e230a7bcb0",
  "assets/trainyard.js": "0f863e4ce22d",
  "assets/wordladder.css": "baf276fa1a14",
  "assets/wordladder.js": "8d5445abc582",
  "games/ants.html": "d91b36b4ce2f",
  "games/bookshelf.html": "bab7ab206962",
  "games/dungeon.html": "a16a2dde7720",
  "games/island.html": "35e88386d9c1",
  "games/knots.html": "70d1f19cfceb",
  "games/lettergarden.html": "8bd46c0b8ff7",
  "games/lightbeam.html": "f7d6a5282b40",
  "games/nighttrain.html": "927981a84e14",
  "games/numbermerge.html": "aca23f639100",
  "games/parking.html": "bd26ad387f09",
  "games/seating.html": "391af4628aa6",
  "games/suitcase.html": "47d6e51b703e",
  "games/terrarium.html": "8924b330d6eb",
  "games/trainyard.html": "fcd6eb0b79d3",
  "games/wordladder.html": "2d04622b4451"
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
