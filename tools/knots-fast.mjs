// A fast solver and difficulty rating for Knots, for tools/make-knots.mjs. A move changes one rope, so only that rope's
// crossings are worked out again. test/knots.test.ts checks its solutions against the solver the game uses.
import { rng } from '../src/lib/rng.ts';

/** For each rope, a bit for every rope it touches. */
function setup(board) {
  const { level } = board;
  const holes = level.c.length;
  const ropes = level.r.length;
  const cells = holes * holes;
  // touch[from * holes + to][other from * holes + other to], filled when first asked
  const touch = new Int8Array(cells * cells).fill(-1);
  const hits = (a, b, c, d) => {
    const i = (a * holes + b) * cells + c * holes + d;
    if (touch[i] < 0) touch[i] = board.measure([a, b, c, d]).pairs;
    return touch[i];
  };
  const reach = new Uint8Array(ropes * cells);
  for (let r = 0; r < ropes; r++)
    for (let a = 0; a < holes; a++)
      for (let b = 0; b < holes; b++) {
        const p = Array(ropes * 2).fill(0);
        p[r * 2 + 1] = a;
        reach[r * cells + a * holes + b] = board.reaches(p, r * 2, b) ? 1 : 0;
      }
  const maskOf = (p, r) => {
    let mask = 0;
    for (let o = 0; o < ropes; o++) if (o !== r && hits(p[2 * r], p[2 * r + 1], p[2 * o], p[2 * o + 1])) mask |= 1 << o;
    return mask;
  };
  const masksOf = (p) => Array.from({ length: ropes }, (_, r) => maskOf(p, r));
  const ends = board.start.map((_, e) => e).filter((e) => !board.bolted.has(e));
  /** Calls each(end, hole) for every allowed move. */
  const moves = (p, each) => {
    let full = 0;
    for (const c of p) full |= 1 << c;
    for (const e of ends) {
      const row = (e >> 1) * cells + p[e ^ 1] * holes;
      for (let c = 0; c < holes; c++) if (!((full >> c) & 1) && reach[row + c]) each(e, c);
    }
  };
  return { holes, ropes, maskOf, masksOf, moves };
}

const bits = (n) => {
  let count = 0;
  for (; n; n &= n - 1) count++;
  return count;
};

/** The masks after rope r changed to `mask`. */
const changed = (masks, r, mask) =>
  masks.map((m, o) => (o === r ? mask : (mask >> o) & 1 ? m | (1 << r) : m & ~(1 << r)));

/** Touching pairs that share no rope: each needs a move of its own. */
function least(masks) {
  let used = 0;
  let count = 0;
  for (let i = 0; i < masks.length; i++) {
    if ((used >> i) & 1) continue;
    const free = masks[i] & ~used & ~((2 << i) - 1);
    if (!free) continue;
    used |= (1 << i) | (free & -free);
    count++;
  }
  return count;
}

/** The shortest solution, or null after `cap` positions. */
export function solve(board, cap) {
  const { holes, ropes, maskOf, masksOf, moves } = setup(board);
  // A position's key is a sum of random numbers, one for each rope and pair of holes. Loose ends can swap.
  const random = rng(1);
  const big = () => Math.floor(random() * 2 ** 24) * 2 ** 24 + Math.floor(random() * 2 ** 24);
  const keys = Array.from({ length: ropes }, (_, r) => {
    const loose = !board.bolted.has(2 * r) && !board.bolted.has(2 * r + 1);
    const table = Array.from({ length: holes * holes }, big);
    if (loose) for (let a = 0; a < holes; a++) for (let b = 0; b < a; b++) table[a * holes + b] = table[b * holes + a];
    return table;
  });
  const keyOf = (p, r) => keys[r][p[2 * r] * holes + p[2 * r + 1]];
  const start = board.start;
  let first = 0;
  for (let r = 0; r < ropes; r++) first += keyOf(start, r);
  const seen = new Map([[first, 0]]);
  const queue = [[{ p: start, masks: masksOf(start), g: 0, k: first }]];
  let count = 0;
  for (let f = 0; f < queue.length; f++)
    for (let x = queue[f]?.pop(); x; x = queue[f]?.pop()) {
      if (seen.get(x.k) < x.g) continue;
      if (x.masks.every((m) => !m)) {
        const path = [];
        for (let y = x; y.move; y = y.from) path.unshift(y.move);
        return path;
      }
      if (++count > cap) return null;
      const g = x.g + 1;
      moves(x.p, (e, c) => {
        const r = e >> 1;
        const old = x.p[e];
        const before = keyOf(x.p, r);
        x.p[e] = c;
        const k = x.k - before + keyOf(x.p, r);
        if (!((seen.get(k) ?? 99) <= g)) {
          seen.set(k, g);
          const masks = changed(x.masks, r, maskOf(x.p, r));
          (queue[Math.max(f, g + least(masks))] ??= []).push({ p: x.p.slice(), masks, g, k, from: x, move: [e, c] });
        }
        x.p[e] = old;
      });
    }
  return null;
}

const LIMIT = 150;

/**
 * How hard is a level? A simulated player plays it many times: mostly moves that leave fewer crossings, sometimes any
 * move. The rating is log2 of the average number of moves until the ropes are free. One more means twice the trouble.
 */
export function rater(board) {
  const { maskOf, masksOf, moves } = setup(board);
  const first = masksOf(board.start);
  return (games) => {
    const random = rng(42);
    let total = 0;
    for (let game = 0; game < games; game++) {
      const p = board.start.slice();
      let masks = first;
      let pairs = masks.reduce((n, m) => n + bits(m), 0) / 2;
      let last = -1;
      let n = 0;
      for (; n < LIMIT && pairs > 0; n++) {
        const list = [];
        moves(p, (e, c) => {
          if (e !== last) list.push(e, c);
        });
        if (!list.length) {
          last = -1;
          continue;
        }
        // Looks at a few moves, like a person, and takes the best one.
        const looks = random() < 0.8 ? Math.min(list.length / 2, 6) : 1;
        let best = null;
        for (let k = 0; k < looks; k++) {
          const i = random.int(list.length / 2) * 2;
          const e = list[i];
          const old = p[e];
          p[e] = list[i + 1];
          const mask = maskOf(p, e >> 1);
          p[e] = old;
          const now = pairs - bits(masks[e >> 1]) + bits(mask);
          if (!best || now < best.now) best = { now, mask, e, c: list[i + 1] };
        }
        p[best.e] = best.c;
        masks = changed(masks, best.e >> 1, best.mask);
        pairs = best.now;
        last = best.e;
      }
      total += n;
    }
    return Math.log2(total / games);
  };
}
