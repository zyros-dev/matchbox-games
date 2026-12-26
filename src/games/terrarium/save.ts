import { isRecord } from '../../lib/util.ts';
import type { Level } from './levels.ts';
import { shelfLeft } from './rules.ts';

/** `put` is what the player placed, one letter per space. `past` holds earlier values of it, for undo. */
export interface State {
  put: string;
  past: string[];
}

/** Saved positions are unknown until checked. Null means start the level again. */
export function read(v: unknown, level: Level): State | null {
  if (!isRecord(v)) return null;
  const { put, past } = v;
  const fits = (s: unknown): s is string =>
    typeof s === 'string' &&
    s.length === level.b.length &&
    Array.from(s).every((c, i) => c === '.' || (level.b[i] === '.' && level.s.includes(c))) &&
    [...shelfLeft(level, Array.from(s)).values()].every((n) => n >= 0);
  return fits(put) && Array.isArray(past) && past.every(fits) ? { put, past } : null;
}
