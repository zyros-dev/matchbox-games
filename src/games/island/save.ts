import { isRecord } from '../../lib/util.ts';
import type { Level } from './levels.ts';
import { allowed, boardOf, kindsOf, readMap } from './rules.ts';

export interface State {
  placed: number[];
}

export function read(v: unknown, data: Level): State | null {
  if (!isRecord(v) || !Array.isArray(v['placed'])) return null;
  const m = readMap(data.map);
  const tiles = kindsOf(data.tiles);
  const placed: number[] = [];
  for (const i of v['placed']) {
    const t = tiles[placed.length];
    if (!t || typeof i !== 'number' || !allowed(m, boardOf(m, tiles, placed), i, t)) return null;
    placed.push(i);
  }
  return { placed };
}
