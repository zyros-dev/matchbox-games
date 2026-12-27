export const WIDE = 320;
export const GRAVITY = 1400;
export const HOP = 650;
export const BLAST = 1400;
export const RADIUS = 14;
export const FOOT = 9;
export const DROP_RADIUS = 11;
export const FINGER = 420;
export const REACT = 0.2;

const START_PACE = 1.15;
const PACE_STEP = 0.13;
const TOP_PACE = 1.66;

export const paceOf = (zone: number): number => Math.min(TOP_PACE, START_PACE + zone * PACE_STEP);

export const wrap = (x: number): number => ((x % WIDE) + WIDE) % WIDE;

export const offset = (from: number, to: number): number => wrap(to - from + WIDE / 2) - WIDE / 2;

export const flight = (rise: number, speed = HOP): number =>
  (speed + Math.sqrt(Math.max(0, speed * speed - 2 * GRAVITY * rise))) / GRAVITY;

export const reach = (rise: number, pace: number): number => FINGER * Math.max(0, flight(rise) / pace - REACT);
