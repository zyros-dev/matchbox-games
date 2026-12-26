/**
 * A quick solver and a difficulty rating, for making levels on the phone. A move changes one rope, so only that rope's
 * crossings are worked out again. The test checks both against the rules and the solver used for hints.
 */
import { rng } from '../../lib/rng.ts';
import type { Board, Move } from './rules.ts';

/** For each rope, a bit for every rope it touches. */
type Masks = readonly number[];

/** A list read that is known to be in range. Faster than `at`, and these loops run millions of times. */
const g = (list: ArrayLike<number>, i: number): number => list[i] ?? 0;

export interface Table {
  readonly board: Board;
  readonly holes: number;
  readonly ropes: number;
  readonly maskOf: (p: ArrayLike<number>, rope: number) => number;
  readonly start: Masks;
  /** Calls each(end, hole) for every allowed move. */
  readonly moves: (p: ArrayLike<number>, each: (end: number, hole: number) => void) => void;
}

export function tableOf(board: Board): Table {
  const { level } = board;
  const holes = level.c.length;
  const ropes = level.r.length;
  const cells = holes * holes;
  const touch = new Int8Array(cells * cells).fill(-1);
  const hits = (a: number, b: number, c: number, d: number): number => {
    const i = (a * holes + b) * cells + c * holes + d;
    const known = g(touch, i);
    if (known >= 0) return known;
    const found = board.measure([a, b, c, d]).pairs;
    touch[i] = found;
    return found;
  };
  const reach = new Uint8Array(ropes * cells);
  const p = new Array<number>(ropes * 2).fill(0);
  for (let r = 0; r < ropes; r++)
    for (let a = 0; a < holes; a++) {
      p[r * 2 + 1] = a;
      for (let b = 0; b < holes; b++) reach[r * cells + a * holes + b] = board.reaches(p, r * 2, b) ? 1 : 0;
    }
  const maskOf = (q: ArrayLike<number>, r: number): number => {
    let mask = 0;
    const a = g(q, 2 * r);
    const b = g(q, 2 * r + 1);
    for (let o = 0; o < ropes; o++) if (o !== r && hits(a, b, g(q, 2 * o), g(q, 2 * o + 1)) > 0) mask |= 1 << o;
    return mask;
  };
  const ends = board.start.map((_, e) => e).filter((e) => !board.bolted.has(e));
  const moves: Table['moves'] = (q, each) => {
    let full = 0;
    for (let i = 0; i < ropes * 2; i++) full |= 1 << g(q, i);
    for (const e of ends) {
      const row = (e >> 1) * cells + g(q, e ^ 1) * holes;
      for (let c = 0; c < holes; c++) if (!((full >> c) & 1) && g(reach, row + c) === 1) each(e, c);
    }
  };
  return { board, holes, ropes, maskOf, start: level.r.map((_, r) => maskOf(board.start, r)), moves };
}

const bits = (n: number): number => {
  let count = 0;
  for (let left = n; left; left &= left - 1) count++;
  return count;
};

/** The masks after a rope changed to `mask`. */
const changed = (masks: Masks, rope: number, mask: number): Masks =>
  masks.map((m, o) => (o === rope ? mask : (mask >> o) & 1 ? m | (1 << rope) : m & ~(1 << rope)));

/** Touching pairs that share no rope: each needs a move of its own. */
function least(masks: Masks): number {
  let used = 0;
  let count = 0;
  masks.forEach((m, i) => {
    if ((used >> i) & 1) return;
    const free = m & ~used & ~((2 << i) - 1);
    if (!free) return;
    used |= (1 << i) | (free & -free);
    count++;
  });
  return count;
}

interface Node {
  readonly p: readonly number[];
  readonly masks: Masks;
  readonly moves: number;
  readonly key: number;
  readonly from?: Node;
  readonly move?: Move;
}

