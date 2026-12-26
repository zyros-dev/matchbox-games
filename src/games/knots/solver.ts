/** Best-first search for hints. */
import { at } from '../../lib/util.ts';
import type { Board, Move, Position } from './rules.ts';

interface Node {
  readonly p: Position;
  readonly g: number;
  readonly k: string;
  readonly from?: Node;
  readonly move?: Move;
}

/** Weight 1 gives a proven shortest answer; higher is faster. Null when it gives up. */
export function search(board: Board, start: Position, weight: number, cap: number): Move[] | null {
  const { bolted, measure, moves } = board;
  const key = (p: Position): string => {
    let s = '';
    for (let i = 0; i < p.length; i += 2) {
      const a = at(p, i);
      const b = at(p, i + 1);
      const swap = a > b && !bolted.has(i) && !bolted.has(i + 1);
      s += String.fromCharCode(48 + (swap ? b : a), 48 + (swap ? a : b));
    }
    return s;
  };
  const queue: Node[][] = [];
  const seen = new Map([[key(start), 0]]);
  const push = (f: number, node: Node): void => {
    (queue[f] ??= []).push(node);
  };
  push(0, { p: start, g: 0, k: key(start) });
  let count = 0;
  for (let f = 0; f < queue.length; f++)
    for (let x = queue[f]?.pop(); x; x = queue[f]?.pop()) {
      if ((seen.get(x.k) ?? 99) < x.g) continue;
      if (!measure(x.p).pairs) {
        const path: Move[] = [];
        for (let y: Node | undefined = x; y?.move; y = y.from) path.unshift(y.move);
        return path;
      }
      if (++count > cap) return null;
      for (const move of moves(x.p)) {
        const p = x.p.slice();
        p[move[0]] = move[1];
        const k = key(p);
        const g = x.g + 1;
        if ((seen.get(k) ?? 99) <= g) continue;
        seen.set(k, g);
        push(Math.max(f, g + weight * measure(p).least), { p, g, k, from: x, move });
      }
    }
  return null;
}

/**
 * Moves to a win from here. Every move can be reversed, so going back to the start and using the stored solution
 * always works if the quick search gives up.
 */
export function route(board: Board, p: Position, history: readonly Move[]): readonly Move[] {
  if (!history.length) return board.level.s;
  return search(board, p, 1, 2500) ?? search(board, p, 3, 9000) ?? [...history.slice().reverse(), ...board.level.s];
}
