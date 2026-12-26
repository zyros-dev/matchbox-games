import { isRecord, at } from '../../lib/util.ts';
import type { Level } from './rules.ts';

export interface State {
  /** The chair of every guest, -1 while standing. */
  at: number[];
  hist: number[][];
}

function seating(v: unknown, l: Level): v is number[] {
  return (
    Array.isArray(v) &&
    v.length === l.g.length &&
    v.every(
      (s: unknown, g) =>
        typeof s === 'number' &&
        Number.isInteger(s) &&
        s >= -1 &&
        s < 2 * l.c &&
        (s < 0 || v.indexOf(s) === g) &&
        (g >= l.fix || s === at(l.sol, g)),
    )
  );
}

/** Saved positions are unknown until checked. Null means start the level again. Broken undo steps are dropped. */
export function read(v: unknown, l: Level): State | null {
  if (!isRecord(v)) return null;
  const { at: seats, hist } = v;
  if (!seating(seats, l)) return null;
  return { at: seats, hist: Array.isArray(hist) ? hist.filter((h: unknown) => seating(h, l)) : [] };
}
