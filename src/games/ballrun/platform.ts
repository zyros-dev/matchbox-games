import type { Span, Thing } from './lane.ts';

export const UNIT = 3;
export const SPEEDS = [18, 20.5, 23.2, 26.2, 29.5, 31.6, 33.6, 35.5, 37.2, 38.7, 40] as const;
export const START_SPEED = SPEEDS[0];
export const TOP_SPEED = 40;
export const FLASH_TIME = 0.6;
export const HIT_LONG = 0.85;
export const HOLE_HALF = 1;
export const RIM = 0.12;
export const STRIP = 1;
export const BOX_CLEAR = 0.15;
export const BOX_APART = 0.2;
export const FREE_WAY = 2.6;
export const BOX_WIDE = 4.6;
export const GENTLE = 0.25;
export const RAILED = 3;
export const PULL = 3.7;
export const DROP = 2.1;
export const AIR_TIME = 0.34;
export const FINGER = 8;
export const PERCEIVE = 0.2;
export const SLOW_FINGER = 5;
export const SLOW_PERCEIVE = 0.3;
export const EDGE_ROOM = 0.2;
export const SLOTS = 14;

export type Group =
  | 'rails'
  | 'level'
  | 'lean'
  | 'sway'
  | 'stairs'
  | 'bridge'
  | 'corkscrew'
  | 'field'
  | 'split'
  | 'holes'
  | 'sliders'
  | 'strip';

export interface Slab {
  x: number;
  half: number;
}

export interface Platform {
  index: number;
  group: Group;
  start: number;
  end: number;
  level: number;
  slope: number;
  readonly main: Slab;
  readonly side: Slab;
  rails: boolean;
  gate: number;
  boosts: number;
  count: number;
  settle: number;
  slide: number;
  readonly things: readonly Thing[];
}

const thing = (): Thing => ({ kind: 'block', d: 0, x: 0, from: 0, half: 0 });

export const blankPlatform = (): Platform => ({
  index: -1,
  group: 'rails',
  start: 0,
  end: 0,
  level: 0,
  slope: 0,
  main: { x: 0, half: 0 },
  side: { x: 0, half: 0 },
  rails: false,
  gate: -1,
  boosts: 0,
  count: 0,
  settle: 0,
  slide: 1,
  things: Array.from({ length: SLOTS }, thing),
});

export const speedOfLevel = (level: number): number => SPEEDS[level] ?? TOP_SPEED;

export const reachAcross = (slab: Slab, slope: number): number => slab.half / Math.hypot(1, slope);

export const onSlab = (slab: Slab, slope: number, x: number, grace: number): boolean =>
  slab.half > 0 && Math.abs(x - slab.x) <= reachAcross(slab, slope) + grace;

export const slabUnder = (platform: Platform, x: number): Slab =>
  platform.side.half > 0 && Math.abs(x - platform.side.x) < Math.abs(x - platform.main.x)
    ? platform.side
    : platform.main;

export const surfaceAt = (platform: Platform, x: number): number =>
  platform.level + (x - slabUnder(platform, x).x) * platform.slope;

const spanOf = (slab: Slab, slope: number): Span => {
  const half = reachAcross(slab, slope) - EDGE_ROOM;
  return [slab.x - half, slab.x + half];
};

export function spansOf(platform: Platform): readonly Span[] {
  const main = spanOf(platform.main, platform.slope);
  if (platform.side.half === 0) return [main];
  const side = spanOf(platform.side, platform.slope);
  return side[0] < main[0] ? [side, main] : [main, side];
}

export function thingAt(platform: Platform, one: Thing, ahead: number): number {
  if (one.from === one.x) return one.x;
  const done = Math.min(1, Math.max(0, (platform.slide - ahead) / (platform.slide - platform.settle)));
  return one.from + (one.x - one.from) * done * done * (3 - 2 * done);
}
