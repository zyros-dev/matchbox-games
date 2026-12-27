import type { Rng } from '../../lib/rng.ts';
import { GENTLE, type Group } from './platform.ts';

export type Load = 'none' | 'box' | 'field' | 'holes' | 'slider';

export interface Spec {
  readonly group: Group;
  readonly width: number;
  readonly seconds: number;
  readonly shift: number;
  readonly slope: number;
  readonly load: Load;
  readonly side: number;
}

type Build = (random: Rng, hard: number, way: number) => Spec[];

const grade = (values: readonly [number, number, number, number], hard: number): number => values[hard] ?? values[3];

export const spec = (group: Group, part: Partial<Spec>): Spec => ({
  group,
  width: 4.4,
  seconds: 1,
  shift: 0,
  slope: 0,
  load: 'none',
  side: 0,
  ...part,
});

const many = (count: number, make: (k: number) => Spec): Spec[] => Array.from({ length: count }, (_, k) => make(k));

const gentle = (group: Group, way: number, shift: number, slope: number): Spec =>
  spec(group, { width: 5.2, seconds: 1.55, shift, slope: way * Math.min(GENTLE, slope), load: 'box' });

export const GROUPS: Readonly<Record<string, Build>> = {
  stairs: (_, hard, way) =>
    many(4, () =>
      spec('stairs', {
        width: grade([3.2, 3, 2.7, 2.5], hard),
        seconds: 0.85,
        shift: way * grade([1.8, 2.1, 2.4, 2.6], hard),
      }),
    ),
  holes: (_, hard, way) =>
    many(2, (k) =>
      spec('holes', {
        width: 6.2,
        seconds: grade([1.4, 1.5, 1.7, 1.9], hard),
        shift: way * (k ? -1.4 : 1.4),
        load: 'holes',
      }),
    ),
  corkscrew: (_, hard, way) =>
    many(4, (k) => {
      const slope = (k + 1) * grade([0.12, 0.14, 0.16, 0.18], hard);
      if (k <= Math.min(hard, 1)) return gentle('corkscrew', way, way * 0.9, slope);
      const width = grade([3.8, 3.5, 3.2, 3], hard);
      return spec('corkscrew', { width, seconds: 0.9, shift: way * 0.9, slope: way * Math.min(0.6, slope) });
    }),
  sliders: (_, hard, way) =>
    many(2, (k) =>
      spec('sliders', {
        width: 4.8,
        seconds: grade([1.4, 1.5, 1.7, 1.9], hard),
        shift: way * (k ? -1.3 : 1.3),
        load: 'slider',
      }),
    ),
  split: (_, hard, way) => [
    spec('split', { width: 2.6, seconds: 1.3, side: way * grade([1.7, 1.6, 1.45, 1.35], hard) }),
    spec('split', { width: 4.6, seconds: 0.9, load: hard >= 1 ? 'box' : 'none' }),
  ],
  bridge: (_, hard, way) =>
    many(2, (k) =>
      spec('bridge', {
        width: grade([1.9, 1.7, 1.5, 1.35], hard),
        seconds: grade([1, 1.1, 1.3, 1.5], hard),
        shift: way * (k ? -1.5 : 1.5),
        slope: hard >= 2 ? way * 0.15 : 0,
      }),
    ),
  field: (random, hard, way) => [
    spec('field', {
      width: 5.6,
      seconds: grade([2, 2.2, 2.4, 2.7], hard) + random() * 0.2,
      shift: way * 1.2,
      load: 'field',
    }),
  ],
  sway: (_, hard, way) =>
    many(3, (k) => {
      const turn = k % 2 ? -1 : 1;
      if (hard >= 1 && k === 1) return gentle('sway', way * turn, -way * 1.6, 0.22);
      return spec('sway', {
        width: grade([4.2, 3.8, 3.4, 3], hard),
        seconds: 1,
        shift: way * turn * 1.6,
        slope: way * turn * grade([0.26, 0.34, 0.43, 0.52], hard),
      });
    }),
};

export const OPENING = ['stairs', 'holes', 'corkscrew', 'sliders', 'split', 'bridge', 'field', 'sway'] as const;
