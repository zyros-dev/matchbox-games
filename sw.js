// Built from src/sw.js. Do not edit.
const FILES = {
  "index.html": "7eeff5c0b734",
  "assets/menu.css": "35574fb265d0",
  "assets/menu.js": "752ca17200a3",
  "assets/nunito-latin-800-normal.woff2": "c67319f41da5",
  "assets/nunito-latin-900-normal.woff2": "0b8fd77cb2bc",
  "games/liquid.html": "d5fbadad9e5b",
  "assets/liquid.css": "9f1e71986ae9",
  "assets/liquid.js": "691482eacd4a",
  "manifest.webmanifest": "58148385db54",
  "icon-192.png": "a8a16a62796c",
  "assets/ants.css": "be09f8a1d201",
  "assets/ants.js": "d6cac5c8b5e9",
  "assets/bookshelf.css": "f66c60dfffee",
  "assets/bookshelf.js": "25cb0e3711f6",
  "assets/dungeon.css": "f69076a72320",
  "assets/dungeon.js": "782f6acd270d",
  "assets/island.css": "bd69dbebbcab",
  "assets/island.js": "4fd240316de7",
  "assets/knots.css": "8a0398925ef3",
  "assets/knots.js": "b8f1d63c335c",
  "assets/lettergarden.css": "b9b95810f1a2",
  "assets/lettergarden.js": "6cf1a57edbcc",
  "assets/lightbeam.css": "193108899cee",
  "assets/lightbeam.js": "a1465f65b5ce",
  "assets/numbermerge.css": "84458b66f25e",
  "assets/numbermerge.js": "00f951781cc1",
  "assets/parking.css": "29aad33b0ab3",
  "assets/parking.js": "6bfe099c837c",
  "assets/seating.css": "36695dfd9870",
  "assets/seating.js": "64b1c3ee06ad",
  "assets/suitcase.css": "3f99b78be38c",
  "assets/suitcase.js": "15b9785a6fd9",
  "assets/terrarium.css": "d014e1e0cf4b",
  "assets/terrarium.js": "a704567c9659",
  "assets/trainyard.css": "aa089d06503e",
  "assets/trainyard.js": "fd693876e9fa",
  "assets/wordladder.css": "c3d9a443259d",
  "assets/wordladder.js": "e321b68a4db1",
  "assets/ants-worker.js": "d5814f8763f6",
  "assets/bookshelf-worker.js": "b92510ee5108",
  "assets/dungeon-worker.js": "11363be5f877",
  "assets/island-worker.js": "1a29423dc7db",
  "assets/knots-worker.js": "6eacdd498684",
  "assets/lettergarden-worker.js": "f49951042bff",
  "assets/lightbeam-worker.js": "b4f948d6d2ff",
  "assets/numbermerge-worker.js": "703beae0ec66",
  "assets/parking-worker.js": "29369491c6ad",
  "assets/seating-worker.js": "cb4d28888cc0",
  "assets/suitcase-worker.js": "f048ef06f2ae",
  "assets/terrarium-worker.js": "e3e959580504",
  "assets/trainyard-worker.js": "4f21794e30e5",
  "assets/wordladder-worker.js": "27ae57e501bc",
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
