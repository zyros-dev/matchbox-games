import { heat, seedOf } from './difficulty.ts';

export interface Generator<L> {
  readonly make: (level: number) => L;
}

export interface Rated<L> {
  readonly level: L;
  readonly rating: number;
}

export interface Ask {
  readonly level: number;
  readonly goal: number;
  readonly seed: number;
  readonly within: number;
}

export interface Recipe<L> {
  readonly first: number;
  readonly tries: number;
  readonly triesIfFar: number;
  readonly attempt: (ask: Ask) => Rated<L> | null;
}

const CLOSE = 0.35;
const FAR = 0.7;
const NEVER = 20000;

export class Procedural<L> implements Generator<L> {
  private readonly recipe: Recipe<L>;

  constructor(recipe: Recipe<L>) {
    this.recipe = recipe;
  }

  wanted(level: number): number {
    const { first } = this.recipe;
    return level > first ? 3 + heat(level, first) * 4 : 1 + (4.5 * level) / first;
  }

  best(level: number): Rated<L> {
    const { recipe } = this;
    const goal = this.wanted(level);
    let best: Rated<L> | null = null;
    let off = Infinity;
    for (let k = 0; k < (best ? (off > FAR ? recipe.triesIfFar : recipe.tries) : NEVER) && off > CLOSE; k++) {
      const found = recipe.attempt({ level, goal, seed: seedOf(level, k), within: off });
      if (!found || Math.abs(found.rating - goal) >= off) continue;
      best = found;
      off = Math.abs(found.rating - goal);
    }
    if (!best) throw new Error(`No level ${level} found`);
    return best;
  }

  make(level: number): L {
    return this.best(level).level;
  }
}
