import { natural, listOf, record, text, type Out } from '../../engine/read.ts';
import { levelsFrom } from '../../engine/stored.ts';
import data from './levels.json' with { type: 'json' };

const level = record({ map: listOf(text), items: text, turns: natural, best: natural });

export type Level = Out<typeof level>;

export const LEVELS: readonly Level[] = levelsFrom(data, level);