/** The shortest solution, or null after `cap` positions. */
export function solve(table: Table, cap: number): Move[] | null {
  const { board, holes, ropes, maskOf, moves } = table;
  // A position's key is a sum of random numbers, one for each rope and pair of holes. Loose ends can swap.
  const random = rng(1);
  const big = (): number => random.int(2 ** 24) * 2 ** 24 + random.int(2 ** 24);
  const keys = board.level.r.map((_, r) => {
    const table2 = Array.from({ length: holes * holes }, big);
    if (!board.bolted.has(2 * r) && !board.bolted.has(2 * r + 1))
      for (let a = 0; a < holes; a++) for (let b = 0; b < a; b++) table2[a * holes + b] = g(table2, b * holes + a);
    return table2;
  });
  const keyOf = (r: number, a: number, b: number): number => g(keys[r] ?? [], a * holes + b);
  const start = board.start;
  let first = 0;
  for (let r = 0; r < ropes; r++) first += keyOf(r, g(start, 2 * r), g(start, 2 * r + 1));
  const seen = new Map([[first, 0]]);
  const queue: Node[][] = [[{ p: start, masks: table.start, moves: 0, key: first }]];
  let count = 0;
  for (let f = 0; f < queue.length; f++)
    for (let x = queue[f]?.pop(); x; x = queue[f]?.pop()) {
      const node = x;
      if ((seen.get(node.key) ?? 99) < node.moves) continue;
      if (node.masks.every((m) => m === 0)) {
        const path: Move[] = [];
        for (let y: Node | undefined = node; y?.move; y = y.from) path.unshift(y.move);
        return path;
      }
      if (++count > cap) return null;
      const next = node.moves + 1;
      const p = node.p.slice();
      moves(node.p, (e, c) => {
        const r = e >> 1;
        const old = g(p, e);
        const before = keyOf(r, g(p, 2 * r), g(p, 2 * r + 1));
        p[e] = c;
        const key = node.key - before + keyOf(r, g(p, 2 * r), g(p, 2 * r + 1));
        if ((seen.get(key) ?? 99) > next) {
          seen.set(key, next);
          const masks = changed(node.masks, r, maskOf(p, r));
          (queue[Math.max(f, next + least(masks))] ??= []).push({
            p: p.slice(),
            masks,
            moves: next,
            key,
            from: node,
            move: [e, c],
          });
        }
        p[e] = old;
      });
    }
  return null;
}

const LIMIT = 150;
/** Rounded, because phones can differ in the last digits of a logarithm. */
const log2 = (n: number): number => Math.round(Math.log2(n) * 1000) / 1000;

/**
 * How hard is a level? A simulated player plays it many times: mostly moves that leave fewer crossings, sometimes any
 * move. The rating is log2 of the average number of moves until the ropes are free. One more means twice the trouble.
 */
export function rate(table: Table, games: number): number {
  const { board, maskOf, moves } = table;
  const random = rng(42);
  let total = 0;
  for (let game = 0; game < games; game++) {
    const p = board.start.slice();
    let masks = table.start;
    let pairs = masks.reduce((n, m) => n + bits(m), 0) / 2;
    let last = -1;
    let n = 0;
    for (; n < LIMIT && pairs > 0; n++) {
      const list: number[] = [];
      moves(p, (e, c) => {
        if (e !== last) list.push(e, c);
      });
      if (!list.length) {
        last = -1;
        continue;
      }
      // Looks at a few moves, like a person, and takes the best one.
      const looks = random() < 0.8 ? Math.min(list.length / 2, 6) : 1;
      let best = { now: Infinity, mask: 0, end: 0, hole: 0 };
      for (let k = 0; k < looks; k++) {
        const i = random.int(list.length / 2) * 2;
        const end = g(list, i);
        const hole = g(list, i + 1);
        const old = g(p, end);
        p[end] = hole;
        const mask = maskOf(p, end >> 1);
        p[end] = old;
        const now = pairs - bits(g(masks, end >> 1)) + bits(mask);
        if (now < best.now) best = { now, mask, end, hole };
      }
      p[best.end] = best.hole;
      masks = changed(masks, best.end >> 1, best.mask);
      pairs = best.now;
      last = best.end;
    }
    total += n;
  }
  return log2(total / games);
}
