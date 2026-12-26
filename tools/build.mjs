// Bundle src/ into assets/. With --check, fail if the committed files are out of date.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { cssVariables } from '../src/theme.ts';

/**
 * PixiJS brings two more renderers and systems for touch, HTML overlays, sprite sheets and filters. The games draw with
 * WebGL and use none of these, and without them the download is a quarter smaller. A game that needs one removes it here.
 */
const UNUSED =
  /pixi\.js.lib.*((WebGPURenderer|CanvasRenderer|webworkerAll)\.mjs|(accessibility|dom|events|spritesheet|filters).init\.mjs)$/;
const onlyWebgl = {
  name: 'only-webgl',
  setup(b) {
    b.onLoad({ filter: UNUSED }, () => ({
      contents: 'export class WebGPURenderer {}\nexport class CanvasRenderer {}',
    }));
  },
};

const checking = process.argv.includes('--check');
const result = await build({
  entryPoints: { menu: 'src/menu/main.ts', liquid: 'src/games/liquid/main.ts' },
  outdir: 'assets',
  bundle: true,
  minify: true,
  write: false,
  format: 'esm',
  target: ['es2022', 'safari16'],
  legalComments: 'none',
  plugins: [onlyWebgl],
  assetNames: '[name]',
  loader: { '.woff2': 'file' },
});
const files = new Map(result.outputFiles.map((f) => [`assets/${f.path.split('/').at(-1)}`, Buffer.from(f.contents)]));
for (const [name, contents] of files)
  if (name.endsWith('.css')) files.set(name, Buffer.concat([Buffer.from(cssVariables()), contents]));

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
  'kit.js',
  'kit.css',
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
