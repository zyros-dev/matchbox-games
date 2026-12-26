import { at } from '../../lib/util.ts';
import { KNOWN, type Entry } from './dictionary.ts';
import type { Puzzle, Word } from './rules.ts';

const RARE = 0.2;
const SLOPE = 1.16;
const SHIFT = -2.3;

const weight = (e: Entry | undefined): number => (e === undefined || e.known === KNOWN.rare ? RARE : e.known);

function matching(words: readonly Entry[], squares: readonly (string | null)[]): number {
  return words.filter(
    (e) => e.word.length === squares.length && squares.every((ch, i) => ch === null || ch === e.word[i]),
  ).length;
}

function chance(word: Word, words: readonly Entry[], open: ReadonlySet<string>, total: number): number {
  const squares = word.keys.map((k, i) => (open.has(k) ? at(Array.from(word.w), i) : null));
  const own = words.find((e) => e.word === word.w.toLowerCase());
  const all = matching(
    words,
    word.keys.map(() => null),
  );
  const narrowed =
    Math.max(1, all) /
    Math.max(
      1,
      matching(
        words,
        squares.map((ch) => ch?.toLowerCase() ?? null),
      ),
    );
  return (weight(own) * narrowed) / total;
}

export function rate(p: Pick<Puzzle, 'words'>, words: readonly Entry[]): number {
  const total = words.reduce((sum, e) => sum + weight(e), 0);
  const open = new Set<string>();
  let left = [...p.words];
  let thoughts = 0;
  while (left.length) {
    const chances = left.map((w) => chance(w, words, open, total));
    thoughts += 1 / chances.reduce((a, b) => a + b, 0);
    for (const k of at(left, chances.indexOf(Math.max(...chances))).keys) open.add(k);
    left = left.filter((w) => !w.keys.every((k) => open.has(k)));
  }
  return Math.round((SLOPE * Math.log2(thoughts) + SHIFT) * 100) / 100;
}
