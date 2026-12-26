import { natural, listOf, number, record, tuple } from '../../engine/read.ts';
import { levelsFrom } from '../../engine/stored.ts';
import data from './levels.json' with { type: 'json' };
import type { Level } from './rules.ts';

const end = natural;

export const LEVELS: readonly Level[] = levelsFrom(
  data,
  record<Level>({
    c: listOf(tuple<[number, number]>(number, number)),
    r: listOf(tuple<[number, number, number]>(end, end, number)),
    f: listOf(end),
    m: natural,
    s: listOf(tuple<[number, number]>(end, natural)),
  }),
);
