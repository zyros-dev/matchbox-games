// Built from src/sw.js. Do not edit.
const FILES = {
  "index.html": "7eeff5c0b734",
  "assets/menu.css": "0e3d896aed8b",
  "assets/menu.js": "752ca17200a3",
  "assets/nunito-latin-800-normal.woff2": "c67319f41da5",
  "assets/nunito-latin-900-normal.woff2": "0b8fd77cb2bc",
  "games/liquid.html": "d5fbadad9e5b",
  "assets/liquid.css": "d14d8d346e6c",
  "assets/liquid.js": "1c17f8505d51",
  "manifest.webmanifest": "58148385db54",
  "icon-192.png": "a8a16a62796c",
  "assets/ants.css": "ac967cc0f2c8",
  "assets/ants.js": "a4d293b91263",
  "assets/bookshelf.css": "2554f331bc34",
  "assets/bookshelf.js": "46e55de05668",
  "assets/dungeon.css": "8e7f0087ed51",
  "assets/dungeon.js": "f312466e8603",
  "assets/island.css": "fc7a847b8b10",
  "assets/island.js": "c9260cda87c9",
  "assets/knots.css": "af0902a6a0e2",
  "assets/knots.js": "a03ab23962ed",
  "assets/lettergarden.css": "fbcfe7205e17",
  "assets/lettergarden.js": "a1a0a05fc07b",
  "assets/lightbeam.css": "26c04b1f6f6c",
  "assets/lightbeam.js": "62fb5f0349f4",
  "assets/numbermerge.css": "fcfa39c4fa25",
  "assets/numbermerge.js": "adebf5a3b3b9",
  "assets/parking.css": "6918c10b7052",
  "assets/parking.js": "9bdf58d0e3e8",
  "assets/seating.css": "3cfd13e6af56",
  "assets/seating.js": "a4f36f6fc187",
  "assets/suitcase.css": "1668dd0bc698",
  "assets/suitcase.js": "a4ff8907d495",
  "assets/terrarium.css": "6fb66a687dfc",
  "assets/terrarium.js": "4e942688bf1a",
  "assets/trainyard.css": "b2e230a7bcb0",
  "assets/trainyard.js": "2549b273ffaa",
  "assets/wordladder.css": "baf276fa1a14",
  "assets/wordladder.js": "cfc164d4d0be",
  "assets/ants-worker.js": "f769ade756f9",
  "assets/bookshelf-worker.js": "74f3cf02d5fe",
  "assets/dungeon-worker.js": "b900463cc30b",
  "assets/island-worker.js": "fce164b29835",
  "assets/knots-worker.js": "20b200a35fea",
  "assets/lettergarden-worker.js": "919dc5e390a0",
  "assets/lightbeam-worker.js": "2136d8e7e04f",
  "assets/numbermerge-worker.js": "5494bac54a1d",
  "assets/parking-worker.js": "43fcc187f06c",
  "assets/seating-worker.js": "b32830434703",
  "assets/suitcase-worker.js": "08dcd30e7106",
  "assets/terrarium-worker.js": "34d290c4ac7b",
  "assets/trainyard-worker.js": "9b5cc4446ea3",
  "assets/wordladder-worker.js": "dac575c7a1e0",
  "games/ants.html": "d91b36b4ce2f",
  "games/bookshelf.html": "bab7ab206962",
  "games/dungeon.html": "a16a2dde7720",
  "games/island.html": "35e88386d9c1",
  "games/knots.html": "70d1f19cfceb",
  "games/lettergarden.html": "8bd46c0b8ff7",
  "games/lightbeam.html": "f7d6a5282b40",
  "games/numbermerge.html": "aca23f639100",
  "games/parking.html": "bd26ad387f09",
  "games/seating.html": "391af4628aa6",
  "games/suitcase.html": "47d6e51b703e",
  "games/terrarium.html": "8924b330d6eb",
  "games/trainyard.html": "fcd6eb0b79d3",
  "games/wordladder.html": "2d04622b4451"
};
/* global FILES */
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
      await caches.delete('matchbox');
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
