import type { Way } from '../../components/pad.ts';

export const COLS = 13;
export const ROWS = 17;
export const CELLS = COLS * ROWS;
export const WAYS: readonly Way[] = ['up', 'right', 'down', 'left'];

export const STEPS: Readonly<Record<Way, readonly [number, number]>> = {
  up: [0, -1],
  right: [1, 0],
  down: [0, 1],
  left: [-1, 0],
};

export const BACK: Readonly<Record<Way, Way>> = { up: 'down', down: 'up', left: 'right', right: 'left' };

export const colOf = (at: number): number => at % COLS;
export const rowOf = (at: number): number => Math.floor(at / COLS);
export const cellAt = (col: number, row: number): number => row * COLS + col;

export function beside(at: number, way: Way): number | null {
  const col = colOf(at) + STEPS[way][0];
  const row = rowOf(at) + STEPS[way][1];
  return col < 0 || row < 0 || col >= COLS || row >= ROWS ? null : cellAt(col, row);
}

export const apart = (a: number, b: number): number => Math.abs(colOf(a) - colOf(b)) + Math.abs(rowOf(a) - rowOf(b));

export const around = (at: number): number[] => WAYS.map((way) => beside(at, way)).filter((c) => c !== null);
