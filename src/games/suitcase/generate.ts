/**
 * Lays out a generated level from its number and a seed: the case is filled with things first, so it can always be
 * packed. tools/make-suitcase.mjs picks the try that fits best. Players have saved positions on these cases, so never
 * change what this returns. Whole numbers only, apart from heat().
 */
import { heat } from '../../lib/endless.ts';
import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { blocked, fill, makeCase, shape, type Case, type Shape } from './rules.ts';
import { DRY, THINGS, UPRIGHT, WET } from './things.ts';

/** The hand-ordered levels come first. */
export const FIRST = 48;
/** Places to try before a filling is given up. */
const STEPS = 600;

export interface Plan {
  /** 0 easy to 4 hard: which case sizes and how many things. */
  readonly tier: number;
  readonly pockets: boolean;
  readonly hinge: boolean;
  readonly upright: boolean;
  readonly wet: boolean;
}

export interface Laid {
  readonly rows: readonly string[];
  readonly hinge: number;
  readonly things: readonly {
    readonly id: string;
    readonly r0: number;
    readonly r: number;
    readonly x: number;
    readonly y: number;
  }[];
}

/** Ten levels share a mix of at most two special rules. */
const MIXES = [
  'pockets upright',
  'hinge wet',
  'wet pockets',
  'upright wet',
  'hinge pockets',
  'wet',
  'pockets',
  'hinge upright',
  'upright',
  'hinge wet',
] as const;

/** Width, height, things. Only sizes that the first levels have. A hinge needs a width of 6. */
const SIZES: readonly (readonly (readonly [number, number, number])[])[] = [
  [
    [5, 4, 5],
    [5, 5, 5],
    [5, 5, 6],
    [6, 4, 5],
    [6, 4, 6],
  ],
  [
    [5, 5, 6],
    [6, 4, 6],
    [6, 5, 6],
    [6, 5, 7],
  ],
  [
    [5, 5, 6],
    [6, 5, 6],
    [6, 5, 7],
    [6, 6, 7],
  ],
  [
    [6, 5, 7],
    [6, 6, 7],
    [6, 6, 8],
    [7, 5, 7],
  ],
  [
    [6, 6, 8],
    [6, 6, 7],
    [7, 5, 8],
  ],
];

export function planOf(level: number): Plan {
  const hot = heat(level, FIRST);
  const mix: string = at(MIXES, Math.floor((level - FIRST - 1) / 10) % MIXES.length);
  return {
    tier: hot < 0.15 ? 0 : hot < 0.4 ? 1 : hot < 0.65 ? 2 : hot < 0.85 ? 3 : 4,
    pockets: mix.includes('pockets'),
    hinge: mix.includes('hinge'),
    upright: mix.includes('upright'),
    wet: mix.includes('wet'),
  };
}

/** Sewn-in pockets: in the corners, or anywhere. */
function pocketsOn(w: number, h: number, count: number, random: Rng): number[] {
  const corners = [0, w - 1, w * (h - 1), w * h - 1];
  const all = Array.from({ length: w * h }, (_, i) => i);
  return random.shuffle(random.int(2) ? corners : all).slice(0, count);
}

interface Put {
  id: string;
  r: number;
  x: number;
  y: number;
}

/**
 * True if what is empty can still be filled: each hole takes at least one thing, and only one thing may be tiny.
 */
function roomy(box: Case, left: number): boolean {
  const { grid, w, hinge } = box;
  // plain arrays and no objects: this runs for every thing that is tried
  const seen: boolean[] = [];
  const hole: number[] = [];
  let holes = 0;
  let tiny = 0;
  const look = (b: number): void => {
    if (grid[b] === -1 && !seen[b]) {
      seen[b] = true;
      hole.push(b);
    }
  };
  for (let k = 0; k < grid.length; k++) {
    if (grid[k] !== -1 || seen[k]) continue;
    const from = hole.length;
    look(k);
    for (let i = from; i < hole.length; i++) {
      const a = at(hole, i);
      const x = a % w;
      if (x > 0 && x !== hinge) look(a - 1);
      if (x < w - 1 && x + 1 !== hinge) look(a + 1);
      look(a - w);
      look(a + w);
    }
    holes++;
    if (hole.length - from < 3) tiny++;
    if (holes > left || tiny > 1) return false;
  }
  return true;
}

