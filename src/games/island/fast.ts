import type { Rng } from '../../lib/rng.ts';
import { TILES, type Island, type Kind } from './rules.ts';

const KINDS = Object.keys(TILES) as readonly string[];
const EMPTY = -1;

const g = (list: Int32Array, i: number): number => list[i] ?? 0;

export interface Sample {
  readonly shares: (target: number) => number;
  readonly top: number;
  readonly arrangement: readonly number[];
}

export class Table {
  private readonly cells: number;
  private readonly around: Int32Array;
  private readonly from: Int32Array;
  private readonly coast: Int32Array;
  private readonly board: Int32Array;
  private readonly start: Int32Array;
  private readonly codes: Int32Array;
  private readonly queue: Int32Array;
  private readonly gain: Int32Array;
  private readonly kinds: Int32Array;
  private readonly shore: Int32Array;
  private readonly first: Int32Array;
  private readonly worth: Int32Array;
  private readonly known: Int32Array;
  private readonly seen: Int32Array;
  private readonly free: Int32Array;

  constructor(m: Island, tiles: readonly Kind[]) {
    const code = (k: string): number => KINDS.indexOf(k);
    const types = [...new Set(tiles)];
    const used = types.map((k) => TILES[k]);
    this.codes = Int32Array.from(types, code);
    this.cells = m.cells.length;
    this.around = Int32Array.from(m.cells.flatMap((c) => c.next));
    this.from = new Int32Array(this.cells + 1);
    m.cells.forEach((c, i) => {
      this.from[i + 1] = g(this.from, i) + c.next.length;
    });
    this.coast = Int32Array.from(m.cells, (c) => (c.sea > 0 ? 1 : 0));
    this.start = Int32Array.from(m.start, (s) => (s === '' ? EMPTY : code(s)));
    this.board = this.start.slice();
    this.queue = Int32Array.from(tiles, (k) => types.indexOf(k));
    this.gain = Int32Array.from(
      used.flatMap((t) =>
        KINDS.map((k) => (Object.entries(t.per).find(([name]) => name === k)?.[1] ?? 0) - (t.open ?? 0)),
      ),
    );
    this.kinds = Int32Array.from(used, (t) => t.kinds ?? 0);
    this.shore = Int32Array.from(used, (t) => (t.shore ? 1 : 0));
    this.first = new Int32Array(used.length * this.cells);
    this.known = new Int32Array(this.cells);
    used.forEach((t, type) => {
      m.cells.forEach((c, i) => {
        this.first[type * this.cells + i] = c.next.length * (t.open ?? 0) + c.sea * (t.sea ?? 0);
      });
    });
    this.worth = this.first.slice();
    this.seen = new Int32Array(this.cells);
    this.free = new Int32Array(this.cells);
    this.start.forEach((b, i) => {
      if (b !== EMPTY) this.spread(i, b, this.first, this.known);
    });
  }

  sample(games: number, random: Rng): Sample {
    const counts: number[] = [];
    const spots = new Int32Array(this.queue.length);
    let arrangement: readonly number[] = [];
    let top = -1;
    let seed = random.int(1 << 30) + 1;
    const next = (): number => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return seed >>> 0;
    };
    for (let game = 0; game < games; game++) {
      const score = this.play(spots, next);
      if (score < 0) continue;
      counts[score] = (counts[score] ?? 0) + 1;
      if (score <= top) continue;
      top = score;
      arrangement = Array.from(spots);
    }
    const reached: number[] = [];
    for (let score = top, sum = 0; score >= 0; score--) {
      sum += counts[score] ?? 0;
      reached[score] = sum;
    }
    return { top, arrangement, shares: (target) => (reached[Math.max(0, target)] ?? 0) / games };
  }

  score(spots: readonly number[]): number {
    this.clear();
    let sum = 0;
    for (let k = 0; k < spots.length; k++) {
      const i = spots[k] ?? 0;
      const t = g(this.queue, k);
      if (g(this.board, i) !== EMPTY || (g(this.shore, t) && !g(this.coast, i))) return -1;
      sum += g(this.worth, t * this.cells + i);
      this.put(i, t);
    }
    return sum;
  }

  improve(arrangement: readonly number[], turns: number, random: Rng): { spots: readonly number[]; score: number } {
    let spots = arrangement.slice();
    let score = this.score(spots);
    for (let turn = 0; turn < turns; turn++) {
      const next = spots.slice();
      for (let n = random.int(2); n >= 0; n--) {
        const k = random.int(next.length);
        const to = random.int(this.cells);
        const other = next.indexOf(to);
        if (other >= 0) next[other] = next[k] ?? 0;
        next[k] = to;
      }
      const found = this.score(next);
      if (found < score) continue;
      spots = next;
      score = found;
    }
    return { spots, score };
  }

  private clear(): void {
    this.board.set(this.start);
    this.worth.set(this.first);
    this.seen.set(this.known);
  }

  private put(i: number, t: number): void {
    const b = g(this.codes, t);
    this.board[i] = b;
    this.spread(i, b, this.worth, this.seen);
  }

  private spread(i: number, b: number, worth: Int32Array, seen: Int32Array): void {
    const { around, gain, kinds, cells } = this;
    for (let side = g(this.from, i), end = g(this.from, i + 1); side < end; side++) {
      const j = g(around, side);
      const fresh = !((g(seen, j) >> b) & 1);
      for (let t = 0, at = j; t < kinds.length; t++, at += cells)
        worth[at] = g(worth, at) + g(gain, t * KINDS.length + b) + (fresh ? g(kinds, t) : 0);
      seen[j] = g(seen, j) | (1 << b);
    }
  }

  private play(spots: Int32Array, next: () => number): number {
    const { queue, free, worth, coast, cells } = this;
    this.clear();
    let empty = 0;
    for (let i = 0; i < cells; i++) if (g(this.board, i) === EMPTY) free[empty++] = i;
    let sum = 0;
    for (let k = 0; k < queue.length; k++) {
      const t = g(queue, k);
      const shore = g(this.shore, t);
      const row = t * cells;
      let best = -99;
      let ties = 0;
      let slot = -1;
      for (let f = 0; f < empty; f++) {
        const i = g(free, f);
        if (shore && !g(coast, i)) continue;
        const n = g(worth, row + i);
        if (n < best) continue;
        ties = n > best ? 1 : ties + 1;
        best = n;
        if (ties === 1 || next() % ties === 0) slot = f;
      }
      if (slot < 0) return -1;
      const spot = g(free, slot);
      free[slot] = g(free, --empty);
      sum += best;
      spots[k] = spot;
      this.put(spot, t);
    }
    return sum;
  }
}

export const ratingOf = (share: number): number => Math.round(-Math.log2(share) * 500) / 1000;
