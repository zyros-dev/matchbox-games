// Make the generated Bookshelf levels: node tools/make-bookshelf.mjs [to]
// For each level it lays out shelves from seed 42, finds the fewest swaps, rates them with a simulated player, and keeps
// the one closest to the wanted difficulty. A level is thrown out if a tag or a chain on it does nothing, or if
// swapping without looking often wins.
import { FIRST, lay, planOf } from '../src/games/bookshelf/generate.ts';
import { startOrder } from '../src/games/bookshelf/rules.ts';
import { heat, seedOf } from '../src/lib/endless.ts';
import { board, luck, rater, solver, steps } from './bookshelf-fast.mjs';
import { run } from './make.mjs';

/** How close to the wanted rating is close enough. */
const CLOSE = 0.3;
/** Never stop early this far from it. */
const FAR = 0.45;
/** Shelves to rate for each level before settling. */
const COMPARE = 5;
/** After this many tries, or this much searching, the closest shelves found will do. */
const TRIES = 4000;
const SEARCH = 4e6;
/** The largest share of games that blind swapping may win. */
const LUCKY = 0.04;
/** Turns the player's log2 of swaps into a rating: the first 48 levels then go from 0 to about 7. */
const SCALE = 0.625;

/** Between 3 and 7 (owner). */
const wanted = (level) => 3 + heat(level, FIRST) * 4;

/** The shortest way as swaps, `least` to `max` long, or null. */
function shortest(level, least, max) {
  const solve = solver(level);
  // Shelves with a way that is too short go first: one search, and most are thrown out.
  if (solve(least - 1)) return null;
  for (let cost = least; cost <= max; cost++) {
    const from = solve(cost);
    if (!from) continue;
    const swaps = [];
    const at = from.map((_, i) => i);
    for (let p = 0; p < from.length; p++) {
      const q = at.indexOf(from[p]);
      if (q === p) continue;
      swaps.push([p, q]);
      [at[p], at[q]] = [at[q], at[p]];
    }
    return swaps;
  }
  return null;
}

/** Does every tag that is satisfied at the start get in the way, and does every chain? */
function allMatter(level) {
  const order = startOrder(level);
  const b = board(level);
  for (const [i, shelf] of level.shelves.entries())
    for (const rule of shelf.rules) {
      if (rule.test(order.slice(shelf.at, shelf.at + shelf.size).map((id) => level.books[id])) >= 0) continue;
      const rules = shelf.rules.filter((r) => r !== rule);
      const without = { ...level, shelves: level.shelves.map((s, j) => (j === i ? { ...s, rules } : s)) };
      if (!solver(without)(level.min - 1)) return false;
    }
  for (const book of level.books.filter((x) => x.fixed)) {
    // Without this chain, some way as short as the best one has to move the book.
    const books = level.books.map((x) => (x === book ? { ...x, fixed: false } : x));
    if (!solver({ ...level, books })(level.min, (from) => !b.same(from[book.id], book.id))) return false;
  }
  return true;
}

function choose(level) {
  const plan = planOf(level);
  const goal = wanted(level);
  // Fewer swaps than this never make a level as hard as wanted.
  const least = goal > 6.3 ? 6 : goal > 5.4 ? 5 : goal > 4.2 ? 3 : 2;
  let found = null;
  let rated = 0;
  const before = steps;
  const enough = (k) =>
    found.off <= CLOSE ||
    (rated >= COMPARE && found.off <= FAR) ||
    (found.off <= 1 && (k >= TRIES || steps - before >= SEARCH)) ||
    k >= 4 * TRIES ||
    steps - before >= 4 * SEARCH;
  for (let k = 0; !found || !enough(k); k++) {
    if (k > 20000) throw new Error(`Nothing for level ${level}`);
    const layout = lay(plan, seedOf(level, k));
    const bare = { ...layout, swaps: 0, min: 0 };
    const way = shortest(bare, least, plan.mix);
    if (!way) continue;
    const made = { ...layout, swaps: way.length + 1, min: way.length };
    if (luck(made) > LUCKY) continue;
    const rate = rater(made);
    // A quick look first: rating is the slow part.
    const rough = rate(6, 2000) * SCALE;
    if (found && Math.abs(rough - goal) > found.off + 0.4) {
      rated += 0.25;
      continue;
    }
    const rating = rate(20, 7000) * SCALE;
    const off = Math.abs(rating - goal);
    rated++;
    if ((found && off >= found.off) || !allMatter(made)) continue;
    found = { off, k, way, rating };
  }
  const packed = found.way.flat().map((v) => v.toString(36));
  return { line: `${found.k.toString(36)} ${packed.join('')}`, rating: found.rating, wanted: goal };
}

await run(import.meta.url, { id: 'bookshelf', first: FIRST, about: 'which try, then the shortest solution', choose });
