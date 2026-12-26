// Make the generated Knots levels: node tools/make-knots.mjs [to]
// For each level it lays out boards from seed 42, solves them, rates them with a simulated player, and keeps the one
// closest to the wanted difficulty. The same run always gives the same levels. Lines that are already in endless.ts stay
// as they are, because players have saved positions on them. Ratings go to tools/ratings/knots.txt.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { ENDLESS, heat, seedOf } from '../src/lib/endless.ts';
import { FIRST, lay, planOf } from '../src/games/knots/generate.ts';
import { makeBoard } from '../src/games/knots/rules.ts';
import { rater, solve } from './knots-fast.mjs';

const FILE = new URL('../src/games/knots/endless.ts', import.meta.url);
const RATINGS = new URL('./ratings/knots.txt', import.meta.url);
/** Solved boards to compare for each level, and how close to the wanted rating is close enough. */
const COMPARE = 24;
const CLOSE = 0.15;
/** Never stop early this far from it. */
const FAR = 0.5;

/** Between 3 and 7 (owner). The first 48 levels go from 0.3 to 6.9. */
const wanted = (level) => 3 + heat(level, FIRST) * 4;

function choose(level) {
  const plan = planOf(level);
  const goal = wanted(level);
  let best = null;
  let solved = 0;
  for (let k = 0; !best || (best.off > CLOSE && (solved < COMPARE || best.off > FAR) && k < 6000); k++) {
    const layout = lay(plan, seedOf(level, k));
    if (!layout) continue;
    const board = makeBoard({ ...layout, m: 0, s: [] });
    const { least, pairs } = board.measure(board.start);
    if (pairs < 3 || least > 7) continue;
    const rate = rater(board);
    // A quick look first: rating is the slow part.
    if (Math.abs(rate(8) - goal) > 0.6 && solved > 0) {
      solved += 0.25;
      continue;
    }
    const rating = rate(40);
    const off = Math.abs(rating - goal);
    if (best && off >= best.off) {
      solved++;
      continue;
    }
    const moves = solve(board, 12000);
    if (!moves || moves.length < 2) continue;
    solved++;
    best = { off, k, moves, rating };
  }
  const packed = best.moves.flat().map((v) => v.toString(36));
  return { line: `${best.k.toString(36)} ${packed.join('')}`, rating: `${best.rating.toFixed(2)} ${goal.toFixed(2)}` };
}

if (isMainThread) {
  const old = existsSync(FILE) ? (await import(FILE)).MADE.split('\n') : [];
  const ratings = existsSync(RATINGS) ? readFileSync(RATINGS, 'utf8').trim().split('\n') : [];
  const last = Number(process.argv[2] ?? ENDLESS);
  const todo = [];
  for (let n = FIRST + 1; n <= last; n++) if (!old[n - FIRST - 1]) todo.push(n);
  let left = todo.length;
  await Promise.all(
    cpus().map(
      () =>
        new Promise((done, fail) => {
          const w = new Worker(new URL(import.meta.url), { workerData: 1 });
          const next = () => (todo.length ? w.postMessage(todo.shift()) : done(w.terminate()));
          w.on('message', ([n, made]) => {
            old[n - FIRST - 1] = made.line;
            ratings[n - FIRST - 1] = made.rating;
            if (--left % 100 === 0) console.log(left, 'left');
            next();
          });
          w.on('error', fail);
          next();
        }),
    ),
  );
  writeFileSync(
    FILE,
    `/** Made by tools/make-knots.mjs, one line for each level from ${FIRST + 1}: which try, then the shortest solution.\n * Never change a line: it is a level that players know. */\nexport const MADE = \`${old.join('\n')}\`;\n`,
  );
  writeFileSync(RATINGS, ratings.join('\n') + '\n'); // measured, wanted
} else if (workerData) parentPort.on('message', (n) => parentPort.postMessage([n, choose(n)]));
