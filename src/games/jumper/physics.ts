export const WIDE = 320;
export const GRAVITY = 1400;
export const HOP = 650;
export const SPRING_HOP = 960;
export const BLAST = 1400;
export const RADIUS = 14;
export const FOOT = 14;
export const DROP_HIT = 19;
export const ITEM_HIT = 28;
export const FINGER = 420;
export const REACT = 0.2;
export const UNIT = 20;

const START_PACE = 1.14;
const TOP_PACE = 1.64;
const TOP_PACE_AT = 800;
const HALF_HARD = 900;
const WIDE_BOX = 68;
const WIDTH_LOST = 24;
const MOST_LANDINGS = 20;
const LEAST_LANDINGS = 5;
const WEAR_HEIGHT = 900;

export const heightOf = (y: number): number => Math.max(0, y) / UNIT;

export const paceOf = (y: number): number =>
  START_PACE + (TOP_PACE - START_PACE) * Math.min(1, heightOf(y) / TOP_PACE_AT);

export const hardness = (y: number): number => heightOf(y) / (heightOf(y) + HALF_HARD);

export const widthAt = (y: number): number => Math.round(WIDE_BOX - WIDTH_LOST * hardness(y));

export const landingsAt = (y: number): number =>
  Math.round(LEAST_LANDINGS + (MOST_LANDINGS - LEAST_LANDINGS) * Math.exp(-heightOf(y) / WEAR_HEIGHT));

export const wrap = (x: number): number => ((x % WIDE) + WIDE) % WIDE;

export const offset = (from: number, to: number): number => wrap(to - from + WIDE / 2) - WIDE / 2;

export const flight = (rise: number, speed = HOP): number =>
  (speed + Math.sqrt(Math.max(0, speed * speed - 2 * GRAVITY * rise))) / GRAVITY;

export const reach = (rise: number, pace: number): number => FINGER * Math.max(0, flight(rise) / pace - REACT);
