/** What a night is made of, and the little words the statements are written with. */

export const PEOPLE = [
  'Rosk',
  'Nell',
  'Tolley',
  'Aydin',
  'Imani',
  'Jun',
  'Haddad',
  'Fenn',
  'Berit',
  'Siv',
  'Marsh',
  'Bruna',
] as const;
export type Person = (typeof PEOPLE)[number];

export const ITEMS = [
  'tea',
  'coffee',
  'cocoa',
  'milk',
  'water',
  'cupS',
  'cupD',
  'cupP',
  'cupG',
  'soup',
  'cake',
  'apple',
  'pear',
  'roll',
  'blanket',
  'pillow',
  'slippers',
  'bottle',
  'lantern',
  'book',
  'map',
  'postcard',
  'letter',
  'cards',
  'key',
  'watch',
  'glove',
  'specs',
  'umbrella',
  'mailbag',
  'basket',
  'toolbox',
  'bag',
  'trunk',
  'hive',
  'skis',
  'kite',
  'teddy',
  'cat',
  'clock',
  'violin',
] as const;
export type Item = (typeof ITEMS)[number];

/** Anything that can have a place. */
export type Key = Person | Item;

/** The place number (from 0) of every person and thing. Things left over are NaN, so no comparison with them holds. */
export type Places = Record<Key, number>;

/** `Nell*` marks the opposite game: what she says is false, and the test holds what is true. */
export type Speaker = Person | `${Person}*`;

export type Line = readonly [who: Speaker, words: string, holds: (p: Places) => boolean];

export interface Night {
  /** Name of the night. */
  readonly t: string;
  /** What the places are: cabins, stops, wake-up times or named jobs. */
  readonly at: 'cab' | 'stop' | 'time' | 'job';
  /** Passengers who already have a place, left to right. Without it, people are handed out too. */
  readonly on?: readonly Person[];
  readonly places?: readonly string[];
  /** Things to hand out, one of each row per place. Extra ones stay behind. */
  readonly rows: readonly (readonly Key[])[];
  readonly intro: string;
  readonly say: readonly Line[];
  /** True when exactly one statement is false. */
  readonly wrong?: boolean;
  readonly win: string;
}

/** Gives the statements their types. */
export const nights = (list: readonly Night[]): readonly Night[] => list;

export const near = (a: number, b: number): boolean => Math.abs(a - b) === 1;
export const gap = (a: number, b: number): number => Math.abs(a - b);
export const mid = (a: number, x: number, b: number): boolean => (a < x && x < b) || (b < x && x < a);

export const speaker = (s: Speaker): Person => s.replace('*', '') as Person;
