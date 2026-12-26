import { heat } from '../../levels/difficulty.ts';
import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { count, modelOf, rate, type RuleName } from './fast.ts';
import { lay, type Plan } from './lay.ts';
import { LEVELS, type Level } from './levels.ts';

const FIRST = LEVELS.length;

const MIXES = [
  'pockets upright',
  'hinge wet',
  'wet pockets',
  'upright wet',
  'hinge pockets',
  'wet',
  'pockets',
  'wet upright',
  'upright',
  'hinge wet',
] as const;

const HARD = 0.65;
const HARDER: ReadonlyMap<string, string> = new Map([
  ['hinge wet', 'hinge pockets'],
  ['wet', 'upright'],
  ['upright wet', 'pockets upright'],
  ['wet upright', 'upright'],
  ['wet pockets', 'pockets'],
]);

export function planOf(level: number): Plan {
  const hot = heat(level, FIRST);
  const planned: string = at(MIXES, Math.floor((level - FIRST - 1) / 10) % MIXES.length);
  const mix = hot > HARD ? (HARDER.get(planned) ?? planned) : planned;
  return {
    tier: hot < 0.15 ? 0 : hot < 0.4 ? 1 : hot < 0.65 ? 2 : hot < 0.85 ? 3 : 4,
    pockets: mix.includes('pockets'),
    hinge: mix.includes('hinge'),
    upright: mix.includes('upright'),
    wet: mix.includes('wet'),
  };
}

const QUICK = 4;
const FULL = 30;
const HOPELESS = 0.9;
const PACKINGS = 60;
const PLACES = 20000;

export function allBite(level: Level, rules: readonly RuleName[]): boolean {
  if (!rules.length) return true;
  const packings = count(modelOf(level), PACKINGS, PLACES);
  if (packings >= PACKINGS) return false;
  return rules.every((rule) => count(modelOf(level, rule), packings + 1, PLACES) > packings);
}

class SuitcaseRecipe implements Recipe<Level> {
  readonly first = FIRST;
  readonly tries = 60;
  readonly triesIfFar = 400;

  attempt({ level, goal, seed, within }: Ask): Rated<Level> | null {
    const plan = planOf(level);
    const made = lay(plan, rng(seed));
    if (!made) return null;
    const model = modelOf(made);
    if (within < Infinity && Math.abs(rate(model, QUICK) - goal) > HOPELESS) return null;
    const rating = rate(model, FULL);
    if (Math.abs(rating - goal) >= within) return null;
    const rules = (['hinge', 'upright', 'wet'] as const).filter((r) => plan[r]);
    return allBite(made, rules) ? { level: made, rating } : null;
  }
}

export const generator = new Procedural(new SuitcaseRecipe());
