import { Graph } from '../../engine/search.ts';
import { Turn } from './position.ts';
import { moveName, type Move, type Pos, type Room } from './rules.ts';

export const LIMIT = 4000;
const ROOMY = LIMIT * 2;
const WIDEST = 90_000;
const MOVES = 21;

let shared: Graph | undefined;

export interface Found {
  readonly best: number;
  readonly solution: readonly number[];
  readonly graph: Graph;
}

export function search(room: Room, depth: number, states = LIMIT, untilSolved = false): Found | null {
  shared ??= new Graph(ROOMY, MOVES);
  const turn = new Turn(room);
  turn.load(room.start);
  const fits = shared.explore(turn, turn.low, turn.high, { depth, states, untilSolved });
  if (!fits || shared.goal < 0) return null;
  const solution = shared.path(shared.goal);
  return { best: solution.length, solution, graph: shared };
}

export interface Solved {
  readonly find: (s: Pos) => number;
  readonly graph: Graph;
  readonly steps: Int32Array;
}

export function solveRoom(room: Room, s: Pos, depth: number): Solved | null {
  const graph = new Graph(WIDEST, MOVES);
  const turn = new Turn(room);
  const find = (from: Pos): number => {
    turn.load(from);
    return graph.find(turn.low, turn.high);
  };
  turn.load(s);
  if (!graph.explore(turn, turn.low, turn.high, { depth, states: WIDEST })) return null;
  return { find, graph, steps: graph.stepsToSolved() };
}

export function nextMove({ find, graph, steps }: Solved, s: Pos, left: number): Move | null {
  const i = find(s);
  if (i < 0 || s.down) return null;
  const away = steps[i] ?? -1;
  if (away < 1 || away > left) return null;
  for (let e = graph.first[i] ?? 0; e < (graph.first[i + 1] ?? 0); e++)
    if (steps[graph.to[e] ?? 0] === away - 1) return moveName(graph.move[e] ?? 0);
  return null;
}
