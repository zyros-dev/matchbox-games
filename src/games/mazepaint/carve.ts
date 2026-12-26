import type { Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import {
  ARROWS,
  DIRS,
  FLOOR,
  TURNS,
  WALL,
  floorOf,
  graphOf,
  neighbor,
  neverStuck,
  type Dir,
  type Graph,
  type Maze,
} from './rules.ts';

export type Special = 'turn' | 'arrow';

export interface Plan {
  readonly w: number;
  readonly h: number;
  readonly runs: number;
  readonly winding: boolean;
  readonly rooms: number;
  readonly specials: readonly Special[];
}

class Carver {
  private readonly plan: Plan;
  private readonly random: Rng;
  private readonly floor = new Set<number>();
  private readonly stone = new Set<number>();
  private readonly shape: Maze;

  constructor(plan: Plan, random: Rng) {
    this.plan = plan;
    this.random = random;
    this.shape = { w: plan.w, h: plan.h, cells: WALL.repeat(plan.w * plan.h), start: 0 };
  }

  carve(): Maze | null {
    const { plan, random } = this;
    const start = random.int(plan.w * plan.h);
    this.floor.add(start);
    let here = start;
    let last: Dir | null = null;
    let made = 0;
    for (let k = 0; k < plan.runs * 6 && made < plan.runs; k++) {
      const dir: Dir = at(DIRS, random.int(4));
      if (last !== null && dir % 2 === last % 2) continue;
      const end = this.run(here, dir);
      if (end === null) continue;
      here = end;
      last = dir;
      made++;
    }
    if (made < Math.min(plan.runs, 2)) return null;
    const cells = Array.from({ length: plan.w * plan.h }, (_, i) => (this.floor.has(i) ? FLOOR : WALL)).join('');
    return { w: plan.w, h: plan.h, cells, start };
  }

  private run(from: number, dir: Dir): number | null {
    const longest = 1 + this.random.int(Math.max(this.plan.w, this.plan.h) - 1);
    const path: number[] = [];
    let cell = from;
    for (let k = 0; k < longest; k++) {
      const next = neighbor(this.shape, cell, dir);
      if (next === null || this.stone.has(next)) break;
      if (this.plan.winding && !this.alone(next, cell)) break;
      path.push(next);
      cell = next;
    }
    if (!path.length || path.every((c) => this.floor.has(c))) return null;
    const beyond = neighbor(this.shape, cell, dir);
    if (beyond !== null && this.floor.has(beyond)) return null;
    for (const c of path) this.floor.add(c);
    if (beyond !== null) this.stone.add(beyond);
    return cell;
  }

  private alone(cell: number, from: number): boolean {
    if (this.floor.has(cell)) return false;
    return DIRS.every((d) => {
      const near = neighbor(this.shape, cell, d);
      return near === null || near === from || !this.floor.has(near);
    });
  }
}

export const carve = (plan: Plan, random: Rng): Maze | null => new Carver(plan, random).carve();

const set = (maze: Maze, cell: number, tile: string): Maze => ({
  ...maze,
  cells: maze.cells.slice(0, cell) + tile + maze.cells.slice(cell + 1),
});

export function widen(maze: Maze, rooms: number, random: Rng): Maze {
  let out = maze;
  for (let room = 0; room < rooms; room++) {
    const x = random.int(maze.w - 1);
    const y = random.int(maze.h - 1);
    const corner = y * maze.w + x;
    let next = out;
    for (const cell of [corner, corner + 1, corner + maze.w, corner + maze.w + 1]) next = set(next, cell, FLOOR);
    if (neverStuck(next)) out = next;
  }
  return out;
}

function matters(maze: Maze, graph: Graph, cell: number): boolean {
  const tile = maze.cells.charAt(cell);
  const moves = [...graph.values()].flat();
  if ((TURNS as readonly string[]).includes(tile)) return moves.some((m) => m.path.includes(cell) && m.to !== cell);
  const free = graphOf(set(maze, cell, FLOOR));
  const same = [...graph].every(
    ([from, list]) =>
      list.map((m) => m.to).join() ===
      free
        .get(from)
        ?.map((m) => m.to)
        .join(),
  );
  return !same && moves.some((m) => m.path.includes(cell));
}

function place(maze: Maze, special: Special, random: Rng): Maze | null {
  const tiles: readonly string[] = special === 'turn' ? TURNS : ARROWS;
  const spots = random.shuffle(floorOf(maze).filter((c) => c !== maze.start && maze.cells.charAt(c) === FLOOR));
  for (const cell of spots.slice(0, 14))
    for (const tile of random.shuffle(tiles)) {
      const next = set(maze, cell, tile);
      const graph = graphOf(next);
      if (neverStuck(next, graph) && matters(next, graph, cell)) return next;
    }
  return null;
}

export function sprinkle(maze: Maze, specials: readonly Special[], random: Rng): Maze | null {
  let out: Maze | null = maze;
  for (const special of specials) out = out && place(out, special, random);
  return out && neverStuck(out) ? out : null;
}

export function trim(maze: Maze): Maze {
  const floor = floorOf(maze);
  const columns = floor.map((c) => c % maze.w);
  const rows = floor.map((c) => Math.floor(c / maze.w));
  const left = Math.min(...columns);
  const top = Math.min(...rows);
  const w = Math.max(...columns) - left + 1;
  const h = Math.max(...rows) - top + 1;
  const from = (i: number): number => (Math.floor(i / w) + top) * maze.w + (i % w) + left;
  const cells = Array.from({ length: w * h }, (_, i) => maze.cells.charAt(from(i))).join('');
  const start = (Math.floor(maze.start / maze.w) - top) * w + (maze.start % maze.w) - left;
  return { w, h, cells, start };
}
