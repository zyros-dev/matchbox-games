/** The position inside `arcade-lightbeam`. People are playing: never rename a field. */
import { isRecord } from '../../lib/util.ts';
import type { Board } from './rules.ts';

export interface State {
  /** For each group, 1 when it is turned from its start. */
  turned: number[];
  /** The groups that were turned, in order, for undo. */
  past: number[];
}

/** Saved positions are unknown until checked. Null means start the level again. */
export function read(v: unknown, board: Board): State | null {
  if (!isRecord(v)) return null;
  const { turned, past } = v;
  const isTurn = (x: unknown): x is number => x === 0 || x === 1;
  const isGroup = (x: unknown): x is number => Number.isInteger(x) && Number(x) >= 0 && Number(x) < board.groups;
  if (!Array.isArray(turned) || turned.length !== board.groups || !turned.every(isTurn)) return null;
  if (!Array.isArray(past) || !past.every(isGroup)) return null;
  return { turned: [...turned], past: [...past] };
}
