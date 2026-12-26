import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import type { Level } from './levels.ts';
import { blocked, cellsAt, fixed, makeCase, shape, type Case } from './rules.ts';
import { DRY, WET } from './things.ts';

export type RuleName = 'hinge' | 'upright' | 'wet';

const PATIENCE = 2500;
const SEES = 0.8;

interface Place {
  readonly i: number;
  readonly cells: readonly number[];
  readonly near: readonly number[];
  readonly walls: number;
}

export interface Model {
  readonly covers: readonly (readonly Place[])[];
  readonly foes: readonly (readonly boolean[])[];
  readonly sizes: readonly number[];
  readonly around: readonly (readonly number[])[];
  readonly start: readonly number[];
}

function beside(box: Case, k: number): number[] {
  const x = k % box.w;
  const y = (k - x) / box.w;
  return [x > 0 ? k - 1 : -1, x < box.w - 1 ? k + 1 : -1, y > 0 ? k - box.w : -1, y < box.h - 1 ? k + box.w : -1];
}

function placeOf(box: Case, i: number, cells: readonly number[]): Place {
  const near: number[] = [];
  let walls = 0;
  const left = (k: number): boolean => k % box.w < box.hinge;
  for (const k of cells)
    for (const q of beside(box, k)) {
      if (q < 0 || box.grid[q] === -2) walls++;
      else if (!cells.includes(q) && !(box.hinge && left(k) !== left(q))) near.push(q);
    }
  return { i, cells, near, walls };
}

function placesOf(box: Case, ids: readonly string[], i: number): Place[] {
  const id = at(ids, i);
  const seen = new Set<string>();
  const out: Place[] = [];
  for (let r = 0; r < (fixed(box, id) ? 1 : 4); r++) {
    const s = shape(id, r);
    if (seen.has(s.key)) continue;
    seen.add(s.key);
    for (let y = 0; y + s.h <= box.h; y++)
      for (let x = 0; x + s.w <= box.w; x++)
        if (!blocked(box, ids, i, r, x, y))
          out.push(
            placeOf(
              box,
              i,
              cellsAt(id, r, x, y).map(([a, b]) => b * box.w + a),
            ),
          );
  }
  return out;
}

const clash = (a: string, b: string): boolean =>
  (WET.includes(a) && DRY.includes(b)) || (DRY.includes(a) && WET.includes(b));

export function modelOf(level: Level, off?: RuleName): Model {
  const box = makeCase({
    rows: level.rows,
    hinge: off === 'hinge' ? 0 : level.hinge,
    upright: off !== 'upright' && level.upright,
    wet: off !== 'wet' && level.wet,
  });
  const ids = level.things.map((t) => t.id);
  const covers: Place[][] = box.grid.map(() => []);
  ids.forEach((_, i) => {
    for (const place of placesOf(box, ids, i)) for (const k of place.cells) covers[k]?.push(place);
  });
  return {
    covers,
    foes: ids.map((a) => ids.map((b) => box.wet && clash(a, b))),
    sizes: ids.map((id) => shape(id, 0).cells.length),
    around: box.grid.map((_, k) => beside(box, k).filter((q) => q >= 0)),
    start: box.grid.map((v) => (v === -2 ? 1 : 0)),
  };
}

class Table {
  readonly grid: number[];
  readonly used: boolean[];
  private readonly owner: number[];
  private readonly foes: Model['foes'];

  constructor(model: Model) {
    this.grid = [...model.start];
    this.used = model.sizes.map(() => false);
    this.owner = model.start.map(() => -1);
    this.foes = model.foes;
  }

  fits({ i, cells, near }: Place): boolean {
    if (this.used[i]) return false;
    for (const k of cells) if (this.grid[k] !== 0) return false;
    const foe = this.foes[i];
    for (const k of near) {
      const o = this.owner[k] ?? -1;
      if (o >= 0 && foe?.[o]) return false;
    }
    return true;
  }

