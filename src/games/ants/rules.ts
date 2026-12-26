import { int, listOf, or, record, check } from '../../engine/read.ts';
import { at } from '../../lib/util.ts';
import { LEVELS, type Stored } from './levels.ts';

export const GIFT = 3;

export interface Level {
  readonly R: number;
  readonly C: number;
  readonly n: number;
  readonly kind: readonly string[];
  readonly nb: readonly (readonly number[])[];
  readonly digs: number;
  readonly nest: number;
  readonly foods: readonly number[];
  readonly honey: readonly number[];
  readonly soldier: number;
  readonly rivals: readonly number[];
  readonly guard: readonly boolean[];
  readonly cost: readonly number[];
}

export type Par = readonly number[];

export const parse = (level: number): Level => readLevel(at(LEVELS, level - 1));

export function readLevel({ digs, rows: grid }: Stored): Level {
  const R = grid.length;
  const C = at(grid, 0).length;
  const kind = Array.from(grid.join(''));
  const all = kind.map((_, i) => i);
  const nb = all.map((i) => {
    const r = Math.floor(i / C);
    const c = i % C;
    const a: number[] = [];
    if (r) a.push(i - C);
    if (c < C - 1) a.push(i + 1);
    if (r < R - 1) a.push(i + C);
    if (c) a.push(i - 1);
    return a;
  });
  const where = (k: string): number[] => all.filter((i) => kind[i] === k);
  const rivals = where('r');
  const guard = kind.map(() => false);
  for (const i of rivals) for (const j of [i, ...at(nb, i)]) guard[j] = true;
  return {
    R,
    C,
    n: kind.length,
    kind,
    nb,
    digs,
    nest: at(where('N'), 0),
    foods: where('o'),
    honey: where('+'),
    soldier: where('s')[0] ?? -1,
    rivals,
    guard,
    cost: kind.map((k) => (k === 'N' ? 0 : k === '~' ? 2 : 1)),
  };
}

export const fresh = (L: Level): number[] => L.kind.map((_, i) => (i === L.nest ? i : -1));
export const isDug = (par: Par, i: number): boolean => at(par, i) >= 0;
export const posted = (L: Level, par: Par): boolean => L.soldier >= 0 && isDug(par, L.soldier);
export const used = (L: Level, par: Par): number => par.reduce((s, p, i) => (p >= 0 ? s + at(L.cost, i) : s), 0);
export const allowed = (L: Level, par: Par): number => L.digs + GIFT * L.honey.filter((i) => isDug(par, i)).length;
export const fed = (L: Level, par: Par): boolean => L.foods.every((i) => isDug(par, i));
export const isWon = (L: Level, par: Par): boolean => fed(L, par) && used(L, par) <= allowed(L, par);

export const canDig = (L: Level, i: number, soldiers: boolean): boolean =>
  L.kind[i] !== '#' && (soldiers || !at(L.guard, i));

export function beyond(par: Par, i: number): number[] {
  const out = [i];
  for (const v of out)
    par.forEach((p, u) => {
      if (p === v && u !== v) out.push(u);
    });
  return out;
}

export function fill(L: Level, par: Par, i: number): { par: number[]; raided: boolean } {
  let next = [...par];
  let raided = false;
  if (i === L.nest) return { par: next, raided };
  for (const v of beyond(par, i)) next[v] = -1;
  if (!posted(L, next)) {
    const lost = next.findIndex((p, v) => p >= 0 && at(L.guard, v));
    if (lost >= 0) {
      next = fill(L, next, lost).par;
      raided = true;
    }
  }
  return { par: next, raided };
}

export function wayTo(L: Level, par: Par, goal: number): number[] {
  const out = [goal];
  for (let v = goal; v !== L.nest;) {
    v = at(par, v);
    out.unshift(v);
  }
  return out;
}

export type Step =
  | { readonly kind: 'dug' | 'moved'; readonly par: number[]; readonly pen: number }
  | { readonly kind: 'back'; readonly par: number[]; readonly pen: number; readonly raided: boolean }
  | { readonly kind: 'blocked'; readonly why: 'stone' | 'guard' };

export function step(L: Level, par: Par, pen: number, c: number): Step {
  if (c === par[pen] && !par.some((p, i) => p === pen && i !== pen)) {
    const f = fill(L, par, pen);
    return { kind: 'back', par: f.par, pen: isDug(f.par, c) ? c : L.nest, raided: f.raided };
  }
  if (isDug(par, c)) return { kind: 'moved', par: [...par], pen: c };
  if (!canDig(L, c, posted(L, par))) return { kind: 'blocked', why: at(L.guard, c) ? 'guard' : 'stone' };
  const next = [...par];
  next[c] = pen;
  return { kind: 'dug', par: next, pen: c };
}

export interface Plan {
  readonly cost: number;
  readonly cells: readonly boolean[];
}

