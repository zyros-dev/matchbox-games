import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { rng } from '../../lib/rng.ts';
import { shapeFor, turnOf } from './families.ts';
import { findPath } from './path.ts';
import { rating } from './rate.ts';
import type { Level } from './rules.ts';

export const CANDLE_FROM = 21;

export const hasCandle = (level: number): boolean => level >= CANDLE_FROM && Math.floor((level - 1) / 10) % 2 === 0;

class LineRecipe implements Recipe<Level> {
  readonly first = 40;
  readonly tries = 24;
  readonly triesIfFar = 72;

  attempt({ level, goal, seed, within }: Ask): Rated<Level> | null {
    const random = rng(seed);
    const shape = shapeFor(turnOf(level), goal, random);
    const path = shape && findPath(shape, random);
    if (!shape || !path) return null;
    const laid = { w: shape.w, h: shape.h, b: shape.b, path, candle: hasCandle(level) };
    return { level: laid, rating: rating(laid, random, goal + within) };
  }
}

export const generator = new Procedural(new LineRecipe());
