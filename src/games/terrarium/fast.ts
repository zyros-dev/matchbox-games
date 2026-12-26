import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import type { Level } from './levels.ts';
import { isFlat, plantOf, raysOf, wets } from './rules.ts';

const g = (list: Int32Array, i: number): number => list[i] ?? 0;

const CODES = '.#LWfctompbsg';

const table = (of: (c: string) => number): Int32Array => Int32Array.from(CODES, of);
const FLAT = table((c) => (isFlat(c) ? 1 : 0));
const WET = table((c) => (wets(c) ? 1 : 0));
const ALL_ROUND = 1;
const BESIDE = 2;
const LIT = table((c) => (c === 'L' ? ALL_ROUND : c === 'g' ? BESIDE : 0));
const PLANT = table((c) => (plantOf(c) ? 1 : 0));
const SUN = table((c) => plantOf(c)?.light ?? 0);
const DROPS = table((c) => plantOf(c)?.water ?? 0);

const EAGER = 4;
const LIKING = [256, 64, 16, 4, 1].concat([EAGER, 16, 64, 256].map((x) => 1 / x));
const LOOKS = 10;
const PATIENCE = 60;

class Jar {
  private readonly rays: Int32Array;
  private readonly from: Int32Array;

  constructor(w: number, h: number) {
    const flat: number[] = [];
    this.from = new Int32Array(w * h);
    raysOf(w, h).forEach((four, i) => {
      this.from[i] = flat.length;
      for (const ray of four) flat.push(...ray, -1);
    });
    this.rays = Int32Array.from(flat);
  }

  missing(board: Int32Array): number {
    let total = 0;
    for (let i = 0; i < board.length; i++) {
      const code = g(board, i);
      if (!g(PLANT, code)) continue;
      let sun = 0;
      let drops = 0;
      let k = g(this.from, i);
      for (let d = 0; d < 4; d++) {
        let first = true;
        let seen = false;
        for (let j = g(this.rays, k++); j >= 0; j = g(this.rays, k++)) {
          const c = g(board, j);
          if (first) drops += g(WET, c);
          if (!seen) {
            const lit = g(LIT, c);
            if (lit === ALL_ROUND || (lit === BESIDE && first)) {
              sun++;
              seen = true;
            } else if (!g(FLAT, c)) seen = true;
          }
          first = false;
        }
      }
      total += Math.abs(sun - g(SUN, code)) + Math.abs(drops - g(DROPS, code));
    }
    return total;
  }
}

export class Tinkerer {
  private readonly jar: Jar;
  private readonly rooted: Int32Array;
  private readonly free: readonly number[];
  private readonly shelf: readonly number[];

  constructor(level: Level) {
    this.jar = new Jar(level.w, level.b.length / level.w);
    this.rooted = Int32Array.from(level.b, (c) => CODES.indexOf(c));
    this.free = Array.from(level.b, (c, i) => (c === '.' ? i : -1)).filter((i) => i >= 0);
    this.shelf = this.free.map((i) => CODES.indexOf(level.s.charAt(i))).filter((c) => c > 0);
  }

  trouble(games: number, budget: number): number {
    const random = rng(977);
    let moves = 0;
    let wins = 0;
    while (wins < games && moves < budget) {
      const board = this.fill(random);
      let now = this.jar.missing(board);
      for (let k = 0; k < PATIENCE && now; k++) {
        now = this.move(board, now, random);
        moves++;
      }
      if (!now) wins++;
    }
    return Math.log2(moves / Math.max(0.5, wins));
  }

  private fill(random: Rng): Int32Array {
    const board = Int32Array.from(this.rooted);
    const places = random.shuffle(this.free);
    this.shelf.forEach((c, k) => {
      board[at(places, k)] = c;
    });
    return board;
  }

  private move(board: Int32Array, now: number, random: Rng): number {
    const pairs: number[] = [];
    const after: number[] = [];
    const sums: number[] = [];
    let sum = 0;
    for (let k = 0; k < LOOKS; k++) {
      const a = random.pick(this.free);
      const b = random.pick(this.free);
      if (g(board, a) === g(board, b)) continue;
      swap(board, a, b);
      const missing = this.jar.missing(board);
      swap(board, a, b);
      sum += LIKING[Math.max(-4, Math.min(4, missing - now)) + 4] ?? 0;
      pairs.push(a, b);
      after.push(missing);
      sums.push(sum);
      if (!missing) break;
    }
    if (!sums.length) return now;
    const roll = random() * sum;
    const p = after.at(-1) === 0 ? sums.length - 1 : sums.findIndex((s) => s >= roll);
    swap(board, at(pairs, 2 * p), at(pairs, 2 * p + 1));
    return at(after, p);
  }
}

function swap(board: Int32Array, a: number, b: number): void {
  const x = g(board, a);
  board[a] = g(board, b);
  board[b] = x;
}
