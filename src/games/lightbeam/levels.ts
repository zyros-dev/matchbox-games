import { natural, listOf, number, record, text, tuple, type Out } from '../../engine/read.ts';
import { levelsFrom } from '../../engine/stored.ts';
import data from './levels.json' with { type: 'json' };

const level = record({
  mirrors: natural,
  difficulty: number,
  rows: listOf(text),
  bolted: listOf(tuple<[number, number]>(natural, natural)),
});

export type Level = Out<typeof level>;

export const LEVELS: readonly Level[] = levelsFrom(data, level);
