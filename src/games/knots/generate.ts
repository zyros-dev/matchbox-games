/**
 * Makes the levels after the first ones: lays out ropes from a seed, then rates and solves the board. Whole numbers only
 * in `lay`: phones can round functions like hypot and sin differently.
 */
import { heat } from '../../levels/difficulty.ts';
import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { rate, solve, tableOf } from './fast.ts';
import { LEVELS } from './levels.ts';
import { makeBoard, type Level, type Point } from './rules.ts';

type Layout = Pick<Level, 'c' | 'r' | 'f'>;

const FIRST = LEVELS.length;
const FREE = 150;
/** Smallest distance between two holes. */
const GAP = 18;

interface Plan {
  readonly ropes: number;
  readonly empty: number;
  readonly plates: number;
  readonly short: number;
}

/** Every ten levels bring another mix of iron plates and short ropes. The hardest always have plates. */
function planOf(level: number): Plan {
  const hot = heat(level, FIRST);
  const n = level - FIRST - 1;
  const kind = Math.floor(n / 10) % 4;
  const plates = kind === 1 || kind === 3 || hot > 0.6;
  const short = kind === 2 || kind === 3;
  return {
    ropes: hot < 0.12 ? 6 : hot < 0.3 ? 7 : hot < 0.45 ? 8 : 9,
    // Hard ones are tight. With more empty holes there is nearly always a short way.
    empty: hot > 0.55 ? 1 + (n % 2) : at([2, 1, 3, 2, 1, 4], n % 6),
    plates: plates ? (hot > 0.8 ? 5 : hot > 0.6 ? 4 : 2) + (n % 3) : 0,
    short: short ? 2 + (n % 3) : 0,
  };
}

const apart = (a: Point, b: Point): number => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

function lay(plan: Plan, seed: number): Layout | null {
  const random = rng(seed);
  const c: Point[] = [];
  const holes = plan.ropes * 2 + plan.empty;
  for (let tries = 0; c.length < holes; tries++) {
    if (tries > 900) return null;
    const p: Point = [9 + random.int(83), 9 + random.int(103)];
    if (c.every((q) => apart(p, q) >= GAP * GAP)) c.push(p);
  }
  const left = random.shuffle(c.map((_, i) => i));
  const r: (readonly [number, number, number])[] = [];
  for (let i = 0; i < plan.ropes; i++) {
    const a = left.shift();
    if (a === undefined) return null;
    // Of a few holes the nearest, so that ropes are not all as long as the board.
    const few = left.slice(0, 1 + random.int(3));
    const b = few.reduce((x, y) => (apart(at(c, y), at(c, a)) < apart(at(c, x), at(c, a)) ? y : x));
    left.splice(left.indexOf(b), 1);
    const reach = i < plan.short ? Math.ceil(Math.sqrt(apart(at(c, a), at(c, b)))) + 6 + random.int(18) : FREE;
    r.push([a, b, reach]);
  }
  const ends = random.shuffle(Array.from({ length: plan.ropes * 2 }, (_, i) => i));
  const f = ends.slice(0, plan.plates).sort((a, b) => a - b);
  return { c, r, f };
}

/** Positions the solver may look at. */
const CAP = 5000;
/** A quick look that is further off than this is not worth the full rating. */
const HOPELESS = 0.7;

class KnotsRecipe implements Recipe<Level> {
  readonly first = FIRST;
  readonly tries = 60;
  readonly triesIfFar = 200;

  attempt({ level, goal, seed, within }: Ask): Rated<Level> | null {
    const layout = lay(planOf(level), seed);
    if (!layout) return null;
    const board = makeBoard({ ...layout, m: 0, s: [] });
    const { least, pairs } = board.measure(board.start);
    if (pairs < 3 || least > 7) return null;
    const table = tableOf(board);
    if (within < Infinity && Math.abs(rate(table, 6) - goal) > HOPELESS) return null;
    const rating = rate(table, 24);
    if (Math.abs(rating - goal) >= within) return null;
    const s = solve(table, CAP);
    return s && s.length > 1 ? { level: { ...layout, m: s.length, s }, rating } : null;
  }
}

export const generator = new Procedural(new KnotsRecipe());
