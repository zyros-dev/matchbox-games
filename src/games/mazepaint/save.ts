import { isRecord } from '../../lib/util.ts';
import { dirAt, replay, type Dir, type Maze } from './rules.ts';

const LETTERS = 'URDL';
const MOST = 999;

export const write = (dirs: readonly Dir[]): { moves: string } => ({
  moves: dirs.map((d) => LETTERS.charAt(d)).join(''),
});

export function read(v: unknown, maze: Maze): Dir[] | null {
  if (!isRecord(v)) return null;
  const { moves } = v;
  if (typeof moves !== 'string' || moves.length > MOST || !/^[URDL]*$/.test(moves)) return null;
  const dirs = Array.from(moves, (c) => dirAt(LETTERS.indexOf(c)));
  return replay(maze, dirs) ? dirs : null;
}
