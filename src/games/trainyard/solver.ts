/** Finds the working setting closest to the one on the board, for hints and tests. */
import { bolted, simulate, turn, type Bits, type Yard } from './rules.ts';

export interface Goal {
  readonly bits: Bits;
  /** The station colors the carriages then reach, front first. */
  readonly ends: string;
}

const sorted = (s: string): string => Array.from(s).sort().join('');

export function nearest(yard: Yard, from: Readonly<Bits>): Goal | null {
  // A joined pair counts once.
  const own = yard.switches.filter((s) => !bolted(s) && !(s.mate !== null && s.mate < s.id));
  const goal = yard.loose ? sorted(yard.train) : yard.train;
  let best: Goal | null = null;
  let least = Infinity;
  for (let m = 0; m < 1 << own.length; m++) {
    const bits = from.slice();
    let thrown = 0;
    own.forEach((s, i) => {
      if ((m >> i) & 1) {
        turn(bits, s);
        thrown++;
      }
    });
    if (thrown >= least) continue;
    const ends = simulate(yard, bits, yard.train.length)
      .map((r) => r.end)
      .join('');
    if ((yard.loose ? sorted(ends) : ends) === goal) {
      best = { bits, ends };
      least = thrown;
    }
  }
  return best;
}

/** Two places in a loose train to swap, to get nearer to `ends`. Null when the order is right. */
export function swapFor(now: string, ends: string): [number, number] | null {
  const a = Array.from(now).findIndex((c, i) => c !== ends[i]);
  if (a < 0) return null;
  const b = Array.from(now).findIndex((c, i) => i > a && c === ends[a] && c !== ends[i]);
  return b < 0 ? null : [a, b];
}
