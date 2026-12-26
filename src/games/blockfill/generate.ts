import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { lively, longPath } from './path.ts';
import { rating } from './rate.ts';
import type { Level } from './rules.ts';

export const CANDLE_FROM = 21;

interface Plan {
  readonly w: number;
  readonly h: number;
  readonly holes: number;
}

interface Tier {
  readonly upTo: number;
  readonly sizes: readonly (readonly [number, number])[];
  readonly holes: readonly [number, number];
}

const TIERS: readonly Tier[] = [
  { upTo: 1.8, sizes: [[4, 4]], holes: [1, 2] },
  {
    upTo: 2.5,
    sizes: [
      [4, 5],
      [5, 5],
    ],
    holes: [1, 3],
  },
  {
    upTo: 3.4,
    sizes: [
      [5, 5],
      [5, 6],
    ],
    holes: [2, 4],
  },
  {
    upTo: 4.3,
    sizes: [
      [5, 6],
      [6, 6],
    ],
    holes: [2, 4],
  },
  {
    upTo: 5.2,
    sizes: [
      [6, 6],
      [6, 7],
    ],
    holes: [2, 5],
  },
  {
    upTo: 6,
    sizes: [
      [6, 7],
      [7, 7],
    ],
    holes: [3, 6],
  },
  {
    upTo: Infinity,
    sizes: [
      [7, 7],
      [7, 8],
    ],
    holes: [3, 6],
  },
];

const FIRST: readonly Plan[] = [
  { w: 3, h: 3, holes: 0 },
  { w: 3, h: 4, holes: 1 },
  { w: 4, h: 4, holes: 1 },
];

export const hasCandle = (level: number): boolean => level >= CANDLE_FROM && Math.floor((level - 1) / 10) % 2 === 0;

function planOf(level: number, goal: number, random: Rng): Plan {
  const easy = FIRST[level - 1];
  if (easy) return easy;
  const tier = TIERS.find((t) => goal <= t.upTo) ?? at(TIERS, TIERS.length - 1);
  const [w, h] = random.pick(tier.sizes);
  const [least, most] = tier.holes;
  return { w, h, holes: least + random.int(most - least + 1) };
}

function wallsFor({ w, h, holes }: Plan, random: Rng): string {
  const walls = new Set(random.shuffle(Array.from({ length: w * h }, (_, i) => i)).slice(0, holes));
  return Array.from({ length: w * h }, (_, i) => (walls.has(i) ? '#' : '.')).join('');
}

function balanced(w: number, b: string): boolean {
  let lean = 0;
  for (let i = 0; i < b.length; i++) if (b[i] === '.') lean += ((i % w) + Math.floor(i / w)) % 2 ? 1 : -1;
  return Math.abs(lean) <= 1;
}

function layOut(plan: Plan, candle: boolean, random: Rng): Level | null {
  const b = wallsFor(plan, random);
  if (!balanced(plan.w, b)) return null;
  const path = longPath(plan.w, plan.h, b, random);
  if (!path || (path.length > 14 && !lively(plan.w, path))) return null;
  return { w: plan.w, h: plan.h, b, path, candle };
}

class LineRecipe implements Recipe<Level> {
  readonly first = 40;
  readonly tries = 14;
  readonly triesIfFar = 40;

  attempt({ level, goal, seed }: Ask): Rated<Level> | null {
    const random = rng(seed);
    const plan = planOf(level, goal, random);
    const laid = layOut(plan, hasCandle(level), random);
    if (!laid) return null;
    return { level: laid, rating: rating(laid, random) };
  }
}

export const generator = new Procedural(new LineRecipe());
