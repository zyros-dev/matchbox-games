import { rng, type Rng } from '../../lib/rng.ts';
import type { Board } from './rules.ts';

const EMPTY = 0;
const STOP = 1;
const BAT = 2;
const GLASS = 3;
const TURN = 4;
const CRYSTAL = 5;

const g = (list: ArrayLike<number>, i: number): number => list[i] ?? 0;

export interface Look {
  readonly hit: number;
  readonly lit: number;
  readonly bats: number;
  readonly won: boolean;
}

const GIVE_UP = 1500;
const MOST = 40000;

export class Lights {
  private readonly board: Board;
  private readonly kind: Int8Array;
  private readonly value: Int8Array;
  private readonly lean: Int8Array;
  private readonly split: Int8Array;
  private readonly next: Int16Array;
  private readonly lamps: number[] = [];
  private readonly queue: Int16Array;
  private readonly seen: Int32Array;
  private readonly shone: Int32Array;
  private tail = 0;
  private run = 0;
  private readonly memo = new Map<number, Look>();

  constructor(board: Board) {
    const size = board.w * board.h;
    this.board = board;
    this.kind = new Int8Array(size);
    this.value = new Int8Array(size);
    this.lean = new Int8Array(size);
    this.split = new Int8Array(size);
    this.next = new Int16Array(size * 4);
    this.queue = new Int16Array(size * 16);
    this.seen = new Int32Array(size * 16);
    this.shone = new Int32Array(size);
    this.read();
  }

  private read(): void {
    const { w, h, cells } = this.board;
    cells.forEach((cell, i) => {
      const x = i % w;
      const y = (i - x) / w;
      this.next.set([y ? i - w : -1, x < w - 1 ? i + 1 : -1, y < h - 1 ? i + w : -1, x ? i - 1 : -1], i * 4);
      if (cell.t === 'lamp') this.lamps.push(i * 16 + cell.d * 4);
      if (cell.t === 'lamp' || cell.t === 'rock') this.kind[i] = STOP;
      else if (cell.t === 'bat') this.kind[i] = BAT;
      else if (cell.t === 'glass' || cell.t === 'crystal') {
        this.kind[i] = cell.t === 'glass' ? GLASS : CRYSTAL;
        this.value[i] = cell.c;
      } else if (cell.t === 'mirror' || cell.t === 'cube') {
        this.kind[i] = TURN;
        this.value[i] = cell.g;
        this.lean[i] = cell.o;
        this.split[i] = cell.t === 'cube' ? 1 : 0;
      } else this.kind[i] = EMPTY;
    });
  }

  private push(key: number): void {
    if (this.seen[key] === this.run) return;
    this.seen[key] = this.run;
    this.queue[this.tail++] = key;
  }

  private shine(j: number): boolean {
    if (this.shone[j] === this.run) return false;
    this.shone[j] = this.run;
    return true;
  }

  private trace(mask: number): Look {
    this.run++;
    this.tail = 0;
    let hit = 0;
    let lit = 0;
    let bats = 0;
    for (const key of this.lamps) this.push(key);
    for (let head = 0; head < this.tail; head++) {
      const key = g(this.queue, head);
      const c = key & 3;
      const d = (key >> 2) & 3;
      const j = g(this.next, (key >> 4) * 4 + d);
      if (j < 0) continue;
      const kind = g(this.kind, j);
      const value = g(this.value, j);
      if (kind === TURN) {
        hit |= 1 << value;
        const out = g(this.lean, j) ^ ((mask >> value) & 1) ? 3 - d : d ^ 1;
        this.push(j * 16 + out * 4 + c);
        if (g(this.split, j)) this.push(j * 16 + d * 4 + c);
      } else if (kind === GLASS) {
        if (!c || c === value) this.push(j * 16 + d * 4 + value);
      } else if (kind === BAT) {
        if (this.shine(j)) bats++;
      } else if (kind !== STOP) {
        if (kind === CRYSTAL && (!value || value === c) && this.shine(j)) lit++;
        this.push(j * 16 + d * 4 + c);
      }
    }
    return { hit, lit, bats, won: !bats && lit === this.board.crystals.length };
  }

  look(mask: number): Look {
    let found = this.memo.get(mask);
    if (!found) {
      found = this.trace(mask);
      this.memo.set(mask, found);
    }
    return found;
  }

  allUsed(): boolean {
    const masks = [0];
    const known = new Set(masks);
    const met = new Set<number>();
    let all = 0;
    for (const mask of masks) {
      const { hit } = this.trace(mask);
      for (let n = 0; n < this.tail; n++) {
        const key = g(this.queue, n);
        met.add(g(this.next, (key >> 4) * 4 + ((key >> 2) & 3)));
      }
      all |= hit;
      for (let bits = hit; bits; bits &= bits - 1) {
        const other = mask ^ (bits & -bits);
        if (known.has(other)) continue;
        if (known.size > MOST) return false;
        known.add(other);
        masks.push(other);
      }
    }
    return all === 2 ** this.board.groups - 1 && this.busy(met);
  }

  private busy(met: ReadonlySet<number>): boolean {
    const { cells } = this.board;
    const colors = new Set(cells.map((c) => (c.t === 'crystal' ? c.c : 0)));
    const needed = ['mirror', 'cube', 'rock', 'bat'];
    return cells.every((c, i) => (c.t === 'glass' ? colors.has(c.c) : !needed.includes(c.t) || met.has(i)));
  }

  private choose(mask: number, last: number, random: Rng): number {
    const { hit } = this.look(mask);
    const choice: number[] = [];
    for (let k = 0; k < this.board.groups; k++) if ((hit >> k) & 1 && k !== last) choice.push(k);
    if (!choice.length) return last;
    if (random() >= 0.7) return random.pick(choice);
    let top = -Infinity;
    const best: number[] = [];
    for (const k of choice) {
      const after = this.look(mask ^ (1 << k));
      const score = after.won ? 1000 : after.lit - after.bats;
      if (score > top) {
        top = score;
        best.length = 0;
      }
      if (score === top) best.push(k);
    }
    return random.pick(best);
  }

  play(games: number): number {
    const random = rng(1);
    let total = 0;
    for (let game = 0; game < games; game++) {
      let mask = 0;
      let last = -1;
      let turns = 0;
      for (; turns < GIVE_UP && !this.look(mask).won; turns++) {
        last = this.choose(mask, last, random);
        mask ^= 1 << last;
      }
      total += turns;
    }
    return total / games;
  }
}

const SCALE = 1.15;

export const rate = (lights: Lights, games: number): number =>
  Math.round(SCALE * Math.log2(lights.play(games)) * 1000) / 1000;
