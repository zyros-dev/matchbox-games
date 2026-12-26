import { heat } from '../../levels/difficulty.ts';
import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { at } from '../../lib/util.ts';
import { lay, type Plan, type Special } from './cave.ts';
import { Lights, rate } from './fast.ts';
import { LEVELS, type Level } from './levels.ts';
import { distance, parse, solutions } from './rules.ts';

const FIRST = LEVELS.length;
const FIXED: ReadonlySet<string> = new Set(LEVELS.map(({ rows }) => rows.join('/')));

const MIXES: readonly (readonly [Special, Special])[] = [
  ['rock', 'cube'],
  ['color', 'bat'],
  ['cube', 'chain'],
  ['lamps', 'rock'],
  ['cube', 'color'],
  ['chain', 'bat'],
  ['cube', 'lamps'],
  ['rock', 'color'],
  ['cube', 'bat'],
  ['lamps', 'chain'],
  ['rock', 'chain'],
  ['color', 'lamps'],
  ['cube', 'rock'],
  ['bat', 'lamps'],
  ['color', 'chain'],
  ['bat', 'rock'],
];

const STEPS = [
  { below: 0.08, w: 5, h: 5, used: 5, spare: 0 },
  { below: 0.2, w: 5, h: 5, used: 5, spare: 1 },
  { below: 0.35, w: 5, h: 6, used: 6, spare: 1 },
  { below: 0.5, w: 5, h: 6, used: 7, spare: 1 },
  { below: 0.65, w: 6, h: 6, used: 8, spare: 1 },
  { below: 0.8, w: 6, h: 7, used: 9, spare: 1 },
  { below: 0.9, w: 6, h: 7, used: 10, spare: 2 },
  { below: 2, w: 7, h: 8, used: 11, spare: 2 },
] as const;

function planOf(level: number): Plan {
  const hot = heat(level, FIRST);
  const step = STEPS.find((s) => hot < s.below) ?? at(STEPS, STEPS.length - 1);
  const rules = at(MIXES, Math.floor((level - FIRST - 1) / 10) % MIXES.length);
  return { w: step.w, h: step.h, used: step.used, spare: step.spare, rules };
}

const QUICK = 6;
const GAMES = 40;
const HOPELESS = 0.7;
const LONG = 5.5;

class LightbeamRecipe implements Recipe<Level> {
  readonly first = FIRST;
  readonly tries = 4000;
  readonly triesIfFar = 12000;

  attempt({ level, goal, seed, within }: Ask): Rated<Level> | null {
    const cave = lay(planOf(level), seed);
    if (!cave || FIXED.has(cave.rows.join('/'))) return null;
    const board = parse(cave.rows, cave.links);
    const lights = new Lights(board);
    const start = lights.look(0);
    if (start.lit || start.won) return null;
    if (within < Infinity && Math.abs(rate(lights, QUICK) - goal) > HOPELESS) return null;
    const rating = rate(lights, GAMES);
    if (Math.abs(rating - goal) >= within || !lights.allUsed()) return null;
    const [solution, another] = solutions(board);
    if (!solution || another) return null;
    const least = distance(
      solution,
      Array.from({ length: board.groups }, () => 0),
    );
    if (least < (goal > LONG ? 3 : 2)) return null;
    const turns = Math.round(lights.play(GAMES) * 10) / 10;
    return { level: { mirrors: least, difficulty: turns, rows: cave.rows, bolted: cave.links }, rating };
  }
}

export const generator = new Procedural(new LightbeamRecipe());
