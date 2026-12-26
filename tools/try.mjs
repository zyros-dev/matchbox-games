import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { bundle, games } from './bundle.mjs';

const [, , target] = process.argv;
if (!target?.endsWith('/try')) throw new Error('Give the folder of the test page, ending in /try');

rmSync(target, { recursive: true, force: true });
for (const folder of ['assets', 'games']) mkdirSync(`${target}/${folder}`, { recursive: true });
for (const [name, contents] of await bundle(['menu', ...games])) writeFileSync(`${target}/${name}`, contents);
for (const icon of ['icon-180.png', 'icon-192.png']) cpSync(icon, `${target}/${icon}`);
const page = readFileSync('index.html', 'utf8')
  .replace(
    '<title>Matchbox puzzles</title>',
    '<title>Matchbox test</title>\n    <meta name="robots" content="noindex" />',
  )
  .replace(/ *<link rel="manifest".*\n/, '')
  .replace('content="Matchbox"', 'content="Matchbox test"');
writeFileSync(`${target}/index.html`, page);
