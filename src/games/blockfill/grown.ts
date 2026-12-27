import type { Rng } from '../../lib/rng.ts';
import { Plot, type Spot } from './plot.ts';
import type { Shape } from './shape.ts';

type Twin = (spot: Spot) => Spot;

interface Bed {
  readonly w: number;
  readonly h: number;
  readonly twin: Twin;
}

const HOLES: readonly Spot[] = [
  [1, 1],
  [1, 2],
  [2, 1],
  [2, 2],
  [3, 1],
  [1, 3],
];

const BITTEN = 0.16;

function bedFor(nth: number, goal: number, random: Rng): Bed {
  const w = goal < 2 ? 5 : random.pick([6, 7, 7]);
  const h = goal < 2 ? 7 : goal < 4 ? random.pick([7, 8]) : random.pick([8, 9, 9]);
  const mirror: Twin = ([x, y]) => [w - 1 - x, y];
  const turn: Twin = ([x, y]) => [w - 1 - x, h - 1 - y];
  return { w, h, twin: nth % 2 ? turn : mirror };
}

function stamp(plot: Plot, { twin }: Bed, [x, y]: Spot, [w, h]: Spot, on: boolean): void {
  for (let row = y; row < y + h; row++)
    for (let col = x; col < x + w; col++) {
      plot.put(col, row, on);
      plot.put(...twin([col, row]), on);
    }
}

function blocks(plot: Plot, bed: Bed, target: number, random: Rng): void {
  for (let k = 0; k < 24 && plot.size < target; k++) {
    const size: Spot = random.pick([
      [2, 2],
      [2, 3],
      [3, 2],
      [4, 2],
      [2, 4],
    ]);
    const at: Spot = [random.int(bed.w - size[0] + 1), random.int(bed.h - size[1] + 1)];
    const touches = !plot.size || plot.spots().some((spot) => near(spot, at, size));
    if (touches) stamp(plot, bed, at, size, true);
  }
}

function near([x, y]: Spot, [left, top]: Spot, [w, h]: Spot): boolean {
  const across = Math.max(left - x, x - (left + w - 1), 0);
  const down = Math.max(top - y, y - (top + h - 1), 0);
  return across + down <= 1;
}

function outside(plot: Plot, { w, h }: Bed): number {
  const seen = new Map<number, Spot>();
  const reach = (x: number, y: number): void => {
    if (x >= 0 && y >= 0 && x < w && y < h && !plot.has(x, y)) seen.set(y * w + x, [x, y]);
  };
  for (let x = 0; x < w; x++) for (const y of [0, h - 1]) reach(x, y);
  for (let y = 0; y < h; y++) for (const x of [0, w - 1]) reach(x, y);
  for (const spot of seen.values()) for (const next of plot.beside(...spot)) reach(...next);
  return seen.size;
}

function hollow(plot: Plot, bed: Bed, random: Rng): void {
  for (let k = 0; k < 20; k++) {
    const size = random.pick(HOLES);
    const at: Spot = [1 + random.int(bed.w - size[0] - 1), 1 + random.int(bed.h - size[1] - 1)];
    const cut = plot.spots().filter((spot) => near(spot, at, size));
    stamp(plot, bed, at, size, false);
    if (plot.whole() && !plot.tips()) return;
    for (const spot of cut) stamp(plot, bed, spot, [1, 1], true);
  }
}

export function grown(nth: number, goal: number, random: Rng): Shape | null {
  const bed = bedFor(nth, goal, random);
  const plot = new Plot();
  const target = Math.round(Math.min(bed.w * bed.h * 0.8, 16 + goal * 5));
  blocks(plot, bed, target, random);
  if (random() < 0.7) hollow(plot, bed, random);
  const fine =
    plot.size >= 18 &&
    plot.balance(random) &&
    plot.whole() &&
    !plot.tips() &&
    outside(plot, bed) >= Math.ceil(bed.w * bed.h * BITTEN);
  return fine ? plot.shape() : null;
}
