// Bundle src/ into assets/. With --check, fail if the committed files are out of date.
import { build } from 'esbuild';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cssVariables } from '../src/theme.ts';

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
  assetNames: '[name]',
  loader: { '.woff2': 'file' },
});
const files = new Map(result.outputFiles.map((f) => [f.path.split('/').at(-1), f.contents]));
for (const [name, contents] of files)
  if (name.endsWith('.css')) files.set(name, Buffer.concat([Buffer.from(cssVariables()), contents]));

if (checking) {
  const stale = [...files].filter(([n, c]) => !existsSync(`assets/${n}`) || !readFileSync(`assets/${n}`).equals(c));
  if (stale.length) {
    console.error(`Out of date: ${stale.map(([n]) => n).join(', ')}. Run npm run build.`);
    process.exit(1);
  }
} else {
  mkdirSync('assets', { recursive: true });
  for (const f of readdirSync('assets')) if (!files.has(f)) rmSync(`assets/${f}`);
  for (const [name, contents] of files) {
    writeFileSync(`assets/${name}`, contents);
    console.log(name, `${Math.round(contents.length / 1024)} KB`);
  }
}
