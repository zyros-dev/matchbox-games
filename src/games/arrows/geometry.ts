import { at } from '../../lib/util.ts';
import { cellAt, heading, type Board } from './rules.ts';

export const CELL = 100;
export const PAD = 14;
const BEND = 30;

export type Point = readonly [x: number, y: number];

export interface Line {
  readonly points: readonly Point[];
  readonly head: Point;
  readonly toward: Point;
  readonly ahead: number;
}

export interface Grid {
  readonly cols: number;
  readonly rows: number;
  readonly lines: readonly Line[];
}

export function gridOf(board: Board, turned: boolean): Grid {
  const swap = ([x, y]: Point): Point => (turned ? [y, x] : [x, y]);
  const centre = (cell: number): Point => {
    const [x, y] = swap(cellAt(board, cell));
    return [(x + 0.5) * CELL, (y + 0.5) * CELL];
  };
  const cols = turned ? board.h : board.w;
  const rows = turned ? board.w : board.h;
  const lines = board.arrows.map((arrow): Line => {
    const points = arrow.map(centre);
    const head = at(points, points.length - 1);
    const toward = swap(heading(board, arrow));
    const edge = toward[0] > 0 ? cols * CELL - head[0] : toward[0] < 0 ? head[0] : null;
    const ahead = edge ?? (toward[1] > 0 ? rows * CELL - head[1] : head[1]);
    return { points, head, toward, ahead };
  });
  return { cols, rows, lines };
}

export const along = ([x, y]: Point, [dx, dy]: Point, far: number): Point => [x + dx * far, y + dy * far];

const towards = (from: Point, to: Point, far: number): Point => {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  return along(from, [(to[0] - from[0]) / length, (to[1] - from[1]) / length], far);
};

export function pathOf(points: readonly Point[]): string {
  let d = `M${at(points, 0).join(' ')}`;
  for (let i = 1; i < points.length - 1; i++) {
    const here = at(points, i);
    const into = towards(here, at(points, i - 1), BEND);
    const out = towards(here, at(points, i + 1), BEND);
    d += `L${into.join(' ')}Q${here.join(' ')} ${out.join(' ')}`;
  }
  return `${d}L${at(points, points.length - 1).join(' ')}`;
}

function toSegment([px, py]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const dx = bx - ax;
  const dy = by - ay;
  const part = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - dx * part, py - ay - dy * part);
}

export function distance(line: Line, spot: Point): number {
  const tip = along(line.head, line.toward, CELL * 0.35);
  let best = toSegment(spot, line.head, tip);
  for (let i = 1; i < line.points.length; i++)
    best = Math.min(best, toSegment(spot, at(line.points, i - 1), at(line.points, i)));
  return best;
}

const REACH = CELL * 0.75;
const TOSS_UP = CELL * 0.1;

export function nearest(
  grid: Grid,
  spot: Point,
  gone: ReadonlySet<number>,
  favour: (id: number) => boolean,
): number | null {
  const near = grid.lines
    .map((line, id) => ({ id, far: distance(line, spot) }))
    .filter((n) => !gone.has(n.id) && n.far <= REACH)
    .sort((a, b) => a.far - b.far);
  const [first] = near;
  if (!first) return null;
  return near.find((n) => n.far - first.far <= TOSS_UP && favour(n.id))?.id ?? first.id;
}
