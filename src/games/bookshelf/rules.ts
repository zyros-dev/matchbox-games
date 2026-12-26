/** What a shelf asks for, and when a level is won. Pure functions, no page. */
import { at } from '../../lib/util.ts';

export type Color = 'r' | 'b' | 'g' | 'p' | 'i';

export interface Book {
  readonly id: number;
  readonly c: Color;
  /** 1 to 5. */
  readonly h: number;
  /** 0 means no number. */
  readonly n: number;
  /** Chained: it never moves. */
  readonly fixed: boolean;
}

export type RuleId = 'up' | 'down' | 'tog' | 'apart' | 'num' | 'hill' | 'dip' | 'ends' | 'each' | 'only';

export interface Rule {
  readonly id: RuleId;
  readonly name: string;
  /** What the shelf wants. */
  readonly full: string;
  /** Why the marked book breaks it. */
  readonly why: string;
  /** The colors an `only` plate names. */
  readonly set: readonly Color[];
  /**
   * Index of the first book that breaks the rule, or -1. While `full` is false the list is only the left part of a
   * shelf, so a rule may only complain about what can no longer be repaired.
   */
  readonly test: (a: readonly Book[], full?: boolean) => number;
}

export interface Shelf {
  readonly rules: readonly Rule[];
  /** The first place of this shelf, counting across all shelves. */
  readonly at: number;
  readonly size: number;
}

export interface Level {
  readonly swaps: number;
  readonly min: number;
  readonly shelves: readonly Shelf[];
  readonly books: readonly Book[];
}

/** A swap of two places. */
export type Swap = readonly [number, number];
/** `order[place]` is the id of the book standing there. */
export type Order = readonly number[];

type Test = (a: readonly Book[], full: boolean, set: readonly Color[]) => number;

interface Kind {
  readonly name: string;
  readonly full: string;
  readonly why: string;
  readonly bad: Test;
}

const COLOR_NAME: Readonly<Record<Color, string>> = { r: 'red', b: 'blue', g: 'green', p: 'purple', i: 'cream' };

export const colorName = (c: Color): string => COLOR_NAME[c];

const firstStep = (a: readonly Book[], broken: (x: Book, before: Book) => boolean): number =>
  a.findIndex((x, i) => i > 0 && broken(x, at(a, i - 1)));

/** Heights go one way and then the other. `first` is 1 for climbing first and -1 for dropping first. */
const turn =
  (first: 1 | -1): Test =>
  (a, full) => {
    let peak = 0;
    let turned = false;
    for (let i = 1; i < a.length; i++) {
      const step = Math.sign(at(a, i).h - at(a, i - 1).h);
      if (step === first) {
        if (turned) return i;
        peak = i;
      } else if (step === -first) {
        if (!peak) return 0;
        turned = true;
      }
    }
    return full && !turned ? a.length - 1 : -1;
  };

const KINDS: Readonly<Record<Exclude<RuleId, 'only'>, Kind>> = {
  up: {
    name: 'Short to tall',
    full: 'Each book is as tall as its left neighbor or taller.',
    why: 'The marked book is shorter than its left neighbor.',
    bad: (a) => firstStep(a, (x, before) => x.h < before.h),
  },
  down: {
    name: 'Tall to short',
    full: 'Each book is as tall as its left neighbor or shorter.',
    why: 'The marked book is taller than its left neighbor.',
    bad: (a) => firstStep(a, (x, before) => x.h > before.h),
  },
  tog: {
    name: 'Colors together',
    full: 'Books of one color stand side by side.',
    why: 'The marked book is apart from its color.',
    bad: (a) => {
      for (let i = 2; i < a.length; i++)
        if (at(a, i).c !== at(a, i - 1).c) for (let j = 0; j < i - 1; j++) if (at(a, j).c === at(a, i).c) return i;
      return -1;
    },
  },
  apart: {
    name: 'Colors apart',
    full: 'Neighbors always have different colors.',
    why: 'The marked book touches its own color.',
    bad: (a) => firstStep(a, (x, before) => x.c === before.c),
  },
  num: {
    name: 'Numbers go up',
    full: 'Numbers go up from left to right. Ties are fine.',
    why: 'The marked number is lower than the one before it.',
    bad: (a) => firstStep(a, (x, before) => x.n < before.n),
  },
  hill: {
    name: 'Up, then down',
    full: 'Heights climb to a peak, then drop.',
    why: 'The marked book breaks the climb and drop.',
    bad: turn(1),
  },
  dip: {
    name: 'Down, then up',
    full: 'Heights drop to a low point, then climb.',
    why: 'The marked book breaks the drop and climb.',
    bad: turn(-1),
  },
  ends: {
    name: 'End colors match',
    full: 'The first and last book share a color.',
    why: 'The marked book differs from the first one.',
    bad: (a, full) => (full && at(a, 0).c !== at(a, a.length - 1).c ? a.length - 1 : -1),
  },
  each: {
    name: 'No color twice',
    full: 'Every book on this shelf has its own color.',
    why: 'The marked color is already on this shelf.',
    bad: (a) => a.findIndex((x, i) => a.slice(0, i).some((y) => y.c === x.c)),
  },
};

const isColor = (c: string): c is Color => c in COLOR_NAME;
const isKind = (id: string): id is keyof typeof KINDS => id in KINDS;

export function colorOf(c: string): Color {
  if (!isColor(c)) throw new Error(`Unknown color ${c}`);
  return c;
}

/** "up+only-rb" becomes the list of rules for one shelf. */
export function readRules(text: string): Rule[] {
  return text.split('+').map((k): Rule => {
    const [id = '', letters = ''] = k.split('-');
    if (id === 'only') {
      const set = Array.from(letters, colorOf);
      const names = set.map(colorName).join(' and ');
      return {
        id,
        set,
        name: `Only ${names}`,
        full: `This shelf takes only ${names} books.`,
        why: `The marked book is not ${names.replace(' and ', ' or ')}.`,
        test: (a) => a.findIndex((x) => !set.includes(x.c)),
      };
    }
    if (!isKind(id)) throw new Error(`Unknown rule ${id}`);
    const { name, full: wants, why, bad } = KINDS[id];
    return { id, name, full: wants, why, set: [], test: (a, full = true) => bad(a, full, []) };
  });
}

export const booksOn = (level: Level, order: Order, shelf: Shelf): Book[] =>
  order.slice(shelf.at, shelf.at + shelf.size).map((i) => at(level.books, i));

/** A shelf lights up when every plate below it is satisfied. */
export function isLit(level: Level, order: Order, shelf: Shelf): boolean {
  const a = booksOn(level, order, shelf);
  return shelf.rules.every((r) => r.test(a) < 0);
}

export const isWon = (level: Level, order: Order): boolean => level.shelves.every((s) => isLit(level, order, s));

export function swapped(order: Order, [a, b]: Swap): number[] {
  const out = [...order];
  out[a] = at(order, b);
  out[b] = at(order, a);
  return out;
}

export const startOrder = (level: Level): number[] => level.books.map((b) => b.id);

export const replay = (level: Level, past: readonly Swap[]): number[] => past.reduce(swapped, startOrder(level));
