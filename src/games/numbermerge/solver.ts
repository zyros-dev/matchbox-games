/** Finds a winning list of merges from any position, for hints and tests. */
import { at } from '../../lib/util.ts';
import { calc, type Move, type Op, type Position } from './rules.ts';

interface Weight {
  readonly id: number;
  readonly v: number;
}

export function solve(pos: Position, wanted: readonly number[]): Move[] | null {
  const goal = [...wanted].sort((x, y) => x - y).join();
  const dead = new Set<string>();
  // `list` stays sorted by weight.
  const walk = (list: readonly Weight[], ops: readonly Op[]): Move[] | null => {
    const key = list.map((m) => m.v).join();
    if (!ops.length) return key === goal ? [] : null;
    const memo = key + ops.join('');
    if (dead.has(memo)) return null;
    dead.add(memo);
    for (let q = 0; q < ops.length; q++) {
      const op = at(ops, q);
      if (op === ops[q - 1]) continue;
      const rest = ops.filter((_, z) => z !== q);
      for (let i = 1; i < list.length; i++)
        for (let j = 0; j < i; j++) {
          const low = at(list, j);
          const high = at(list, i);
          if (low.v === list[j - 1]?.v) continue; // the same pair as the one just tried
          const v = calc(op, high.v, low.v);
          if (!v) continue;
          const next = list.filter((_, z) => z !== i && z !== j);
          let place = next.findIndex((m) => m.v >= v);
          if (place < 0) place = next.length;
          next.splice(place, 0, { id: low.id, v });
          const found = walk(next, rest);
          if (found) return [[high.id, low.id, op], ...found];
        }
    }
    return null;
  };
  return walk(
    [...pos.marbles].sort((x, y) => x.v - y.v),
    [...pos.ops].sort(),
  );
}
