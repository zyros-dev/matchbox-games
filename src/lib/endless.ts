/**
 * The levels after the first ones, up to `ENDLESS`. The first levels introduce the rules at their own pace. After them
 * the difficulty goes up and down, with easy levels between the hard ones all the way to the end.
 */
import { at } from './util.ts';

/** How many levels are made and checked ahead. After them a game goes on without end: see `again`. */
export const ENDLESS = 2000;

/** Every generated level in every game comes from this number, the level and which try it was. */
const SEED = 42;

export const seedOf = (level: number, attempt: number): number => SEED + level * 7919 + attempt * 104729;

export interface Again {
  /** The checked level to build. */
  readonly from: number;
  /** 0 the first time. Then 1, 2, 3 and so on: turn or mirror the level by it, so that it looks new. */
  readonly round: number;
}

/**
 * Any level, without end. After the last checked level the generated ones come back in another order, each time around
 * with another `round`. `first` is how many levels come before the generated ones, `made` how many those are.
 */
export function again(level: number, first: number, made: number): Again {
  const n = level - first - 1;
  if (n < made) return { from: level, round: 0 };
  const round = Math.floor(n / made);
  // In steps of ten, so that easy and hard ones keep their rhythm.
  return { from: first + 1 + ((n + round * 730) % made), round };
}

/** Up to a hard level every three or four levels, then straight down to an easy one. Each ends hard and starts easy. */
const WAVES = [
  [0, 0.5, 1, 0.1, 0.4, 0.75, 1, 0.05, 0.6, 0.95],
  [0.1, 0.7, 1, 0.2, 0.5, 0.9, 0, 0.45, 0.75, 1],
  [0, 0.35, 0.7, 1, 0.1, 0.6, 0.95, 0.2, 0.65, 1],
  [0.05, 0.6, 1, 0.15, 0.95, 0.3, 0.55, 1, 0.1, 0.9],
  [0.2, 0.85, 0, 0.5, 1, 0.1, 0.7, 0.25, 0.6, 1],
] as const;

/**
 * How hard a level should be, from 0 to 1. `first` is how many levels come before the generated ones. The peaks get
 * higher along the way, and the easy ones stay easy.
 */
export function heat(level: number, first: number): number {
  const n = level - first - 1;
  const ten = Math.floor(n / 10);
  // The waves come in another order each time around.
  const wave = at(WAVES, (ten + Math.floor(ten / WAVES.length) * 2) % WAVES.length);
  const far = Math.min(1, n / (ENDLESS - first));
  return at(wave, n % 10) * (0.92 + 0.08 * far * (2 - far));
}

/** Progress for a bar, from 0 to 1. Curved, so that the first levels of 2000 already show. */
export function share(won: number, levels: number): number {
  const curve = (n: number): number => Math.log(1 + n / 15);
  return Math.min(1, curve(won) / curve(levels));
}
