import { isRecord } from '../../lib/util.ts';
import type { Board } from './rules.ts';

export interface State {
  turned: number[];
  past: number[];
}

export function read(v: unknown, board: Board): State | null {
  if (!isRecord(v)) return null;
  const { turned, past } = v;
  const isTurn = (x: unknown): x is number => x === 0 || x === 1;
  const isGroup = (x: unknown): x is number => Number.isInteger(x) && Number(x) >= 0 && Number(x) < board.groups;
  if (!Array.isArray(turned) || turned.length !== board.groups || !turned.every(isTurn)) return null;
  if (!Array.isArray(past) || !past.every(isGroup)) return null;
  return { turned: [...turned], past: [...past] };
}
