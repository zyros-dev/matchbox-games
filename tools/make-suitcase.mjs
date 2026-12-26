// Make the generated Suitcase levels: node tools/make-suitcase.mjs [to]
// For each level it fills cases from seed 42, rates them with a simulated player, and keeps the one closest to the
// wanted difficulty on which every rule does something. No case with the same things comes twice.
import { writeFileSync, readFileSync } from 'node:fs';
import { isMainThread } from 'node:worker_threads';
import { heat, seedOf } from '../src/lib/endless.ts';
import { FIRST, lay, planOf } from '../src/games/suitcase/generate.ts';
import { LEVELS } from '../src/games/suitcase/levels.ts';
import { count, model, rate } from './suitcase-fast.mjs';
import { run } from './make.mjs';

/** What a rule that rules nothing out counts against a case, in rating points. */
const IDLE = 0.2;
/** Cases to compare for each level, and how close to the wanted rating is close enough. */
const COMPARE = 20;
const CLOSE = 0.12;
/** Never stop early this far from it. */
const FAR = 0.4;
const TRIES = 900;

/** The player's count on a scale shared with the other games: the first levels go from 0 to 7. */
const scale = (raw) => (raw - 1) * 0.8;
/** Between 3 and 7 (owner). */
const wanted = (level) => 3 + heat(level, FIRST) * 4;

/** The same case with the same things is the same puzzle. */
const keyOf = ({ rows, hinge, things }) =>
  `${rows.join('/')} ${hinge} ${things
    .map((t) => t.id)
    .sort()
    .join()}`;
const firsts = new Set(
  LEVELS.map((l) =>
    keyOf({
      rows: l.b.split('/'),
      hinge: l.h ?? 0,
      things: l.p.split(' ').map((s) => ({ id: s.split(':')[0] })),
    }),
  ),
);

/** How many of the hinge, the arrow and the wet thing rule out no full packing at all. */
function idle(layout, level, plan, m) {
  const rules = ['hinge', 'upright', 'wet'].filter((r) => plan[r]);
  if (!rules.length) return 0;
  const cap = 60;
  const packings = count(m, cap, 20000);
  if (packings >= cap) return rules.length;
  return rules.filter((r) => count(model(layout, level, r), packings + 1, 20000) <= packings).length;
}

function choose(level, taken = firsts) {
  const plan = planOf(level);
  const goal = wanted(level);
  let best = null;
  let compared = 0;
  for (
    let k = 0;
    !best || (best.score > CLOSE && compared < COMPARE && k < TRIES) || (best.off > FAR && k < TRIES);
    k++
  ) {
    if (k >= 4 * TRIES) throw new Error(`Nothing for level ${level}`);
    const layout = lay(plan, seedOf(level, k));
    if (!layout || taken.has(keyOf(layout))) continue;
    const m = model(layout, level);
    // A quick look first: rating is the slow part.
    if (best && Math.abs(scale(rate(m, 6)) - goal) > 0.9) {
      compared += 0.2;
      continue;
    }
    const rating = scale(rate(m, 40));
    const off = Math.abs(rating - goal);
    compared++;
    if (best && off >= best.score) continue;
    const score = off + IDLE * idle(layout, level, plan, m);
    if (best && score >= best.score) continue;
    best = { off, score, k, rating, key: keyOf(layout) };
  }
  return { line: best.k.toString(36), rating: best.rating, wanted: goal, key: best.key };
}

await run(import.meta.url, { id: 'suitcase', first: FIRST, about: 'which try', choose });

// Levels are chosen apart from each other, so now and then two are alike. The later one is chosen again.
if (isMainThread) {
  const file = new URL('../src/games/suitcase/endless.ts', import.meta.url);
  const table = new URL('./ratings/suitcase.txt', import.meta.url);
  const source = readFileSync(file, 'utf8');
  const [head, body, tail] = source.split('`');
  const lines = body.split('\n');
  const ratings = readFileSync(table, 'utf8').trimEnd().split('\n');
  const layouts = lines.map((line, i) => lay(planOf(FIRST + 1 + i), seedOf(FIRST + 1 + i, parseInt(line, 36))));
  const taken = new Set([...firsts, ...layouts.map(keyOf)]);
  const seen = new Set(firsts);
  let again = 0;
  layouts.forEach((layout, i) => {
    const key = keyOf(layout);
    if (!seen.has(key)) return void seen.add(key);
    const made = choose(FIRST + 1 + i, taken);
    lines[i] = made.line;
    ratings[i] = `${made.rating.toFixed(2)} ${made.wanted.toFixed(2)}`;
    taken.add(made.key);
    seen.add(made.key);
    again++;
  });
  writeFileSync(file, `${head}\`${lines.join('\n')}\`${tail}`);
  writeFileSync(table, ratings.join('\n') + '\n');
  console.log(again, 'alike, chosen again');
}
