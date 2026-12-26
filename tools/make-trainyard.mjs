// Make the generated Train yard levels: node tools/make-trainyard.mjs [to]
// For each level it lays out yards from seed 42, throws out those with a switch that does not matter, rates the rest
// with a simulated player, and keeps the one closest to the wanted difficulty.
import { heat, seedOf } from '../src/lib/endless.ts';
import { FIRST, lay, planOf } from '../src/games/trainyard/generate.ts';
import { parseYard } from '../src/games/trainyard/rules.ts';
import { run } from './make.mjs';
import { judge, rate } from './trainyard-rate.mjs';

/** Good yards to compare for each level, and how close to the wanted rating is close enough. */
const COMPARE = 40;
const CLOSE = 0.12;

/** Between 3 and 7 (owner). The first 48 levels go from 0 to 7. */
const wanted = (level) => 3 + heat(level, FIRST) * 4;

function choose(level) {
  const plan = planOf(level);
  const goal = wanted(level);
  let best = null;
  let good = 0;
  for (
    let k = 0;
    !best || (best.off > CLOSE && (good < COMPARE || (best.off > 0.4 && good < 600)) && k < 200000);
    k++
  ) {
    const code = lay(plan, seedOf(level, k));
    if (!code) continue;
    const yard = parseYard(code);
    const found = judge(yard);
    if (!found) continue;
    good++;
    // A quick look first: rating is the slow part.
    if (best && Math.abs(rate(yard, 16, 1, found.sim) - goal) > best.off + 0.5) continue;
    const rating = rate(yard, 100, 2, found.sim);
    const off = Math.abs(rating - goal);
    if (!best || off < best.off) best = { off, k, bits: found.bits, rating };
  }
  return { line: `${best.k.toString(36)} ${best.bits.toString(36)}`, rating: best.rating, wanted: goal };
}

await run(import.meta.url, { id: 'trainyard', first: FIRST, about: 'which try, then the switches to throw', choose });
