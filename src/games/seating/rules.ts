import { int, listOf, record, salvaged, check } from '../../engine/read.ts';
import { at } from '../../lib/util.ts';

export const RULE = {
  n: 'Next to X',
  N: 'Not next to X',
  a: 'Across from X',
  A: 'Not across from X',
  b: 'Between X and Y',
  o: 'Same side as X',
  O: 'Other side from X',
  c: 'By the cake',
  C: 'Not by the cake',
  p: 'By the punch',
  P: 'Not by the punch',
  s: 'In the shade',
  u: 'In the sun',
  e: 'At a table end',
  v: 'By an empty chair',
} as const;

export type Kind = keyof typeof RULE;

export interface Rule {
  readonly g: number;
  readonly k: Kind;
  readonly x: number;
  readonly y: number;
}

export interface Level {
  readonly c: number;
  readonly g: readonly string[];
  readonly sol: readonly number[];
  readonly fix: number;
  readonly r: readonly Rule[];
}

export type Status = 'ok' | 'bad' | 'wait';
export type Mood = 'calm' | 'good' | 'bad';

export const nextTo = (c: number, s: number, t: number): boolean => Math.abs(s - t) === 1 && s < c === t < c;
export const across = (c: number, s: number, t: number): boolean => Math.abs(s - t) === c;

export const fresh = (l: Level): number[] => l.g.map((_, g) => (g < l.fix ? at(l.sol, g) : -1));

export function status(l: Level, r: Rule, seats: readonly number[]): Status {
  const { c } = l;
  const s = at(seats, r.g);
  const col = s % c;
  if (s < 0) return 'wait';
  const f = (v: boolean): Status => (v ? 'ok' : 'bad');
  switch (r.k) {
    case 'c':
      return f(col === 0);
    case 'C':
      return f(col !== 0);
    case 'p':
      return f(col === c - 1);
    case 'P':
      return f(col !== c - 1);
    case 's':
      return f(s < c);
    case 'u':
      return f(s >= c);
    case 'e':
      return f(col === 0 || col === c - 1);
    case 'v': {
      const free = [s - 1, s + 1].some((t) => t >= 0 && t < 2 * c && nextTo(c, s, t) && !seats.includes(t));
      return !free ? 'bad' : seats.includes(-1) ? 'wait' : 'ok';
    }
    case 'b': {
      const x = at(seats, r.x);
      const y = at(seats, r.y);
      if ((x >= 0 && !nextTo(c, s, x)) || (y >= 0 && !nextTo(c, s, y))) return 'bad';
      return x < 0 || y < 0 ? 'wait' : 'ok';
    }
    case 'n':
    case 'N':
    case 'a':
    case 'A':
    case 'o':
    case 'O': {
      const t = at(seats, r.x);
      if (t < 0) return 'wait';
      if (r.k === 'n' || r.k === 'N') return f(nextTo(c, s, t) === (r.k === 'n'));
      if (r.k === 'a' || r.k === 'A') return f(across(c, s, t) === (r.k === 'a'));
      return f((s < c === t < c) === (r.k === 'o'));
    }
  }
}

export const rulesOf = (l: Level, g: number): Rule[] => l.r.filter((r) => r.g === g);

export function mood(l: Level, g: number, seats: readonly number[]): Mood {
  if (at(seats, g) < 0) return 'calm';
  const all = rulesOf(l, g).map((r) => status(l, r, seats));
  return all.includes('bad') ? 'bad' : all.includes('wait') ? 'calm' : 'good';
}

export const isWon = (l: Level, seats: readonly number[]): boolean =>
  !seats.includes(-1) && l.g.every((_, g) => mood(l, g, seats) !== 'bad');

export const words = (l: Level, text: string, r: Rule): string =>
  text.replaceAll('X', r.x >= 0 ? at(l.g, r.x) : '').replaceAll('Y', r.y >= 0 ? at(l.g, r.y) : '');

export function sit(l: Level, seats: readonly number[], g: number, s: number): number[] | null {
  if (g < l.fix || at(seats, g) === s) return null;
  const other = seats.indexOf(s);
  if (other >= 0 && other < l.fix) return null;
  const next = [...seats];
  if (other >= 0) next[other] = at(seats, g);
  next[g] = s;
  return next;
}

export interface State {
  at: number[];
  hist: number[][];
}

export function readState(saved: unknown, level: Level): State | undefined {
  const chairs = check(listOf(int(-1, 2 * level.c - 1), level.g.length), (v) =>
    v.every((s, g) => (s < 0 || v.indexOf(s) === g) && (g >= level.fix || s === at(level.sol, g))),
  );
  return record<State>({ at: chairs, hist: salvaged(chairs) })(saved);
}
