import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { GIFT, route, type Level } from './rules.ts';

const g = (list: ArrayLike<number>, i: number): number => list[i] ?? 0;

const INF = 30000;

export interface Best {
  readonly cost: number;
  readonly cells: readonly boolean[];
}

function tree(L: Level, soldiers: boolean): Best | null {
  const { n } = L;
  const open = L.kind.map((k, i) => k !== '#' && (soldiers || !L.guard[i]));
  const need = soldiers ? [...L.foods, L.soldier] : L.foods;
  if (need.some((goal) => !open[goal])) return null;
  const goals = [...need, ...L.honey.filter((i) => open[i])];
  const full = 1 << goals.length;
  const must = (1 << need.length) - 1;
  const price = Int16Array.from(L.cost);
  const best = new Int16Array(full * n).fill(INF);
  const from = new Int32Array(full * n).fill(-1);
  const buckets: number[][] = Array.from({ length: 160 }, () => []);
  for (let m = 1; m < full; m++) {
    const o = m * n;
    let high = 0;
    const push = (v: number, cost: number): void => {
      buckets[cost]?.push(v);
      if (cost > high) high = cost;
    };
    if ((m & (m - 1)) === 0) {
      const goal = at(goals, 31 - Math.clz32(m));
      best[o + goal] = g(price, goal);
      push(goal, g(price, goal));
    } else {
      const top = m & -m;
      for (let s = (m - 1) & m; s > 0; s = (s - 1) & m) {
        if ((s & top) === 0) continue;
        const a = s * n;
        const b = (m ^ s) * n;
        for (let v = 0; v < n; v++) {
          const c = (best[a + v] ?? 0) + (best[b + v] ?? 0) - (price[v] ?? 0);
          if (c < (best[o + v] ?? 0)) {
            best[o + v] = c;
            from[o + v] = n + s;
          }
        }
      }
      for (let v = 0; v < n; v++) if (g(best, o + v) < buckets.length) push(v, g(best, o + v));
    }
    for (let cost = 0; cost <= high; cost++) {
      const list = at(buckets, cost);
      for (const v of list) {
        if (best[o + v] !== cost) continue;
        for (const u of at(L.nb, v)) {
          const c = cost + (price[u] ?? 0);
          if (open[u] && c < (best[o + u] ?? 0)) {
            best[o + u] = c;
            from[o + u] = v;
            push(u, c);
          }
        }
      }
      list.length = 0;
    }
  }
  let pick = -1;
  let low = INF;
  for (let m = 0; m < full; m++) {
    if ((m & must) !== must) continue;
    let c = g(best, m * n + L.nest);
    for (let b = need.length; b < goals.length; b++) if ((m >> b) & 1) c -= GIFT;
    if (c < low) {
      low = c;
      pick = m;
    }
  }
  if (pick < 0 || low > INF / 2) return null;
  return { cost: low, cells: cellsOf(L, from, pick) };
}

function cellsOf(L: Level, from: Int32Array, pick: number): boolean[] {
  const { n } = L;
  const cells = L.kind.map((_, i) => i === L.nest);
  const stack: (readonly [number, number])[] = [[pick, L.nest]];
  for (let next = stack.pop(); next; next = stack.pop()) {
    const [m, v] = next;
    cells[v] = true;
    const f = g(from, m * n + v);
    if (f >= n) stack.push([f - n, v], [m ^ (f - n), v]);
    else if (f >= 0) stack.push([m, f]);
  }
  return cells;
}

export function solve(L: Level): Best | null {
  const plain = tree(L, false);
  if (L.soldier < 0) return plain;
  const posted = tree(L, true);
  if (!posted || (plain && plain.cost <= posted.cost)) return null;
  const dug = L.kind.map((_, i) => i === L.nest);
  return route(L, dug, posted.cells, L.soldier) ? posted : null;
}

class Heap {
  private readonly items: number[] = [];

  clear(): void {
    this.items.length = 0;
  }

