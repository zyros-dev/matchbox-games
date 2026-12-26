// Make the generated dungeon rooms: node tools/make-dungeon.mjs [to]
// For each level it lays out rooms from seed 42, searches every position they can reach, rates them with a simulated
// player, and keeps the one closest to the wanted difficulty. Every item and monster has to matter.
import { heat, seedOf } from '../src/lib/endless.ts';
import { FIRST, lay, planOf } from '../src/games/dungeon/generate.ts';
import { cleared, makeRoom, play } from '../src/games/dungeon/rules.ts';
import { engine, moveName, rate } from './dungeon-fast.mjs';
import { run } from './make.mjs';

/** The first levels go from 3 to about 16 moves (as powers of two). This line puts the easiest near 0, the last near 7. */
export const scale = (raw) => ((raw - 3) * 7) / 9.7;

/** Turns of torchlight and the fewest turns, as in the first levels. */
const MOST_TURNS = 9;
const FEWEST_BEST = 3;
const MOST_BEST = 8;
const SPARE = 4;
/** The most positions a room may have, so that the hint is quick on a phone. */
const LIMIT = 15000;
const CLOSE = 0.15;
const FAR = 0.45;

/** Between 3 and 7 (owner). */
const wanted = (level) => 3 + heat(level, FIRST) * 4;

/** Whether every monster and item changes the fewest turns. */
function allMatter({ map, items }, best) {
  const fewest = (m, i) => {
    const found = engine(makeRoom(m, i)).search(best, LIMIT * 2, true);
    return found ? found.best : best;
  };
  for (let j = 0; j < items.length; j += 2) {
    const without = fewest(map, items.slice(0, j) + items.slice(j + 2));
    if (without && without <= best) return false;
  }
  const monsters = map.match(/[rasbtw]/g).length;
  for (let m = 0; m < monsters; m++) {
    let k = 0;
    if (
      fewest(
        map.replace(/[rasbtw]/g, (c) => (k++ === m ? '.' : c)),
        items,
      ) === best
    )
      return false;
  }
  return true;
}

function choose(level) {
  const plan = planOf(level);
  const goal = wanted(level);
  let best = null;
  for (let k = 0; !best || (best.off > CLOSE && (best.off > FAR || k < 400) && k < 4000); k++) {
    if (k > 60000) throw new Error(`no room for level ${level}`);
    const layout = lay(plan, seedOf(level, k));
    const fast = engine(makeRoom(layout.map, layout.items));
    const quick = fast.search(MOST_BEST, LIMIT, true);
    if (!quick || quick.best < FEWEST_BEST) continue;
    const found = fast.search(MOST_TURNS, LIMIT);
    if (!found) continue;
    let pick = null;
    const ratings = rate(found, MOST_TURNS);
    for (let turns = Math.max(4, found.best); turns <= Math.min(MOST_TURNS, found.best + SPARE); turns++) {
      const rating = scale(ratings[turns]);
      const off = Math.abs(rating - goal);
      if (!pick || off < pick.off) pick = { off, rating, turns };
    }
    if ((best && pick.off >= best.off) || !allMatter(layout, found.best)) continue;
    best = { ...pick, k, layout, solution: found.solution };
  }
  prove(level, best);
  const solution = best.solution.map((a) => a.toString(36)).join('');
  return { line: `${best.k.toString(36)} ${best.turns} ${solution}`, rating: best.rating, wanted: goal };
}

/** The real rules have the last word. */
function prove(level, { layout, solution, turns }) {
  const room = makeRoom(layout.map, layout.items);
  let now = room.start;
  for (const a of solution) now = play(room, now, moveName(a));
  if (!cleared(now) || solution.length > turns) throw new Error(`level ${level} does not win`);
}

await run(import.meta.url, { id: 'dungeon', first: FIRST, about: 'which try, turns of light, a shortest solution', choose });
