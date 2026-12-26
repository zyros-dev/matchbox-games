/** The forty nights, in order. Every night has exactly one answer. */
import { at } from '../../lib/util.ts';
import type { Night } from './night.ts';
import { EARLY } from './nights-early.ts';
import { LATE } from './nights-late.ts';

export const NIGHTS: readonly Night[] = [...EARLY, ...LATE];

export const nightOf = (level: number): Night => at(NIGHTS, level - 1);
