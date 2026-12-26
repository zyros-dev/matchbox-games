/** What a vehicle may do and what wins. Pure functions, no page. */
import { at } from '../../lib/util.ts';

export const SIZE = 6;
/** A position is 0 to 4 along the vehicle's own lane. This one means driven out. */
export const GONE = 5;

export type Side = 'L' | 'R' | 'T' | 'B';

export interface Gate {
  readonly side: Side;
  /** The row or column. */
  readonly line: number;
  readonly hor: boolean;
  /** True on the left and top, where positions are small. */
  readonly low: boolean;
}

export interface Car {
  readonly taxi: boolean;
  readonly len: number;
  readonly hor: boolean;
  readonly line: number;
  readonly start: number;
  /** The last position that is still inside the lot. */
  readonly end: number;
  readonly gate: Gate | null;
}

export interface Level {
  readonly cars: readonly Car[];
  /** Cells with a tree. */
  readonly walls: readonly number[];
  readonly gates: readonly Gate[];
  readonly par: number;
}

/** A move in the history: which vehicle, and where it came from. */
export type Move = [car: number, from: number];

export interface Position {
  pos: number[];
  hist: Move[];
}

export function parse(text: string): Level {
  const [grid = '', gateText = '', par = ''] = text.split('|');
  const walls: number[] = [];
  const found = new Map<string, { taxi: boolean; x: number; y: number; len: number; hor: boolean }>();
  Array.from(grid).forEach((c, k) => {
    const x = k % SIZE;
    const y = Math.floor(k / SIZE);
    if (c === '.') return;
    if (c === '#') {
      walls.push(k);
      return;
    }
    const seen = found.get(c);
    if (seen) {
      seen.len++;
      seen.hor = y === seen.y;
    } else found.set(c, { taxi: c <= 'Z', x, y, len: 1, hor: false });
  });
  const gates: Gate[] = gateText.split(',').map((s) => {
    const side = s.charAt(0) as Side;
    return { side, line: Number(s.charAt(1)), hor: 'LR'.includes(side), low: 'LT'.includes(side) };
  });
  const cars = [...found.values()].map(({ taxi, x, y, len, hor }): Car => {
    const line = hor ? y : x;
    const gate = taxi ? (gates.findLast((g) => g.hor === hor && g.line === line) ?? null) : null;
    return { taxi, len, hor, line, start: hor ? x : y, end: SIZE - len, gate };
  });
  return { cars, walls, gates, par: Number(par) };
}

export const gone = (pos: readonly number[], i: number): boolean => pos[i] === GONE;

export function cellsOf(L: Level, i: number, p: number): number[] {
  const c = at(L.cars, i);
  return Array.from({ length: c.len }, (_, j) => (c.hor ? c.line * SIZE + p + j : (p + j) * SIZE + c.line));
}

/** The vehicle in a cell, or -1. */
export function carAt(L: Level, pos: readonly number[], cell: number): number {
  return L.cars.findIndex((_, i) => !gone(pos, i) && cellsOf(L, i, at(pos, i)).includes(cell));
}

/** The first and last position this vehicle can slide to. */
export function range(L: Level, pos: readonly number[], i: number): [number, number] {
  const taken = new Set(L.walls);
  L.cars.forEach((_, k) => {
    if (k !== i && !gone(pos, k)) for (const cell of cellsOf(L, k, at(pos, k))) taken.add(cell);
  });
  const { end } = at(L.cars, i);
  const free = (p: number): boolean => p >= 0 && p <= end && cellsOf(L, i, p).every((k) => !taken.has(k));
  let a = at(pos, i);
  let b = a;
  while (free(a - 1)) a--;
  while (free(b + 1)) b++;
  return [a, b];
}

/** A taxi at this position is at its gate and drives out. */
export function exits(L: Level, i: number, p: number): boolean {
  const c = at(L.cars, i);
  if (!c.gate) return false;
  return c.gate.low ? p <= 0 : p >= c.end;
}

/** The taxi has a clear run to its gate. */
export function isFree(L: Level, pos: readonly number[], i: number): boolean {
  const c = at(L.cars, i);
  if (!c.gate || gone(pos, i)) return false;
  const [a, b] = range(L, pos, i);
  return exits(L, i, c.gate.low ? a : b);
}

/**
 * Slide vehicle i toward p, or out of its gate with GONE. It stops where it has to. Null when nothing moves.
 * Sliding the same vehicle again is still one move.
 */
export function slide(L: Level, at_: Position, i: number, p: number): Position | null {
  if (gone(at_.pos, i)) return null;
  const c = at(L.cars, i);
  const from = at(at_.pos, i);
  const [a, b] = range(L, at_.pos, i);
  let to = Math.max(a, Math.min(b, p === GONE ? (c.gate?.low ? 0 : c.end) : p));
  if (exits(L, i, to) && to !== from) to = GONE;
  if (to === from) return null;
  const pos = at_.pos.map((v, k) => (k === i ? to : v));
  const hist = [...at_.hist];
  const last = hist[hist.length - 1];
  if (last?.[0] === i) {
    if (last[1] === to) hist.pop();
  } else hist.push([i, from]);
  return { pos, hist };
}

export const fresh = (L: Level): Position => ({ pos: L.cars.map((c) => c.start), hist: [] });

export const isWon = (L: Level, pos: readonly number[]): boolean => L.cars.every((c, i) => !c.taxi || gone(pos, i));

/** Filled cells between a taxi and its gate. */
export function inTheWay(L: Level, pos: readonly number[], i: number): number {
  const c = at(L.cars, i);
  if (!c.gate || gone(pos, i)) return 0;
  const p = at(pos, i);
  let count = 0;
  for (let k = c.gate.low ? 0 : p + c.len; k < (c.gate.low ? p : SIZE); k++) {
    const cell = c.hor ? c.line * SIZE + k : k * SIZE + c.line;
    if (L.walls.includes(cell) || carAt(L, pos, cell) >= 0) count++;
  }
  return count;
}
