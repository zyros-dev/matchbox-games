import type { Rng } from '../../lib/rng.ts';
import { GONE, SIZE, type Car, type Level } from './rules.ts';

export type Vehicle = Pick<Car, 'taxi' | 'len' | 'hor' | 'line'> & { readonly low: boolean };

export interface Lot {
  readonly cars: readonly Vehicle[];
  readonly walls: readonly number[];
}

export interface Parked {
  readonly lot: Lot;
  readonly places: readonly number[];
}

export const parkedOf = (L: Level): Parked => ({
  lot: { cars: L.cars.map((c) => ({ ...c, low: c.gate?.low ?? false })), walls: L.walls },
  places: L.cars.map((c) => c.start),
});

export interface Graph {
  readonly size: number;
  readonly places: (position: number) => number[];
  readonly shut: (position: number) => boolean;
  readonly first: Int32Array;
  readonly next: Int32Array;
  readonly car: Uint8Array;
  readonly exit: Int32Array;
  readonly far: Int32Array;
}

export interface Solved {
  readonly par: number;
  readonly moved: number;
}

const g = (list: ArrayLike<number>, i: number): number => list[i] ?? 0;

const ROOM = 60000;
const SLOTS = 1 << 17;
const SPLIT = 10;
const MOVES = 40;

export class Walker {
  private readonly front = new Int32Array(ROOM);
  private readonly rest = new Int32Array(ROOM);
  private readonly stand = new Uint8Array(ROOM * SPLIT * 2);
  private readonly low = new Int32Array(ROOM);
  private readonly high = new Int32Array(ROOM);
  private readonly slots = new Int32Array(SLOTS);
  private readonly first = new Int32Array(ROOM + 1);
  private readonly next = new Int32Array(ROOM * MOVES);
  private readonly car = new Uint8Array(ROOM * MOVES);
  private readonly exit = new Int32Array(ROOM);
  private readonly parent = new Int32Array(ROOM);
  private readonly by = new Uint8Array(ROOM);
  private readonly from = new Int32Array(ROOM + 1);
  private readonly back = new Int32Array(ROOM * MOVES);
  private readonly fill = new Int32Array(ROOM + 1);
  private readonly far = new Int32Array(ROOM);
  private readonly queue = new Int32Array(ROOM);
  private size = 0;
  private vehicles = 0;
  private taxis: readonly number[] = [];

  explore(parked: Parked, limit: number): Graph | null {
    if (this.walk(parked, limit, false) === null) return null;
    const { size, first, next, car, exit, stand } = this;
    const n = parked.lot.cars.length;
    const places = (h: number): number[] => Array.from(stand.subarray(h * n, h * n + n));
    const { taxis } = this;
    const shut = (h: number): boolean => g(exit, h) < 0 && taxis.every((i) => g(stand, h * n + i) !== GONE);
    return { size, places, shut, first, next, car, exit, far: this.distances() };
  }

  solve(parked: Parked): Solved | null {
    let h = this.walk(parked, ROOM, true);
    if (h === null || h < 0) return null;
    let par = 0;
    let moved = 0;
    for (; h > 0; h = g(this.parent, h)) {
      par++;
      moved |= 1 << g(this.by, h);
    }
    return { par, moved };
  }

