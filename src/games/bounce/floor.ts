export const PARTS = 16;
export const PART_ANGLE = (Math.PI * 2) / PARTS;
export const GAP = 0;
export const SOLID = 1;
export const SPIKE = 2;
export const FRAGILE = 3;
export const BOOST = 4;
export const HIDER = 5;

export const CYCLE = 2.4;
export const WARN_AT = 1.1;
export const UP_AT = 1.6;

export interface Blueprint {
  readonly parts: number[];
  readonly gapAt: number;
  readonly wide: number;
  readonly turn: number;
  readonly phase: number;
}

export interface Floor extends Blueprint {
  readonly index: number;
  readonly pattern: string;
  readonly tint: number;
  readonly queue: readonly Blueprint[];
  readonly breath: number;
  readonly seen: Readonly<Partial<Record<string, number>>>;
  readonly last: string;
  readonly boostAt: number;
  angle: number;
}

export type Lift = 'down' | 'warn' | 'up';

export const around = (part: number): number => ((part % PARTS) + PARTS) % PARTS;

export function liftOf(floor: Floor, time: number): Lift {
  const at = (time + floor.phase) % CYCLE;
  if (at < WARN_AT) return 'down';
  return at < UP_AT ? 'warn' : 'up';
}

export const harmful = (part: number | undefined): boolean => part === SPIKE || part === HIDER;

export const opening = (part: number | undefined): boolean => part === GAP || part === FRAGILE;

export const underOpening = (above: readonly number[], part: number): boolean =>
  opening(above[around(part - 1)]) || opening(above[around(part)]) || opening(above[around(part + 1)]);
