import { at } from '../../lib/util.ts';

export type Dir = 0 | 1 | 2 | 3;

export const DIRS: readonly Dir[] = [0, 1, 2, 3];
export const WALL = '#';
export const FLOOR = '.';
export const TURNS = ['/', '\\'] as const;
export const ARROWS = ['^', '>', 'v', '<'] as const;

export interface Level {
  readonly w: number;
  readonly h: number;
  readonly cells: string;
  readonly start: number;
  readonly par: number;
}

export type Maze = Pick<Level, 'w' | 'h' | 'cells' | 'start'>;

export interface Slide {
  readonly path: readonly number[];
  readonly end: number;
}

export interface Move {
  readonly dir: Dir;
  readonly from: number;
  readonly to: number;
  readonly path: readonly number[];
}

export type Graph = ReadonlyMap<number, readonly Move[]>;

const DX = [0, 1, 0, -1] as const;
const DY = [-1, 0, 1, 0] as const;

export function neighbor(maze: Maze, cell: number, dir: Dir): number | null {
  const x = (cell % maze.w) + DX[dir];
  const y = Math.floor(cell / maze.w) + DY[dir];
  return x < 0 || y < 0 || x >= maze.w || y >= maze.h ? null : y * maze.w + x;
}

export function bend(tile: string, dir: Dir): Dir {
  if (tile === '/') return (dir ^ 1) as Dir;
  if (tile === '\\') return (3 - dir) as Dir;
  return dir;
}

function enters(tile: string, dir: Dir): boolean {
  if (tile === WALL) return false;
  const arrow = (ARROWS as readonly string[]).indexOf(tile);
  return arrow < 0 || arrow === dir;
}

export function slide(maze: Maze, from: number, dir: Dir): Slide | null {
  const path: number[] = [];
  let cell = from;
  let way = dir;
  for (;;) {
    const next = neighbor(maze, cell, way);
    if (next === null || !enters(maze.cells.charAt(next), way)) break;
    cell = next;
    path.push(cell);
    way = bend(maze.cells.charAt(cell), way);
    if (path.length > maze.cells.length * 2) return null;
  }
  return path.length && cell !== from ? { path, end: cell } : null;
}

export function graphOf(maze: Maze): Graph {
  const graph = new Map<number, Move[]>();
  const open = [maze.start];
  for (let from = open.pop(); from !== undefined; from = open.pop()) {
    if (graph.has(from)) continue;
    const moves: Move[] = [];
    graph.set(from, moves);
    for (const dir of DIRS) {
      const made = slide(maze, from, dir);
      if (!made) continue;
      moves.push({ dir, from, to: made.end, path: made.path });
      open.push(made.end);
    }
  }
  return graph;
}

export function floorOf(maze: Maze): number[] {
  return Array.from(maze.cells, (c, i) => (c === WALL ? -1 : i)).filter((i) => i >= 0);
}

function alwaysBack(graph: Graph, home: number): boolean {
  const back = new Map<number, number[]>();
  for (const moves of graph.values()) for (const m of moves) back.set(m.to, [...(back.get(m.to) ?? []), m.from]);
  const seen = new Set([home]);
  const open = [home];
  for (let cell = open.pop(); cell !== undefined; cell = open.pop())
    for (const from of back.get(cell) ?? [])
      if (!seen.has(from)) {
        seen.add(from);
        open.push(from);
      }
  return seen.size === graph.size;
}

export function paintsAll(maze: Maze, graph: Graph): boolean {
  const painted = new Set([maze.start]);
  for (const moves of graph.values()) for (const m of moves) for (const cell of m.path) painted.add(cell);
  return painted.size === floorOf(maze).length;
}

export function neverStuck(maze: Maze, graph: Graph = graphOf(maze)): boolean {
  return paintsAll(maze, graph) && alwaysBack(graph, maze.start);
}

export interface Position {
  readonly at: number;
  readonly painted: ReadonlySet<number>;
}

export function replay(maze: Maze, dirs: readonly Dir[]): Position | null {
  let cell = maze.start;
  const painted = new Set([cell]);
  for (const dir of dirs) {
    const made = slide(maze, cell, dir);
    if (!made) return null;
    for (const c of made.path) painted.add(c);
    cell = made.end;
  }
  return { at: cell, painted };
}

export const dirAt = (i: number): Dir => at(DIRS, i);
