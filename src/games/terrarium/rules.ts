/**
 * A board is a string, one letter per space: `.` empty, `#` stone, `L` lamp, `W` dish, or a plant. Each plant must get
 * exactly its light and water, and everything from the shelf has to go in.
 */
import { at } from '../../lib/util.ts';
import type { Level } from './levels.ts';

export interface Plant {
  readonly name: string;
  readonly light: number;
  readonly water: number;
  readonly note?: string;
}

export const PLANT_CODES = ['f', 'c', 't', 'o', 'm', 'p', 'b', 's', 'g'] as const;
export type PlantCode = (typeof PLANT_CODES)[number];

export const PLANTS: Readonly<Record<PlantCode, Plant>> = {
  f: { name: 'Fern', light: 1, water: 1 },
  c: { name: 'Cactus', light: 2, water: 0 },
  t: { name: 'Toadstool', light: 0, water: 1, note: 'It must stay out of every beam.' },
  o: { name: 'Orchid', light: 2, water: 1 },
  m: { name: 'Moss', light: 1, water: 2, note: 'It is low, so light passes over it.' },
  p: { name: 'Pitcher plant', light: 2, water: 2 },
  b: { name: 'Bromeliad', light: 1, water: 0, note: 'It waters the 4 spaces beside it.' },
  s: { name: 'Sundew', light: 3, water: 1 },
  g: { name: 'Glowcap', light: 0, water: 2, note: 'It lights the 4 spaces beside it.' },
};

export const isPlant = (c: string): c is PlantCode => (PLANT_CODES as readonly string[]).includes(c);
export const plantOf = (c: string): Plant | null => (isPlant(c) ? PLANTS[c] : null);
export const nameOf = (c: string): string => (c === 'L' ? 'Lamp' : c === 'W' ? 'Water dish' : (plantOf(c)?.name ?? ''));

/** Light passes over these. */
export const isFlat = (c: string): boolean => c === '.' || c === 'W' || c === 'm';
export const wets = (c: string): boolean => c === 'W' || c === 'b';

/** For every space, the spaces going up, right, down and left from it. */
export type Rays = readonly (readonly (readonly number[])[])[];

export const DIRECTIONS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;

export function raysOf(w: number, h: number): Rays {
  return Array.from({ length: w * h }, (_, i) => {
    const x = i % w;
    const y = Math.floor(i / w);
    return DIRECTIONS.map(([dx, dy]) => {
      const ray: number[] = [];
      for (let a = x + dx, b = y + dy; a >= 0 && b >= 0 && a < w && b < h; a += dx, b += dy) ray.push(b * w + a);
      return ray;
    });
  });
}

/** Light `l` and water `v` that are sure, and the most there could be (`L`, `V`) while some spaces are `?`. */
export interface Reach {
  readonly l: number;
  readonly L: number;
  readonly v: number;
  readonly V: number;
}

export function reach(board: readonly string[], rays: Rays, i: number): Reach {
  let l = 0;
  let L = 0;
  let v = 0;
  let V = 0;
  for (const ray of at(rays, i)) {
    for (let k = 0; k < ray.length; k++) {
      const c = at(board, at(ray, k));
      if (c === '?') {
        L++;
        break;
      }
      if (c === 'L' || (c === 'g' && k === 0)) {
        l++;
        L++;
        break;
      }
      if (!isFlat(c)) break;
    }
    const first = ray[0];
    if (first !== undefined) {
      const c = at(board, first);
      if (c === '?') V++;
      else if (wets(c)) {
        v++;
        V++;
      }
    }
  }
  return { l, L, v, V };
}

export function glad(board: readonly string[], rays: Rays, i: number): boolean {
  const p = plantOf(at(board, i));
  if (!p) return false;
  const r = reach(board, rays, i);
  return r.l === p.light && r.v === p.water;
}

export const raysFor = (level: Level): Rays => raysOf(level.w, level.b.length / level.w);

/** The rooted things plus what the player placed. */
export const boardOf = (level: Level, put: readonly string[]): string[] =>
  Array.from(level.b).map((c, i) => (c === '.' ? at(put, i) : c));

/** What the shelf can hold on this level, in shelf order. */
export const kindsOf = (level: Level): string[] =>
  ['L', 'W', ...PLANT_CODES].filter((k) => Array.from(level.s).some((c, i) => c === k && level.b[i] === '.'));

/** How many of each kind are still on the shelf. */
export function shelfLeft(level: Level, put: readonly string[]): Map<string, number> {
  const left = new Map<string, number>(kindsOf(level).map((k) => [k, 0]));
  Array.from(level.s).forEach((c, i) => {
    if (c !== '.' && level.b[i] === '.') left.set(c, (left.get(c) ?? 0) + 1);
  });
  for (const c of put) if (c !== '.') left.set(c, (left.get(c) ?? 0) - 1);
  return left;
}

export interface Count {
  /** Plants that have exactly what they want. */
  readonly happy: number;
  /** Plants in the jar and on the shelf. */
  readonly total: number;
  readonly won: boolean;
}

export function count(level: Level, put: readonly string[]): Count {
  const board = boardOf(level, put);
  const rays = raysFor(level);
  const left = shelfLeft(level, put);
  let happy = 0;
  let total = 0;
  board.forEach((c, i) => {
    if (!isPlant(c)) return;
    total++;
    if (glad(board, rays, i)) happy++;
  });
  for (const [k, n] of left) if (isPlant(k)) total += n;
  return { happy, total, won: happy === total && [...left.values()].every((n) => !n) };
}

/** Something from the shelf (`i` null) or from a space. */
export interface From {
  readonly k: string;
  readonly i: number | null;
}

export type Outcome = 'same' | 'fixed' | 'moved';

/** Move to a space, or back to the shelf (`to` null). Whatever stands there changes places. */
export function move(
  level: Level,
  put: readonly string[],
  from: From,
  to: number | null,
): { readonly outcome: Outcome; readonly put: string[] } {
  const next = [...put];
  if (from.i === to || (to === null && from.i === null)) return { outcome: 'same', put: next };
  if (to !== null && level.b[to] !== '.') return { outcome: 'fixed', put: next };
  const other = to === null ? '.' : at(put, to);
  if (from.i !== null) next[from.i] = other;
  if (to !== null) next[to] = from.k;
  return { outcome: 'moved', put: next };
}
