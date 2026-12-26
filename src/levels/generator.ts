/** Makes levels from their number. A game brings a `Recipe`, `Procedural` does the searching. */
import { heat, seedOf } from './difficulty.ts';

export interface Generator<L> {
  /** The same number always gives the same level. */
  readonly make: (level: number) => L;
}

export interface Rated<L> {
  readonly level: L;
  readonly rating: number;
}

export interface Ask {
  readonly level: number;
  /** The wanted rating. */
  readonly goal: number;
  readonly seed: number;
  /** Only a level closer to the goal than this is of use. A quick look can rule out the rest. */
  readonly within: number;
}

/** What a game knows about its own levels: how to lay one out, rate it and make sure that it can be solved. */
export interface Recipe<L> {
  /** How many fixed levels come before the made ones. */
  readonly first: number;
  /** Seeds to try for a level, and how many when nothing came near. */
  readonly tries: number;
  readonly triesIfFar: number;
  /** One level from one seed, proved to have a solution, or null. No clock and no Math.random in here. */
  readonly attempt: (ask: Ask) => Rated<L> | null;
}

/** Close enough to stop. */
const CLOSE = 0.35;
/** Further off than this is far. */
const FAR = 0.7;
/** A recipe that finds nothing at all in this many seeds is broken. */
const NEVER = 20000;

export class Procedural<L> implements Generator<L> {
  private readonly recipe: Recipe<L>;

  constructor(recipe: Recipe<L>) {
    this.recipe = recipe;
  }

  /** Between 3 and 7, up and down all the time (owner). */
  wanted(level: number): number {
    return 3 + heat(level, this.recipe.first) * 4;
  }

  /** The try that comes closest to the wanted rating. */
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
