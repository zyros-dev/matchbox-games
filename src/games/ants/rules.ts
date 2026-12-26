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