  push(value: number): void {
    const { items } = this;
    let i = items.length;
    for (let up = (i - 1) >> 1; i > 0 && g(items, up) > value; up = (i - 1) >> 1) {
      items[i] = g(items, up);
      i = up;
    }
    items[i] = value;
  }

  pop(): number {
    const { items } = this;
    const top = items[0] ?? -1;
    const last = items.pop() ?? -1;
    const size = items.length;
    let i = 0;
    for (let next = 1; next < size; next = i * 2 + 1) {
      if (next + 1 < size && g(items, next + 1) < g(items, next)) next++;
      if (g(items, next) >= last) break;
      items[i] = g(items, next);
      i = next;
    }
    if (size > 0) items[i] = last;
    return top;
  }
}

class Digger {
  readonly L: Level;
  readonly par: Int8Array;
  readonly dist: Int32Array;
  private readonly prev: Int8Array;
  private readonly near: Int8Array;
  private readonly price: Uint8Array;
  private readonly stone: Uint8Array;
  private readonly guard: Uint8Array;
  private readonly queue = new Heap();

  constructor(L: Level) {
    this.L = L;
    this.par = new Int8Array(L.n);
    this.dist = new Int32Array(L.n);
    this.prev = new Int8Array(L.n);
    this.near = new Int8Array(L.n * 4).fill(-1);
    L.nb.forEach((list, i) => {
      this.near.set(list, i * 4);
    });
    this.price = Uint8Array.from(L.cost);
    this.stone = Uint8Array.from(L.kind, (k) => (k === '#' ? 1 : 0));
    this.guard = Uint8Array.from(L.guard, Number);
    this.reset();
  }

  reset(): void {
    this.par.fill(-1);
    this.par[this.L.nest] = this.L.nest;
  }

  has(i: number): boolean {
    return (this.par[i] ?? -1) >= 0;
  }

  get posted(): boolean {
    return this.L.soldier >= 0 && this.has(this.L.soldier);
  }

  paths(random: Rng, blur: number): void {
    const { dist, queue } = this;
    const soldiers = this.posted;
    queue.clear();
    for (let i = 0; i < this.L.n; i++) {
      const dug = this.has(i);
      dist[i] = dug ? 0 : INF;
      this.prev[i] = i;
      if (dug) queue.push(i);
    }
    for (let key = queue.pop(); key >= 0; key = queue.pop()) {
      const v = key & 63;
      if (key >> 6 > (dist[v] ?? 0)) continue;
      for (let k = v * 4; k < v * 4 + 4; k++) {
        const u = this.near[k] ?? -1;
        if (u < 0 || this.stone[u] === 1 || (!soldiers && this.guard[u] === 1) || this.has(u)) continue;
        const d = (dist[v] ?? 0) + (this.price[u] ?? 0) * 16 + (blur > 0 ? random.int(blur) : 0);
        if (d < (dist[u] ?? 0)) {
          dist[u] = d;
          this.prev[u] = v;
          queue.push(d * 64 + u);
        }
      }
    }
  }

  dig(goal: number): void {
    for (let v = goal; !this.has(v); v = g(this.prev, v)) this.par[v] = g(this.prev, v);
  }

  fits(digs: number): boolean {
    let spent = 0;
    for (let i = 0; i < this.L.n; i++) if (this.has(i)) spent += g(this.L.cost, i);
    for (const drop of this.L.honey) if (this.has(drop)) spent -= GIFT;
    return spent <= digs;
  }

  private ends(kids: Uint8Array): number[] {
    const ends: number[] = [];
    for (let i = 0; i < this.L.n; i++) if (i !== this.L.nest && this.has(i) && g(kids, i) === 0) ends.push(i);
    return ends;
  }

