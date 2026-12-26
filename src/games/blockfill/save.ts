import { isRecord } from '../../lib/util.ts';
import { isLine, startOf, type Level } from './rules.ts';

export interface State {
  readonly line: number[];
  readonly past: number[][];
}

export const KEPT = 60;

export function read(v: unknown, level: Level): State | null {
  if (!isRecord(v)) return null;
  const { line, past } = v;
  const fits = (l: unknown): l is number[] =>
    Array.isArray(l) && l.every(Number.isInteger) && isLine(level, l as number[]);
  return fits(line) && line[0] === startOf(level) && Array.isArray(past) && past.length <= KEPT && past.every(fits)
    ? { line, past }
    : null;
}
