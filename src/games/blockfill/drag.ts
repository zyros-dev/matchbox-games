import { at } from '../../lib/util.ts';
import { between, mayEnter, touching, type Level } from './rules.ts';

const BACK_REACH = 3;

export function stroke(level: Level, line: readonly number[], cell: number, sideways: boolean): readonly number[] {
  const end = at(line, line.length - 1);
  if (cell === end) return line;
  const here = line.indexOf(cell);
  if (here >= 0) return here >= line.length - BACK_REACH ? line.slice(0, here + 1) : line;
  if (touching(level.w, end, cell)) return mayEnter(level, line, cell) ? [...line, cell] : line;
  return straight(level, line, cell) ?? corner(level, line, cell, sideways) ?? line;
}

function follow(level: Level, line: readonly number[], run: readonly number[]): number[] | null {
  let grown = [...line];
  for (const next of run) {
    const end = at(grown, grown.length - 1);
    if (!touching(level.w, end, next) || !mayEnter(level, grown, next)) return null;
    grown = [...grown, next];
  }
  return run.length ? grown : null;
}

function straight(level: Level, line: readonly number[], cell: number): number[] | null {
  return follow(level, line, between(level.w, at(line, line.length - 1), cell));
}

function corner(level: Level, line: readonly number[], cell: number, sideways: boolean): number[] | null {
  const { w } = level;
  const end = at(line, line.length - 1);
  const dx = (cell % w) - (end % w);
  const dy = Math.floor(cell / w) - Math.floor(end / w);
  if (Math.abs(dx) !== 1 || Math.abs(dy) !== 1) return null;
  const across = end + dx;
  const down = end + dy * w;
  const [first, second] = sideways ? [across, down] : [down, across];
  return follow(level, line, [first, cell]) ?? follow(level, line, [second, cell]);
}