  prune(random: Rng, wanted: ReadonlySet<number>): boolean {
    const { L, par } = this;
    const kids = new Uint8Array(L.n);
    for (let i = 0; i < L.n; i++) if (i !== L.nest && this.has(i)) kids[g(par, i)] = g(kids, g(par, i)) + 1;
    const ends = this.ends(kids);
    if (ends.length === 0) return false;
    let v = at(ends, random.int(ends.length));
    do {
      const up = g(par, v);
      par[v] = -1;
      kids[up] = g(kids, up) - 1;
      v = up;
    } while (v !== L.nest && g(kids, v) === 0 && !wanted.has(v));
    return !(L.soldier >= 0 && !this.posted && L.guard.some((guarded, i) => guarded && this.has(i)));
  }
}

function greedyWay(d: Digger, own: boolean, random: Rng): Set<number> {
  const { L } = d;
  const all = new Set([L.nest]);
  d.reset();
  for (let left = [...L.foods]; left.length > 0; left = L.foods.filter((f) => !all.has(f))) {
    d.paths(random, 0);
    let goal = left.reduce((a, b) => (g(d.dist, b) < g(d.dist, a) ? b : a));
    if (g(d.dist, goal) >= INF) {
      if (L.soldier < 0 || d.posted || g(d.dist, L.soldier) >= INF) break;
      goal = L.soldier;
    }
    d.dig(goal);
    for (let i = 0; i < L.n; i++) if (d.has(i)) all.add(i);
    if (own) {
      d.reset();
      if (L.soldier >= 0 && all.has(L.soldier)) d.par[L.soldier] = L.soldier;
    }
  }
  return all;
}

export function greedy(L: Level, digs: number): boolean {
  const d = new Digger(L);
  const random = rng(0);
  return [false, true].some((own) => {
    const all = greedyWay(d, own, random);
    d.reset();
    for (const i of all) d.par[i] = i;
    return L.foods.every((f) => all.has(f)) && d.fits(digs);
  });
}

const MOST = 600;
const FIXES = 5;

function aim(d: Digger, random: Rng): number | null {
  const { L } = d;
  const targets: number[] = [];
  const weights: number[] = [];
  let sum = 0;
  const add = (i: number, pull: number): void => {
    const far = g(d.dist, i) / 16;
    const w = pull / (far * far * far + 0.5);
    targets.push(i);
    weights.push(w);
    sum += w;
  };
  let stuck = false;
  for (const f of L.foods) {
    if (d.has(f)) continue;
    if (g(d.dist, f) < INF) add(f, 1);
    else stuck = true;
  }
  for (const drop of L.honey) if (!d.has(drop) && g(d.dist, drop) < 4 * 16) add(drop, 1);
  if (L.soldier >= 0 && !d.has(L.soldier) && g(d.dist, L.soldier) < INF) add(L.soldier, stuck || sum === 0 ? 4 : 0.7);
  if (targets.length === 0) return null;
  let roll = random() * sum;
  let i = 0;
  while (i < targets.length - 1 && roll >= g(weights, i)) roll -= g(weights, i++);
  return at(targets, i);
}

function game(d: Digger, digs: number, wanted: ReadonlySet<number>, random: Rng): number {
  d.reset();
  let fixes = 0;
  for (let moves = 0; moves < MOST; moves++) {
    if (d.L.foods.every((f) => d.has(f))) {
      if (d.fits(digs)) return moves;
      if (++fixes > FIXES || !d.prune(random, wanted)) {
        d.reset();
        fixes = 0;
      }
      continue;
    }
    d.paths(random, random() < 0.2 ? 40 : 6);
    const goal = aim(d, random);
    if (goal === null) return MOST;
    d.dig(goal);
  }
  return MOST;
}

export function effort(L: Level, digs: number): (games: number) => number {
  const d = new Digger(L);
  const wanted = new Set([...L.foods, ...L.honey, L.soldier]);
  let total = 0;
  let played = 0;
  return (games) => {
    for (; played < games; played++) total += game(d, digs, wanted, rng(played * 31 + 7));
    return Math.round(Math.log2(total / played) * 1e6) / 1e6;
  };
}
