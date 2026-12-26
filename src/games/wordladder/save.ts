/** The position: the ladder so far and the ladders to undo to. Same shape as the first version. */
import { isRecord } from '../../lib/util.ts';
import type { Level } from './levels.ts';
import { isWord } from './rules.ts';

export interface State {
  rungs: string[];
  past: string[][];
}

/** How many undo steps are saved. */
export const KEPT = 40;

const oneApart = (a: string, b: string): boolean =>
  a.length === b.length && Array.from(a).filter((c, i) => c !== b[i]).length === 1;

function ladder(v: unknown, puzzle: Level): v is string[] {
  return (
    Array.isArray(v) &&
    v.length > 0 &&
    v.every((word, i) => {
      if (typeof word !== 'string') return false;
      if (i === 0) return word === puzzle.first;
      const below: unknown = v[i - 1];
      return isWord(word) && !puzzle.nests.includes(word) && typeof below === 'string' && oneApart(below, word);
    })
  );
}

/** Saved positions are unknown until checked. Null means start the level again. */
export function read(v: unknown, puzzle: Level): State | null {
  if (!isRecord(v)) return null;
  const { rungs, past } = v;
  if (!ladder(rungs, puzzle) || rungs.at(-1) === puzzle.target) return null;
  if (!Array.isArray(past) || !past.every((p) => ladder(p, puzzle))) return null;
  return { rungs, past };
}
