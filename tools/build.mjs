// Bundle src/ into assets/. With --check, fail if the committed files are out of date.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { bundle, games, workers } from './bundle.mjs';

const checking = process.argv.includes('--check');
const files = await bundle(['menu', ...games]);

// The offline copy: what each page needs, with the game people start with first.
const read = (name) => files.get(name) ?? readFileSync(name);
const offline = [
  'index.html',
  'assets/menu.css',
  'assets/menu.js',
  'assets/nunito-latin-800-normal.woff2',
  'assets/nunito-latin-900-normal.woff2',
  'games/liquid.html',
  'assets/liquid.css',
  'assets/liquid.js',
  'manifest.webmanifest',
  'icon-192.png',
  ...games.flatMap((g) => [`assets/${g}.css`, `assets/${g}.js`]),
  ...workers.map((g) => `assets/${g}-worker.js`),
  ...readdirSync('games').map((f) => `games/${f}`),
];
const hashes = Object.fromEntries(
  offline.map((n) => [n, createHash('sha256').update(read(n)).digest('hex').slice(0, 12)]),
);
files.set(
  'sw.js',
  Buffer.from(
    `// Built from src/sw.js. Do not edit.\nconst FILES = ${JSON.stringify(hashes, null, 2)};\n${readFileSync('src/sw.js', 'utf8')}`,
  ),
);

const extra = existsSync('assets') ? readdirSync('assets').filter((f) => !files.has(`assets/${f}`)) : [];
if (checking) {
  const stale = [...files].filter(([n, c]) => !existsSync(n) || !readFileSync(n).equals(c)).map(([n]) => n);
  if (stale.length || extra.length) {
    console.error(`Out of date: ${[...stale, ...extra].join(', ')}. Run npm run build.`);
    process.exit(1);
  }
} else {
  mkdirSync('assets', { recursive: true });
  for (const f of extra) rmSync(`assets/${f}`);
  for (const [name, contents] of files) writeFileSync(name, contents);
  const kb = (names) => Math.round([...names].reduce((sum, n) => sum + gzipSync(read(n)).length, 0) / 1024);
  console.log(
    `Sent on first open: menu ${kb(['assets/menu.js', 'assets/menu.css'])} KB, Liquid sort ${kb(['assets/liquid.js', 'assets/liquid.css'])} KB, whole site ${kb(new Set(offline))} KB`,
  );
}
