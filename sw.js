// Built from src/sw.js. Do not edit.
const FILES = {
  "index.html": "7eeff5c0b734",
  "assets/menu.css": "6d5bc2d180aa",
  "assets/menu.js": "a3359cd45057",
  "assets/nunito-latin-800-normal.woff2": "c67319f41da5",
  "assets/nunito-latin-900-normal.woff2": "0b8fd77cb2bc",
  "games/liquid.html": "d5fbadad9e5b",
  "assets/liquid.css": "76c591084f48",
  "assets/liquid.js": "cef09e9e3be8",
  "manifest.webmanifest": "58148385db54",
  "icon-192.png": "a8a16a62796c",
  "kit.js": "ba8b2b0157f9",
  "kit.css": "6551233875f3",
  "assets/ants.css": "81c3260b6de2",
  "assets/ants.js": "ee7a83f0c407",
  "assets/bookshelf.css": "db8624f4364d",
  "assets/bookshelf.js": "bd4a6d68342a",
  "assets/dungeon.css": "9d6a88d701fc",
  "assets/dungeon.js": "2282ac0c8649",
  "assets/island.css": "b614fb34b533",
  "assets/island.js": "618b220dffa6",
  "assets/knots.css": "8edc8a08e028",
  "assets/knots.js": "e7603424ed68",
  "assets/lightbeam.css": "d697ccd21120",
  "assets/lightbeam.js": "9ed2105650a0",
  "assets/nighttrain.css": "eda83d46ebc7",
  "assets/nighttrain.js": "164973e6dd75",
  "assets/numbermerge.css": "c55c4d2b0e03",
  "assets/numbermerge.js": "8ab8745426cb",
  "assets/parking.css": "7be08109cf48",
  "assets/parking.js": "00f835412bdd",
  "assets/seating.css": "30ad334bdb23",
  "assets/seating.js": "bd45f826d106",
  "assets/suitcase.css": "e34e597215f8",
  "assets/suitcase.js": "2f3c0a5a9e84",
  "assets/terrarium.css": "e1f26be15b9d",
  "assets/terrarium.js": "258b127171fa",
  "assets/trainyard.css": "9dbcda42be89",
  "assets/trainyard.js": "156f44795779",
  "assets/wordladder.css": "b1921ca46e64",
  "assets/wordladder.js": "3d9cf353f956",
  "games/ants.html": "d91b36b4ce2f",
  "games/bookshelf.html": "bab7ab206962",
  "games/dungeon.html": "a16a2dde7720",
  "games/island.html": "35e88386d9c1",
  "games/knots.html": "70d1f19cfceb",
  "games/lettergarden.html": "b0284855724e",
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
