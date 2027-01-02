// Built from src/sw.js. Do not edit.
const FILES = {
  "index.html": "a15d96fd3315",
  "assets/menu.css": "35574fb265d0",
  "assets/menu.js": "bc7af7e2daa6",
  "assets/nunito-latin-800-normal.woff2": "c67319f41da5",
  "assets/nunito-latin-900-normal.woff2": "0b8fd77cb2bc",
  "games/liquid.html": "d5fbadad9e5b",
  "assets/liquid.css": "9f1e71986ae9",
  "assets/liquid.js": "691482eacd4a",
  "manifest.webmanifest": "58148385db54",
  "icon-192.png": "a8a16a62796c",
  "assets/ants.css": "be09f8a1d201",
  "assets/ants.js": "d92a201623fe",
  "assets/arrows.css": "d291738ff78b",
  "assets/arrows.js": "879914b208da",
  "assets/ballrun.css": "35a2f6d0bc7e",
  "assets/ballrun.js": "c328353b0652",
  "assets/blockfill.css": "4f3f52f1fa6d",
  "assets/blockfill.js": "b36b81053df8",
  "assets/bookshelf.css": "f66c60dfffee",
  "assets/bookshelf.js": "7bbcdc7afbee",
  "assets/bounce.css": "046707ccd6e8",
  "assets/bounce.js": "bc623b2f54d2",
  "assets/busgo.css": "c037db9188cc",
  "assets/busgo.js": "296d63fcce59",
  "assets/colorconnect.css": "de219a424e3d",
  "assets/colorconnect.js": "49edcfed61c2",
  "assets/dungeon.css": "f69076a72320",
  "assets/dungeon.js": "283493d7695c",
  "assets/fruit.css": "35a2f6d0bc7e",
  "assets/fruit.js": "6c2d5263ebab",
  "assets/island.css": "bd69dbebbcab",
  "assets/island.js": "3f5a4811e8ed",
  "assets/jumper.css": "35a2f6d0bc7e",
  "assets/jumper.js": "b3794ede3d10",
  "assets/knots.css": "8a0398925ef3",
  "assets/knots.js": "c4a6b51b14cb",
  "assets/lettergarden.css": "b9b95810f1a2",
  "assets/lettergarden.js": "55522ce7b576",
  "assets/lightbeam.css": "193108899cee",
  "assets/lightbeam.js": "6d0edc6ea3ce",
  "assets/mazepaint.css": "47e338323137",
  "assets/mazepaint.js": "8ab01f261af0",
  "assets/nonogram.css": "a2cb81a20e62",
  "assets/nonogram.js": "09149f71f248",
  "assets/numbermerge.css": "84458b66f25e",
  "assets/numbermerge.js": "50a9c8faee60",
  "assets/parking.css": "29aad33b0ab3",
  "assets/parking.js": "a1bec0fb9d97",
  "assets/seating.css": "36695dfd9870",
  "assets/seating.js": "82a1a10aa7d8",
  "assets/snake.css": "35a2f6d0bc7e",
  "assets/snake.js": "fac9ab9c171b",
  "assets/suitcase.css": "3f99b78be38c",
  "assets/suitcase.js": "8351de919686",
  "assets/terrarium.css": "d014e1e0cf4b",
  "assets/terrarium.js": "a637e02ef683",
  "assets/tiles.css": "35a2f6d0bc7e",
  "assets/tiles.js": "0acb054b9374",
  "assets/tower.css": "35a2f6d0bc7e",
  "assets/tower.js": "d1a2d8579581",
  "assets/trainyard.css": "aa089d06503e",
  "assets/trainyard.js": "177643e6e5db",
  "assets/wordladder.css": "c3d9a443259d",
  "assets/wordladder.js": "586ca8af5e8d",
  "assets/shared-IYGKZ3W6.js": "d59ce93b00ab",
  "assets/ants-worker.js": "bf90552499bb",
  "assets/arrows-worker.js": "b57b142dc5f0",
  "assets/blockfill-worker.js": "e39a79a62210",
  "assets/bookshelf-worker.js": "04899b8f914d",
  "assets/busgo-worker.js": "dcd6885f9a0a",
  "assets/colorconnect-worker.js": "b89188707a57",
  "assets/dungeon-worker.js": "9219119fa6c8",
  "assets/island-worker.js": "b266fd48e8a5",
  "assets/knots-worker.js": "3e6bead0b80f",
  "assets/lettergarden-worker.js": "e1438cff74f9",
  "assets/lightbeam-worker.js": "4e24ef9819e1",
  "assets/mazepaint-worker.js": "d0fa18750f9f",
  "assets/nonogram-worker.js": "502d62941ba3",
  "assets/numbermerge-worker.js": "d5503c4961ff",
  "assets/parking-worker.js": "eab6f2e85842",
  "assets/seating-worker.js": "dd5010a16d0d",
  "assets/suitcase-worker.js": "0a619fe3d975",
  "assets/terrarium-worker.js": "bf97447016dc",
  "assets/trainyard-worker.js": "d22e0c9a5fda",
  "assets/wordladder-worker.js": "79c6f4c881ab",
  "games/ants.html": "d91b36b4ce2f",
  "games/arrows.html": "e029eb4b4a0a",
  "games/ballrun.html": "d4c1f15b1b44",
  "games/blockfill.html": "ce24182e7453",
  "games/bookshelf.html": "bab7ab206962",
  "games/bounce.html": "afa12a9d5dd9",
  "games/busgo.html": "18cf65bd481b",
  "games/colorconnect.html": "4b596f17f29c",
  "games/dungeon.html": "a16a2dde7720",
  "games/fruit.html": "f6976d77d067",
  "games/island.html": "35e88386d9c1",
  "games/jumper.html": "989849f1fb25",
  "games/knots.html": "70d1f19cfceb",
  "games/lettergarden.html": "8bd46c0b8ff7",
  "games/lightbeam.html": "f7d6a5282b40",
  "games/mazepaint.html": "d113f2591f99",
  "games/nonogram.html": "3671fd1601e2",
  "games/numbermerge.html": "aca23f639100",
  "games/parking.html": "bd26ad387f09",
  "games/seating.html": "391af4628aa6",
  "games/snake.html": "e023de8c5746",
  "games/suitcase.html": "47d6e51b703e",
  "games/terrarium.html": "8924b330d6eb",
  "games/tiles.html": "34e83312fb82",
  "games/tower.html": "e21d52dfc540",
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
