import type { Level } from './levels.ts';
import { listOf, number, record, check } from '../../engine/read.ts';
import { replayed } from '../../engine/stored.ts';
export type Kind = 'G' | 'F' | 'V' | 'M' | 'H' | 'Q' | 'P' | 'L' | 'K' | '^';
export type Space = Kind | '';

interface Tile {
  readonly name: string;
  readonly per: Partial<Record<Kind, number>>;
  readonly rule: string;
  readonly shore?: boolean;
  readonly open?: number;
  readonly sea?: number;
  readonly kinds?: number;
}

export const TILES: Readonly<Record<Kind, Tile>> = {
  G: { name: 'Grove', per: { G: 1 }, rule: '+1 for each grove beside it.' },
  F: { name: 'Field', per: { F: 1 }, rule: '+1 for each field beside it.' },
  V: { name: 'Village', per: { F: 2, G: 1 }, rule: '+2 for each field and +1 for each grove beside it.' },
  M: { name: 'Mill', per: { F: 2, G: -1 }, rule: '+2 for each field, but -1 for each grove beside it.' },
  H: { name: 'Harbor', per: { V: 3 }, shore: true, rule: 'Must touch the sea. +3 for each village beside it.' },
  Q: { name: 'Quarry', per: { '^': 3, V: -2 }, rule: '+3 for each mountain, but -2 for each village beside it.' },
  P: { name: 'Pasture', per: {}, open: 1, rule: '+1 for each empty space beside it.' },
  L: {
    name: 'Lighthouse',
    per: { H: 2 },
    sea: 1,
    rule: '+1 for each side on the sea and +2 for each harbor beside it.',
  },
  K: { name: 'Market', per: {}, kinds: 2, rule: '+2 for each different kind of tile beside it.' },
  '^': { name: 'Mountain', per: {}, rule: 'Part of the island. A quarry earns +3 beside it.' },
};

export const isKind = (v: string): v is Kind => Object.hasOwn(TILES, v);

export const kindsOf = (letters: string): Kind[] => Array.from(letters).filter(isKind);

export interface Cell {
  readonly c: number;
  readonly r: number;
  readonly rock: boolean;
  readonly around: readonly (number | undefined)[];
  readonly next: readonly number[];
  readonly sea: number;
}

export interface Island {
  readonly cells: readonly Cell[];
  readonly start: readonly Space[];
}

export function readMap(map: string): Island {
  const found: { c: number; r: number; rock: boolean }[] = [];
  const where = new Map<string, number>();
  map.split('/').forEach((row, r) => {
    Array.from(row).forEach((ch, c) => {
      if (ch === '.') return;
      where.set(`${c},${r}`, found.length);
      found.push({ c, r, rock: ch === '^' });
    });
  });
  const cells = found.map((p): Cell => {
    const s = p.r & 1;
    const around = (
      [
        [1, 0],
        [s, 1],
        [s - 1, 1],
        [-1, 0],
        [s - 1, -1],
        [s, -1],
      ] as const
    ).map(([x, y]) => where.get(`${p.c + x},${p.r + y}`));
    const next = around.filter((i) => i !== undefined);
    return { ...p, around, next, sea: 6 - next.length };
  });
  return { cells, start: cells.map((p) => (p.rock ? '^' : '')) };
}

export function allowed(m: Island, board: readonly Space[], i: number, t: Kind): boolean {
  return board[i] === '' && (!TILES[t].shore || (m.cells[i]?.sea ?? 0) > 0);
}

export interface Part {
  readonly side: number;
  readonly n: number;
}

export function parts(m: Island, board: readonly Space[], i: number, t: Kind): Part[] {
  const tile = TILES[t];
  const out: Part[] = [];
  const seen = new Set<Space>();
  m.cells[i]?.around.forEach((j, side) => {
    if (j === undefined) {
      if (tile.sea !== undefined) out.push({ side, n: tile.sea });
      return;
    }
    const b = board[j] ?? '';
    let n: number;
    if (b === '') n = tile.open ?? 0;
    else {
      n = tile.per[b] ?? 0;
      if (tile.kinds !== undefined && !seen.has(b)) {
        seen.add(b);
        n += tile.kinds;
      }
    }
    if (n !== 0) out.push({ side, n });
  });
  return out;
}

export function earn(m: Island, board: readonly Space[], i: number, t: Kind): number {
  return parts(m, board, i, t).reduce((sum, p) => sum + p.n, 0);
}

export function boardOf(m: Island, tiles: readonly Kind[], placed: readonly number[]): Space[] {
  const board = [...m.start];
  placed.forEach((i, k) => {
    board[i] = tiles[k] ?? '';
  });
  return board;
}

export function scoreOf(m: Island, tiles: readonly Kind[], placed: readonly number[]): number {
  const board = [...m.start];
  return placed.reduce((sum, i, k) => {
    const t = tiles[k];
    if (!t) return sum;
    const n = earn(m, board, i, t);
    board[i] = t;
    return sum + n;
  }, 0);
}

export function stuck(m: Island, tiles: readonly Kind[], placed: readonly number[]): boolean {
  const t = tiles[placed.length];
  if (!t) return false;
  const board = boardOf(m, tiles, placed);
  return !board.some((_, i) => allowed(m, board, i, t));
}

export interface State {
  placed: number[];
}

export function readState(saved: unknown, level: Level): State | undefined {
  const island = readMap(level.map);
  const tiles = kindsOf(level.tiles);
  const possible = (placed: readonly number[]): boolean =>
    replayed<number[], number>([], placed, (so, cell) => {
      const tile = tiles[so.length];
      return tile && allowed(island, boardOf(island, tiles, so), cell, tile) ? [...so, cell] : null;
    }) !== undefined;
  return record<State>({ placed: check(listOf(number), possible) })(saved);
}
