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

const page = (info) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${info.name}</title>
    <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
    <meta name="theme-color" content="#2c0f30" />
    <link rel="icon" href="../icon-192.png" />
    <link rel="stylesheet" href="../assets/${info.id}.css" />
    <script type="module" src="../assets/${info.id}.js"></script>
  </head>
  <body></body>
</html>
`;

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
  for (const n of names.filter((n) => n !== 'menu')) {
    const { info } = await import(`../src/games/${n}/info.ts`);
    files.set(`games/${n}.html`, Buffer.from(page(info)));
  }
  return files;
}
