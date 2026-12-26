// A quick model of one suitcase level for tools/make-suitcase.mjs: every place each thing may go, worked out once,
// a simulated player who rates the level, and a counter of packings. The same rules as src/games/suitcase/rules.ts.
import { rng } from '../src/lib/rng.ts';
import { blocked, cellsAt, makeCase, shape } from '../src/games/suitcase/rules.ts';
import { DRY, WET } from '../src/games/suitcase/things.ts';

/** A player gives up counting here. */
const PATIENCE = 2500;

/** `off` leaves one rule out, to see whether it does anything: hinge, upright or wet. */
export function model(level, n, off = '') {
  const { rows, hinge, things } = level;
  const box = makeCase(rows, off === 'hinge' ? 0 : hinge, n);
  if (off === 'upright') box.upright = false;
  const wet = box.wet && off !== 'wet';
  const { w, h } = box;
  const size = w * h;
  const ids = things.map((t) => t.id);
  const start = Uint8Array.from(box.grid, (v) => (v === -2 ? 1 : 0));
  const around = Array.from({ length: size }, (_, k) => {
    const x = k % w;
    const y = (k - x) / w;
    return [x > 0 && k - 1, x < w - 1 && k + 1, y > 0 && k - w, y < h - 1 && k + w].filter((q) => q !== false);
  });
  const sizes = ids.map((id) => shape(id, 0).cells.length);
  /** For each square, the places that cover it. */
  const covers = Array.from({ length: size }, () => []);
  ids.forEach((id, i) => {
    const seen = new Set();
    for (let r = 0; r < (box.upright && ['cactus', 'teapot', 'hat'].includes(id) ? 1 : 4); r++) {
      const s = shape(id, r);
      if (seen.has(s.key)) continue;
      seen.add(s.key);
      for (let y = 0; y + s.h <= h; y++)
        for (let x = 0; x + s.w <= w; x++) {
          if (blocked(box, ids, i, r, x, y)) continue;
          const cells = cellsAt(id, r, x, y).map(([a, b]) => b * w + a);
          const near = [];
          let walls = 0;
          for (const k of cells)
            for (let d = 0; d < 4; d++) {
              const a = (k % w) + [1, -1, 0, 0][d];
              const b = Math.floor(k / w) + [0, 0, 1, -1][d];
              const q = b * w + a;
              if (a < 0 || b < 0 || a >= w || b >= h || start[q]) walls++;
              else if (!cells.includes(q) && !(box.hinge && k % w < box.hinge !== a < box.hinge)) near.push(q);
            }
          const place = { i, r, x, y, cells, near, walls };
          for (const k of cells) covers[k].push(place);
        }
    }
  });
  const foes = ids.map((id) =>
    ids.map((o) => wet && ((WET.includes(id) && DRY.includes(o)) || (DRY.includes(id) && WET.includes(o)))),
  );
  return { ids, size, w, around, sizes, covers, foes, start };
}

function table(m) {
  const grid = Uint8Array.from(m.start);
  const owner = new Int8Array(m.size).fill(-1);
  const used = new Uint8Array(m.ids.length);
  const fits = (p) => {
    if (used[p.i]) return false;
    for (const k of p.cells) if (grid[k]) return false;
    const foe = m.foes[p.i];
    for (const k of p.near) if (owner[k] >= 0 && foe[owner[k]]) return false;
    return true;
  };
  const set = (p, on) => {
    used[p.i] = on;
    for (const k of p.cells) {
      grid[k] = on;
      owner[k] = on ? p.i : -1;
    }
  };
  return { grid, used, fits, set };
}

/** The number of packings, counted up to `cap`. Stops after `nodes` steps and then says `cap`. */
export function count(m, cap, nodes = 200000) {
  const { grid, fits, set } = table(m);
  let found = 0;
  let left = nodes;
  const step = () => {
    let free = 0;
    while (free < m.size && grid[free]) free++;
    if (free === m.size) return ++found >= cap;
    for (const p of m.covers[free]) {
      if (!fits(p)) continue;
      if (--left < 0) return true;
      set(p, 1);
      const stop = step();
      set(p, 0);
      if (stop) return true;
    }
    return false;
  };
  step();
  return left < 0 ? cap : found;
}

/**
 * A simulated player. It goes for the tightest empty square, likes big things that sit snug, mostly sees at once when
 * it has left a hole that nothing left can fill, and takes a thing out again when stuck. The rating is log2 of the
 * number of times it puts a thing in, averaged over `games` games.
 */
export function rate(m, games) {
  const random = rng(7 + m.size * 31 + m.ids.length);
  const { grid, used, fits, set } = table(m);
  const seen = new Uint8Array(m.size);
  const stack = new Int8Array(64);
  let total = 0;
  let moves = 0;
  const holes = () => {
    // Which sizes the things that are left can make together, as bits.
    let lo = 1;
    let hi = 0;
    for (let i = 0; i < m.sizes.length; i++) {
      if (used[i]) continue;
      const s = m.sizes[i];
      hi |= (hi << s) | (lo >>> (32 - s));
      lo |= lo << s;
    }
    seen.fill(0);
    for (let k = 0; k < m.size; k++) {
      if (grid[k] || seen[k]) continue;
      let n = 0;
      let top = 0;
      stack[top++] = k;
      seen[k] = 1;
      while (top) {
        const a = stack[--top];
        n++;
        for (const b of m.around[a])
          if (!grid[b] && !seen[b]) {
            seen[b] = 1;
            stack[top++] = b;
          }
      }
      if (!((n < 32 ? lo >>> n : hi >>> (n - 32)) & 1)) return true;
    }
    return false;
  };
  const step = () => {
    let best = 9;
    let ties = 0;
    let at = -1;
    for (let k = 0; k < m.size; k++) {
      if (grid[k]) continue;
      let open = 0;
      for (const q of m.around[k]) if (!grid[q]) open++;
      if (open < best) {
        best = open;
        ties = 1;
        at = k;
      } else if (open === best && random() * ++ties < 1) at = k;
    }
    if (at < 0) return true;
    const list = [];
    const weight = [];
    let sum = 0;
    for (const p of m.covers[at]) {
      if (!fits(p)) continue;
      let snug = p.walls;
      for (const k of p.near) snug += grid[k];
      const v = m.sizes[p.i] * m.sizes[p.i] * (snug + 1);
      list.push(p);
      weight.push(v);
      sum += v;
    }
    let tries = list.length;
    while (tries > 0) {
      let v = random() * sum;
      let j = 0;
      while (!weight[j] || (v -= weight[j]) >= 0) {
        if (j === list.length - 1) break;
        j++;
      }
      while (!weight[j]) j--;
      const p = list[j];
      sum -= weight[j];
      weight[j] = 0;
      tries--;
      set(p, 1);
      // A hole that cannot be filled is usually seen before the thing is let go.
      if (holes() && random() < 0.8) {
        set(p, 0);
        continue;
      }
      if (++moves >= PATIENCE || step()) {
        set(p, 0);
        return true;
      }
      set(p, 0);
    }
    return false;
  };
  for (let g = 0; g < games; g++) {
    moves = 0;
    step();
    total += moves;
  }
  return Math.log2(total / games);
}