  private walk({ lot, places }: Parked, limit: number, untilWin: boolean): number | null {
    const { cars } = lot;
    const n = cars.length;
    this.vehicles = n;
    this.taxis = cars.flatMap((c, i) => (c.taxi ? [i] : []));
    const ends = Int32Array.from(cars, (c) => SIZE - c.len);
    const maskLow = new Int32Array(n * 6);
    const maskHigh = new Int32Array(n * 6);
    let treesLow = 0;
    let treesHigh = 0;
    for (const cell of lot.walls) {
      if (cell < 18) treesLow |= 1 << cell;
      else treesHigh |= 1 << (cell - 18);
    }
    cars.forEach((c, i) => {
      for (let p = 0; p <= SIZE - c.len; p++)
        for (let j = 0; j < c.len; j++) {
          const cell = c.hor ? c.line * SIZE + p + j : (p + j) * SIZE + c.line;
          const mask = cell < 18 ? maskLow : maskHigh;
          mask[i * 6 + p] = g(mask, i * 6 + p) | (1 << (cell % 18));
        }
    });
    const power = Int32Array.from(cars, (_, i) => 6 ** (i % SPLIT));
    const gates = Int32Array.from(cars, (c) => (c.taxi ? (c.low ? 0 : SIZE - c.len) : -1));
    const { front, rest, stand, low, high, slots, first, next, car, exit } = this;
    slots.fill(0);
    let a = 0;
    let b = 0;
    let x = treesLow;
    let y = treesHigh;
    places.forEach((p, i) => {
      if (i < SPLIT) a += p * g(power, i);
      else b += p * g(power, i);
      stand[i] = p;
      if (p === GONE) return;
      x |= g(maskLow, i * 6 + p);
      y |= g(maskHigh, i * 6 + p);
    });
    front[0] = a;
    rest[0] = b;
    low[0] = x;
    high[0] = y;
    slots[this.slotOf(a, b)] = 1;
    first[0] = 0;
    this.size = 1;
    let edges = 0;
    for (let h = 0; h < this.size; h++) {
      let out = -1;
      for (let i = 0, count = this.won(h) ? 0 : n; i < count; i++) {
        const p = g(stand, h * n + i);
        if (p === GONE) continue;
        const others = g(low, h) ^ g(maskLow, i * 6 + p);
        const more = g(high, h) ^ g(maskHigh, i * 6 + p);
        const end = g(ends, i);
        for (let dir = -1; dir <= 1; dir += 2)
          for (let q = p + dir; q >= 0 && q <= end; q += dir) {
            const to = i * 6 + q;
            if (others & g(maskLow, to) || more & g(maskHigh, to)) break;
            const place = q === g(gates, i) ? GONE : q;
            const step = (place - p) * g(power, i);
            a = g(front, h) + (i < SPLIT ? step : 0);
            b = g(rest, h) + (i < SPLIT ? 0 : step);
            const slot = this.slotOf(a, b);
            let found = g(slots, slot) - 1;
            if (found < 0) {
              if (this.size >= limit) return null;
              found = this.size++;
              front[found] = a;
              rest[found] = b;
              for (let k = 0; k < n; k++) stand[found * n + k] = g(stand, h * n + k);
              stand[found * n + i] = place;
              low[found] = place === GONE ? others : others | g(maskLow, to);
              high[found] = place === GONE ? more : more | g(maskHigh, to);
              slots[slot] = found + 1;
              this.parent[found] = h;
              this.by[found] = i;
              if (untilWin && place === GONE && this.won(found)) return found;
            }
            if (place === GONE && out < 0) out = edges;
            next[edges] = found;
            car[edges++] = i;
          }
      }
      exit[h] = out;
      first[h + 1] = edges;
    }
    return -1;
  }

  private won(h: number): boolean {
    for (const i of this.taxis) if (g(this.stand, h * this.vehicles + i) !== GONE) return false;
    return true;
  }

  private slotOf(a: number, b: number): number {
    const { front, rest, slots } = this;
    let s = (Math.imul(a, -1640531535) ^ Math.imul(b, 374761393)) >>> 15;
    for (let found = g(slots, s); found && (front[found - 1] !== a || rest[found - 1] !== b); found = g(slots, s))
      s = (s + 1) & (SLOTS - 1);
    return s;
  }

  private distances(): Int32Array {
    const { size, first, next, from, fill, back, queue } = this;
    const edges = g(first, size);
    from.fill(0, 0, size + 1);
    for (let e = 0; e < edges; e++) from[g(next, e) + 1] = g(from, g(next, e) + 1) + 1;
    for (let h = 0; h < size; h++) from[h + 1] = g(from, h + 1) + g(from, h);
    fill.set(from.subarray(0, size + 1));
    for (let h = 0; h < size; h++)
      for (let e = g(first, h); e < g(first, h + 1); e++) {
        const to = g(next, e);
        back[g(fill, to)] = h;
        fill[to] = g(fill, to) + 1;
      }
    const far = this.far.subarray(0, size).fill(-1);
    let tail = 0;
    for (let h = 0; h < size; h++)
      if (this.won(h)) {
        far[h] = 0;
        queue[tail++] = h;
      }
    for (let q = 0; q < tail; q++) {
      const h = g(queue, q);
      for (let e = g(from, h); e < g(from, h + 1); e++) {
        const before = g(back, e);
        if (g(far, before) >= 0) continue;
        far[before] = g(far, h) + 1;
        queue[tail++] = before;
      }
    }
    return far;
  }
}

const LOST = 100000;

export function wander({ first, next, car, exit, far }: Graph, start: number, runs: number, random: Rng): number {
  let seed = random.int(1 << 30) + 1;
  let total = 0;
  for (let run = 0; run < runs; run++) {
    let here = start;
    let last = -1;
    let moves = 0;
    while (g(far, here) !== 0 && moves < LOST) {
      let e = g(exit, here);
      if (e < 0) {
        const from = g(first, here);
        const size = g(first, here + 1) - from;
        const skip = car[from] === last && car[from + size - 1] === last ? -1 : last;
        do {
          seed ^= seed << 13;
          seed ^= seed >>> 17;
          seed ^= seed << 5;
          e = from + ((seed >>> 0) % size);
        } while (car[e] === skip);
      }
      last = g(car, e);
      here = g(next, e);
      moves++;
    }
    total += moves;
  }
  return total / runs;
}

export const ratingOf = (moves: number, par: number): number =>
  Math.round(((Math.log2(moves) + 2 * Math.log2(par)) / 2 - 1.71) * 740) / 1000;
