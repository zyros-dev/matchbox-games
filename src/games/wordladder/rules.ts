import { listOf, record, text, check } from '../../engine/read.ts';
import { at } from '../../lib/util.ts';
import { LEVELS, type Level } from './levels.ts';
import { MORE, SKIP } from './plain.ts';
import { ALSO, COMMON } from './words.ts';

const spaced = (s: string): string[] => s.trim().split(/\s+/);
export const common: ReadonlySet<string> = new Set(spaced(COMMON));
const known = new Set([...common, ...spaced(ALSO)]);
const skipped = new Set(spaced(SKIP));
export const familiar: ReadonlySet<string> = new Set([...[...common].filter((w) => !skipped.has(w)), ...spaced(MORE)]);
const swap = (word: string, i: number, letter: string): string => word.slice(0, i) + letter + word.slice(i + 1);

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
  readonly best: number;
  readonly away: (word: string) => number;
  readonly nextWord: (word: string) => string | null;
}

export function solverFor(puzzle: Level, first: ReadonlySet<string> = common): Solver {
  const all = distances(puzzle, known);
  const tables = [distances(puzzle, first), distances(puzzle, common), all];
  const away = (word: string): number => all.get(word) ?? Number.POSITIVE_INFINITY;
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
  | { readonly kind: 'same' }
  | { readonly kind: 'nest'; readonly word: string }
  | { readonly kind: 'unknown'; readonly word: string }
  | { readonly kind: 'back'; readonly word: string; readonly rungs: string[] }
  | { readonly kind: 'up'; readonly word: string; readonly rungs: string[]; readonly won: boolean };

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

export const matching = (word: string, target: string): number =>
  Array.from(word).filter((c, i) => c === target[i]).length;

export const changed = (from: string, to: string): number => Array.from(to).findIndex((c, i) => c !== from[i]);

export interface State {
  rungs: string[];
  past: string[][];
}

export const KEPT = 40;

const oneApart = (a: string, b: string): boolean =>
  a.length === b.length && Array.from(a).filter((c, i) => c !== b[i]).length === 1;

export function readState(saved: unknown, puzzle: Level): State | undefined {
  const ladder = check(
    listOf(text),
    (words) =>
      words.length > 0 &&
      words.every((word, i) =>
        i === 0
          ? word === puzzle.first
          : isWord(word) && !puzzle.nests.includes(word) && oneApart(at(words, i - 1), word),
      ),
  );
  const unfinished = check(ladder, (words) => words.at(-1) !== puzzle.target);
  return record<State>({ rungs: unfinished, past: listOf(ladder) })(saved);
}
