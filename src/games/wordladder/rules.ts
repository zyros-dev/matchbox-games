/** Word ladder: change one letter at a time, every rung a real word, until the word on the sign. No page code here. */
import { LEVELS, type Level } from './levels.ts';
import { ALSO, COMMON } from './words.ts';

const list = (s: string): string[] => s.trim().split(/\s+/);
const common = new Set(list(COMMON));
const known = new Set([...common, ...list(ALSO)]);
const swap = (word: string, i: number, letter: string): string => word.slice(0, i) + letter + word.slice(i + 1);

/** Words that differ in one letter share a pattern such as "c_ld". */
const byPattern = new Map<string, string[]>();
for (const word of known)
  for (let i = 0; i < word.length; i++) {
    const pattern = swap(word, i, '_');
    const found = byPattern.get(pattern);
    if (found) found.push(word);
    else byPattern.set(pattern, [word]);
  }

export const isWord = (word: string): boolean => known.has(word);

export const neighbors = (word: string): string[] =>
  Array.from(word, (_, i) => byPattern.get(swap(word, i, '_')) ?? [])
    .flat()
    .filter((other) => other !== word);

export function levelAt(n: number): Level {
  const level = LEVELS[n - 1];
  if (!level) throw new RangeError(`No level ${n}`);
  return level;
}

/** Distance to the target for every word that can reach it, using only words in `dict`. */
function distances(puzzle: Level, dict: ReadonlySet<string>): Map<string, number> {
  const found = new Map([[puzzle.target, 0]]);
  const queue = [puzzle.target];
  for (const word of queue) {
    const next = (found.get(word) ?? 0) + 1;
    for (const other of neighbors(word))
      if (dict.has(other) && !puzzle.nests.includes(other) && !found.has(other)) {
        found.set(other, next);
        queue.push(other);
      }
  }
  return found;
}

export interface Solver {
  /** The fewest steps from the start. */
  readonly best: number;
  readonly away: (word: string) => number;
  /** The next word on a shortest ladder, through common words when there is such a ladder. */
  readonly nextWord: (word: string) => string | null;
}

/** Everything a level needs to answer "how far" and "what next". Distances are worked out once. */
export function solverFor(puzzle: Level): Solver {
  const tables = [distances(puzzle, common), distances(puzzle, known)] as const;
  const away = (word: string): number => tables[1].get(word) ?? Number.POSITIVE_INFINITY;
  return {
    best: away(puzzle.first),
    away,
    nextWord(word) {
      for (const found of tables) {
        let best: string | null = null;
        let steps = Number.POSITIVE_INFINITY;
        for (const other of neighbors(word)) {
          const d = found.get(other);
          if (d !== undefined && d < steps) {
            best = other;
            steps = d;
          }
        }
        if (best !== null) return best;
      }
      return null;
    },
  };
}

export type Change =
  /** That letter is already there. */
  | { readonly kind: 'same' }
  | { readonly kind: 'nest'; readonly word: string }
  | { readonly kind: 'unknown'; readonly word: string }
  /** The word is already on the ladder, so the climber goes back down to it. */
  | { readonly kind: 'back'; readonly word: string; readonly rungs: string[] }
  | { readonly kind: 'up'; readonly word: string; readonly rungs: string[]; readonly won: boolean };

/** What happens when letter `i` of the top rung becomes `letter`. */
export function change(puzzle: Level, rungs: readonly string[], i: number, letter: string): Change {
  const top = rungs.at(-1) ?? puzzle.first;
  const word = swap(top, i, letter);
  if (word === top) return { kind: 'same' };
  if (puzzle.nests.includes(word)) return { kind: 'nest', word };
  if (!known.has(word)) return { kind: 'unknown', word };
  const seen = rungs.indexOf(word);
  if (seen >= 0) return { kind: 'back', word, rungs: rungs.slice(0, seen + 1) };
  return { kind: 'up', word, rungs: [...rungs, word], won: word === puzzle.target };
}

/** How many letters are already as on the sign. */
export const matching = (word: string, target: string): number =>
  Array.from(word).filter((c, i) => c === target[i]).length;

/** Which letter differs between two words, or -1. */
export const changed = (from: string, to: string): number => Array.from(to).findIndex((c, i) => c !== from[i]);
