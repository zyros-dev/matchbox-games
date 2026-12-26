import { isRecord } from '../../lib/util.ts';
import type { Puzzle, State } from './rules.ts';

const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;
const isList = <T>(v: unknown, test: (x: unknown) => x is T): v is T[] => Array.isArray(v) && v.every(test);
const isText = (v: unknown): v is string => typeof v === 'string';
const noRepeats = (v: readonly unknown[]): boolean => new Set(v).size === v.length;

/** Saved positions are unknown until checked. Null means start the level again. */
export function read(v: unknown, p: Puzzle): State | null {
  if (!isRecord(v)) return null;
  const { found, open, bonus, bees, hints, order } = v;
  if (!isList(found, isCount) || !noRepeats(found) || found.some((i) => i >= p.words.length)) return null;
  if (!isList(open, isText) || open.some((k) => !p.cells.has(k))) return null;
  if (!isList(bonus, isText) || !isCount(bees) || bees > 2 || !isCount(hints)) return null;
  const n = p.letters.length;
  if (!isList(order, isCount) || order.length !== n || !noRepeats(order) || order.some((i) => i >= n)) return null;
  return { found, open, bonus, bees, hints, order };
}
