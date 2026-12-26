import { below, natural, listOf, record, tuple, check } from '../../engine/read.ts';
import { at } from '../../lib/util.ts';
import type { Stored } from './levels.ts';

export const SIZE = 6;
export const GONE = 5;

export type Side = 'L' | 'R' | 'T' | 'B';

export interface Gate {
  readonly side: Side;
  readonly line: number;
  readonly hor: boolean;
  readonly low: boolean;
}

export interface Car {
  readonly taxi: boolean;
  readonly len: number;
  readonly hor: boolean;
  readonly line: number;
  readonly start: number;
  readonly end: number;
  readonly gate: Gate | null;
}

export interface Level {
  readonly cars: readonly Car[];
  readonly walls: readonly number[];
  readonly gates: readonly Gate[];
  readonly par: number;
}

export type Move = [car: number, from: number];

export interface Position {
  pos: number[];
  hist: Move[];
}

export function parse({ rows, gates: sides, par }: Stored): Level {
  const grid = rows.join('');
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
  const gates: Gate[] = sides.map((s) => {
    const side = s.charAt(0) as Side;
    return { side, line: Number(s.charAt(1)), hor: 'LR'.includes(side), low: 'LT'.includes(side) };
  });
  const cars = [...found.values()].map(({ taxi, x, y, len, hor }): Car => {
    const line = hor ? y : x;
    const gate = taxi ? (gates.findLast((g) => g.hor === hor && g.line === line) ?? null) : null;
    return { taxi, len, hor, line, start: hor ? x : y, end: SIZE - len, gate };
  });
  return { cars, walls, gates, par };
}

export const gone = (pos: readonly number[], i: number): boolean => pos[i] === GONE;

export function cellsOf(L: Level, i: number, p: number): number[] {
  const c = at(L.cars, i);
  return Array.from({ length: c.len }, (_, j) => (c.hor ? c.line * SIZE + p + j : (p + j) * SIZE + c.line));
}

export function carAt(L: Level, pos: readonly number[], cell: number): number {
  return L.cars.findIndex((_, i) => !gone(pos, i) && cellsOf(L, i, at(pos, i)).includes(cell));
}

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

export function exits(L: Level, i: number, p: number): boolean {
  const c = at(L.cars, i);
  if (!c.gate) return false;
  return c.gate.low ? p <= 0 : p >= c.end;
}

export function isFree(L: Level, pos: readonly number[], i: number): boolean {
  const c = at(L.cars, i);
  if (!c.gate || gone(pos, i)) return false;
  const [a, b] = range(L, pos, i);
  return exits(L, i, c.gate.low ? a : b);
}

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

function apart(L: Level, places: readonly number[]): boolean {
  const taken = new Set(L.walls);
  return places.every(
    (p, i) => p === GONE || cellsOf(L, i, p).every((cell) => !taken.has(cell) && taken.add(cell).has(cell)),
  );
}

function inOrder(L: Level, places: readonly number[]): boolean {
  return L.cars.every((c, i) => {
    const p = at(places, i);
    if (p === GONE) return true;
    const sameOrder = (start: number, now: number): boolean => c.start < start === p < now;
    const cars = L.cars.every((o, k) => {
      const q = at(places, k);
      return k === i || o.hor !== c.hor || o.line !== c.line || q === GONE || sameOrder(o.start, q);
    });
    return (
      cars &&
      L.walls.every((cell) => {
        const [line, along] = c.hor ? [Math.floor(cell / SIZE), cell % SIZE] : [cell % SIZE, Math.floor(cell / SIZE)];
        return line !== c.line || sameOrder(along, along);
      })
    );
  });
}

export function readState(saved: unknown, L: Level): Position | undefined {
  const fits = (i: number, p: number): boolean => {
    const car = L.cars[i];
    return car !== undefined && (p <= car.end || (p === GONE && car.taxi));
  };
  const places = check(
    listOf(natural, L.cars.length),
    (v) => v.every((p, i) => fits(i, p)) && apart(L, v) && inOrder(L, v),
  );
  const move = check(tuple<Move>(below(L.cars.length), natural), ([i, from]) => fits(i, from));
  return record<Position>({ pos: places, hist: listOf(move) })(saved);
}
