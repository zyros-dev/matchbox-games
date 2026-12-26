/** Letter garden without a page: the puzzle of a level, and what a word or a hint does to the position. */
import { rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { LEVELS } from './levels.ts';

export interface Word {
  readonly w: string;
  /** Squares of the bed as "row,column". */
  readonly keys: readonly string[];
}

export interface Puzzle {
  /** The letters of the flower. */
  readonly letters: string;
  readonly words: readonly Word[];
  readonly cells: ReadonlyMap<string, string>;
  readonly extras: ReadonlySet<string>;
  /** Order of the letters around the flower at the start. */
  readonly first: readonly number[];
}

/** The saved position, in the format of the first version. */
export interface State {
  /** Numbers of the found words. */
  readonly found: readonly number[];
  /** Squares opened by hints or bees. */
  readonly open: readonly string[];
  /** Extra words found. */
  readonly bonus: readonly string[];
  /** Bees waiting in the comb. */
  readonly bees: number;
  readonly hints: number;
  readonly order: readonly number[];
}

export const BEES = 3;

export function puzzle(level: number): Puzzle {
  const [base, bed, more] = at(LEVELS, level - 1);
  const letters = base.toUpperCase();
  const cells = new Map<string, string>();
  const words = bed.split(' ').map((s): Word => {
    const [, w = '', r = '', c = '', d = ''] = /^(\D+)(\d)(\d)(.)$/.exec(s.toUpperCase()) ?? [];
    const keys = Array.from(w, (ch, i) => {
      const key = d === 'D' ? `${Number(r) + i},${c}` : `${r},${Number(c) + i}`;
      cells.set(key, ch);
      return key;
    });
    return { w, keys };
  });
  const random = rng(level);
  const places = Array.from(letters, (_, i) => i);
  let first: number[];
  do first = random.shuffle(places);
  while (first.map((i) => letters[i]).join('') === letters);
  return { letters, words, cells, extras: new Set(more.toUpperCase().split(' ')), first };
}

export function begin(p: Puzzle): State {
  return { found: [], open: [], bonus: [], bees: 0, hints: 0, order: p.first };
}

export function shown(p: Puzzle, s: State, key: string): boolean {
  return s.open.includes(key) || s.found.some((i) => at(p.words, i).keys.includes(key));
}

export const isWon = (p: Puzzle, s: State): boolean => s.found.length >= p.words.length;

/** The square a hint opens: the chosen one, else the next letter of the unfinished word that is nearest to done. */
export function nextHint(p: Puzzle, s: State, target: string | null): string | null {
  if (target !== null && p.cells.has(target) && !shown(p, s, target)) return target;
  const left = p.words
    .filter((_, i) => !s.found.includes(i))
    .map((o) => ({ o, share: o.keys.filter((k) => shown(p, s, k)).length / o.keys.length }))
    .sort((a, b) => b.share - a.share || a.o.w.length - b.o.w.length);
  return left[0]?.o.keys.find((k) => !shown(p, s, k)) ?? null;
}

/** Words whose squares are all open count as found. */
function settle(p: Puzzle, s: State): { state: State; words: number[] } {
  let state = s;
  const words: number[] = [];
  for (;;) {
    const n = p.words.findIndex((o, i) => !state.found.includes(i) && o.keys.every((k) => shown(p, state, k)));
    if (n < 0) return { state, words };
    words.push(n);
    state = { ...state, found: [...state.found, n] };
  }
}

export type Outcome =
  | { readonly kind: 'short' | 'unknown' | 'oldExtra' }
  | { readonly kind: 'again'; readonly word: number }
  /** A word of the bed. `words` lists it and any others it completes. */
  | { readonly kind: 'bloom'; readonly state: State; readonly words: readonly number[] }
  /** An extra word. It brings a bee to `slot`; the third bee opens `opened`. */
  | {
      readonly kind: 'extra';
      readonly state: State;
      readonly words: readonly number[];
      readonly slot: number;
      readonly opened: string | null;
    };

export function spell(p: Puzzle, s: State, word: string, target: string | null): Outcome {
  if (word.length < 3) return { kind: 'short' };
  const n = p.words.findIndex((o) => o.w === word);
  if (n >= 0 && s.found.includes(n)) return { kind: 'again', word: n };
  if (n >= 0) {
    const { state, words } = settle(p, { ...s, found: [...s.found, n] });
    return { kind: 'bloom', state, words: [n, ...words] };
  }
  if (s.bonus.includes(word)) return { kind: 'oldExtra' };
  if (!p.extras.has(word)) return { kind: 'unknown' };
  const slot = s.bees;
  let next: State = { ...s, bonus: [...s.bonus, word], bees: s.bees + 1 };
  let opened: string | null = null;
  if (next.bees >= BEES) {
    opened = nextHint(p, next, target);
    next = { ...next, bees: 0, open: opened === null ? next.open : [...next.open, opened] };
  }
  return { kind: 'extra', ...settle(p, next), slot, opened };
}

export function hint(
  p: Puzzle,
  s: State,
  target: string | null,
): { state: State; words: number[]; key: string } | null {
  const key = nextHint(p, s, target);
  if (key === null) return null;
  return { ...settle(p, { ...s, hints: s.hints + 1, open: [...s.open, key] }), key };
}
