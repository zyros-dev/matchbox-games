import { at } from '../lib/util.ts';

export const FAR = 2000;

const SEED = 42;

export const seedOf = (level: number, attempt: number): number => SEED + level * 7919 + attempt * 104729;

const WAVES = [
  [0, 0.5, 1, 0.1, 0.4, 0.75, 1, 0.05, 0.6, 0.95],
  [0.1, 0.7, 1, 0.2, 0.5, 0.9, 0, 0.45, 0.75, 1],
  [0, 0.35, 0.7, 1, 0.1, 0.6, 0.95, 0.2, 0.65, 1],
  [0.05, 0.6, 1, 0.15, 0.95, 0.3, 0.55, 1, 0.1, 0.9],
  [0.2, 0.85, 0, 0.5, 1, 0.1, 0.7, 0.25, 0.6, 1],
] as const;

export function heat(level: number, first: number): number {
  const n = level - first - 1;
  const ten = Math.floor(n / 10);
  const wave = at(WAVES, (ten + Math.floor(ten / WAVES.length) * 2) % WAVES.length);
  const far = Math.min(1, n / (FAR - first));
  return at(wave, n % 10) * (0.92 + 0.08 * far * (2 - far));
}

export function share(won: number, levels: number): number {
  const curve = (n: number): number => Math.log(1 + n / 15);
  return Math.min(1, curve(won) / curve(levels));
}
