import { at } from '../../lib/util.ts';
import { allowed, beyond, canDig, fill, fresh, GIFT, isDug, route, used, type Level, type Par } from './rules.ts';

const g = (list: ArrayLike<number>, i: number): number => list[i] ?? 0;

const INF = 30000;

type Ties = 'as levels were made' | 'as hints were given';

export interface Plan {
  readonly cost: number;
  readonly cells: readonly boolean[];
}

function tree(L: Level, dug: readonly boolean[], soldiers: boolean, ties: Ties): Plan | null {
  const cheapestFirst = ties === 'as levels were made';
  const { n } = L;
  const open = L.kind.map((_, i) => canDig(L, i, soldiers));
  const need = L.foods.filter((i) => !dug[i]);
  if (soldiers && !dug[L.soldier]) need.push(L.soldier);
  if (need.some((goal) => !open[goal])) return null;
  const goals = [...need, ...L.honey.filter((i) => open[i] && !dug[i])];
  const full = 1 << goals.length;
  const must = (1 << need.length) - 1;
  const price = Int16Array.from(L.cost, (cost, i) => (dug[i] ? 0 : cost));
  const best = new Int16Array(full * n).fill(INF);
  const from = new Int32Array(full * n).fill(-1);
  const buckets: number[][] = Array.from({ length: 160 }, () => []);
  for (let m = 1; m < full; m++) {
    const o = m * n;
    let high = 0;
    const push = (v: number, cost: number): void => {
      const turn = cheapestFirst ? cost : 0;
      buckets[turn]?.push(v);
      if (turn > high) high = turn;
    };
    if ((m & (m - 1)) === 0) {
      const goal = at(goals, 31 - Math.clz32(m));
      best[o + goal] = g(price, goal);
      push(goal, g(price, goal));
    } else {
      const anchor = cheapestFirst ? m & -m : 1 << (31 - Math.clz32(m));
      for (let s = (m - 1) & m; s > 0; s = (s - 1) & m) {
        if ((s & anchor) === 0) continue;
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
      for (let v = 0; v < n; v++) if (g(best, o + v) < INF) push(v, g(best, o + v));
    }
    for (let turn = 0; turn <= high; turn++) {
      const list = at(buckets, turn);
      for (const v of list) {
        const cost = g(best, o + v);
        if (cheapestFirst && cost !== turn) continue;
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
    let c = m ? g(best, m * n + L.nest) : 0;
    for (let b = need.length; b < goals.length; b++) if ((m >> b) & 1) c -= GIFT;
    if (c < low) {
      low = c;
      pick = m;
    }
  }
  if (pick < 0 || low > INF / 2) return null;
  return { cost: low, cells: cellsOf(L, dug, from, pick) };
}

function cellsOf(L: Level, dug: readonly boolean[], from: Int32Array, pick: number): boolean[] {
  const { n } = L;
  const cells = [...dug];
  const stack: (readonly [number, number])[] = pick ? [[pick, L.nest]] : [];
  for (let next = stack.pop(); next; next = stack.pop()) {
    const [m, v] = next;
    cells[v] = true;
    const f = g(from, m * n + v);
    if (f >= n) stack.push([f - n, v], [m ^ (f - n), v]);
    else if (f >= 0) stack.push([m, f]);
  }
  return cells;
}

export function solve(L: Level): Plan | null {
  const start = fresh(L).map((p) => p >= 0);
  const plain = tree(L, start, false, 'as levels were made');
  if (L.soldier < 0) return plain;
  const posted = tree(L, start, true, 'as levels were made');
  if (!posted || (plain && plain.cost <= posted.cost)) return null;
  return route(L, start, posted.cells, L.soldier) ? posted : null;
}

export function finish(L: Level, dug: readonly boolean[]): Plan | null {
  const manned = L.soldier >= 0 && dug[L.soldier] === true;
  const plain = manned ? null : tree(L, dug, false, 'as hints were given');
  if (L.soldier < 0) return plain;
  let posted = tree(L, dug, true, 'as hints were given');
  if (posted && !manned && !route(L, dug, posted.cells, L.soldier)) posted = null;
  return posted && (!plain || posted.cost < plain.cost) ? posted : plain;
}

export type Hint =
  { readonly kind: 'dig'; readonly path: readonly number[] } | { readonly kind: 'fill'; readonly square: number };

export function hint(L: Level, par: Par): Hint | null {
  const left = (p: Par): number => allowed(L, p) - used(L, p);
  const dug = par.map((p) => p >= 0);
  const room = left(par);
  const plan = finish(L, dug);
  if (plan && plan.cost <= room) {
    const path = route(L, dug, plan.cells);
    return path ? { kind: 'dig', path } : null;
  }
  const price = (i: number): number => beyond(par, i).reduce((s, v) => s + at(L.cost, v), 0);
  const cuts = par
    .map((_, i) => i)
    .filter((i) => isDug(par, i) && i !== L.nest)
    .map((i) => [i, price(i)] as const)
    .sort((a, b) => a[1] - b[1]);
  let choice: { square: number; short: number } | null = null;
  for (const [i] of cuts) {
    const after = fill(L, par, i).par;
    const f = finish(
      L,
      after.map((p) => p >= 0),
    );
    const short = f ? f.cost - left(after) : 99;
    if (!choice || short < choice.short) choice = { square: i, short };
    if (short <= 0) break;
  }
  return choice ? { kind: 'fill', square: choice.square } : null;
}
