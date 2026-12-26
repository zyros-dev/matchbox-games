/**
 * The levels after the first ones, up to `ENDLESS`. The first levels introduce the rules at their own pace. After them
 * the difficulty goes up and down, with easy levels between the hard ones all the way to the end.
 */
import { at } from './util.ts';

/** How many levels a game with generated levels has. */
export const ENDLESS = 2000;

/** Every generated level in every game comes from this number, the level and which try it was. */
const SEED = 42;

export const seedOf = (level: number, attempt: number): number => SEED + level * 7919 + attempt * 104729;

/** Easy and hard ones mixed, ten levels each. A very hard level is followed by an easy one. */
const WAVES = [
  [0.05, 0.4, 0.6, 0.2, 0.7, 0.45, 0.85, 0.1, 0.65, 1],
  [0.1, 0.5, 0.3, 0.75, 0.55, 0.9, 0.15, 0.4, 0.7, 0.95],
  [0, 0.35, 0.65, 0.8, 0.25, 0.6, 1, 0.05, 0.5, 0.75],
  [0.2, 0.55, 0.85, 0.1, 0.45, 0.7, 0.3, 0.95, 0.15, 0.8],
  [0.4, 0.05, 0.6, 0.9, 0.35, 0.2, 0.75, 0.5, 1, 0.1],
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
  return at(wave, n % 10) * (0.82 + 0.18 * far * (2 - far));
}

/** Progress for a bar, from 0 to 1. Curved, so that the first levels of 2000 already show. */
export function share(won: number, levels: number): number {
  const curve = (n: number): number => Math.log(1 + n / 15);
  return Math.min(1, curve(won) / curve(levels));
}
