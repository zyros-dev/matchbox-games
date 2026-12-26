import { natural, flag, listOf, record, text, type Out } from '../../engine/read.ts';
import { levelsFrom } from '../../engine/stored.ts';
import data from './levels.json' with { type: 'json' };

const level = record({ entry: natural, rows: listOf(text), stations: text, train: text, loose: flag });

export type Stored = Out<typeof level>;

export const LEVELS: readonly Stored[] = levelsFrom(data, level);
