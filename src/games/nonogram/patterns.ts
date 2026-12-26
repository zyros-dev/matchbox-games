import type { Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import type { Level } from './rules.ts';

type Twin = (x: number, y: number, w: number, h: number) => readonly (readonly [number, number])[];

const SYMMETRIES: readonly Twin[] = [
  (x, y, w) => [[w - 1 - x, y]],
  (x, y, _, h) => [[x, h - 1 - y]],
  (x, y, w, h) => [
    [w - 1 - x, y],
    [x, h - 1 - y],
    [w - 1 - x, h - 1 - y],
  ],
  (x, y, w, h) => [[w - 1 - x, h - 1 - y]],
];

const PAIRS = ['ry', 'bt', 'vp', 'gy', 'oy', 'tw', 'pw', 'bw'] as const;

type Size = readonly [w: number, h: number];

const SIZES: readonly (readonly [upTo: number, sizes: readonly Size[]])[] = [
  [1.8, [[4, 4]]],
  [2.8, [[5, 5]]],
  [
    3.8,
    [
      [5, 5],
      [6, 6],
    ],
  ],
  [
    4.8,
    [
      [6, 6],
      [7, 6],
      [7, 7],
    ],
  ],
  [
    5.8,
    [
      [7, 7],
      [7, 8],
      [8, 7],
    ],
  ],
  [
    Infinity,
    [
      [7, 8],
      [8, 8],
    ],
  ],
];

export function pattern(random: Rng, goal: number): Level {
  const [, sizes] = SIZES.find(([upTo]) => goal <= upTo) ?? at(SIZES, SIZES.length - 1);
  const [w, h] = random.pick(sizes);
  const twins = at(SYMMETRIES, random.int(SYMMETRIES.length));
  const pair = random.pick(PAIRS);
  const density = 0.48 + random() * 0.2;
  const filled = new Array<boolean | undefined>(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (filled[y * w + x] !== undefined) continue;
      const on = random() < density;
      for (const [a, b] of [[x, y] as const, ...twins(x, y, w, h)]) filled[b * w + a] = on;
    }
  const tone = (i: number): string => {
    const dx = Math.abs((i % w) - (w - 1) / 2);
    const dy = Math.abs(Math.floor(i / w) - (h - 1) / 2);
    return pair[Math.floor(Math.max(dx, dy)) % 2] ?? 'y';
  };
  return { w, s: Array.from(filled, (on, i) => (on ? tone(i) : '.')).join(''), name: '' };
}
