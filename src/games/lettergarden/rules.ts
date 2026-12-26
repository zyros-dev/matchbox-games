import { below, natural, distinct, int, listOf, record, text, check } from '../../engine/read.ts';
import { rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import type { Level } from './levels.ts';

export interface Word {
  readonly w: string;
  readonly keys: readonly string[];
}

export interface Puzzle {
  readonly letters: string;
  readonly words: readonly Word[];
  readonly cells: ReadonlyMap<string, string>;
  readonly extras: ReadonlySet<string>;
  readonly first: readonly number[];
}

export interface State {
  readonly found: readonly number[];
  readonly open: readonly string[];
  readonly bonus: readonly string[];
  readonly bees: number;
  readonly hints: number;
  readonly order: readonly number[];
}

export const BEES = 3;

export function puzzle({ letters: base, words: bed, extra: more }: Level, level: number): Puzzle {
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

export function nextHint(p: Puzzle, s: State, target: string | null): string | null {
  if (target !== null && p.cells.has(target) && !shown(p, s, target)) return target;
  const left = p.words
    .filter((_, i) => !s.found.includes(i))
    .map((o) => ({ o, share: o.keys.filter((k) => shown(p, s, k)).length / o.keys.length }))
    .sort((a, b) => b.share - a.share || a.o.w.length - b.o.w.length);
  return left[0]?.o.keys.find((k) => !shown(p, s, k)) ?? null;
}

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
  | { readonly kind: 'bloom'; readonly state: State; readonly words: readonly number[] }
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

export function readState(saved: unknown, p: Puzzle): State | undefined {
  return record<State>({
    found: distinct(listOf(below(p.words.length))),
    open: listOf(check(text, (k) => p.cells.has(k))),
    bonus: listOf(text),
    bees: int(0, BEES - 1),
    hints: natural,
    order: distinct(listOf(below(p.letters.length), p.letters.length)),
  })(saved);
}
