import { funnel, fork, halfMoons, shaft, zigzag } from './lines.ts';
import type { Pattern } from './shapes.ts';
import { blinkers, carousel, glassStack, spikeStairs, staircase, windows } from './stairs.ts';

export const PATTERNS: readonly Pattern[] = [
  staircase,
  spikeStairs,
  shaft,
  zigzag,
  halfMoons,
  windows,
  glassStack,
  funnel,
  fork,
  carousel,
  blinkers,
];

export const OPENING_ACT: readonly Pattern[] = [staircase, glassStack, blinkers, spikeStairs, carousel];
