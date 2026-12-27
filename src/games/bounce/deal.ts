import type { Rng } from '../../lib/rng.ts';

export const PARTS = 16;
export const PART_ANGLE = (Math.PI * 2) / PARTS;
export const GAP = 0;
export const SOLID = 1;
export const SPIKE = 2;
export const FRAGILE = 3;
export const BOOST = 4;
export const HIDER = 5;

export const SPIKES_FROM = 2;
export const FRAGILE_FROM = 4;
export const BOOST_FROM = 5;
export const HIDERS_FROM = 7;
export const TURNS_FROM = 10;
export const SHAFT_FROM = 12;
const SHAFT_LONG = 4;
const SHAFT_APART = 9;
const BOOST_APART = 7;
const SAFE_LEFT = 4;

export const CYCLE = 2.4;
export const WARN_AT = 1.1;
export const UP_AT = 1.6;

export interface Floor {
  readonly index: number;
  readonly parts: number[];
  readonly gapAt: number;
  readonly turn: number;
  readonly phase: number;
  readonly shaft: number;
  readonly shaftAt: number;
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

function cut(parts: number[], from: number, width: number): void {
  for (let i = 0; i < width; i++) parts[around(from + i)] = GAP;
}

function gapWidth(random: Rng, index: number): number {
  if (index < 3) return 4;
  if (index < 16) return 3;
  return 2 + random.int(2);
}

const opening = (part: number | undefined): boolean => part === GAP || part === FRAGILE;

const underOpening = (above: Floor, part: number): boolean =>
  [part - 1, part, part + 1].some((p) => opening(above.parts[around(p)]));

type Allowed = (at: number) => boolean;

function lay(random: Rng, parts: number[], kind: number, width: number, allowed: Allowed): void {
  const from = random.int(PARTS);
  const free = (at: number): boolean => parts[at] === SOLID && allowed(at);
  for (let shift = 0; shift < PARTS; shift++) {
    const start = around(from + shift);
    if (!free(start)) continue;
    for (let i = 0; i < width && free(around(start + i)); i++) parts[around(start + i)] = kind;
    return;
  }
}

const solidCount = (parts: readonly number[]): number => parts.filter((p) => p === SOLID).length;

function spikePatches(random: Rng, index: number): { count: number; width: number } {
  if (index < 6) return { count: 1 + random.int(2), width: 1 };
  if (index < 14) return { count: 2, width: 1 + random.int(2) };
  if (index < 40) return { count: 2, width: 2 + random.int(2) };
  return { count: 3, width: 2 + random.int(2) };
}

function harm(random: Rng, parts: number[], above: Floor, index: number): void {
  const allowed: Allowed = (at) => !underOpening(above, at) && solidCount(parts) > SAFE_LEFT;
  if (index >= HIDERS_FROM && (index === HIDERS_FROM || random() < 0.45)) lay(random, parts, HIDER, 2, allowed);
  if (index < SPIKES_FROM) return;
  const { count, width } = spikePatches(random, index);
  for (let n = 0; n < count; n++) lay(random, parts, SPIKE, width, allowed);
}

function turnOf(random: Rng, index: number): number {
  const turns = index === TURNS_FROM || (index > TURNS_FROM && random() < 0.16);
  if (!turns) return 0;
  return (random() < 0.5 ? -1 : 1) * (0.5 + random() * 0.45);
}

function shaftOf(random: Rng, above: Floor, index: number): number {
  if (above.shaft > 0) return above.shaft - 1;
  if (index === SHAFT_FROM) return SHAFT_LONG;
  const ready = index > SHAFT_FROM && index - above.shaftAt >= SHAFT_APART;
  return ready && random() < 0.16 ? SHAFT_LONG : 0;
}

function boostOf(random: Rng, above: Floor, index: number): boolean {
  if (index === BOOST_FROM) return true;
  return index > BOOST_FROM && index - above.boostAt >= BOOST_APART && random() < 0.3;
}

export function firstFloor(): Floor {
  const parts = Array.from({ length: PARTS }, () => SOLID);
  cut(parts, 3, 4);
  return { index: 0, parts, gapAt: 3, turn: 0, phase: 0, shaft: 0, shaftAt: 0, boostAt: 0, angle: 0 };
}

export function deal(random: Rng, above: Floor): Floor {
  const index = above.index + 1;
  const parts = Array.from({ length: PARTS }, () => SOLID);
  const shaft = shaftOf(random, above, index);
  const straight = shaft > 0 && above.shaft > 0;
  const gapAt = straight || random() < 0.1 ? above.gapAt : around(above.gapAt + 4 + random.int(9));
  cut(parts, gapAt, shaft > 0 ? 3 : gapWidth(random, index));
  const turn = shaft > 0 ? 0 : turnOf(random, index);
  if (!turn && !above.turn) harm(random, parts, above, index);
  const fragile = index === FRAGILE_FROM || (index > FRAGILE_FROM && random() < 0.45);
  if (fragile) lay(random, parts, FRAGILE, 3, () => true);
  const boost = boostOf(random, above, index);
  if (boost) lay(random, parts, BOOST, 2, () => true);
  return {
    index,
    parts,
    gapAt,
    turn,
    phase: random() * CYCLE,
    shaft,
    shaftAt: shaft > 0 ? index : above.shaftAt,
    boostAt: boost ? index : above.boostAt,
    angle: 0,
  };
}
