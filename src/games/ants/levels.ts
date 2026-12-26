import { natural, listOf, record, text, type Out } from '../../engine/read.ts';
import { levelsFrom } from '../../engine/stored.ts';
import data from './levels.json' with { type: 'json' };

const level = record({ digs: natural, rows: listOf(text) });

export type Stored = Out<typeof level>;

export const LEVELS: readonly Stored[] = levelsFrom(data, level);
