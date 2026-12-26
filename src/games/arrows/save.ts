import { isRecord } from '../../lib/util.ts';
import { isFree, type Board } from './rules.ts';

export const MATCHES = 3;

export interface State {
  gone: number[];
  marked: number[];
  matches: number;
}

export const fresh = (): State => ({ gone: [], marked: [], matches: MATCHES });

export function read(v: unknown, board: Board): State | null {
  if (!isRecord(v)) return null;
  const { gone, marked, matches } = v;
  const isId = (x: unknown): x is number => Number.isInteger(x) && Number(x) >= 0 && Number(x) < board.arrows.length;
  if (!Array.isArray(gone) || !gone.every(isId) || !Array.isArray(marked) || !marked.every(isId)) return null;
  if (typeof matches !== 'number' || !Number.isInteger(matches) || matches < 1 || matches > MATCHES) return null;
  const left = new Set<number>();
  for (const id of gone) {
    if (!isFree(board, left, id)) return null;
    left.add(id);
  }
  return left.size < board.arrows.length ? { gone: [...gone], marked: [...marked], matches } : null;
}
