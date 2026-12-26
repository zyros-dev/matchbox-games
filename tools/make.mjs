// Runs a game's `choose(level)` for every level that has no line yet, on several cores, and writes endless.ts and the
// ratings. Used by tools/make-<game>.mjs. Lines that exist stay as they are, because players have saved positions on them.
//
//   run(import.meta.url, { id: 'knots', first: FIRST, about: 'which try, then the shortest solution', choose })
//
// choose(level) gives { line, rating, wanted } and must not depend on time: the same run has to give the same levels.
// node tools/make-<game>.mjs [last level]     WORKERS=2 sets how many cores it takes (2 if not set)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { ENDLESS } from '../src/lib/endless.ts';

const SAVE_EVERY = 100;

export async function run(url, { id, first, about, choose }) {
  if (!isMainThread) {
    parentPort.on('message', (n) => parentPort.postMessage([n, choose(n)]));
    return;
  }
  const file = new URL(`../src/games/${id}/endless.ts`, import.meta.url);
  const table = new URL(`./ratings/${id}.txt`, import.meta.url);
  const lines = existsSync(file) ? (await import(file)).MADE.split('\n') : [];
  const ratings = existsSync(table) ? readFileSync(table, 'utf8').trimEnd().split('\n') : [];
  const last = Number(process.argv[2] ?? ENDLESS);
  const todo = [];
  for (let n = first + 1; n <= last; n++) if (!lines[n - first - 1]) todo.push(n);
  let left = todo.length;
  const save = () => {
    const all = Array.from({ length: Math.max(lines.length, last - first) }, (_, i) => lines[i] ?? '');
    writeFileSync(
      file,
      `/** Made by tools/make-${id}.mjs, one line for each level from ${first + 1}: ${about}.\n * Never change a line: it is a level that players know. */\nexport const MADE = \`${all.join('\n')}\`;\n`,
    );
    writeFileSync(table, all.map((_, i) => ratings[i] ?? '').join('\n') + '\n'); // measured, wanted
  };
  await Promise.all(
    Array.from(
      { length: Number(process.env.WORKERS ?? 2) },
      () =>
        new Promise((done, fail) => {
          const w = new Worker(new URL(fileURLToPath(url), 'file:'));
          const next = () => (todo.length ? w.postMessage(todo.shift()) : done(w.terminate()));
          w.on('message', ([n, made]) => {
            lines[n - first - 1] = made.line;
            ratings[n - first - 1] = `${made.rating.toFixed(2)} ${made.wanted.toFixed(2)}`;
            if (--left % SAVE_EVERY === 0) {
              save();
              console.log(left, 'left');
            }
            next();
          });
          w.on('error', fail);
          next();
        }),
    ),
  );
  save();
}
