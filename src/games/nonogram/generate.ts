import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { rng } from '../../lib/rng.ts';
import { pattern } from './patterns.ts';
import { PICTURES, type Picture } from './pictures.ts';
import { rate } from './solver.ts';
import type { Level } from './rules.ts';

const NEAR = 0.9;
const REST = 45;
const LARGEST = 8;

const mirrored = (rows: readonly string[]): string[] => rows.map((r) => Array.from(r).reverse().join(''));

const shifted = (rows: readonly string[]): string[] => [
  ...rows.map((r) => '.' + r),
  '.'.repeat((rows[0] ?? '').length + 1),
];

function variants({ name, rows }: Picture): Level[] {
  const small = rows.length < LARGEST && (rows[0] ?? '').length < LARGEST;
  const all = [rows, mirrored(rows), ...(small ? [shifted(rows)] : [])];
  const unique = new Map(all.map((r) => [r.join('/'), r]));
  return [...unique.values()].map((r) => ({ w: (r[0] ?? '').length, s: r.join(''), name }));
}

let pool: readonly Rated<Level>[] | null = null;

export function pictures(): readonly Rated<Level>[] {
  pool ??= PICTURES.flatMap(variants).flatMap((level) => {
    const rating = rate(level);
    return rating === null ? [] : [{ level, rating }];
  });
  return pool;
}

export const isPatternLevel = (level: number): boolean =>
  level > 6 && (level % 4 === 0 || (level > 120 && level % 2 === 0));

class Album {
  private readonly picks: (Rated<Level> | null)[] = [];
  private readonly used = new Map<string, number>();

  at(level: number, wanted: (level: number) => number): Rated<Level> | null {
    while (this.picks.length < level) this.picks.push(this.choose(this.picks.length + 1, wanted));
    return this.picks[level - 1] ?? null;
  }

  private choose(level: number, wanted: (level: number) => number): Rated<Level> | null {
    if (isPatternLevel(level)) return null;
    const goal = wanted(level);
    let best: Rated<Level> | null = null;
    let cost = Infinity;
    for (const picture of pictures()) {
      const last = this.used.get(picture.level.name);
      const tired = last === undefined ? 0 : Math.max(0, REST - (level - last)) / 12;
      const next = Math.abs(picture.rating - goal) + tired;
      if (next >= cost) continue;
      best = picture;
      cost = next;
    }
    if (!best || Math.abs(best.rating - goal) > NEAR) return null;
    this.used.set(best.level.name, level);
    return best;
  }
}

class NonogramRecipe implements Recipe<Level> {
  readonly first = 40;
  readonly tries = 60;
  readonly triesIfFar = 300;
  private readonly album = new Album();

  attempt({ level, goal, seed }: Ask): Rated<Level> | null {
    const picture = this.album.at(level, (n) => generator.wanted(n));
    if (picture) return picture;
    const made = pattern(rng(seed), goal);
    const rating = rate(made);
    return rating === null ? null : { level: made, rating };
  }
}

export const generator = new Procedural<Level>(new NonogramRecipe());
