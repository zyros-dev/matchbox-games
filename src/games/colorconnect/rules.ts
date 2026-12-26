import { at, isRecord } from '../../lib/util.ts';

export interface Level {
  readonly size: number;
  readonly dots: readonly (readonly [number, number])[];
  readonly walls: readonly (readonly [number, number])[];
}

export type Paths = readonly (readonly number[])[];

export interface State {
  readonly paths: Paths;
  readonly past: readonly Paths[];
}

const PAST = 40;
const COLORS = 10;

const pairs = (list: readonly (readonly [number, number])[]): string => list.map(([a, b]) => `${a}-${b}`).join(',');

export const write = ({ size, dots, walls }: Level): string => `${size};${pairs(dots)};${pairs(walls)}`;

const readPairs = (text: string): [number, number][] =>
  text
    .split(',')
    .filter(Boolean)
    .map((part) => {
      const [a = 0, b = 0] = part.split('-').map(Number);
      return [a, b];
    });

export function parse(text: string): Level {
  const [size = '', dots = '', walls = ''] = text.split(';');
  return { size: Number(size), dots: readPairs(dots), walls: readPairs(walls) };
}

export const beside = (size: number, a: number, b: number): boolean =>
  Math.abs((a % size) - (b % size)) + Math.abs(Math.floor(a / size) - Math.floor(b / size)) === 1;

export const walled = (L: Level, a: number, b: number): boolean =>
  L.walls.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

export const open = (L: Level, a: number, b: number): boolean => beside(L.size, a, b) && !walled(L, a, b);

export const dotAt = (L: Level, cell: number): number => L.dots.findIndex((d) => d.includes(cell));

export const lineAt = (paths: Paths, cell: number): number => paths.findIndex((p) => p.includes(cell));

export const empty = (L: Level): Paths => L.dots.map(() => []);

export function joined(L: Level, paths: Paths, color: number): boolean {
  const path = at(paths, color);
  const [a, b] = at(L.dots, color);
  return path.length > 1 && path.includes(a) && path.includes(b);
}

export const covered = (paths: Paths): number => paths.reduce((sum, p) => sum + (p.length > 1 ? p.length : 0), 0);

export const allJoined = (L: Level, paths: Paths): boolean => L.dots.every((_, c) => joined(L, paths, c));

export const isWon = (L: Level, paths: Paths): boolean => allJoined(L, paths) && covered(paths) === L.size * L.size;

export function grab(L: Level, paths: Paths, cell: number): { color: number; paths: Paths } | null {
  const dot = dotAt(L, cell);
  const color = dot >= 0 ? dot : lineAt(paths, cell);
  if (color < 0) return null;
  const path = at(paths, color);
  const i = path.indexOf(cell);
  const kept = dot >= 0 ? [cell] : path.slice(0, i + 1);
  return { color, paths: paths.map((p, c) => (c === color ? kept : p)) };
}

export function step(L: Level, color: number, path: readonly number[], cell: number): number[] | null {
  const back = path.indexOf(cell);
  if (back >= 0) return back === path.length - 1 ? null : path.slice(0, back + 1);
  const head = path.at(-1);
  if (head === undefined || !open(L, head, cell)) return null;
  const dot = dotAt(L, cell);
  if (dot >= 0 && dot !== color) return null;
  if (path.length > 1 && dotAt(L, head) === color) return null;
  return [...path, cell];
}

export function cut(L: Level, path: readonly number[], taken: ReadonlySet<number>): readonly number[] {
  const first = path.findIndex((c) => taken.has(c));
  if (first < 0) return path;
  const front = path.slice(0, first);
  const tail = path.at(-1);
  if (tail === undefined || dotAt(L, tail) < 0 || path.length < 2) return front;
  const last = path.findLastIndex((c) => taken.has(c));
  const rear = path.slice(last + 1).reverse();
  return rear.length > front.length ? rear : front;
}

export function lay(L: Level, base: Paths, color: number, path: readonly number[]): Paths {
  const taken = new Set(path);
  return base.map((p, c) => (c === color ? path : cut(L, p, taken)));
}

export const tidy = (paths: Paths): Paths => paths.map((p) => (p.length > 1 ? p : []));

export const same = (a: Paths, b: Paths): boolean => a.every((p, c) => p.join() === b[c]?.join());

export function remember(past: readonly Paths[], paths: Paths): Paths[] {
  return [...past, paths].slice(-PAST);
}

export const sameLine = (a: readonly number[], b: readonly number[]): boolean =>
  a.length === b.length && (a.join() === b.join() || a.join() === [...b].reverse().join());

export function nextHint(paths: Paths, solution: Paths): number {
  const wrong = (p: readonly number[], c: number): boolean => !sameLine(p, at(solution, c));
  const started = paths.findIndex((p, c) => p.length > 1 && wrong(p, c));
  if (started >= 0) return started;
  let best = -1;
  paths.forEach((p, c) => {
    if (wrong(p, c) && (best < 0 || at(solution, c).length < at(solution, best).length)) best = c;
  });
  return best;
}

function readPaths(L: Level, v: unknown): Paths | null {
  if (!Array.isArray(v) || v.length !== L.dots.length || v.length > COLORS) return null;
  const seen = new Set<number>();
  const paths: number[][] = [];
  for (const [color, raw] of v.entries()) {
    if (!Array.isArray(raw)) return null;
    let path: number[] = [];
    for (const cell of raw) {
      if (typeof cell !== 'number' || !Number.isInteger(cell) || cell < 0 || cell >= L.size * L.size) return null;
      if (seen.has(cell)) return null;
      seen.add(cell);
      if (!path.length) {
        if (dotAt(L, cell) !== color) return null;
        path = [cell];
      } else {
        const next = step(L, color, path, cell);
        if (!next) return null;
        path = next;
      }
    }
    paths.push(path);
  }
  return paths;
}

export function read(L: Level, v: unknown): State | null {
  if (!isRecord(v)) return null;
  const paths = readPaths(L, v['paths']);
  const past = v['past'];
  if (!paths || !Array.isArray(past) || past.length > PAST) return null;
  const before = past.map((p) => readPaths(L, p));
  return before.every((p) => p !== null) ? { paths, past: before } : null;
}
