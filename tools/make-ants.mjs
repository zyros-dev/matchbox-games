// Chooses the generated Ant colony levels, not yet connected to the game: choose(level) gives one.
// For each level it lays out boards from seed 42, finds the fewest digs, rates them with a simulated player, and keeps
// the one closest to the wanted difficulty.
import { heat, seedOf } from '../src/lib/endless.ts';
import { digsFor, FIRST, lay, LETTERS, planOf } from '../src/games/ants/generate.ts';
import { finish, fill, fresh, hint, isWon, readLevel, step } from '../src/games/ants/rules.ts';
import { effort, greedy, solve } from './ants-fast.mjs';

/** Rated boards to compare for each level, and how close to the wanted rating is close enough. */
const COMPARE = 30;
const CLOSE = 0.15;
/** Never stop early this far from it. */
const FAR = 0.5;
/** Below this wanted rating a board may be won by just taking the shortest paths. */
const EASY = 3.6;
/** Makes the last five of the first levels rate 7. */
const SCALE = 0.98;

/** Between 3 and 7 (owner). The first 48 levels go from 0 to 7. */
const wanted = (level) => 3 + heat(level, FIRST) * 4;

const pack = (cells) =>
  Array.from({ length: Math.ceil(cells.length / 6) }, (_, i) =>
    LETTERS.charAt(cells.slice(6 * i, 6 * i + 6).reduce((s, c, j) => s | (c ? 1 << j : 0), 0)),
  ).join('');

/** The game's own search and hints, which run on the phone, have to agree and be able to win it. */
function hintsWin(L) {
  if (
    finish(
      L,
      fresh(L).map((p) => p >= 0),
    )?.cost !== L.digs
  )
    return false;
  let par = fresh(L);
  for (let turn = 0; turn < 30 && !isWon(L, par); turn++) {
    const h = hint(L, par);
    if (!h) return false;
    if (h.kind === 'fill') par = fill(L, par, h.square).par;
    else {
      let pen = h.path[0];
      for (const c of h.path.slice(1)) {
        const s = step(L, par, pen, c);
        if (s.kind !== 'dug') return false;
        ({ par, pen } = s);
        if (isWon(L, par)) break;
      }
    }
  }
  return isWon(L, par);
}

/** Every special rule on the board has to make a difference. */
function matters(L, best, plan) {
  if (plan.honey && !L.honey.some((i) => best.cells[i])) return false;
  if (plan.clay) {
    const soft = solve({ ...L, cost: L.cost.map((c) => Math.min(c, 1)) });
    if (soft && soft.cost >= best.cost) return false;
  }
  if (plan.rivals) {
    const calm = solve({ ...L, soldier: -1, guard: L.guard.map(() => false) });
    // With soldiers, solve() has already checked that they are worth fetching.
    if (!plan.soldier && (!calm || calm.cost >= best.cost)) return false;
  }
  return true;
}

export function choose(level) {
  const plan = planOf(level);
  const goal = wanted(level);
  let best = null;
  let rated = 0;
  for (let k = 0; !best || (best.off > CLOSE && (rated < COMPARE || best.off > FAR) && k < 3000); k++) {
    const rows = lay(plan, seedOf(level, k));
    if (rows === null) continue;
    const L = readLevel(`0 ${rows}`);
    const made = solve(L);
    if (!made) continue;
    const tunnels = pack(made.cells);
    // The same count as the phone will make from the stored tunnels.
    const digs = digsFor(rows, tunnels);
    if (digs !== made.cost) throw new Error(`Level ${level}: the tunnels cost ${digs}, not ${made.cost}`);
    if (goal >= EASY && greedy(L, digs)) continue;
    // A quick look first: rating is the slow part.
    if (best && Math.abs(effort(L, digs, 8) * SCALE - goal) > 0.7) {
      rated += 0.25;
      continue;
    }
    const rating = effort(L, digs, 40) * SCALE;
    const off = Math.abs(rating - goal);
    rated++;
    if (best && off >= best.off) continue;
    if (!matters(L, made, plan) || !hintsWin({ ...L, digs })) continue;
    best = { off, k, tunnels, rating };
  }
  return { line: `${best.k.toString(36)} ${best.tunnels}`, rating: best.rating, wanted: goal };
}
