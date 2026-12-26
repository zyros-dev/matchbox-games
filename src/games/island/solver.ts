/** Beam search for a good way to place the rest, for hints. */
import { allowed, boardOf, earn, scoreOf, type Island, type Kind, type Space } from './rules.ts';

interface Line {
  readonly board: readonly Space[];
  readonly score: number;
  readonly rank: number;
  readonly path: readonly number[];
}

/** Returns the best end found, or null when nothing fits. */
function search(
  m: Island,
  board: readonly Space[],
  tiles: readonly Kind[],
  score: number,
  width: number,
  weight: number,
): Line | null {
  let beam: Line[] = [{ board, score, rank: 0, path: [] }];
  for (const [d, t] of tiles.entries()) {
    const left = new Map<Kind, number>();
    for (const x of tiles.slice(d + 1)) left.set(x, (left.get(x) ?? 0) + 1);
    const seen = new Set<string>();
    const kids: Line[] = [];
    for (const b of beam)
      for (let i = 0; i < b.board.length; i++) {
        if (!allowed(m, b.board, i, t)) continue;
        const nb = b.board.slice();
        nb[i] = t;
        const s = b.score + earn(m, b.board, i, t);
        const key = nb.join('-') + String(s);
        if (seen.has(key)) continue;
        seen.add(key);
        let promise = 0; // what the coming tiles could earn on this board
        for (const [x, count] of left) {
          let top = 0;
          for (let j = 0; j < nb.length; j++) if (allowed(m, nb, j, x)) top = Math.max(top, earn(m, nb, j, x));
          promise += top * (1 + 0.3 * (count - 1));
        }
        kids.push({ board: nb, score: s, rank: s + promise * weight, path: [...b.path, i] });
      }
    beam = kids.sort((a, b) => b.rank - a.rank).slice(0, width);
  }
  const [first] = beam;
  return first ? beam.reduce((a, b) => (b.score > a.score ? b : a), first) : null;
}

/** A way from these placements to the target, as the whole list of spaces, or null. */
export function reach(m: Island, tiles: readonly Kind[], target: number, placed: readonly number[]): number[] | null {
  const board = boardOf(m, tiles, placed);
  const score = scoreOf(m, tiles, placed);
  if (placed.length === tiles.length) return score >= target ? [...placed] : null;
  for (const weight of [0.7, 0.3, 1.1]) {
    const r = search(m, board, tiles.slice(placed.length), score, 160, weight);
    if (r && r.score >= target) return [...placed, ...r.path];
  }
  return null;
}
