import { at } from '../../lib/util.ts';

export const WALL = '#';

export interface Level {
  readonly w: number;
  readonly h: number;
  readonly b: string;
  readonly path: readonly number[];
  readonly candle: boolean;
}

export type Outcome = 'grown' | 'cut' | 'same' | 'far' | 'candle';

export interface Move {
  readonly line: readonly number[];
  readonly outcome: Outcome;
}

export const isOpen = (level: Level, i: number): boolean => level.b[i] === '.';

export const squares = (level: Level): number => level.path.length;

export const startOf = (level: Level): number => at(level.path, 0);

export const candleOf = (level: Level): number | null => (level.candle ? at(level.path, level.path.length - 1) : null);

export function around(w: number, h: number, b: string): number[][] {
  return Array.from({ length: w * h }, (_, i) => {
    if (b[i] !== '.') return [];
    const x = i % w;
    const y = (i - x) / w;
    const near: number[] = [];
    if (y > 0) near.push(i - w);
    if (x < w - 1) near.push(i + 1);
    if (y < h - 1) near.push(i + w);
    if (x > 0) near.push(i - 1);
    return near.filter((n) => b[n] === '.');
  });
}

export function touching(w: number, a: number, b: number): boolean {
  const across = Math.abs((a % w) - (b % w));
  const down = Math.abs(Math.floor(a / w) - Math.floor(b / w));
  return across + down === 1;
}

export function between(w: number, from: number, to: number): number[] {
  const sameRow = Math.floor(from / w) === Math.floor(to / w);
  const sameColumn = from % w === to % w;
  if (from === to || (!sameRow && !sameColumn)) return [];
  const step = (sameRow ? 1 : w) * Math.sign(to - from);
  const out: number[] = [];
  for (let i = from + step; i !== to; i += step) out.push(i);
  out.push(to);
  return out;
}

export function mayEnter(level: Level, line: readonly number[], cell: number): boolean {
  if (!isOpen(level, cell) || line.includes(cell)) return false;
  return cell !== candleOf(level) || line.length === squares(level) - 1;
}

export function tap(level: Level, line: readonly number[], cell: number): Move {
  const here = line.indexOf(cell);
  if (here === line.length - 1) return { line, outcome: 'same' };
  if (here >= 0) return { line: line.slice(0, here + 1), outcome: 'cut' };
  const run = between(level.w, at(line, line.length - 1), cell);
  let grown = line;
  for (const next of run) {
    if (!mayEnter(level, grown, next)) {
      const candle = next === candleOf(level) && !grown.includes(next);
      return { line, outcome: candle ? 'candle' : 'far' };
    }
    grown = [...grown, next];
  }
  return run.length ? { line: grown, outcome: 'grown' } : { line, outcome: 'far' };
}

export const won = (level: Level, line: readonly number[]): boolean => line.length === squares(level);

export function freeFrom(level: Level, line: readonly number[]): number[] {
  const end = at(line, line.length - 1);
  return (around(level.w, level.h, level.b)[end] ?? []).filter((n) => mayEnter(level, line, n));
}

export function isLine(level: Level, line: readonly number[]): boolean {
  if (line[0] !== startOf(level)) return false;
  const seen = new Set<number>();
  return line.every((cell, i) => {
    const fine =
      isOpen(level, cell) &&
      !seen.has(cell) &&
      (i === 0 || touching(level.w, at(line, i - 1), cell)) &&
      (cell !== candleOf(level) || i === squares(level) - 1);
    seen.add(cell);
    return fine;
  });
}
