import { ACCEPTED, BASES, EVERYDAY, FAMILIAR } from './words.ts';

export interface Entry {
  readonly word: string;
  readonly known: number;
}

export const KNOWN = { everyday: 4, familiar: 1, rare: 0 } as const;

function unpack(packed: string): string[] {
  let word = '';
  return Array.from(packed.matchAll(/(\d)([a-z]+)/g), ([, shared, rest = '']) => {
    word = word.slice(0, Number(shared)) + rest;
    return word;
  });
}

const entries = (packed: string, known: number): Entry[] => unpack(packed).map((word) => ({ word, known }));

export const bases: readonly string[] = unpack(BASES);

const all: readonly Entry[] = [
  ...entries(EVERYDAY, KNOWN.everyday),
  ...entries(FAMILIAR, KNOWN.familiar),
  ...entries(ACCEPTED, KNOWN.rare),
];

export function fits(word: string, letters: string): boolean {
  let left = letters;
  for (const ch of word) {
    const i = left.indexOf(ch);
    if (i < 0) return false;
    left = left.slice(0, i) + left.slice(i + 1);
  }
  return true;
}

export const spellable = (letters: string): Entry[] => all.filter((e) => fits(e.word, letters));
