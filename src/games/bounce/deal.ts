import type { Rng } from '../../lib/rng.ts';
import {
  BOOST,
  CYCLE,
  FRAGILE,
  HIDER,
  PARTS,
  SOLID,
  SPIKE,
  around,
  harmful,
  underOpening,
  type Blueprint,
  type Floor,
} from './floor.ts';
import { OPENING_ACT, PATTERNS } from './patterns.ts';
import { staircase } from './stairs.ts';
import { oriented, shape, type Pattern } from './shapes.ts';

export const BOOST_FROM = 3;
const BOOST_APART = 4;
const BOOST_REACH = 5;
const SPIKES_FROM = 2;
const HIDERS_FROM = 9;
const FRAGILE_FROM = 9;
const SAFE_LEFT = 4;
const TINTS = 4;
const HARDEST = 3;
const CALM = 'calm';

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

function spikePatches(index: number): { count: number; width: number } {
  if (index < 14) return { count: 2, width: 2 };
  if (index < 40) return { count: 3, width: 2 };
  if (index < 90) return { count: 3, width: 3 };
  return { count: 4, width: 3 };
}

function roughen(random: Rng, parts: number[], above: Floor, index: number): void {
  const allowed: Allowed = (at) => !underOpening(above.parts, at) && solidCount(parts) > SAFE_LEFT;
  if (index >= HIDERS_FROM && random() < 0.3) lay(random, parts, HIDER, 2, allowed);
  if (index >= SPIKES_FROM) {
    const { count, width } = spikePatches(index);
    for (let n = 0; n < count; n++) lay(random, parts, SPIKE, width, allowed);
  }
  if (index >= FRAGILE_FROM && random() < 0.25) lay(random, parts, FRAGILE, 3, () => true);
}

const either = (random: Rng): number => (random() < 0.5 ? -1 : 1);

function middleOf(floor: Blueprint): number {
  return floor.gapAt + Math.floor(floor.wide / 2);
}

function breather(random: Rng, above: Floor, index: number): Blueprint {
  const wide = index < 3 ? 4 : 3;
  const at = middleOf(above) + either(random) * (6 + random.int(3)) - Math.floor(wide / 2);
  const floor = shape(at, wide, [], { phase: random() * CYCLE });
  if (!above.turn) roughen(random, floor.parts, above, index);
  return floor;
}

const playedBefore = (above: Floor): number =>
  Object.values(above.seen).reduce<number>((sum, times) => sum + (times ?? 0), 0);

function choose(random: Rng, above: Floor): Pattern {
  const scripted = OPENING_ACT[playedBefore(above)];
  if (scripted) return scripted;
  const lastRan = PATTERNS.find((p) => p.name === above.last)?.run ?? false;
  const open = PATTERNS.filter((p) => p.name !== above.last && (lastRan || p.run));
  let ticket = random() * open.reduce((sum, p) => sum + p.weight, 0);
  return open.find((p) => (ticket -= p.weight) < 0) ?? staircase;
}

interface Course {
  readonly floor: Blueprint;
  readonly pattern: string;
  readonly tint: number;
  readonly queue: readonly Blueprint[];
  readonly breath: number;
  readonly seen: Floor['seen'];
  readonly last: string;
}

function begin(random: Rng, above: Floor): Course {
  const pattern = choose(random, above);
  const times = above.seen[pattern.name] ?? 0;
  const way = either(random);
  const start = middleOf(above);
  const [floor = shape(start, 3), ...queue] = pattern
    .build(random, Math.min(HARDEST, times))
    .map((f) => oriented(f, start, way));
  return {
    floor,
    pattern: pattern.name,
    tint: 1 + (playedBefore(above) % TINTS),
    queue,
    breath: 0,
    seen: { ...above.seen, [pattern.name]: times + 1 },
    last: pattern.name,
  };
}

function next(random: Rng, above: Floor, index: number): Course {
  const { seen, last, tint } = above;
  const [floor, ...queue] = above.queue;
  if (floor) return { floor, pattern: above.pattern, tint, queue, breath: 0, seen, last };
  const resting = above.pattern !== CALM;
  if (!resting && !above.breath) return begin(random, above);
  const breath = resting ? (index > 20 && random() < 0.3 ? 1 : 0) : above.breath - 1;
  return { floor: breather(random, above, index), pattern: CALM, tint: 0, queue: [], breath, seen, last };
}

function clearWay(parts: number[], above: Floor, turns: boolean): void {
  for (let at = 0; at < PARTS; at++)
    if (harmful(parts[at]) && (turns || underOpening(above.parts, at))) parts[at] = SOLID;
}

function multiplier(random: Rng, parts: number[], above: Floor, index: number): boolean {
  const due = index - above.boostAt >= BOOST_APART && random() < 0.5;
  if (index !== BOOST_FROM && !(index > BOOST_FROM && due)) return false;
  const near: Allowed = (at) => Math.abs(around(at - middleOf(above) + PARTS / 2) - PARTS / 2) <= BOOST_REACH;
  lay(random, parts, BOOST, 3, near);
  return true;
}

export function firstFloor(): Floor {
  const start = shape(3, 4);
  return { ...start, index: 0, pattern: CALM, tint: 0, queue: [], breath: 0, seen: {}, last: '', boostAt: 0, angle: 0 };
}

export function deal(random: Rng, above: Floor): Floor {
  const index = above.index + 1;
  const { floor, ...course } = next(random, above, index);
  const parts = [...floor.parts];
  clearWay(parts, above, Boolean(floor.turn || above.turn));
  const boost = parts.includes(BOOST) || multiplier(random, parts, above, index);
  return { ...floor, ...course, parts, index, boostAt: boost ? index : above.boostAt, angle: 0 };
}
