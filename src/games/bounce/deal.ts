import type { Rng } from '../../lib/rng.ts';

export const PARTS = 16;
export const PART_ANGLE = (Math.PI * 2) / PARTS;
export const GAP = 0;
export const SOLID = 1;
export const SPIKE = 2;
export const SPIKES_FROM = 4;
export const TURNS_FROM = 22;
export const CRUMBLES_FROM = 40;

export interface Floor {
  readonly index: number;
  readonly parts: readonly number[];
  readonly gapAt: number;
  readonly turn: number;
  readonly crumbles: boolean;
  angle: number;
  broken: boolean;
}

const around = (part: number): number => ((part % PARTS) + PARTS) % PARTS;

function cut(parts: number[], from: number, width: number): void {
  for (let i = 0; i < width; i++) parts[around(from + i)] = GAP;
}

function gapWidth(random: Rng, index: number): number {
  if (index < 8) return 4;
  if (index < 30) return 3;
  return 2 + random.int(2);
}

function gapStart(random: Rng, above: Floor): number {
  if (random() < 0.18) return above.gapAt;
  return around(above.gapAt + 4 + random.int(9));
}

const underGap = (above: Floor, part: number): boolean =>
  [part - 1, part, part + 1].some((p) => above.parts[around(p)] === GAP);

function patch(random: Rng, index: number): { count: number; width: number } {
  if (index < 12) return { count: 1, width: 1 };
  if (index < 16) return { count: 1 + random.int(2), width: 1 };
  if (index < 35) return { count: 1 + random.int(2), width: 1 + random.int(2) };
  if (index < 60) return { count: 2, width: 1 + random.int(3) };
  return { count: 2 + random.int(2), width: 2 + random.int(2) };
}

function arm(random: Rng, parts: number[], above: Floor, index: number): void {
  const { count, width } = patch(random, index);
  for (let n = 0; n < count; n++) {
    const from = random.int(PARTS);
    for (let i = 0; i < width; i++) {
      const at = around(from + i);
      const safe = parts.filter((p) => p === SOLID).length;
      if (safe > 4 && parts[at] === SOLID && !underGap(above, at)) parts[at] = SPIKE;
    }
  }
}

function turnOf(random: Rng, index: number): number {
  const turns = index === TURNS_FROM || (index > TURNS_FROM && random() < 0.24);
  if (!turns) return 0;
  return (random() < 0.5 ? -1 : 1) * (0.35 + random() * 0.35);
}

export function firstFloor(): Floor {
  const parts = Array.from({ length: PARTS }, () => SOLID);
  cut(parts, 3, 4);
  return { index: 0, parts, gapAt: 3, turn: 0, crumbles: false, angle: 0, broken: false };
}

export function deal(random: Rng, above: Floor): Floor {
  const index = above.index + 1;
  const parts = Array.from({ length: PARTS }, () => SOLID);
  const gapAt = gapStart(random, above);
  cut(parts, gapAt, gapWidth(random, index));
  if (index < 16 && random() < 0.3) cut(parts, gapAt + 8, 3);
  const turn = turnOf(random, index);
  const crumbles = !turn && (index === CRUMBLES_FROM || (index > CRUMBLES_FROM && random() < 0.22));
  const calm = turn !== 0 || above.turn !== 0 || above.crumbles;
  if (index >= SPIKES_FROM && !calm) arm(random, parts, above, index);
  return { index, parts, gapAt, turn, crumbles, angle: 0, broken: false };
}
