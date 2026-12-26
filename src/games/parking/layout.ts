import type { Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import type { Parked, Vehicle } from './fast.ts';
import type { Stored } from './levels.ts';
import { GONE, SIZE } from './rules.ts';

export interface Plan {
  readonly taxis: number;
  readonly trees: number;
  readonly vehicles: number;
  readonly long: number;
}

export const cellsAt = (c: Vehicle, p: number): number[] =>
  Array.from({ length: c.len }, (_, j) => (c.hor ? c.line * SIZE + p + j : (p + j) * SIZE + c.line));

const laneOf = (c: Vehicle): string => `${c.hor}${c.line}`;

class Yard {
  readonly cars: Vehicle[] = [];
  readonly places: number[] = [];
  readonly walls: number[] = [];
  private readonly taken = new Set<number>();

  park(c: Vehicle, p: number): boolean {
    const cells = cellsAt(c, p);
    if (cells.some((k) => this.taken.has(k)) || this.shutsIn(c, p)) return false;
    for (const k of cells) this.taken.add(k);
    this.cars.push(c);
    this.places.push(p);
    return true;
  }

  private shutsIn(c: Vehicle, p: number): boolean {
    return this.cars.some((o, i) => {
      if (laneOf(o) !== laneOf(c) || (!o.taxi && !c.taxi)) return false;
      if (o.taxi && c.taxi) return true;
      const q = at(this.places, i);
      return o.taxi ? o.low === p < q : c.low === q < p;
    });
  }

  plant(cell: number): boolean {
    if (this.taken.has(cell)) return false;
    this.taken.add(cell);
    this.walls.push(cell);
    return true;
  }

  ways(): Set<number> {
    return new Set(
      this.cars.flatMap((c, i) => {
        if (!c.taxi) return [];
        const p = at(this.places, i);
        const from = c.low ? 0 : p + c.len;
        return Array.from({ length: c.low ? p : SIZE - from }, (_, j) =>
          c.hor ? c.line * SIZE + from + j : (from + j) * SIZE + c.line,
        );
      }),
    );
  }

  parked(): Parked {
    return { lot: { cars: this.cars, walls: this.walls }, places: this.places };
  }
}

const TRIES = 300;

function addTaxis(yard: Yard, count: number, random: Rng): void {
  for (let tries = 0; yard.cars.filter((c) => c.taxi).length < count && tries < TRIES; tries++) {
    const c: Vehicle = { taxi: true, len: 2, hor: random() < 0.5, line: random.int(SIZE), low: random() < 0.5 };
    yard.park(c, c.low ? 1 + random.int(SIZE - 2) : random.int(SIZE - 2));
  }
}

function addTrees(yard: Yard, count: number, random: Rng): void {
  const ways = yard.ways();
  for (let tries = 0; yard.walls.length < count && tries < TRIES; tries++) {
    const cell = random.int(SIZE * SIZE);
    if (!ways.has(cell)) yard.plant(cell);
  }
}

function addOthers(yard: Yard, plan: Plan, random: Rng): void {
  let long = yard.cars.filter((c) => c.len === 3).length;
  for (let tries = 0; yard.cars.length < plan.vehicles && tries < TRIES; tries++) {
    const len = long < plan.long && tries < TRIES / 2 ? 3 : 2;
    const c: Vehicle = { taxi: false, len, hor: random() < 0.5, line: random.int(SIZE), low: false };
    if (yard.park(c, random.int(SIZE - len + 1)) && len === 3) long++;
  }
}

export function lay(plan: Plan, random: Rng): Parked {
  const yard = new Yard();
  addTaxis(yard, plan.taxis, random);
  addTrees(yard, plan.trees, random);
  addOthers(yard, plan, random);
  return yard.parked();
}

export function change({ lot, places }: Parked, plan: Plan, random: Rng): Parked {
  const all = lot.cars.flatMap((c, i) => (c.taxi && plan.taxis === 1 ? [] : [i]));
  const lifted = new Set(all.length ? [random.pick(all)] : []);
  if (all.length && random() < 0.5) lifted.add(random.pick(all));
  const yard = new Yard();
  for (const cell of lot.walls) yard.plant(cell);
  lot.cars.forEach((c, i) => {
    const p = at(places, i);
    if (!lifted.has(i) && p !== GONE) yard.park(c, p);
  });
  addTaxis(yard, plan.taxis, random);
  addOthers(yard, plan, random);
  return yard.parked();
}

export function write({ lot: { cars, walls }, places }: Parked, par: number): Stored {
  const cell = (i: number): number => at(cellsAt(at(cars, i), at(places, i)), 0);
  const grid = Array.from({ length: SIZE * SIZE }, (_, k): string => (walls.includes(k) ? '#' : '.'));
  const gates: string[] = [];
  let others = 0;
  for (const i of cars.map((_, k) => k).sort((a, b) => cell(a) - cell(b))) {
    const c = at(cars, i);
    const letter = c.taxi ? 'XYZ'.charAt(gates.length) : 'abcdefghijklmnopqrstuvw'.charAt(others++);
    for (const k of cellsAt(c, at(places, i))) grid[k] = letter;
    if (c.taxi) gates.push(`${c.hor ? (c.low ? 'L' : 'R') : c.low ? 'T' : 'B'}${c.line}`);
  }
  const rows = Array.from({ length: SIZE }, (_, y) => grid.slice(y * SIZE, (y + 1) * SIZE).join(''));
  return { rows, gates, par };
}
