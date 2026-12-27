import type { Box, Drop } from './box.ts';
import { DROP_RADIUS, FINGER, FOOT, GRAVITY, HOP, RADIUS, REACT, flight, offset, wrap } from './physics.ts';

const SLICE = 1 / 90;
const SPARE = 5;

const STARTS = [-1, -0.5, 0, 0.5, 1];

function touches(from: Box, to: Box, drop: Drop, pace: number, start: number): boolean {
  const lasts = flight(to.y - from.y) / pace;
  let x = wrap(from.x + start * (from.w / 2 + FOOT));
  for (let t = 0; t <= lasts; t += SLICE) {
    const world = t * pace;
    const y = from.y + RADIUS + HOP * world - (GRAVITY * world * world) / 2;
    if (Math.hypot(offset(x, drop.x), y - drop.y) < RADIUS + DROP_RADIUS + SPARE) return true;
    if (t < REACT) continue;
    const left = offset(x, to.x);
    x = wrap(x + Math.sign(left) * Math.min(Math.abs(left), FINGER * SLICE));
  }
  return false;
}

export const clears = (from: Box, to: Box, drop: Drop, pace: number): boolean =>
  STARTS.every((start) => !touches(from, to, drop, pace, start));
