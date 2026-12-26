import { isRecord } from '../../lib/util.ts';
import { isWon, replay, type Level, type Swap } from './rules.ts';

export interface State {
  past: Swap[];
}

export function read(v: unknown, level: Level): State | null {
  if (!isRecord(v) || !Array.isArray(v['past']) || v['past'].length > level.swaps) return null;
  const place = (p: unknown): p is number =>
    typeof p === 'number' && Number.isInteger(p) && p >= 0 && p < level.books.length;
  const swap = (s: unknown): s is Swap => {
    if (!Array.isArray(s) || s.length !== 2) return false;
    const [a, b] = s as unknown[];
    return place(a) && place(b) && a !== b;
  };
  const past: unknown[] = v['past'];
  if (!past.every(swap)) return null;
  const order = replay(level, past);
  if (level.books.some((b) => b.fixed && order[b.id] !== b.id)) return null;
  return past.length && isWon(level, order) ? null : { past };
}
