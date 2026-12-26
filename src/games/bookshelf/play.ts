import { at } from '../../lib/util.ts';
import { isLit, replay, swapped, type Level, type Swap } from './rules.ts';
import { read, type State } from './save.ts';
import { best } from './solver.ts';

export class Play {
  readonly level: Level;
  private past: Swap[];
  private books: number[];

  constructor(level: Level, saved: unknown) {
    this.level = level;
    this.past = read(saved, level)?.past ?? [];
    this.books = replay(level, this.past);
  }

  get order(): number[] {
    return this.books;
  }

  get moves(): number {
    return this.past.length;
  }

  get left(): number {
    return this.level.swaps - this.past.length;
  }

  get state(): State {
    return { past: this.past };
  }

  get lit(): readonly boolean[] {
    return this.level.shelves.map((shelf) => isLit(this.level, this.books, shelf));
  }

  isChained(place: number): boolean {
    return at(this.level.books, at(this.books, place)).fixed;
  }

  swap(swap: Swap): void {
    this.past = [...this.past, swap];
    this.books = swapped(this.books, swap);
  }

  undo(): Swap | null {
    const last = this.past.at(-1);
    if (!last) return null;
    this.past = this.past.slice(0, -1);
    this.books = swapped(this.books, last);
    return last;
  }

  next(): Swap | null {
    return best(this.level, this.books, this.left)?.swap ?? null;
  }
}
