import type { Rng } from '../../lib/rng.ts';
import { GAP, PARTS, SOLID, around, type Blueprint } from './floor.ts';

export interface Pattern {
  readonly name: string;
  readonly run: boolean;
  readonly weight: number;
  readonly build: (random: Rng, hard: number) => Blueprint[];
}

export type Span = readonly [from: number, wide: number, kind: number];

interface Extra {
  readonly turn?: number;
  readonly phase?: number;
}

export function shape(gapAt: number, wide: number, spans: readonly Span[] = [], extra: Extra = {}): Blueprint {
  const parts = Array.from({ length: PARTS }, () => SOLID);
  for (const [from, length, kind] of spans) for (let i = 0; i < length; i++) parts[around(from + i)] = kind;
  for (let i = 0; i < wide; i++) parts[around(gapAt + i)] = GAP;
  return { parts, gapAt: around(gapAt), wide, turn: extra.turn ?? 0, phase: extra.phase ?? 0 };
}

export const rows = <T>(count: number, row: (k: number) => T): T[] => Array.from({ length: count }, (_, k) => row(k));

export const grade = (list: readonly [number, number, number, number], hard: number): number =>
  list[Math.max(0, Math.min(3, hard))] ?? list[0];

export function oriented(floor: Blueprint, start: number, way: number): Blueprint {
  const parts = Array.from({ length: PARTS }, () => SOLID);
  floor.parts.forEach((part, i) => {
    parts[around(start + way * i)] = part;
  });
  const gapAt = way > 0 ? start + floor.gapAt : start - floor.gapAt - floor.wide + 1;
  return { ...floor, parts, gapAt: around(gapAt), turn: floor.turn * way };
}
