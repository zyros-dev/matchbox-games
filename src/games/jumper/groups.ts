import type { Kind } from './box.ts';

export interface Spot {
  readonly shift: number;
  readonly kind: Kind;
  readonly w: number;
  readonly swing?: number;
  readonly phase?: number;
  readonly mote?: boolean;
}

export interface Step {
  readonly rise: number;
  readonly spots: readonly Spot[];
  readonly drop?: number;
}

export type Group = 'stairs' | 'zigzag' | 'chimney' | 'edges' | 'embers' | 'rhythm' | 'fork';

export const GROUPS: readonly Group[] = ['stairs', 'zigzag', 'chimney', 'edges', 'embers', 'rhythm', 'fork'];

export interface Plan {
  readonly side: number;
  readonly from: number;
  readonly zone: number;
}

const WIDTHS = [66, 62, 58, 54, 52];

const widthOf = (zone: number): number => WIDTHS[Math.min(zone, WIDTHS.length - 1)] ?? 48;

const one = (rise: number, spot: Spot, drop?: number): Step =>
  drop === undefined ? { rise, spots: [spot] } : { rise, spots: [spot], drop };

const many = (count: number, make: (i: number) => Step): Step[] => Array.from({ length: count }, (_, i) => make(i));

const flip = (i: number): number => (i % 2 ? -1 : 1);

const EDGE = 32;

function fork({ side, zone }: Plan): Step[] {
  const w = widthOf(zone);
  const pair = (risky: number): Step => ({
    rise: 96,
    spots: [
      { shift: -76 * risky, kind: 'plain', w },
      { shift: 76 * risky, kind: 'burn', w: 46, mote: true },
    ],
  });
  const join: Step = one(98, { shift: 0, kind: 'plain', w });
  return [pair(side), join, pair(-side), join];
}

function edges({ from, zone }: Plan): Step[] {
  const left = EDGE - from;
  return many(5, (i) => one(96, { shift: i ? 64 * flip(i) : left || 64, kind: 'plain', w: widthOf(zone) - 6 }));
}

const BUILD: Readonly<Record<Group, (plan: Plan) => Step[]>> = {
  stairs: ({ side, zone }) =>
    many(5, (i) => one(102, { shift: 88 * side, kind: 'plain', w: widthOf(zone) }, i % 2 ? 150 : undefined)),
  zigzag: ({ side, zone }) =>
    many(5, (i) =>
      one(98, { shift: 124 * side * flip(i), kind: 'plain', w: widthOf(zone) }, i === 2 ? 160 : undefined),
    ),
  chimney: ({ side }) =>
    many(6, (i) => one(104, { shift: (i ? 58 : 80) * side * flip(i), kind: 'plain', w: 44 }, i ? 112 * flip(i) : 160)),
  edges,
  embers: ({ side, zone }) =>
    many(5, (i) => one(94, { shift: (i < 3 ? 82 : -82) * side, kind: 'burn', w: widthOf(zone) })),
  rhythm: ({ side, zone }) =>
    many(5, (i) =>
      one(94, {
        shift: 22 * side * flip(i),
        kind: 'move',
        w: widthOf(zone) + 2,
        swing: 28 + Math.min(zone, 4) * 2,
        phase: (i % 2) * Math.PI,
      }),
    ),
  fork,
};

export const stepsOf = (group: Group, plan: Plan): Step[] => BUILD[group](plan);
