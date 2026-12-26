import { build } from 'esbuild';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cssVariables } from '../src/theme.ts';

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

const root = fileURLToPath(new URL('..', import.meta.url));
export const games = readdirSync(`${root}src/games`);
export const workers = games.filter((g) => existsSync(`${root}src/games/${g}/worker.ts`));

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
