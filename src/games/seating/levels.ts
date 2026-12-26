import { natural, int, listOf, oneOf, record, text } from '../../engine/read.ts';
import { levelsFrom } from '../../engine/stored.ts';
import data from './levels.json' with { type: 'json' };
import { RULE, type Kind, type Level, type Rule } from './rules.ts';

const rule = record<Rule>({ g: natural, k: oneOf(...(Object.keys(RULE) as Kind[])), x: int(-1), y: int(-1) });

export const LEVELS: readonly Level[] = levelsFrom(
  data,
  record<Level>({ c: natural, g: listOf(text), sol: listOf(natural), fix: natural, r: listOf(rule) }),
);
