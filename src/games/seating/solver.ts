import { at } from '../../lib/util.ts';
import { fresh, status, type Level } from './rules.ts';

/** Calls `found` for every seating that meets all rules. */
function search(l: Level, found: (seats: readonly number[]) => boolean): void {
  const a = fresh(l);
  const go = (g: number): boolean => {
    if (g === a.length) return l.r.every((r) => status(l, r, a) === 'ok') && found(a);
    for (let s = 0; s < 2 * l.c; s++) {
      if (a.includes(s)) continue;
      a[g] = s;
      const stop = !l.r.some((r) => r.k !== 'v' && status(l, r, a) === 'bad') && go(g + 1);
      a[g] = -1;
      if (stop) return true;
    }
    return false;
  };
  go(l.fix);
}

export function solve(l: Level): number[] | null {
  let out: number[] | null = null;
  search(l, (a) => {
    out = [...a];
    return true;
  });
  return out;
}

/** Early levels have several good seatings, so a hint aims for the one closest to what is on the table. */
export function target(l: Level, seats: readonly number[]): readonly number[] {
  if (l.g.length > 6) return l.sol;
  const same = (a: readonly number[]): number => a.filter((s, g) => s === at(seats, g)).length;
  let best = l.sol;
  let score = same(l.sol);
  search(l, (a) => {
    const n = same(a);
    if (n > score) {
      score = n;
      best = [...a];
    }
    return false;
  });
  return best;
}
