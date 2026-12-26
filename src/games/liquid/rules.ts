/** Liquid sort rules. No drawing here. A tube is a list of color numbers, bottom first. */
import { at } from '../../util.ts';

export const CAP = 4;
const COLORS = 10;
const SEARCH_LIMIT = 30_000;

export type Tube = readonly number[];
export type Board = readonly Tube[];
export type Move = readonly [from: number, to: number];

/** How many units of the top color sit together. */
export function run(tube: Tube): number {
  const top = tube.at(-1);
  let n = 0;
  while (n < tube.length && tube[tube.length - 1 - n] === top) n++;
  return n;
}

export const isDone = (tube: Tube): boolean => tube.length === CAP && run(tube) === CAP;
export const isWon = (board: Board): boolean => board.every((t) => !t.length || isDone(t));

/** Units that would move from a to b. Zero means the pour is not allowed. */
export function amount(a: Tube, b: Tube): number {
  if (a === b || !a.length || b.length >= CAP || isDone(a)) return 0;
  if (b.length && a.at(-1) !== b.at(-1)) return 0;
  return Math.min(run(a), CAP - b.length);
}

export function pour(board: Board, [from, to]: Move): Board {
  const a = at(board, from);
  const n = amount(a, at(board, to));
  const moved = a.slice(a.length - n);
  return board.map((t, i) => (i === from ? t.slice(0, t.length - n) : i === to ? [...t, ...moved] : t));
}

export const isStuck = (board: Board): boolean => !board.some((a) => board.some((b) => amount(a, b) > 0));

function usefulMoves(board: Board): Move[] {
  const firstEmpty = board.findIndex((t) => !t.length);
  const scored: { move: Move; score: number }[] = [];
  board.forEach((a, i) => {
    board.forEach((b, j) => {
      if (!amount(a, b)) return;
      // Moving a single color between empty tubes changes nothing.
      if (!b.length && (j !== firstEmpty || run(a) === a.length)) return;
      const score = (b.length ? 10 : 0) + (run(a) <= CAP - b.length ? 5 : 0) + run(b);
      scored.push({ move: [i, j], score });
    });
  });
  return scored.sort((x, y) => y.score - x.score).map((s) => s.move);
}

export type Solution =
  | { readonly kind: 'solved'; readonly moves: readonly Move[] }
  | { readonly kind: 'impossible' }
  | { readonly kind: 'unknown' };

/** Depth-first search. `unknown` means it ran out of steps. */
export function solve(start: Board): Solution {
  const seen = new Set<string>();
  let left = SEARCH_LIMIT;
  const search = (board: Board): Move[] | null => {
    if (isWon(board)) return [];
    const key = board
      .map((t) => t.join(''))
      .sort()
      .join('|');
    if (seen.has(key)) return null;
    seen.add(key);
    if (--left < 0) return null;
    for (const move of usefulMoves(board)) {
      const rest = search(pour(board, move));
      if (rest) return [move, ...rest];
      if (left < 0) return null;
    }
    return null;
  };
  const moves = search(start);
  if (moves) return { kind: 'solved', moves };
  return { kind: left < 0 ? 'unknown' : 'impossible' };
}

/** Number of colors on a level: [first level, colors]. */
const STEPS = [
  [1, 3],
  [2, 4],
  [4, 5],
  [7, 6],
  [11, 7],
  [17, 8],
  [25, 9],
  [40, 10],
] as const;

export function colorsOn(level: number): number {
  let colors = 3;
  for (const [from, count] of STEPS) if (level >= from) colors = count;
  return colors;
}

function randomFrom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(list: readonly number[], random: () => number): number[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const held = at(out, i);
    out[i] = at(out, j);
    out[j] = held;
  }
  return out;
}

/** The same level number always gives the same board, and the solver has finished it. */
export function build(level: number): Board {
  const count = colorsOn(level);
  for (let attempt = 0; ; attempt++) {
    const random = randomFrom(level * 7919 + attempt * 104729);
    const all = Array.from({ length: COLORS }, (_, i) => i);
    const palette = shuffled(all, random).slice(0, count);
    const units = shuffled(
      palette.flatMap((c) => Array.from({ length: CAP }, () => c)),
      random,
    );
    const board = [...palette.map((_, i) => units.slice(i * CAP, i * CAP + CAP)), [], []];
    if (!board.some(isDone) && solve(board).kind === 'solved') return board;
  }
}

/**
 * Hidden layers, as the number of covered units at the bottom of each tube.
 * They first appear on level 8, on every fourth level, and more often from level 20.
 */
export function hiddenOn(level: number, board: Board): number[] {
  const every = level < 20 ? 4 : 2;
  const covered = level >= 8 && level % every === 0 ? Math.min(2 + Math.floor(level / 12), 6) : 0;
  return board.map((t, i) => (i < covered && t.length === CAP ? CAP - 1 : 0));
}

/** The top unit is always visible, and a finished tube shows everything. */
export function uncover(board: Board, hidden: readonly number[]): number[] {
  return board.map((t, i) => (isDone(t) ? 0 : Math.min(hidden[i] ?? 0, Math.max(0, t.length - 1))));
}
