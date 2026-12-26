/** Where a game's levels come from. The frame only needs `LevelSupply`, the game also `get`. */
import { at } from '../lib/util.ts';
import type { Background } from './background.ts';
import type { Generator } from './generator.ts';

export interface LevelSupply {
  /** Infinity when they never end. */
  readonly count: number;
  /** Can `level` start at once? */
  readonly ready: (level: number) => boolean;
  /** Settles when it can. Never rejects. */
  readonly prepare: (level: number) => Promise<void>;
}

export interface LevelSource<L> extends LevelSupply {
  readonly get: (level: number) => L;
}

export class FixedLevels<L> implements LevelSource<L> {
  private readonly list: readonly L[];

  constructor(list: readonly L[]) {
    this.list = list;
  }

  get count(): number {
    return this.list.length;
  }

  ready(): boolean {
    return true;
  }

  prepare(): Promise<void> {
    return Promise.resolve();
  }

  get(level: number): L {
    return at(this.list, level - 1);
  }
}

/** Made levels kept in memory: the one being played, the next one and a few before. */
const KEEP = 6;

/** The fixed levels first, then made ones without end. The next one is made while this one is being played. */
export class EndlessLevels<L> implements LevelSource<L> {
  readonly count = Infinity;
  private readonly fixed: readonly L[];
  private readonly generator: Generator<L>;
  private readonly background: Background<L>;
  private readonly made = new Map<number, L>();
  private readonly coming = new Map<number, Promise<void>>();

  constructor(fixed: readonly L[], generator: Generator<L>, background: Background<L>) {
    this.fixed = fixed;
    this.generator = generator;
    this.background = background;
  }

  ready(level: number): boolean {
    return level <= this.fixed.length || this.made.has(level);
  }

  prepare(level: number): Promise<void> {
    if (this.ready(level)) return Promise.resolve();
    const before = this.coming.get(level);
    if (before) return before;
    const coming = this.background
      .make(level)
      // Without a worker the page makes the level itself.
      .catch(() => this.generator.make(level))
      .then((made) => {
        this.keep(level, made);
        this.coming.delete(level);
      });
    this.coming.set(level, coming);
    return coming;
  }

  get(level: number): L {
    if (level <= this.fixed.length) return at(this.fixed, level - 1);
    const made = this.made.get(level) ?? this.generator.make(level);
    this.keep(level, made);
    return made;
  }

  private keep(level: number, made: L): void {
    this.made.delete(level);
    this.made.set(level, made);
    for (const oldest of this.made.keys()) if (this.made.size > KEEP) this.made.delete(oldest);
  }
}
