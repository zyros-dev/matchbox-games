import type { Rng } from '../../lib/rng.ts';
import { CELLS, around, colOf, rowOf, COLS, ROWS, apart } from './grid.ts';

export function staysOpen(stones: ReadonlySet<number>): boolean {
  let first = -1;
  for (let at = 0; at < CELLS; at++) {
    if (stones.has(at)) continue;
    if (first < 0) first = at;
    if (around(at).filter((c) => !stones.has(c)).length < 2) return false;
  }
  const seen = new Set([first]);
  for (const at of seen) for (const next of around(at)) if (!stones.has(next)) seen.add(next);
  return seen.size === CELLS - stones.size;
}

export function pickCell(random: Rng, fits: (at: number) => boolean): number | null {
  const found: number[] = [];
  for (let at = 0; at < CELLS; at++) if (fits(at)) found.push(at);
  return found.length ? random.pick(found) : null;
}

const inner = (at: number): boolean => colOf(at) >= 2 && colOf(at) < COLS - 2 && rowOf(at) >= 2 && rowOf(at) < ROWS - 2;

export function pickHoles(random: Rng, fits: (at: number) => boolean): readonly [number, number] | null {
  const first = pickCell(random, (at) => inner(at) && fits(at));
  if (first === null) return null;
  const second = pickCell(random, (at) => inner(at) && fits(at) && apart(at, first) >= 7);
  return second === null ? null : [first, second];
}
