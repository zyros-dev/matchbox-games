import type { Kind } from './box.ts';

export interface Spot {
  readonly shift: number;
  readonly kind: Kind;
  readonly w: number;
  readonly swing?: number;
  readonly phase?: number;
}

export interface Step {
  readonly rise: number;
  readonly spots: readonly Spot[];
  readonly drop?: number;
  readonly pad?: boolean;
}

export type Group =
  'stairs' | 'zigzag' | 'chimney' | 'edges' | 'embers' | 'rhythm' | 'fork' | 'vault' | 'relay' | 'cinder';

export const GROUPS: readonly Group[] = [
  'stairs',
  'zigzag',
  'chimney',
  'edges',
  'embers',
  'rhythm',
  'fork',
  'vault',
  'relay',
  'cinder',
];

export interface Plan {
  readonly side: number;
  readonly from: number;
  readonly w: number;
  readonly hard: number;
}

const EDGE = 32;

const one = (rise: number, spot: Spot, more: Omit<Step, 'rise' | 'spots'> = {}): Step => ({
  rise,
  spots: [spot],
  ...more,
});

const many = (count: number, make: (i: number) => Step): Step[] => Array.from({ length: count }, (_, i) => make(i));

const flip = (i: number): number => (i % 2 ? -1 : 1);

const plain = (shift: number, w: number): Spot => ({ shift, kind: 'plain', w });

const burn = (shift: number, w: number): Spot => ({ shift, kind: 'burn', w });

const mover = (shift: number, { w, hard }: Plan, i: number): Spot => ({
  shift,
  kind: 'move',
  w: w + 2,
  swing: 28 + Math.round(hard * 10),
  phase: (i % 2) * Math.PI,
});

function fork({ side, w }: Plan): Step[] {
  const pair = (risky: number): Step => ({ rise: 96, spots: [plain(-76 * risky, w), burn(76 * risky, w - 12)] });
  const join = one(98, plain(0, w));
  return [pair(side), join, pair(-side), join];
}

function edges({ from, w }: Plan): Step[] {
  const left = EDGE - from;
  return many(5, (i) => one(96, plain(i ? 64 * flip(i) : left || 64, w - 6), i === 1 || i === 3 ? { drop: 140 } : {}));
}

function relay(plan: Plan): Step[] {
  const { side, w } = plan;
  return [
    one(94, mover(20 * side, plan, 0)),
    one(96, plain(-70 * side, w)),
    one(96, plain(80 * side, w)),
    one(94, mover(-20 * side, plan, 1)),
    one(96, plain(70 * side, w), { drop: 150 }),
  ];
}

const cinder = ({ side, w }: Plan): Step[] => [
  one(96, burn(84 * side, w)),
  one(96, burn(84 * side, w)),
  { rise: 96, spots: [burn(70 * side, w - 6), plain(-78 * side, w - 10)] },
  one(96, burn(0, w)),
  one(98, plain(84 * side, w), { drop: 150 }),
];

const BUILD: Readonly<Record<Group, (plan: Plan) => Step[]>> = {
  stairs: ({ side, w }) => many(5, (i) => one(102, plain(88 * side, w), i % 2 ? { drop: 150 } : {})),
  zigzag: ({ side, w }) =>
    many(5, (i) => one(98, plain(124 * side * flip(i), w), i === 1 || i === 3 ? { drop: 160 } : {})),
  chimney: ({ side, w }) =>
    many(6, (i) => one(104, plain((i ? 58 : 80) * side * flip(i), w - 16), { drop: i ? 112 * flip(i) : 160 })),
  edges,
  embers: ({ side, w }) => many(5, (i) => one(94, burn((i < 3 ? 82 : -82) * side, w))),
  rhythm: (plan) => many(5, (i) => one(94, mover(22 * plan.side * flip(i), plan, i))),
  fork,
  vault: ({ side, w }) =>
    many(5, (i) => one(98, plain(70 * side * flip(i), w), i % 2 ? { pad: true } : i ? { drop: 150 } : {})),
  relay,
  cinder,
};

export const stepsOf = (group: Group, plan: Plan): Step[] => BUILD[group](plan);
