// Bundle games from src/ in memory. Used by the build and by the test tools.
import { build } from 'esbuild';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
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

/** Every folder in src/games is a game. */
const root = fileURLToPath(new URL('..', import.meta.url));
export const games = readdirSync(`${root}src/games`);
/** Games that make levels on the phone. */
export const workers = games.filter((g) => existsSync(`${root}src/games/${g}/worker.ts`));

/** Returns a map of file name to contents. */
export async function bundle(names) {
  const result = await build({
    entryPoints: Object.fromEntries(
      names.flatMap((n) => [
        [n, n === 'menu' ? 'src/pages/menu/main.ts' : `src/games/${n}/main.ts`],
        ...(workers.includes(n) ? [[`${n}-worker`, `src/games/${n}/worker.ts`]] : []),
      ]),
    ),
    absWorkingDir: root,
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
  return files;
}
