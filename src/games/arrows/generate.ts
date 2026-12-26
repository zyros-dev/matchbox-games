import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { orient } from './orient.ts';
import { partition, type Shape } from './partition.ts';
import { rating } from './rate.ts';
import { freeArrows, type Board } from './rules.ts';

const TEACHING = 10;
const MOST_FREE = 5;

interface Step extends Shape {
  readonly below: number;
}

const STEPS: readonly Step[] = [
  { below: 1.3, w: 4, h: 4, longest: 4, bends: 1 },
  { below: 1.6, w: 4, h: 5, longest: 4, bends: 1 },
  { below: 2, w: 5, h: 5, longest: 5, bends: 1 },
  { below: 2.7, w: 5, h: 7, longest: 6, bends: 1 },
  { below: 3.4, w: 6, h: 8, longest: 7, bends: 1 },
  { below: 4.2, w: 7, h: 9, longest: 7, bends: 1 },
  { below: 5.2, w: 8, h: 10, longest: 8, bends: 1 },
  { below: 6, w: 8, h: 10, longest: 7, bends: 1 },
  { below: 99, w: 8, h: 10, longest: 5, bends: 0.7 },
];

export function lay(shape: Shape, seed: number): Board {
  const random = rng(seed);
  return orient(shape.w, shape.h, partition(shape, random), random);
}

class ArrowsRecipe implements Recipe<Board> {
  readonly first = 40;
  readonly tries = 60;
  readonly triesIfFar = 200;

  attempt({ level: number, goal, seed }: Ask): Rated<Board> | null {
    const step = STEPS.find((s) => goal < s.below) ?? at(STEPS, STEPS.length - 1);
    const board = lay(step, seed);
    if (board.arrows.length < 3) return null;
    if (number > TEACHING && freeArrows(board, new Set()).length > MOST_FREE) return null;
    return { level: board, rating: rating(board) };
  }
}

export const generator = new Procedural(new ArrowsRecipe());
