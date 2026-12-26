/** Where things may go. Pure functions, no page. */
import { at } from '../../lib/util.ts';
import { DRY, FROM, thing, UPRIGHT, WET } from './levels.ts';

export type Cell = readonly [x: number, y: number];
/** Quarter turns clockwise, column, row. Column and row are -1 while the thing is outside the case. */
export type Pos = readonly [r: number, x: number, y: number];

export interface Shape {
  readonly w: number;
  readonly h: number;
  readonly cells: readonly Cell[];
  readonly key: string;
}

export interface Case {
  readonly w: number;
  readonly h: number;
  /** Column of the hinge, 0 without one. */
  readonly hinge: number;
  readonly upright: boolean;
  readonly wet: boolean;
  /** -1 empty, -2 sewn-in pocket, otherwise a thing's number. */
  grid: number[];
}

/** '' if it may go there. wet:<n> names the thing it clashes with. */
export type Why = '' | 'out' | 'taken' | 'hinge' | `wet:${number}`;

const shapes = new Map<string, readonly Shape[]>();

function turns(id: string): readonly Shape[] {
  let out = shapes.get(id);
  if (out) return out;
  const rows = thing(id).cells.split('/');
  let cells: Cell[] = rows.flatMap((row, y) => Array.from(row).flatMap((c, x): Cell[] => (c === 'X' ? [[x, y]] : [])));
  let w = at(rows, 0).length;
  let h = rows.length;
  const list: Shape[] = [];
  for (let r = 0; r < 4; r++) {
    list.push({ w, h, cells, key: cells.map(String).sort().join(';') });
    const tall = h;
    cells = cells.map(([x, y]): Cell => [tall - 1 - y, x]);
    [w, h] = [h, w];
  }
  out = list;
  shapes.set(id, out);
  return out;
}

export const shape = (id: string, r: number): Shape => at(turns(id), r % 4);

export function makeCase(rows: readonly string[], hinge: number, n: number): Case {
  return {
    w: at(rows, 0).length,
    h: rows.length,
    hinge,
    upright: n >= FROM.upright,
    wet: n >= FROM.wet,
    grid: rows.flatMap((r) => Array.from(r).map((c) => (c === '#' ? -2 : -1))),
  };
}

export const cellsAt = (id: string, r: number, x: number, y: number): Cell[] =>
  shape(id, r).cells.map(([a, b]) => [a + x, b + y]);

const SIDES: readonly Cell[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export function blocked(c: Case, ids: readonly string[], i: number, r: number, x: number, y: number): Why {
  const id = at(ids, i);
  const cs = cellsAt(id, r, x, y);
  let left = 0;
  let right = 0;
  for (const [a, b] of cs) {
    if (a < 0 || b < 0 || a >= c.w || b >= c.h) return 'out';
    if (c.grid[b * c.w + a] !== -1) return 'taken';
    if (a < c.hinge) left++;
    else right++;
  }
  if (c.hinge && left && right) return 'hinge';
  if (!c.wet) return '';
  const foe = WET.includes(id) ? DRY : DRY.includes(id) ? WET : null;
  if (!foe) return '';
  for (const [a, b] of cs)
    for (const [dx, dy] of SIDES) {
      const p = a + dx;
      const q = b + dy;
      if (p < 0 || q < 0 || p >= c.w || q >= c.h) continue;
      if (c.hinge && a < c.hinge !== p < c.hinge) continue; // the hinge keeps the two halves apart
      const o = at(c.grid, q * c.w + p);
      if (o >= 0 && foe.includes(at(ids, o))) return `wet:${o}`;
    }
  return '';
}

export function fill(c: Case, id: string, r: number, x: number, y: number, v: number): void {
  for (const [a, b] of cellsAt(id, r, x, y)) c.grid[b * c.w + a] = v;
}

export function empty(c: Case): void {
  c.grid = c.grid.map((v) => (v === -2 ? -2 : -1));
}

/** Fill the case from a list of positions. False if they do not fit this level. */
export function load(c: Case, ids: readonly string[], list: readonly Pos[]): boolean {
  empty(c);
  if (list.length !== ids.length) return false;
  for (const [i, [r, x, y]] of list.entries()) {
    if (x < 0) continue;
    if (blocked(c, ids, i, r, x, y)) return false;
    fill(c, at(ids, i), r, x, y, i);
  }
  return true;
}

export const fixed = (c: Case, id: string): boolean => c.upright && UPRIGHT.includes(id);

/**
 * Where a packed thing goes when it gets a quarter turn: the closest place around where it was. The thing must be
 * taken out of the grid first.
 */
export function turnSpot(c: Case, ids: readonly string[], i: number, from: Pos): Pos | null {
  const [old, x, y] = from;
  const r = (old + 1) % 4;
  const a = shape(at(ids, i), old);
  const b = shape(at(ids, i), r);
  const mx = x + a.w / 2;
  const my = y + a.h / 2;
  const spots: { d: number; u: number; v: number }[] = [];
  for (let v = 0; v < c.h; v++)
    for (let u = 0; u < c.w; u++) {
      const d = Math.hypot(u + b.w / 2 - mx, v + b.h / 2 - my);
      if (d < 1.1 && !blocked(c, ids, i, r, u, v)) spots.push({ d, u, v });
    }
  const [best] = spots.sort((s, t) => s.d - t.d);
  return best ? [r, best.u, best.v] : null;
}
