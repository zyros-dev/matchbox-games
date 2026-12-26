import { below, distinct, listOf, or, record, tuple, check } from '../../engine/read.ts';
import { at } from '../../lib/util.ts';

export type Point = readonly [number, number];
export type Move = readonly [number, number];
export type Position = readonly number[];

export interface Level {
  readonly c: readonly Point[];
  readonly r: readonly (readonly [number, number, number])[];
  readonly f: readonly number[];
  readonly m: number;
  readonly s: readonly Move[];
}

export const CLEAR = 7;

export const dist = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function toSegment(p: Point, a: Point, b: Point): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

export function touchPoint(a: Point, b: Point, c: Point, d: Point): Point | null {
  const ux = b[0] - a[0];
  const uy = b[1] - a[1];
  const vx = d[0] - c[0];
  const vy = d[1] - c[1];
  const k = ux * vy - uy * vx;
  if (k) {
    const t = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / k;
    const u = ((c[0] - a[0]) * uy - (c[1] - a[1]) * ux) / k;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return [a[0] + t * ux, a[1] + t * uy];
  }
  const near: readonly (readonly [Point, Point, Point])[] = [
    [c, a, b],
    [d, a, b],
    [a, c, d],
    [b, c, d],
  ];
  for (const [p, q, r] of near) if (toSegment(p, q, r) < CLEAR) return p;
  return null;
}

export interface Contact {
  readonly ropes: readonly [number, number];
  readonly point: Point;
}

export interface Board {
  readonly level: Level;
  readonly bolted: ReadonlySet<number>;
  readonly start: Position;
  readonly reaches: (p: Position, end: number, to: number) => boolean;
  readonly measure: (p: Position) => { pairs: number; least: number };
  readonly moves: (p: Position) => Move[];
  readonly contacts: (p: Position) => Contact[];
  readonly free: (p: Position) => boolean[];
}

export function makeBoard(level: Level): Board {
  const n = level.c.length;
  const seg = (a: number, b: number): number => (a < b ? a * n + b : b * n + a);
  const table = new Int8Array(n ** 4).fill(-1);
  const hole = (i: number): Point => at(level.c, i);
  const hits = (a: number, b: number, c: number, d: number): boolean => {
    const i = seg(a, b) * n * n + seg(c, d);
    let found = table[i] ?? -1;
    if (found < 0) table[i] = found = touchPoint(hole(a), hole(b), hole(c), hole(d)) ? 1 : 0;
    return found === 1;
  };
  const bolted: ReadonlySet<number> = new Set(level.f);
  const far = level.c.map((a) => level.c.map((b) => dist(a, b)));
  const reaches = (p: Position, end: number, to: number): boolean =>
    at(at(far, at(p, end ^ 1)), to) <= at(level.r, end >> 1)[2];
  const pairsOf = (p: Position, each: (i: number, j: number) => void): void => {
    for (let i = 0; i < p.length; i += 2)
      for (let j = i + 2; j < p.length; j += 2) if (hits(at(p, i), at(p, i + 1), at(p, j), at(p, j + 1))) each(i, j);
  };
  const measure = (p: Position): { pairs: number; least: number } => {
    let pairs = 0;
    let least = 0;
    let used = 0;
    pairsOf(p, (i, j) => {
      pairs++;
      if (!((used >> i) & 1) && !((used >> j) & 1)) {
        used |= (1 << i) | (1 << j);
        least++;
      }
    });
    return { pairs, least };
  };
  const moves = (p: Position): Move[] => {
    const full = new Set(p);
    const empty = level.c.map((_, c) => c).filter((c) => !full.has(c));
    const out: Move[] = [];
    for (let e = 0; e < p.length; e++)
      if (!bolted.has(e)) for (const c of empty) if (reaches(p, e, c)) out.push([e, c]);
    return out;
  };
  const contacts = (p: Position): Contact[] => {
    const out: Contact[] = [];
    pairsOf(p, (i, j) => {
      const point = touchPoint(hole(at(p, i)), hole(at(p, i + 1)), hole(at(p, j)), hole(at(p, j + 1)));
      if (point) out.push({ ropes: [i / 2, j / 2], point });
    });
    return out;
  };
  const free = (p: Position): boolean[] => {
    const out = level.r.map(() => true);
    pairsOf(p, (i, j) => {
      out[i / 2] = false;
      out[j / 2] = false;
    });
    return out;
  };
  const start = level.r.flatMap((r) => [r[0], r[1]]);
  return { level, bolted, start, reaches, measure, moves, contacts, free };
}

export interface State {
  p: number[];
  h: Move[];
}

export function readState(saved: unknown, L: Level): State | undefined {
  const board = makeBoard(L);
  const hole = below(L.c.length);
  const move = tuple<Move>(below(board.start.length), hole);
  const places = check(
    distinct(listOf(hole, board.start.length)),
    (p) =>
      board.measure(p).pairs > 0 &&
      L.f.every((e) => p[e] === board.start[e]) &&
      p.every((c, e) => board.reaches(p, e, c)),
  );
  return record<State>({ p: places, h: or(listOf(move), []) })(saved);
}
