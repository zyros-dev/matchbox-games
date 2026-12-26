import { at } from '../../lib/util.ts';
import type { Level } from './rules.ts';
import { Solver } from './solver.ts';

const SHOWN = 4;
const BUDGET = 30000;

export interface Hint {
  readonly line: readonly number[];
  readonly next: readonly number[];
}

function shared(a: readonly number[], b: readonly number[]): number {
  let n = 0;
  while (n < a.length && a[n] === b[n]) n++;
  return n;
}

export function solution(level: Level, line: readonly number[]): readonly number[] | null {
  if (shared(line, level.path) === line.length) return level.path;
  return new Solver(level).solve(line, BUDGET).path;
}

export function hint(level: Level, line: readonly number[]): Hint {
  let keep = line.length;
  let path = solution(level, line);
  const stored = shared(line, level.path);
  while (!path && keep > stored) {
    keep--;
    path = solution(level, line.slice(0, keep));
  }
  const whole = path ?? level.path;
  const from = at(whole, keep - 1) === at(line, keep - 1) ? keep : stored;
  return { line: line.slice(0, from), next: whole.slice(from, from + SHOWN) };
}
