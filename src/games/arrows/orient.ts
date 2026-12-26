import type { Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { ray, type Board } from './rules.ts';

interface Choice {
  readonly path: number[];
  readonly arrow: number[];
  readonly score: number;
}

const flipped = (path: readonly number[]): number[] => [...path].reverse();

function judge(board: Board, random: Rng, full: Set<number>, left: Set<number>, last: Set<number>) {
  return (arrow: number[]): number | null => {
    const cells = ray(board, arrow);
    if (cells.some((c) => left.has(c))) return null;
    const hidden = cells.some((c) => full.has(c));
    const chained = cells.some((c) => last.has(c));
    return (hidden ? 10 : 0) + (chained ? 6 : 0) + cells.length * 0.3 + random() * 3;
  };
}

function choose(paths: readonly number[][], score: (arrow: number[]) => number | null): Choice | null {
  let best: Choice | null = null;
  for (const path of paths)
    for (const arrow of [path, flipped(path)]) {
      const s = score(arrow);
      if (s !== null && (!best || s > best.score)) best = { path, arrow, score: s };
    }
  return best;
}

function unstick(paths: number[][], left: Set<number>, random: Rng): void {
  const long = paths.filter((p) => p.length >= 4);
  if (long.length) {
    const path = random.pick(long);
    const half = 2 + random.int(path.length - 3);
    paths.splice(paths.indexOf(path), 1, path.slice(0, half), path.slice(half));
    return;
  }
  const lost = at(paths, random.int(paths.length));
  for (const cell of lost) left.delete(cell);
  paths.splice(paths.indexOf(lost), 1);
}

export function orient(w: number, h: number, pieces: number[][], random: Rng): Board {
  const board: Board = { w, h, arrows: [] };
  const paths = [...pieces];
  const full = new Set(paths.flat());
  const left = new Set(full);
  const arrows: number[][] = [];
  let last = new Set<number>();
  while (paths.length) {
    const best = choose(paths, judge(board, random, full, left, last));
    if (!best) {
      unstick(paths, left, random);
      continue;
    }
    paths.splice(paths.indexOf(best.path), 1);
    arrows.push(best.arrow);
    last = new Set(best.arrow);
    for (const cell of best.arrow) left.delete(cell);
  }
  return { w, h, arrows: random.shuffle(arrows) };
}
