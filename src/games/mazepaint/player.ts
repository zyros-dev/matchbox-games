import { rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { floorOf, graphOf, type Maze, type Move } from './rules.ts';

const GAMES = 12;
const CAP = 250;

export function careless(maze: Maze): number {
  const graph = graphOf(maze);
  const floor = floorOf(maze).length;
  const random = rng(floor * 31 + maze.start);
  let total = 0;
  for (let game = 0; game < GAMES; game++) {
    const painted = new Set([maze.start]);
    let here = maze.start;
    let last: Move | null = null;
    let moves = 0;
    while (painted.size < floor && moves < CAP) {
      const all: readonly Move[] = graph.get(here) ?? [];
      const fresh: Move[] = all.filter((m) => m.path.some((c) => !painted.has(c)));
      const onward: Move[] = all.filter((m) => m.to !== last?.from);
      const from: readonly Move[] = fresh.length ? fresh : onward.length ? onward : all;
      last = at(from, random.int(from.length));
      for (const c of last.path) painted.add(c);
      here = last.to;
      moves++;
    }
    total += moves;
  }
  return total / GAMES;
}
