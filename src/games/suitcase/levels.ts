import { at } from '../../lib/util.ts';
import { natural, flag, listOf, record, text, type Out } from '../../engine/read.ts';
import { levelsFrom } from '../../engine/stored.ts';
import data from './levels.json' with { type: 'json' };
import trips from './trips.json' with { type: 'json' };

const thing = record({ id: text, r0: natural, r: natural, x: natural, y: natural });

const level = record({ rows: listOf(text), hinge: natural, upright: flag, wet: flag, things: listOf(thing) });

export type Level = Out<typeof level>;

export const LEVELS: readonly Level[] = levelsFrom(data, level);

export const TRIPS: readonly string[] = levelsFrom(trips, text);

export function trip(n: number): { readonly city: string; readonly scene: string } {
  const s = at(TRIPS, (n - 1) % TRIPS.length);
  const k = s.lastIndexOf(' ');
  return { city: s.slice(0, k), scene: s.slice(k + 1) };
}
