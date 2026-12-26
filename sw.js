// Built from src/sw.js. Do not edit.
const FILES = {
  "index.html": "7eeff5c0b734",
  "assets/menu.css": "0e3d896aed8b",
  "assets/menu.js": "b6fdfe6c0d70",
  "assets/nunito-latin-800-normal.woff2": "c67319f41da5",
  "assets/nunito-latin-900-normal.woff2": "0b8fd77cb2bc",
  "games/liquid.html": "d5fbadad9e5b",
  "assets/liquid.css": "d14d8d346e6c",
  "assets/liquid.js": "691482eacd4a",
  "manifest.webmanifest": "58148385db54",
  "icon-192.png": "a8a16a62796c",
  "assets/ants.css": "ac967cc0f2c8",
  "assets/ants.js": "f9755b3d7137",
  "assets/bookshelf.css": "45591b608c6d",
  "assets/bookshelf.js": "8bc7c655a0a1",
  "assets/dungeon.css": "8e7f0087ed51",
  "assets/dungeon.js": "16ae105f9cd3",
  "assets/island.css": "fc7a847b8b10",
  "assets/island.js": "099398dc5d5a",
  "assets/knots.css": "af0902a6a0e2",
  "assets/knots.js": "e183e156e65b",
  "assets/lettergarden.css": "fbcfe7205e17",
  "assets/lettergarden.js": "c80439f052dd",
  "assets/lightbeam.css": "26c04b1f6f6c",
  "assets/lightbeam.js": "c6777f4628ae",
  "assets/numbermerge.css": "fcfa39c4fa25",
  "assets/numbermerge.js": "52a4d0cf9aa8",
  "assets/parking.css": "6918c10b7052",
  "assets/parking.js": "9fc0cb7c8bbe",
  "assets/seating.css": "3cfd13e6af56",
  "assets/seating.js": "a338068afaf8",
  "assets/suitcase.css": "1668dd0bc698",
  "assets/suitcase.js": "24bd1d71b7a4",
  "assets/terrarium.css": "6fb66a687dfc",
  "assets/terrarium.js": "81daf38926c7",
  "assets/trainyard.css": "b2e230a7bcb0",
  "assets/trainyard.js": "84245f16bf76",
  "assets/wordladder.css": "baf276fa1a14",
  "assets/wordladder.js": "117e77f3a857",
  "assets/knots-worker.js": "6eacdd498684",
  "assets/numbermerge-worker.js": "703beae0ec66",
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