/** A quick no for the places that are off the case or not empty, before the game's rules are asked. */
function clear(box: Case, t: Shape, x: number, y: number): boolean {
  for (const [a, b] of t.cells)
    if (a + x < 0 || a + x >= box.w || box.grid[(b + y) * box.w + a + x] !== -1) return false;
  return true;
}

/** The first empty square, the left side of a hinge before the right. */
function firstEmpty(box: Case): number {
  const left = box.grid.findIndex((v, k) => v === -1 && k % box.w < box.hinge);
  return left < 0 ? box.grid.indexOf(-1) : left;
}

/** Fill the first empty square with one thing after another until `count` things fill the case. */
function pack(box: Case, pool: readonly string[], need: readonly string[], count: number, random: Rng): Put[] | null {
  const ids: string[] = [];
  const out: Put[] = [];
  let free = box.grid.filter((v) => v === -1).length;
  let steps = STEPS;
  const size = (id: string): number => shape(id, 0).cells.length;
  const step = (): boolean => {
    if (!free) return out.length === count;
    const left = count - out.length;
    const spot = firstEmpty(box);
    const ax = spot % box.w;
    const ay = (spot - ax) / box.w;
    const missing = need.filter((id) => !ids.includes(id));
    for (const id of random.shuffle(pool)) {
      if (ids.includes(id)) continue;
      const s = size(id);
      // the things still to come must be able to fill what is left, and only one of them may be tiny
      if (free - s < (left - 1) * 3 - 2 || free - s > (left - 1) * 6) continue;
      if (s < 3 && ids.some((o) => size(o) < 3)) continue;
      if (missing.length - (missing.includes(id) ? 1 : 0) > left - 1) continue;
      const first = random.int(4);
      for (let k = 0; k < (box.upright && UPRIGHT.includes(id) ? 1 : 4); k++) {
        const r = box.upright && UPRIGHT.includes(id) ? 0 : (first + k) % 4;
        const t = shape(id, r);
        const x = ax - Math.min(...t.cells.filter((p) => p[1] === 0).map((p) => p[0]));
        ids.push(id);
        if (steps > 0 && clear(box, t, x, ay) && !blocked(box, ids, ids.length - 1, r, x, ay)) {
          steps--;
          fill(box, id, r, x, ay, ids.length - 1);
          free -= s;
          out.push({ id, r, x, y: ay });
          if (roomy(box, count - out.length) && step()) return true;
          out.pop();
          free += s;
          fill(box, id, r, x, ay, -1);
        }
        ids.pop();
        if (steps <= 0) return false;
      }
    }
    return false;
  };
  return step() ? out : null;
}

export function lay(plan: Plan, seed: number): Laid | null {
  const random = rng(seed);
  // A hinge splits the case into two easier halves, so the hard ones with a hinge are the big ones.
  const sizes = at(SIZES, plan.tier).filter(([w, h]) => !plan.hinge || (w === 6 && (plan.tier < 3 || h === 6)));
  const [w, h, wanted] = random.pick(sizes);
  const pockets = plan.pockets ? pocketsOn(w, h, 1 + random.int(4), random) : [];
  const count = Math.min(wanted, Math.floor((w * h - pockets.length) / 3.5));
  const rows = Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (__, x) => (pockets.includes(y * w + x) ? '#' : '.')).join(''),
  );
  const hinge = plan.hinge ? 3 : 0;
  // A thing under a rule that is not in the mix would carry a badge, so it stays at home.
  const pool = Object.keys(THINGS).filter(
    (id) => (plan.wet || !(WET.includes(id) || DRY.includes(id))) && (plan.upright || !UPRIGHT.includes(id)),
  );
  const need: string[] = [];
  if (plan.upright) need.push(random.pick(UPRIGHT));
  if (plan.wet) need.push(random.pick(WET), random.pick(DRY));
  const packed = pack(makeCase(rows, hinge, FIRST + 1), pool, need, count, random);
  if (!packed) return null;
  const things = random.shuffle(packed).map((p) => ({ ...p, r0: UPRIGHT.includes(p.id) ? 0 : random.int(4) }));
  return { rows, hinge, things };
}
