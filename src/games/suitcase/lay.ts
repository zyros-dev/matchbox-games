import type { Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import type { Level } from './levels.ts';
import { blocked, fill, fixed, makeCase, shape, type Case, type Shape } from './rules.ts';
import { DRY, THINGS, UPRIGHT, WET } from './things.ts';

const STEPS = 150;

export interface Plan {
  readonly tier: number;
  readonly pockets: boolean;
  readonly hinge: boolean;
  readonly upright: boolean;
  readonly wet: boolean;
}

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

interface Put {
  readonly id: string;
  readonly r: number;
  readonly x: number;
  readonly y: number;
}

const SIZE = new Map(Object.keys(THINGS).map((id) => [id, shape(id, 0).cells.length]));
const sizeOf = (id: string): number => SIZE.get(id) ?? 0;

function clear(box: Case, t: Shape, x: number, y: number): boolean {
  if (x < box.hinge && x + t.w > box.hinge) return false;
  for (const [a, b] of t.cells)
    if (a + x < 0 || a + x >= box.w || box.grid[(b + y) * box.w + a + x] !== -1) return false;
  return true;
}

function lead(t: Shape): number {
  let least = t.w;
  for (const [a, b] of t.cells) if (b === 0 && a < least) least = a;
  return least;
}

function firstEmpty(box: Case): number {
  const left = box.grid.findIndex((v, k) => v === -1 && k % box.w < box.hinge);
  return left < 0 ? box.grid.indexOf(-1) : left;
}

class Packer {
  private readonly box: Case;
  private readonly pool: readonly string[];
  private readonly need: readonly string[];
  private readonly count: number;
  private readonly random: Rng;
  private readonly ids: string[] = [];
  private readonly out: Put[] = [];
  private free: number;
  private steps = STEPS;

  constructor(box: Case, pool: readonly string[], need: readonly string[], count: number, random: Rng) {
    this.box = box;
    this.pool = pool;
    this.need = need;
    this.count = count;
    this.random = random;
    this.free = box.grid.filter((v) => v === -1).length;
  }

  pack(): readonly Put[] | null {
    return this.step() ? this.out : null;
  }

  private step(): boolean {
    if (!this.free) return this.out.length === this.count;
    const square = firstEmpty(this.box);
    const missing = this.need.filter((id) => !this.ids.includes(id));
    for (const id of this.random.shuffle(this.pool)) {
      if (!this.suits(id, missing)) continue;
      const first = this.random.int(4);
      const only = fixed(this.box, id);
      for (let k = 0; k < (only ? 1 : 4); k++) {
        if (this.put(id, only ? 0 : (first + k) % 4, square)) return true;
        if (this.steps <= 0) return false;
      }
    }
    return false;
  }

  private suits(id: string, missing: readonly string[]): boolean {
    const left = this.count - this.out.length;
    const size = sizeOf(id);
    const rest = this.free - size;
    if (this.ids.includes(id) || rest < (left - 1) * 3 - 2 || rest > (left - 1) * 6) return false;
    if (size < 3 && this.ids.some((o) => sizeOf(o) < 3)) return false;
    return missing.length - (missing.includes(id) ? 1 : 0) <= left - 1;
  }

  private put(id: string, r: number, square: number): boolean {
    const { box, ids, out } = this;
    const y = Math.floor(square / box.w);
    const t = shape(id, r);
    const x = (square % box.w) - lead(t);
    if (this.steps <= 0 || !clear(box, t, x, y)) return false;
    ids.push(id);
    if (!blocked(box, ids, ids.length - 1, r, x, y)) {
      this.steps--;
      fill(box, id, r, x, y, ids.length - 1);
      this.free -= t.cells.length;
      out.push({ id, r, x, y });
      if (this.roomy() && this.step()) return true;
      out.pop();
      this.free += t.cells.length;
      fill(box, id, r, x, y, -1);
    }
    ids.pop();
    return false;
  }

  private roomy(): boolean {
    const { grid, w, hinge } = this.box;
    const left = this.count - this.out.length;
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
}

function pocketsOn(w: number, h: number, count: number, random: Rng): number[] {
  const corners = [0, w - 1, w * (h - 1), w * h - 1];
  const all = Array.from({ length: w * h }, (_, i) => i);
  return random.shuffle(random.int(2) ? corners : all).slice(0, count);
}

export function lay(plan: Plan, random: Rng): Level | null {
  const sizes = at(SIZES, plan.tier).filter(([w, h]) => !plan.hinge || (w === 6 && (plan.tier < 3 || h === 6)));
  const [w, h, wanted] = random.pick(sizes);
  const pockets = plan.pockets ? pocketsOn(w, h, 1 + random.int(4), random) : [];
  const count = Math.min(wanted, Math.floor((w * h - pockets.length) / 3.5));
  const rows = Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (__, x) => (pockets.includes(y * w + x) ? '#' : '.')).join(''),
  );
  const rules = { rows, hinge: plan.hinge ? 3 : 0, upright: plan.upright, wet: plan.wet };
  const pool = Object.keys(THINGS).filter(
    (id) => (plan.wet || !(WET.includes(id) || DRY.includes(id))) && (plan.upright || !UPRIGHT.includes(id)),
  );
  const need: string[] = [];
  if (plan.upright) need.push(random.pick(UPRIGHT));
  if (plan.wet) need.push(random.pick(WET), random.pick(DRY));
  const packed = new Packer(makeCase(rules), pool, need, count, random).pack();
  if (!packed) return null;
  const things = random.shuffle(packed).map((p) => ({ ...p, r0: UPRIGHT.includes(p.id) ? 0 : random.int(4) }));
  return { ...rules, things };
}
