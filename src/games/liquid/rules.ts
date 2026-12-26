import { at } from '../../lib/util.ts';

export const CAP = 4;
const SEARCH_LIMIT = 30_000;

export type Tube = readonly number[];
export type Board = readonly Tube[];
export type Move = readonly [from: number, to: number];
export type Recipe = readonly [a: number, b: number, made: number];

export interface Setup {
  readonly caps: readonly number[];
  readonly locks: readonly (number | null)[];
  readonly valves: readonly boolean[];
  readonly recipes: readonly Recipe[];
  readonly goals: readonly number[];
}

export interface Flow {
  readonly amount: number;
  readonly made: number | null;
}

export function run(tube: Tube): number {
  const top = tube.at(-1);
  let n = 0;
  while (n < tube.length && tube[tube.length - 1 - n] === top) n++;
  return n;
}

export function plainSetup(count: number): Setup {
  return {
    caps: Array.from({ length: count }, () => CAP),
    locks: Array.from({ length: count }, () => null),
    valves: Array.from({ length: count }, () => false),
    recipes: [],
    goals: Array.from({ length: 10 }, () => CAP),
  };
}

export function withExtraBottle(s: Setup): Setup {
  return { ...s, caps: [...s.caps, CAP], locks: [...s.locks, null], valves: [...s.valves, false] };
}

export function isDone(setup: Setup, board: Board, i: number): boolean {
  const t = at(board, i);
  const color = t[0];
  return color !== undefined && t.length === setup.caps[i] && t.length === setup.goals[color] && run(t) === t.length;
}

export const isWon = (setup: Setup, board: Board): boolean =>
  board.every((t, i) => !t.length || isDone(setup, board, i));

export function isOpen(setup: Setup, board: Board, i: number): boolean {
  const lock = setup.locks[i] ?? null;
  return lock === null || board.some((t, k) => t[0] === lock && isDone(setup, board, k));
}

export function made(setup: Setup, a: number | undefined, b: number | undefined): number | null {
  return setup.recipes.find(([x, y]) => (x === a && y === b) || (x === b && y === a))?.[2] ?? null;
}

export function flow(setup: Setup, board: Board, [from, to]: Move): Flow | null {
  const a = at(board, from);
  const b = at(board, to);
  const space = at(setup.caps, to) - b.length;
  if (from === to || !a.length || space <= 0 || setup.valves[from]) return null;
  const same = !b.length || a.at(-1) === b.at(-1);
  const mixed = same ? null : made(setup, a.at(-1), b.at(-1));
  if (!same && mixed === null) return null;
  if (isDone(setup, board, from) || !isOpen(setup, board, from) || !isOpen(setup, board, to)) return null;
  return { amount: Math.min(run(a), space, mixed === null ? space : run(b)), made: mixed };
}

export function pour(setup: Setup, board: Board, move: Move): Board {
  const f = flow(setup, board, move);
  if (!f) return board;
  const [from, to] = move;
  const a = at(board, from);
  const b = at(board, to);
  const moved = a.slice(a.length - f.amount);
  const after =
    f.made === null
      ? [...b, ...moved]
      : [...b.slice(0, b.length - f.amount), ...Array.from({ length: f.amount * 2 }, () => f.made ?? 0)];
  return board.map((t, i) => (i === from ? t.slice(0, t.length - f.amount) : i === to ? after : t));
}

export function canPick(setup: Setup, board: Board, i: number): boolean {
  return at(board, i).length > 0 && !setup.valves[i] && !isDone(setup, board, i) && isOpen(setup, board, i);
}

export const isStuck = (setup: Setup, board: Board): boolean =>
  !board.some((_, i) => board.some((_t, j) => flow(setup, board, [i, j]) !== null));

const kind = (s: Setup, i: number): string => `${s.caps[i] ?? 0}${s.valves[i] ? 'v' : ''}`;

export function usefulMoves(setup: Setup, board: Board): Move[] {
  const scored: { move: Move; score: number }[] = [];
  const firstEmpty = new Map<string, number>();
  board.forEach((t, i) => {
    const k = kind(setup, i);
    if (!t.length && setup.locks[i] === null && !firstEmpty.has(k)) firstEmpty.set(k, i);
  });
  board.forEach((a, i) => {
    if (!canPick(setup, board, i)) return;
    board.forEach((b, j) => {
      const f = flow(setup, board, [i, j]);
      if (!f) return;
      if (!b.length) {
        if (setup.locks[j] === null && firstEmpty.get(kind(setup, j)) !== j) return;
        if (run(a) === a.length && setup.caps[i] === setup.caps[j]) return;
      }
      const all = f.amount === run(a) ? 5 : 0;
      const score = (b.length ? 10 : 0) + all + run(b) - (f.made === null ? 0 : 4) - (setup.valves[j] ? 3 : 0);
      scored.push({ move: [i, j], score });
    });
  });
  return scored.sort((x, y) => y.score - x.score).map((s) => s.move);
}

export type Solution =
  | { readonly kind: 'solved'; readonly moves: readonly Move[] }
  | { readonly kind: 'impossible' }
  | { readonly kind: 'unknown' };

export function solve(setup: Setup, start: Board, limit = SEARCH_LIMIT): Solution {
  const seen = new Set<string>();
  const kinds = start.map((_, i) => `${kind(setup, i)}${setup.locks[i] ?? ''}:`);
  let left = limit;
  const search = (board: Board): Move[] | null => {
    if (isWon(setup, board)) return [];
    const key = board
      .map((t, i) => (kinds[i] ?? '') + t.join(''))
      .sort()
      .join('|');
    if (seen.has(key)) return null;
    seen.add(key);
    if (--left < 0) return null;
    for (const move of usefulMoves(setup, board)) {
      const rest = search(pour(setup, board, move));
      if (rest) return [move, ...rest];
      if (left < 0) return null;
    }
    return null;
  };
  const moves = search(start);
  if (moves) return { kind: 'solved', moves };
  return { kind: left < 0 ? 'unknown' : 'impossible' };
}

export function uncover(setup: Setup, board: Board, hidden: readonly number[]): number[] {
  return board.map((t, i) => (isDone(setup, board, i) ? 0 : Math.min(hidden[i] ?? 0, Math.max(0, t.length - 1))));
}
