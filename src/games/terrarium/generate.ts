import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { deal, type Plan, type Special } from './deal.ts';
import { Tinkerer } from './fast.ts';
import { LEVELS, type Level } from './levels.ts';
import { count } from './rules.ts';

const SCALE = 0.5;
const SHELF = 5;
const STEPS = 6;
const KINDS = 6;

const MIXES: readonly (readonly Special[])[] = [['m'], ['b'], ['g'], ['m', 'b'], ['b', 'g'], ['g', 'm']];

interface Tier {
  readonly upTo: number;
  readonly sizes: readonly (readonly [number, number])[];
  readonly shelf: number;
}

const TIERS: readonly Tier[] = [
  { upTo: 3.6, sizes: [[4, 4]], shelf: 7 },
  {
    upTo: 4.6,
    sizes: [
      [4, 4],
      [5, 4],
    ],
    shelf: 9,
  },
  {
    upTo: 5.6,
    sizes: [
      [5, 4],
      [4, 5],
    ],
    shelf: 11,
  },
  { upTo: Infinity, sizes: [[5, 5]], shelf: 14 },
];

const tierOf = (goal: number): Tier => TIERS.find((t) => goal <= t.upTo) ?? at(TIERS, TIERS.length - 1);

export function planOf(level: number, goal: number, turn: number): Plan {
  const n = level - LEVELS.length - 1;
  const [w, h] = at(tierOf(goal).sizes, (n + turn) % tierOf(goal).sizes.length);
  const size = w * h;
  const specials = at(MIXES, Math.floor(n / 10) % MIXES.length);
  return {
    w,
    h,
    lamps: Math.round(size / 7) + (turn % 2),
    dishes: Math.round(size / 9) + ((turn >> 1) % 2),
    stones: 2 + (turn % 3),
    plants: Math.round(size * 0.4),
    specials,
    each: size > 18 && specials.length < 2 ? 2 : 1,
  };
}

export const rate = (level: Level, games: number, budget: number): number =>
  Math.round(new Tinkerer(level).trouble(games, budget) * SCALE * 1000) / 1000;

function rooted(w: number, solution: readonly string[], order: readonly number[], shelf: number): Level {
  const kinds = new Set<string>();
  const taken = new Set<number>();
  for (const i of order) {
    const c = at(solution, i);
    if (taken.size === shelf || (!kinds.has(c) && kinds.size === KINDS)) continue;
    kinds.add(c);
    taken.add(i);
  }
  const b = solution.map((c, i) => (taken.has(i) ? '.' : c)).join('');
  return { w, b, s: solution.join('') };
}

function won(level: Level): boolean {
  const put = Array.from(level.s, (c, i) => (level.b[i] === '.' ? c : '.'));
  return count(level, put).won;
}

class TerrariumRecipe implements Recipe<Level> {
  readonly first = LEVELS.length;
  readonly tries = 12;
  readonly triesIfFar = 40;

  attempt({ level, goal, seed, within }: Ask): Rated<Level> | null {
    const random = rng(seed);
    const plan = planOf(level, goal, random.int(12));
    const solution = deal(plan, random);
    if (!solution) return null;
    const pieces = solution.map((c, i) => (c === '.' || c === '#' ? -1 : i)).filter((i) => i >= 0);
    if (pieces.length < SHELF) return null;
    const found = this.walk(plan, goal, solution, random.shuffle(pieces));
    if (Math.abs(found.rating - goal) >= within + 0.5) return null;
    const rating = rate(found.level, 12, 12000);
    if (Math.abs(rating - goal) >= within || !won(found.level)) return null;
    return { level: found.level, rating };
  }

  private walk(plan: Plan, goal: number, solution: readonly string[], order: readonly number[]): Rated<Level> {
    const clamp = (n: number): number => Math.max(SHELF, Math.min(order.length, n));
    const look = (shelf: number): Rated<Level> => {
      const level = rooted(plan.w, solution, order, shelf);
      return { level, rating: rate(level, 4, 4000 + (goal > 5 ? 4000 : 0)) };
    };
    let shelf = clamp(tierOf(goal).shelf);
    let best = look(shelf);
    const way = best.rating < goal ? 1 : -1;
    for (let k = 0; k < STEPS; k++) {
      const next = clamp(shelf + way);
      if (next === shelf) break;
      shelf = next;
      const found = look(shelf);
      if (Math.abs(found.rating - goal) < Math.abs(best.rating - goal)) best = found;
      if ((found.rating - goal) * way > 0) break;
    }
    return best;
  }
}

export const generator = new Procedural(new TerrariumRecipe());
