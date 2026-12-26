import { natural, listOf, number, oneOf, record } from '../../engine/read.ts';
import { levelsFrom } from '../../engine/stored.ts';
import data from './levels.json' with { type: 'json' };
import { levelFrom, OPS, type Level } from './rules.ts';

export const LEVELS = levelsFrom(
  data,
  record({ marbles: listOf(natural), stamps: listOf(oneOf(...OPS)), wanted: listOf(natural), difficulty: number }),
);

export const FIXED: readonly Level[] = LEVELS.map((l) => levelFrom(l.marbles, l.stamps, l.wanted));
