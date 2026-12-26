import type { Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';

export interface Shape {
  readonly w: number;
  readonly h: number;
  readonly longest: number;
  readonly bends: number;
}

function neighbours(shape: Shape, cell: number): number[] {
  const { w, h } = shape;
  const x = cell % w;
  const list: number[] = [];
  if (x > 0) list.push(cell - 1);
  if (x < w - 1) list.push(cell + 1);
  if (cell >= w) list.push(cell - w);
  if (cell < w * (h - 1)) list.push(cell + w);
  return list;
}

function walk(shape: Shape, random: Rng, used: boolean[], start: number): number[] {
  const length = 2 + random.int(shape.longest - 1);
  const path = [start];
  used[start] = true;
  const open = (cell: number): number => neighbours(shape, cell).filter((n) => !used[n]).length;
  while (path.length < length) {
    const head = at(path, path.length - 1);
    const straight = path.length > 1 ? 2 * head - at(path, path.length - 2) : -1;
    let next = -1;
    let best = Infinity;
    for (const n of neighbours(shape, head)) {
      if (used[n]) continue;
      const score = open(n) + random() * 1.6 + (n === straight ? shape.bends : 0);
      if (score < best) [next, best] = [n, score];
    }
    if (next < 0) break;
    path.push(next);
    used[next] = true;
  }
  return path;
}

function absorb(shape: Shape, paths: number[][], cell: number): boolean {
  const near = new Set(neighbours(shape, cell));
  for (const path of paths) {
    if (near.has(at(path, 0))) path.unshift(cell);
    else if (near.has(at(path, path.length - 1))) path.push(cell);
    else continue;
    return true;
  }
  return false;
}

export function partition(shape: Shape, random: Rng): number[][] {
  const used = Array.from({ length: shape.w * shape.h }, () => false);
  const paths: number[][] = [];
  const lonely: number[] = [];
  const open = (cell: number): number => neighbours(shape, cell).filter((n) => !used[n]).length;
  for (;;) {
    let start = -1;
    let best = Infinity;
    for (let cell = 0; cell < used.length; cell++) {
      if (used[cell]) continue;
      const score = open(cell) + random() * 1.5;
      if (score < best) [start, best] = [cell, score];
    }
    if (start < 0) break;
    const path = walk(shape, random, used, start);
    if (path.length > 1) paths.push(path);
    else lonely.push(start);
  }
  for (const cell of lonely) absorb(shape, paths, cell);
  return paths;
}
