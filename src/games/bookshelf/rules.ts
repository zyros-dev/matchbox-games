import { below, listOf, record, tuple, check } from '../../engine/read.ts';
import { at } from '../../lib/util.ts';
import type { Stored } from './levels.ts';

export type Color = 'r' | 'b' | 'g' | 'p' | 'i';

export interface Book {
  readonly id: number;
  readonly c: Color;
  readonly h: number;
  readonly n: number;
  readonly fixed: boolean;
}

export type RuleId = 'up' | 'down' | 'tog' | 'apart' | 'num' | 'hill' | 'dip' | 'ends' | 'each' | 'only';

export interface Rule {
  readonly id: RuleId;
  readonly name: string;
  readonly full: string;
  readonly why: string;
  readonly set: readonly Color[];
  readonly test: (a: readonly Book[], full?: boolean) => number;
}

export interface Shelf {
  readonly rules: readonly Rule[];
  readonly at: number;
  readonly size: number;
}

export interface Level {
  readonly swaps: number;
  readonly min: number;
  readonly shelves: readonly Shelf[];
  readonly books: readonly Book[];
}

export type Swap = readonly [number, number];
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

export function readLevel({ swaps, fewest, shelves: rows }: Stored): Level {
  const books: Book[] = [];
  const shelves = rows.map(({ rules, books: listed }): Shelf => {
    const first = books.length;
    for (const x of listed.split(' '))
      books.push({ id: books.length, c: colorOf(x.charAt(0)), h: +x.charAt(1), n: +x.charAt(2), fixed: x[3] === '*' });
    return { rules: readRules(rules), at: first, size: books.length - first };
  });
  return { swaps, min: fewest, shelves, books };
}

export function writeLevel({ swaps, min, shelves, books }: Level): Stored {
  const rows = shelves.map((s) => {
    const rules = s.rules.map((r) => (r.id === 'only' ? `only-${r.set.join('')}` : r.id));
    const listed = books.slice(s.at, s.at + s.size).map((b) => `${b.c}${b.h}${b.n}${b.fixed ? '*' : ''}`);
    return { rules: rules.join('+'), books: listed.join(' ') };
  });
  return { swaps, fewest: min, shelves: rows };
}

export interface State {
  past: Swap[];
}

export function readState(saved: unknown, level: Level): State | undefined {
  const place = below(level.books.length);
  const swap = check(tuple<[number, number]>(place, place), ([a, b]) => a !== b);
  const possible = (past: readonly Swap[]): boolean => {
    if (past.length > level.swaps) return false;
    const order = replay(level, past);
    const chainsHeld = level.books.every((b) => !b.fixed || order[b.id] === b.id);
    return chainsHeld && !(past.length && isWon(level, order));
  };
  return record<State>({ past: check(listOf(swap), possible) })(saved);
}
