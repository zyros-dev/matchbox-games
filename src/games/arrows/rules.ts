import { at } from '../../lib/util.ts';

export interface Board {
  readonly w: number;
  readonly h: number;
  readonly arrows: readonly (readonly number[])[];
}

export type Step = readonly [dx: number, dy: number];

export const cellAt = (board: Board, cell: number): Step => [cell % board.w, Math.floor(cell / board.w)];

export function heading(board: Board, arrow: readonly number[]): Step {
  const [x1, y1] = cellAt(board, at(arrow, arrow.length - 2));
  const [x2, y2] = cellAt(board, at(arrow, arrow.length - 1));
  return [x2 - x1, y2 - y1];
}

export function ray(board: Board, arrow: readonly number[]): number[] {
  const [dx, dy] = heading(board, arrow);
  let [x, y] = cellAt(board, at(arrow, arrow.length - 1));
  const cells: number[] = [];
  for (x += dx, y += dy; x >= 0 && y >= 0 && x < board.w && y < board.h; x += dx, y += dy) cells.push(y * board.w + x);
  return cells;
}

export function owners(board: Board, gone: ReadonlySet<number>): Int16Array {
  const owner = new Int16Array(board.w * board.h).fill(-1);
  board.arrows.forEach((arrow, id) => {
    if (!gone.has(id)) for (const cell of arrow) owner[cell] = id;
  });
  return owner;
}

export interface Block {
  readonly by: number;
  readonly clear: number;
}

export function blocker(board: Board, gone: ReadonlySet<number>, id: number): Block | null {
  const owner = owners(board, gone);
  const cells = ray(board, at(board.arrows, id));
  const clear = cells.findIndex((cell) => owner[cell] !== -1);
  return clear < 0 ? null : { by: owner[at(cells, clear)] ?? -1, clear };
}

export const isFree = (board: Board, gone: ReadonlySet<number>, id: number): boolean =>
  !gone.has(id) && !blocker(board, gone, id);

export const freeArrows = (board: Board, gone: ReadonlySet<number>): number[] =>
  board.arrows.map((_, id) => id).filter((id) => isFree(board, gone, id));

export function solveOrder(board: Board, from: ReadonlySet<number> = new Set()): number[] | null {
  const gone = new Set(from);
  const order: number[] = [];
  while (gone.size < board.arrows.length) {
    const [next] = freeArrows(board, gone);
    if (next === undefined) return null;
    gone.add(next);
    order.push(next);
  }
  return order;
}

export function bestArrow(board: Board, gone: ReadonlySet<number>): number | undefined {
  const opens = (id: number): number => freeArrows(board, new Set([...gone, id])).length;
  return freeArrows(board, gone)
    .map((id) => ({ id, after: opens(id) }))
    .sort((a, b) => b.after - a.after)[0]?.id;
}
