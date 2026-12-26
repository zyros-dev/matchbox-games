import { rng } from '../../lib/rng.ts';
import { owners, ray, type Board } from './rules.ts';

const RUNS = 3;
const FAR_LOOK = 0.3;

function onePlay(board: Board, seed: number): number {
  const random = rng(seed);
  const rays = board.arrows.map((a) => ray(board, a));
  const gone = new Set<number>();
  const owner = owners(board, gone);
  let sum = 0;
  while (gone.size < board.arrows.length) {
    const free: number[] = [];
    let looked = 0;
    rays.forEach((cells, id) => {
      if (gone.has(id)) return;
      let clear = 0;
      while (clear < cells.length && owner[cells[clear] ?? 0] === -1) clear++;
      if (clear === cells.length) free.push(id);
      else looked += clear;
    });
    if (!free.length) return Infinity;
    const blocked = board.arrows.length - gone.size - free.length;
    const reach = blocked ? looked / blocked : 0;
    sum += (blocked / (free.length + 1)) * (1 + reach * FAR_LOOK);
    const next = random.pick(free);
    gone.add(next);
    for (const cell of board.arrows[next] ?? []) owner[cell] = -1;
  }
  return sum;
}

export function trouble(board: Board): number {
  let sum = 0;
  for (let k = 0; k < RUNS; k++) sum += onePlay(board, k + 1);
  return sum / RUNS;
}

export const rating = (board: Board): number => Math.max(0, Math.log2(1 + trouble(board) / 1));