  set({ i, cells }: Place, on: boolean): void {
    this.used[i] = on;
    for (const k of cells) {
      this.grid[k] = on ? 1 : 0;
      this.owner[k] = on ? i : -1;
    }
  }
}

export function count(model: Model, cap: number, steps: number): number {
  const table = new Table(model);
  let found = 0;
  let left = steps;
  const step = (): boolean => {
    const free = table.grid.indexOf(0);
    if (free < 0) return ++found >= cap;
    for (const place of at(model.covers, free)) {
      if (!table.fits(place)) continue;
      if (--left < 0) return true;
      table.set(place, true);
      const stop = step();
      table.set(place, false);
      if (stop) return true;
    }
    return false;
  };
  step();
  return left < 0 ? cap : found;
}

class Player {
  private readonly model: Model;
  private readonly table: Table;
  private readonly random: Rng;
  private moves = 0;

  constructor(model: Model) {
    this.model = model;
    this.table = new Table(model);
    this.random = rng(7 + model.start.length * 31 + model.sizes.length);
  }

  game(): number {
    this.moves = 0;
    this.step();
    return this.moves;
  }

  private sums(): readonly [number, number] {
    const { sizes } = this.model;
    let low = 1;
    let high = 0;
    for (let i = 0; i < sizes.length; i++) {
      const s = sizes[i] ?? 0;
      if (this.table.used[i] !== false) continue;
      high |= (high << s) | (low >>> (32 - s));
      low |= low << s;
    }
    return [low, high];
  }

  private deadHole(): boolean {
    const { around } = this.model;
    const { grid } = this.table;
    const [low, high] = this.sums();
    const seen: boolean[] = [];
    const patch: number[] = [];
    for (let k = 0; k < grid.length; k++) {
      if (grid[k] !== 0 || seen[k]) continue;
      const from = patch.length;
      patch.push(k);
      seen[k] = true;
      for (let i = from; i < patch.length; i++)
        for (const b of around[patch[i] ?? 0] ?? [])
          if (grid[b] === 0 && !seen[b]) {
            seen[b] = true;
            patch.push(b);
          }
      const n = patch.length - from;
      if (((n < 32 ? low >>> n : high >>> (n - 32)) & 1) === 0) return true;
    }
    return false;
  }

  private tightest(): number {
    const { grid } = this.table;
    let best = 9;
    let ties = 0;
    let found = -1;
    for (let k = 0; k < grid.length; k++) {
      if (grid[k] !== 0) continue;
      let open = 0;
      for (const q of this.model.around[k] ?? []) if (grid[q] === 0) open++;
      if (open < best) {
        best = open;
        ties = 1;
        found = k;
      } else if (open === best && this.random() * ++ties < 1) found = k;
    }
    return found;
  }

  private choices(square: number): { place: Place; weight: number }[] {
    const out: { place: Place; weight: number }[] = [];
    for (const place of at(this.model.covers, square)) {
      if (!this.table.fits(place)) continue;
      let snug = place.walls;
      for (const k of place.near) snug += this.table.grid[k] ?? 0;
      const size = this.model.sizes[place.i] ?? 0;
      out.push({ place, weight: size * size * (snug + 1) });
    }
    return out;
  }

  private step(): boolean {
    const square = this.tightest();
    if (square < 0) return true;
    const list = this.choices(square);
    let sum = list.reduce((a, c) => a + c.weight, 0);
    while (list.length) {
      let v = this.random() * sum;
      let j = 0;
      while (j < list.length - 1 && (v -= at(list, j).weight) >= 0) j++;
      const [picked] = list.splice(j, 1);
      if (!picked) break;
      sum -= picked.weight;
      this.table.set(picked.place, true);
      const stop = this.deadHole() && this.random() < SEES ? false : ++this.moves >= PATIENCE || this.step();
      this.table.set(picked.place, false);
      if (stop) return true;
    }
    return false;
  }
}

export function rate(model: Model, games: number): number {
  const player = new Player(model);
  let total = 0;
  for (let g = 0; g < games; g++) total += player.game();
  return Math.round((Math.log2(total / games) - 1) * 80) / 100;
}
