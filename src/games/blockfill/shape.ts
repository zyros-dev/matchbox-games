import { around } from './rules.ts';

export const ACROSS = 7;
export const DOWN = 9;

export interface Shape {
  readonly w: number;
  readonly h: number;
  readonly b: string;
}

const shade = (i: number, w: number): number => (((i % w) + Math.floor(i / w)) % 2 ? 1 : -1);

export const openCells = ({ b }: Shape): number[] => Array.from(b, (_, i) => i).filter((i) => b[i] === '.');

export const lean = (shape: Shape): number => openCells(shape).reduce((sum, i) => sum + shade(i, shape.w), 0);

export const shadeOf = (shape: Shape, i: number): number => shade(i, shape.w);

function connected(near: readonly (readonly number[])[], cells: readonly number[]): boolean {
  const first = cells[0];
  if (first === undefined) return false;
  const seen = new Set([first]);
  for (const cell of seen) for (const next of near[cell] ?? []) seen.add(next);
  return seen.size === cells.length;
}

export function walkable(shape: Shape): boolean {
  const near = around(shape.w, shape.h, shape.b);
  const cells = openCells(shape);
  const tips = cells.filter((i) => (near[i]?.length ?? 0) < 2);
  return tips.length <= 2 && Math.abs(lean(shape)) <= 1 && connected(near, cells);
}

export function fromMask(mask: string): Shape {
  const rows = mask.trim().split('\n');
  const w = Math.max(...rows.map((row) => row.length));
  const b = rows.map((row) => row.padEnd(w, '.').replace(/./g, (c) => (c === '#' ? '.' : '#'))).join('');
  return { w, h: rows.length, b };
}

export function flip({ w, h, b }: Shape, across: boolean, down: boolean): Shape {
  const cells = Array.from({ length: w * h }, (_, i) => {
    const x = across ? w - 1 - (i % w) : i % w;
    const y = down ? h - 1 - Math.floor(i / w) : Math.floor(i / w);
    return b[y * w + x];
  });
  return { w, h, b: cells.join('') };
}
