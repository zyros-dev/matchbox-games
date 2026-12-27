import type { Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { LARGE_FIGURES } from './figures-large.ts';
import { MIDDLE_FIGURES } from './figures-middle.ts';
import { SMALL_FIGURES } from './figures-small.ts';
import { grown } from './grown.ts';
import { KNOTTED_LAYOUTS, OPEN_LAYOUTS } from './layouts.ts';
import { rooms } from './rooms.ts';
import { flip, fromMask, type Shape } from './shape.ts';

export type Family = 'lesson' | 'figure' | 'rooms' | 'corridor' | 'grown';

export interface Turn {
  readonly family: Family;
  readonly nth: number;
}

const LESSONS = [
  `
###
###
###
`,
  `
###
###
#.#
###
`,
  `
####
####
#.##
####
`,
];

const CYCLE: readonly Family[] = ['figure', 'rooms', 'figure', 'corridor', 'grown'];

export function turnOf(level: number): Turn {
  if (level <= LESSONS.length) return { family: 'lesson', nth: level - 1 };
  const n = level - LESSONS.length - 1;
  const spot = n % CYCLE.length;
  const family = at(CYCLE, spot);
  const inCycle = CYCLE.filter((f) => f === family).length;
  const before = CYCLE.slice(0, spot).filter((f) => f === family).length;
  return { family, nth: Math.floor(n / CYCLE.length) * inCycle + before };
}

function drawn(list: Readonly<Record<string, string>>, nth: number): Shape {
  const masks = Object.values(list);
  return fromMask(at(masks, nth % masks.length));
}

function figure(nth: number, goal: number): Shape {
  const list = goal < 2.6 ? SMALL_FIGURES : goal < 4.8 ? MIDDLE_FIGURES : LARGE_FIGURES;
  return flip(drawn(list, nth), nth % 2 === 1, false);
}

function corridor(nth: number, goal: number): Shape {
  const list = goal < 3.6 ? OPEN_LAYOUTS : KNOTTED_LAYOUTS;
  return flip(drawn(list, nth), nth % 2 === 1, nth % 4 > 1);
}

const MAKERS: Readonly<Record<Family, (nth: number, goal: number, random: Rng) => Shape | null>> = {
  lesson: (nth) => fromMask(at(LESSONS, nth)),
  figure,
  rooms,
  corridor,
  grown,
};

export const shapeFor = ({ family, nth }: Turn, goal: number, random: Rng): Shape | null =>
  MAKERS[family](nth, goal, random);
