// Built from src/sw.js. Do not edit.
const FILES = {
  "index.html": "7eeff5c0b734",
  "assets/menu.css": "d126d3d4f825",
  "assets/menu.js": "44b32dce88be",
  "assets/nunito-latin-800-normal.woff2": "c67319f41da5",
  "assets/nunito-latin-900-normal.woff2": "0b8fd77cb2bc",
  "games/liquid.html": "d5fbadad9e5b",
  "assets/liquid.css": "760a60a745b5",
  "assets/liquid.js": "ea86be7e7e85",
  "manifest.webmanifest": "58148385db54",
  "icon-192.png": "a8a16a62796c",
  "assets/ants.css": "caf818369436",
  "assets/ants.js": "9dc3ff2a4524",
  "assets/bookshelf.css": "f5b5eccf0437",
  "assets/bookshelf.js": "976d444c0aa0",
  "assets/dungeon.css": "5bd5f45d59d7",
  "assets/dungeon.js": "847a5e59869f",
  "assets/island.css": "b217aef411cd",
  "assets/island.js": "130787d0d51a",
  "assets/knots.css": "ab7b07d52a89",
  "assets/knots.js": "cb221cd199bf",
  "assets/lettergarden.css": "67ccb43ea585",
  "assets/lettergarden.js": "a42e6a3a6bbd",
  "assets/lightbeam.css": "083298a2d02d",
  "assets/lightbeam.js": "9ce93f182524",
  "assets/nighttrain.css": "c19ba188ddfe",
  "assets/nighttrain.js": "6ca2640763cf",
  "assets/numbermerge.css": "05228fe62e2e",
  "assets/numbermerge.js": "6a6128fbfff6",
  "assets/parking.css": "0247b7887d6b",
  "assets/parking.js": "f34debeaa434",
  "assets/seating.css": "6219d8ddc233",
  "assets/seating.js": "cb41a6789c0f",
  "assets/suitcase.css": "b1ca04f5d62a",
  "assets/suitcase.js": "43ccff9365b3",
  "assets/terrarium.css": "b9a4e0192351",
  "assets/terrarium.js": "fe5719cd4f69",
  "assets/trainyard.css": "0aa31956bb90",
  "assets/trainyard.js": "3c1436c8eb15",
  "assets/wordladder.css": "0f0ffcb9e80b",
  "assets/wordladder.js": "444591f1e9c1",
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
