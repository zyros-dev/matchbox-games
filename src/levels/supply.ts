import { at } from '../lib/util.ts';
import type { Background } from './background.ts';
import type { Generator } from './generator.ts';

export interface LevelSupply {
  readonly count: number;
  readonly ready: (level: number) => boolean;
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

const KEEP = 6;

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
