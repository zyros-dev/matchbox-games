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
export const BOOST_FROM = 3;
export const HIDERS_FROM = 7;
export const TURNS_FROM = 10;
export const FIRST_RUN_AT = 2;
export const SHORTEST_RUN = 3;
const FIRST_RUN_LONG = 4;
const CHAINS = 2;
const GUARDED_FROM = 6;
const RUN_WIDE = 4;
const BOOST_APART = 4;
const BOOST_REACH = 5;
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
  readonly left: number;
  readonly shift: number;
  readonly rest: number;
  readonly chain: number;
  readonly lane: number;
  readonly turned: boolean;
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
  if (index < 40) return { count: 2, width: 2 };
  if (index < 90) return { count: 3, width: 2 };
  return { count: 3, width: 2 + random.int(2) };
}

function harm(random: Rng, parts: number[], above: Floor, index: number): void {
  const allowed: Allowed = (at) => !underOpening(above, at) && solidCount(parts) > SAFE_LEFT;
  if (index >= HIDERS_FROM && (index === HIDERS_FROM || random() < 0.45)) lay(random, parts, HIDER, 2, allowed);
  if (index < SPIKES_FROM) return;
  const { count, width } = spikePatches(random, index);
  for (let n = 0; n < count; n++) lay(random, parts, SPIKE, width, allowed);
}

function guard(random: Rng, parts: number[], above: Floor, gapAt: number, index: number): void {
  if (index < GUARDED_FROM) return;
  for (const at of [around(gapAt - 1), around(gapAt + RUN_WIDE)]) {
    const free = parts[at] === SOLID && !underOpening(above, at) && solidCount(parts) > SAFE_LEFT;
    if (free && random() < 0.45) parts[at] = SPIKE;
  }
}

interface Plan {
  readonly gapAt: number;
  readonly easyAt: number | null;
  readonly left: number;
  readonly shift: number;
  readonly rest: number;
  readonly chain: number;
  readonly lane: number;
  readonly inRun: boolean;
}

const either = (random: Rng): number => (random() < 0.5 ? -1 : 1);

function runLength(random: Rng): number {
  const roll = random();
  if (roll < 0.55) return SHORTEST_RUN;
  if (roll < 0.82) return SHORTEST_RUN + 1;
  return roll < 0.94 ? SHORTEST_RUN + 2 : SHORTEST_RUN + 3;
}

function shiftOf(random: Rng): number {
  const roll = random();
  if (roll < 0.25) return 0;
  return either(random) * (roll < 0.75 ? 1 : 2);
}

function follow(random: Rng, above: Floor): Plan {
  const gapAt = around(above.gapAt + above.shift);
  const left = above.left - 1;
  const chained = !left && above.chain < CHAINS && random() < 0.25;
  const rest = left ? 0 : chained ? 1 : 4 + random.int(3);
  const chain = left ? above.chain : chained ? above.chain + 1 : 0;
  return { gapAt, easyAt: null, left, shift: above.shift, rest, chain, lane: gapAt, inRun: true };
}

function breaker(random: Rng, above: Floor): Plan {
  const gapAt = around(above.gapAt + either(random) * (6 + random.int(3)));
  const { chain, lane } = above;
  return { gapAt, easyAt: null, left: 0, shift: 0, rest: above.rest - 1, chain, lane, inRun: false };
}

function entrance(random: Rng, above: Floor, index: number): Plan {
  const first = index === FIRST_RUN_AT;
  const side = either(random);
  const chained = above.chain > 0;
  const gapAt = chained
    ? around(above.lane + random.int(5) - 2)
    : around(above.gapAt + side * (first ? 4 : 5 + random.int(2)));
  const easyAt = chained || first ? null : around(above.gapAt - side * 4);
  const left = (first ? FIRST_RUN_LONG : runLength(random)) - 1;
  const shift = first ? 0 : shiftOf(random);
  return { gapAt, easyAt, left, shift, rest: 0, chain: above.chain, lane: gapAt, inRun: true };
}

function planOf(random: Rng, above: Floor, index: number): Plan {
  if (above.left > 0) return follow(random, above);
  return above.rest > 0 ? breaker(random, above) : entrance(random, above, index);
}

function turnOf(random: Rng, above: Floor, index: number): number {
  if (index < TURNS_FROM || (above.turned && random() >= 0.3)) return 0;
  return either(random) * (0.5 + random() * 0.45);
}

function boostOf(random: Rng, above: Floor, index: number): boolean {
  if (index === BOOST_FROM) return true;
  return index > BOOST_FROM && index - above.boostAt >= BOOST_APART && random() < 0.5;
}

export function firstFloor(): Floor {
  const parts = Array.from({ length: PARTS }, () => SOLID);
  cut(parts, 3, 4);
  const plan = { gapAt: 3, left: 0, shift: 0, rest: FIRST_RUN_AT - 1, chain: 0, lane: 3 };
  return { index: 0, parts, turn: 0, phase: 0, turned: false, boostAt: 0, angle: 0, ...plan };
}

export function deal(random: Rng, above: Floor): Floor {
  const index = above.index + 1;
  const parts = Array.from({ length: PARTS }, () => SOLID);
  const { easyAt, inRun, ...plan } = planOf(random, above, index);
  cut(parts, plan.gapAt, inRun && index >= 3 ? RUN_WIDE : gapWidth(random, index));
  if (easyAt !== null) cut(parts, easyAt, gapWidth(random, index));
  const turn = inRun ? 0 : turnOf(random, above, index);
  if (!turn && !above.turn) {
    if (easyAt !== null) guard(random, parts, above, plan.gapAt, index);
    harm(random, parts, above, index);
  }
  const fragile = index === FRAGILE_FROM || (index > FRAGILE_FROM && random() < 0.45);
  if (fragile) lay(random, parts, FRAGILE, 3, () => true);
  const boost = boostOf(random, above, index);
  if (boost)
    lay(random, parts, BOOST, 3, (at) => Math.abs(around(at - above.gapAt + PARTS / 2) - PARTS / 2) <= BOOST_REACH);
  return {
    ...plan,
    index,
    parts,
    turn,
    phase: random() * CYCLE,
    turned: above.turned || turn !== 0,
    boostAt: boost ? index : above.boostAt,
    angle: 0,
  };
}
