// Make the generated Light beam levels: node tools/make-lightbeam.mjs [to]
// For each level it lays out caves from seed 42 and keeps the one with a single solution that comes closest to the wanted
// difficulty, measured as in the first levels: how many turns a simulated player needs.
import { heat, seedOf } from '../src/lib/endless.ts';
import { FIRST, lay, planOf } from '../src/games/lightbeam/generate.ts';
import { LEVELS } from '../src/games/lightbeam/levels.ts';
import { parse, solutions } from '../src/games/lightbeam/rules.ts';
import { fast } from './lightbeam-fast.mjs';
import { run } from './make.mjs';

/** Good caves to compare for each level, how close is close enough, and when to give up looking. */
const COMPARE = 60;
const CLOSE = 0.06;
const FAR = 0.4;
const TRIES = 120000;
const GAMES = 40;

/** Makes log2 of the turns a rating: the last five of the first levels come to 7, one turn is 0. */
const SCALE =
  35 / LEVELS.slice(-5).reduce((sum, [, , rows, links]) => sum + Math.log2(fast(parse(rows, links)).play(200)), 0);
const rate = (cave, games) => SCALE * Math.log2(cave.play(games));

/** Between 3 and 7 (owner). */
const wanted = (level) => 3 + heat(level, FIRST) * 4;

const OLD = new Set(LEVELS.map(([, , rows]) => rows.join('/')));

/** Every part does something: the light can reach every mirror, rock and bat, and each glass colors a crystal's light. */
function busy(board, cave) {
  const reach = cave.reach();
  if (!reach || reach.wins < 1) return false;
  if (reach.all !== 2 ** board.groups - 1) return false;
  const crystals = new Set(board.cells.map((c) => (c.t === 'crystal' ? c.c : 0)));
  return board.cells.every((c, i) => {
    if (c.t === 'mirror' || c.t === 'cube' || c.t === 'rock' || c.t === 'bat') return reach.met[i] === 1;
    return c.t !== 'glass' || crystals.has(c.c);
  });
}

function choose(level) {
  const plan = planOf(level);
  const goal = wanted(level);
  const fewest = goal > 5.5 ? 3 : 2;
  let best = null;
  let good = 0;
  for (let k = 0; k < TRIES && (!best || (best.off > CLOSE && (good < COMPARE || best.off > FAR))); k++) {
    const made = lay(plan, seedOf(level, k));
    if (!made || made.least < fewest || OLD.has(made.rows.join('/'))) continue;
    const board = parse(made.rows, made.links);
    const cave = fast(board);
    const start = cave.look(0);
    if (start.lit || start.won) continue;
    // A quick look first: the full rating and the search for other solutions are the slow parts.
    if (Math.abs(rate(cave, 6) - goal) > (best ? 0.6 : 1.2)) continue;
    const rating = rate(cave, GAMES);
    const off = Math.abs(rating - goal);
    good++;
    if (best && off >= best.off) continue;
    if (solutions(board).length !== 1 || !busy(board, cave)) continue;
    best = { off, k, rating };
  }
  if (!best) throw new Error(`no cave for level ${level}`);
  return { line: best.k.toString(36), rating: best.rating, wanted: goal };
}

await run(import.meta.url, { id: 'lightbeam', first: FIRST, about: 'which try', choose });