export function finish(L: Level, dug: readonly boolean[]): Plan | null {
  const have = L.soldier >= 0 && dug[L.soldier] === true;
  const plans: (Plan | null)[] = [];
  if (!have) plans.push(finishWith(L, dug, false));
  if (L.soldier >= 0) plans.push(finishWith(L, dug, true));
  return plans.filter((p) => p !== null).sort((a, b) => a.cost - b.cost)[0] ?? null;
}

function finishWith(L: Level, dug: readonly boolean[], soldiers: boolean): Plan | null {
  const need = L.foods.filter((i) => !dug[i]);
  if (soldiers && !dug[L.soldier]) need.push(L.soldier);
  const goals = [...need, ...L.honey.filter((i) => !dug[i])];
  const k = goals.length;
  const n = L.n;
  const full = 1 << k;
  const must = (1 << need.length) - 1;
  const INF = 9999;
  const price = L.cost.map((c, i) => (dug[i] ? 0 : c));
  const best = new Int16Array(full * n).fill(INF);
  const from = new Int32Array(full * n).fill(-1);
  const get = (i: number): number => best[i] ?? INF;
  for (let m = 1; m < full; m++) {
    const o = m * n;
    const queue: number[] = [];
    if (!(m & (m - 1))) {
      const g = at(goals, Math.log2(m));
      if (!canDig(L, g, soldiers)) continue;
      best[o + g] = at(price, g);
      queue.push(g);
    } else
      for (let v = 0; v < n; v++) {
        for (let s = (m - 1) & m; s > (m ^ s); s = (s - 1) & m) {
          const c = get(s * n + v) + get((m ^ s) * n + v) - at(price, v);
          if (c < get(o + v)) {
            best[o + v] = c;
            from[o + v] = n + s;
          }
        }
        if (get(o + v) < INF) queue.push(v);
      }
    for (let q = 0; q < queue.length; q++) {
      const v = at(queue, q);
      for (const u of at(L.nb, v))
        if (canDig(L, u, soldiers) && get(o + v) + at(price, u) < get(o + u)) {
          best[o + u] = get(o + v) + at(price, u);
          from[o + u] = v;
          queue.push(u);
        }
    }
  }
  let pick = -1;
  let cost = INF;
  for (let m = 0; m < full; m++)
    if ((m & must) === must) {
      let c = m ? get(m * n + L.nest) : 0;
      for (let b = need.length; b < k; b++) if ((m >> b) & 1) c -= GIFT;
      if (c < cost) {
        cost = c;
        pick = m;
      }
    }
  if (cost > INF / 2) return null;
  const cells = [...dug];
  const stack: [number, number][] = pick ? [[pick, L.nest]] : [];
  for (let next = stack.pop(); next; next = stack.pop()) {
    const [m, v] = next;
    cells[v] = true;
    const f = from[m * n + v] ?? -1;
    if (f >= n) stack.push([f - n, v], [m ^ (f - n), v]);
    else if (f >= 0) stack.push([m, f]);
  }
  if (soldiers && !dug[L.soldier] && !route(L, dug, cells, L.soldier)) return null;
  return { cost, cells };
}

export function route(L: Level, dug: readonly boolean[], cells: readonly boolean[], goal?: number): number[] | null {
  const soldiers = L.soldier >= 0 && dug[L.soldier] === true;
  const prev = Array.from({ length: L.n }, () => -1);
  const queue: number[] = [];
  let aim = goal;
  if (aim === undefined && L.soldier >= 0 && cells[L.soldier] && !soldiers) aim = L.soldier;
  for (let i = 0; i < L.n; i++)
    if (dug[i]) {
      queue.push(i);
      prev[i] = i;
    }
  for (let q = 0; q < queue.length; q++) {
    const v = at(queue, q);
    if (!dug[v] && (aim === undefined ? 'o+s'.includes(at(L.kind, v)) : v === aim)) {
      const path = [v];
      for (let head = v; !dug[head];) {
        head = at(prev, head);
        path.unshift(head);
      }
      return path;
    }
    for (const u of at(L.nb, v))
      if (at(prev, u) < 0 && cells[u] && canDig(L, u, soldiers)) {
        prev[u] = v;
        queue.push(u);
      }
  }
  return null;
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

export interface State {
  par: number[];
  past: number[][];
}

export const KEPT = 40;

function connected(L: Level, par: Par): boolean {
  if (par[L.nest] !== L.nest) return false;
  const soldiers = posted(L, par);
  return par.every((p, i) => {
    if (p < 0 || i === L.nest) return true;
    if (L.kind[i] === '#' || (!soldiers && L.guard[i]) || !at(L.nb, i).includes(p)) return false;
    let here = i;
    for (let steps = 0; steps < L.n && here !== L.nest; steps++) {
      here = at(par, here);
      if (here < 0) return false;
    }
    return here === L.nest;
  });
}

export function readState(saved: unknown, L: Level): State | undefined {
  const tunnels = check(listOf(int(-1, L.n - 1), L.n), (par) => connected(L, par));
  return record<State>({ par: tunnels, past: or(listOf(tunnels), []) })(saved);
}
