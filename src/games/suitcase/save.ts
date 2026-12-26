/** Saved positions: {now, past}, one [turn, column, row] for each thing. The format is older than this file. */
import { isRecord } from '../../lib/util.ts';
import { level } from './levels.ts';
import { load, makeCase, type Pos } from './rules.ts';

export interface State {
  now: Pos[];
  past: Pos[][];
}

const whole = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);

function isPos(v: unknown): v is Pos {
  if (!Array.isArray(v) || v.length !== 3 || !v.every(whole)) return false;
  const [r = -1, x = -2, y = -2] = v;
  return r >= 0 && r <= 3 && ((x === -1 && y === -1) || (x >= 0 && y >= 0));
}

/** Null means start the level again. */
export function read(v: unknown, n: number): State | null {
  if (!isRecord(v)) return null;
  const { rows, hinge, things } = level(n);
  const box = makeCase(rows, hinge, n);
  const ids = things.map((t) => t.id);
  const fits = (list: unknown): list is Pos[] => Array.isArray(list) && list.every(isPos) && load(box, ids, list);
  const now = v['now'];
  const past = v['past'] ?? [];
  return fits(now) && Array.isArray(past) && past.every(fits) ? { now, past } : null;
}
