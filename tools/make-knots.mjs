// Make the generated Knots levels: node tools/make-knots.mjs [to]
// For each level it lays out boards from seed 42, solves them, rates them with a simulated player, and keeps the one
// closest to the wanted difficulty.
import { heat, seedOf } from '../src/lib/endless.ts';
import { FIRST, lay, planOf } from '../src/games/knots/generate.ts';
import { makeBoard } from '../src/games/knots/rules.ts';
import { rater, solve } from './knots-fast.mjs';
import { run } from './make.mjs';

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
  return { line: `${best.k.toString(36)} ${packed.join('')}`, rating: best.rating, wanted: goal };
}

await run(import.meta.url, { id: 'knots', first: FIRST, about: 'which try, then the shortest solution', choose });
