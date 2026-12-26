// Built from src/sw.js. Do not edit.
const FILES = {
  "index.html": "7eeff5c0b734",
  "assets/menu.css": "969bf5cb97ec",
  "assets/menu.js": "a3359cd45057",
  "assets/nunito-latin-800-normal.woff2": "c67319f41da5",
  "assets/nunito-latin-900-normal.woff2": "0b8fd77cb2bc",
  "games/liquid.html": "d5fbadad9e5b",
  "assets/liquid.css": "ea598d57cd17",
  "assets/liquid.js": "d96bf8c6452a",
  "manifest.webmanifest": "58148385db54",
  "icon-192.png": "a8a16a62796c",
  "assets/ants.css": "c6e9b5227cc0",
  "assets/ants.js": "54290f89cf66",
  "assets/bookshelf.css": "895fec29a117",
  "assets/bookshelf.js": "039c4c626d4a",
  "assets/dungeon.css": "f8112b879193",
  "assets/dungeon.js": "bdc0c3682dbe",
  "assets/island.css": "40f58d5a8650",
  "assets/island.js": "2dbb28ea0108",
  "assets/knots.css": "aee007a54d43",
  "assets/knots.js": "07263d21d8f4",
  "assets/lettergarden.css": "c24a4ad15917",
  "assets/lettergarden.js": "9f7099ba5c78",
  "assets/lightbeam.css": "ac00393e0294",
  "assets/lightbeam.js": "c44f8c5ce64e",
  "assets/nighttrain.css": "f36b251ac218",
  "assets/nighttrain.js": "24bfa4c59a73",
  "assets/numbermerge.css": "ab5b5442f109",
  "assets/numbermerge.js": "22d2db291b61",
  "assets/parking.css": "9589c479c6f3",
  "assets/parking.js": "c2f92af9af17",
  "assets/seating.css": "4e99c6624a41",
  "assets/seating.js": "2aea57b04b17",
  "assets/suitcase.css": "3eaa56cab5fc",
  "assets/suitcase.js": "4034a32f6b1a",
  "assets/terrarium.css": "bcabe55d8d7b",
  "assets/terrarium.js": "8a900c5581cb",
  "assets/trainyard.css": "610e5d4ed9d1",
  "assets/trainyard.js": "86e398c795d2",
  "assets/wordladder.css": "d5e284ebff27",
  "assets/wordladder.js": "3090269bd207",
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
