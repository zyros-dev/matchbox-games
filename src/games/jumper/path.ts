import type { Box, Drop } from './box.ts';
import { DROP_HIT, FINGER, FOOT, GRAVITY, HOP, ITEM_HIT, RADIUS, REACT, flight, offset, wrap } from './physics.ts';

const SLICE = 1 / 90;
const SPARE = 7;
const GRAB_SPARE = 6;

const STARTS = [-1, -0.5, 0, 0.5, 1];

interface Point {
  readonly x: number;
  readonly y: number;
}

interface Flown {
  readonly x: number;
  readonly nearest: number;
}

interface Manner {
  readonly pace: number;
  readonly late: number;
  readonly grab: boolean;
}

function fly(from: Box, to: Box, start: number, mark: Point, { pace, late, grab }: Manner): Flown {
  const lasts = flight(to.y - from.y) / pace;
  let x = wrap(from.x + start * (from.w / 2 + FOOT / 2));
  let nearest = Infinity;
  let passed = !grab;
  for (let t = 0; t <= lasts; t += SLICE) {
    const world = t * pace;
    const y = from.y + RADIUS + HOP * world - (GRAVITY * world * world) / 2;
    const gap = Math.hypot(offset(x, mark.x), y - mark.y);
    nearest = Math.min(nearest, gap);
    passed ||= gap < ITEM_HIT - GRAB_SPARE;
    if (t < late) continue;
    const left = offset(x, passed ? to.x : mark.x);
    x = wrap(x + Math.sign(left) * Math.min(Math.abs(left), FINGER * SLICE));
  }
  return { x, nearest };
}

export const clears = (from: Box, to: Box, drop: Drop, pace: number): boolean =>
  STARTS.every((start) => fly(from, to, start, drop, { pace, late: REACT, grab: false }).nearest >= DROP_HIT + SPARE);

export const grabs = (from: Box, to: Box, item: Point, pace: number, late: number): boolean =>
  STARTS.every((start) => {
    const flown = fly(from, to, start, item, { pace, late, grab: true });
    return flown.nearest < ITEM_HIT && Math.abs(offset(flown.x, to.x)) <= to.w / 2;
  });
