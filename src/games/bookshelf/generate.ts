import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { deal, planOf } from './deal.ts';
import { Arranger, Player, swapsTo } from './fast.ts';
import { LEVELS, type Stored } from './levels.ts';
import { isWon, replay, writeLevel, type Level, type Swap } from './rules.ts';

const SCALE = 0.625;
const MOST = 7;
const BUDGET = 60_000;
const LUCKY = 0.04;
const ROOM = 0.6;

export const rate = (player: Player, games: number, budget: number): number =>
  Math.round(player.trouble(games, budget) * SCALE * 1000) / 1000;

const leastFor = (goal: number): number => (goal > 4.6 ? 5 : goal > 3.6 ? 4 : 3);

function shortest(level: Level, least: number, most: number): Swap[] | null {
  const arranger = new Arranger(level, BUDGET);
  if (arranger.arrange(least - 1)) return null;
  for (let max = least; max <= most && !arranger.spent; max++) {
    const from = arranger.arrange(max);
    if (from) return swapsTo(from);
  }
  return null;
}

function tagsMatter(level: Level): boolean {
  return level.shelves.every((shelf, i) => {
    const row = level.books.slice(shelf.at, shelf.at + shelf.size);
    return shelf.rules.every((rule) => {
      if (rule.test(row) >= 0) return true;
      const rules = shelf.rules.filter((r) => r !== rule);
      const shelves = level.shelves.map((s, j) => (j === i ? { ...s, rules } : s));
      return new Arranger({ ...level, shelves }, BUDGET).arrange(level.min - 1) !== null;
    });
  });
}

function chainsMatter(level: Level): boolean {
  return level.books
    .filter((b) => b.fixed)
    .every((book) => {
      const books = level.books.map((b) => (b === book ? { ...b, fixed: false } : b));
      const moved = (from: readonly number[]): boolean => {
        const there = level.books[from[book.id] ?? book.id];
        return there?.c !== book.c || there.h !== book.h || there.n !== book.n;
      };
      return new Arranger({ ...level, books }, BUDGET).arrange(level.min, moved) !== null;
    });
}

class BookshelfRecipe implements Recipe<Stored> {
  readonly first = LEVELS.length;
  readonly tries = 14;
  readonly triesIfFar = 40;

  attempt({ level, goal, seed, within }: Ask): Rated<Stored> | null {
    const plan = planOf(level, goal);
    const layout = deal(plan, seed);
    const most = MOST;
    const way = shortest({ ...layout, swaps: 0, min: 0 }, leastFor(goal), most);
    if (!way) return null;
    const made: Level = { ...layout, swaps: way.length + 1, min: way.length };
    const player = new Player(made);
    if (player.luck(200) > LUCKY) return null;
    if (within < Infinity && Math.abs(rate(player, 4, 900) - goal) > within + ROOM) return null;
    const rating = rate(player, 12, 4000);
    if (Math.abs(rating - goal) >= within) return null;
    if (!tagsMatter(made) || !chainsMatter(made) || !isWon(made, replay(made, way))) return null;
    return { level: writeLevel(made), rating };
  }
}

export const generator = new Procedural(new BookshelfRecipe());
