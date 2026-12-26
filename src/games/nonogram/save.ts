import { isRecord } from '../../lib/util.ts';
import type { Level } from './rules.ts';

export interface State {
  readonly now: string;
  readonly past: readonly string[];
}

export const KEPT = 120;

export function read(v: unknown, level: Level): State | null {
  if (!isRecord(v)) return null;
  const { now, past } = v;
  const board = (b: unknown): b is string => typeof b === 'string' && b.length === level.s.length && /^[.#x]*$/.test(b);
  return board(now) && Array.isArray(past) && past.length <= KEPT && past.every(board) ? { now, past } : null;
}
