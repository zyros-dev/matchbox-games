import { natural, listOf, record, text, type Out } from '../../engine/read.ts';
import { levelsFrom } from '../../engine/stored.ts';
import data from './levels.json' with { type: 'json' };
import { at } from '../../lib/util.ts';
import { readLevel } from './rules.ts';

const layout = record({ swaps: natural, fewest: natural, shelves: listOf(record({ rules: text, books: text })) });

export type Stored = Out<typeof layout>;

export const LEVELS: readonly Stored[] = levelsFrom(data, layout);

export const level = (n: number): ReturnType<typeof readLevel> => readLevel(at(LEVELS, n - 1));
