import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { careless } from './player.ts';
import { carve, sprinkle, trim, widen, type Plan, type Special } from './carve.ts';
import { graphOf, neverStuck, replay, type Level, type Maze } from './rules.ts';
import { Solver } from './solver.ts';

export const FIRST = 40;
export const TURN_FROM = 17;
export const ARROW_FROM = 27;

const MOST_FLOOR = 62;
const MIXES: readonly (readonly Special[])[] = [['turn'], [], ['arrow'], ['turn', 'arrow'], []];

export function specialsOf(level: number): readonly Special[] {
  if (level < TURN_FROM) return [];
  if (level < ARROW_FROM) return level % 4 === 0 ? [] : ['turn'];
  if (level < ARROW_FROM + 6) return ['arrow'];
  return at(MIXES, Math.floor((level - ARROW_FROM - 6) / 10) % MIXES.length);
}

const SIZES: readonly (readonly [goal: number, w: number, h: number, runs: number])[] = [
  [1.3, 4, 4, 3],
  [1.8, 4, 5, 4],
  [2.4, 5, 5, 6],
  [3.2, 6, 6, 10],
  [4.2, 6, 7, 14],
  [5.2, 7, 8, 20],
  [6, 8, 8, 26],
  [Infinity, 8, 9, 36],
];

export function planOf(level: number, goal: number, random: Rng): Plan {
  const i = SIZES.findIndex(([upTo]) => goal <= upTo);
  const [, w, h, runs] = at(
    SIZES,
    Math.max(0, Math.min(SIZES.length - 1, i + (random.int(3) === 0 && level > 8 ? random.int(3) - 1 : 0))),
  );
  const winding = level <= 8 || (goal < 3 && random.int(2) === 0);
  return {
    w,
    h,
    runs: runs + random.int(5) - 2,
    winding,
    rooms: winding || goal < 4 ? 0 : random.int(3),
    specials: specialsOf(level),
  };
}

export function rate(maze: Maze, par: number): number {
  const score = 0.62 * Math.log2(careless(maze)) + 0.75 * Math.log2(par) - 0.9;
  return Math.round(score * 100) / 100;
}

class MazeRecipe implements Recipe<Level> {
  readonly first = FIRST;
  readonly tries = 40;
  readonly triesIfFar = 300;

  attempt({ level, goal, seed, within }: Ask): Rated<Level> | null {
    const random = rng(seed);
    const plan = planOf(level, goal, random);
    let maze = carve(plan, random);
    if (!maze || !neverStuck(maze)) return null;
    maze = widen(maze, plan.rooms, random);
    const sprinkled = sprinkle(maze, plan.specials, random);
    if (!sprinkled) return null;
    const spiced = trim(sprinkled);
    const floor = Array.from(spiced.cells).filter((c) => c !== '#').length;
    if (floor > MOST_FLOOR) return null;
    const solver = new Solver(spiced, graphOf(spiced));
    const start = replay(spiced, []);
    const quick = start && solver.solve(start, 12);
    if (!quick || Math.abs(rate(spiced, quick.length) - goal) >= within + 0.4) return null;
    const best = solver.solve(start) ?? quick;
    const par = Math.min(best.length, quick.length);
    const rating = rate(spiced, par);
    return Math.abs(rating - goal) < within ? { level: { ...spiced, par }, rating } : null;
  }
}

export const generator = new Procedural(new MazeRecipe());
