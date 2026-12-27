import type { Rng } from '../../lib/rng.ts';
import { around } from './rules.ts';
import { lean, openCells, shadeOf, type Shape } from './shape.ts';
import { Solver } from './solver.ts';

const STARTS = 3;
const BUDGET = 1500;

function startsOf(shape: Shape): number[] {
  const near = around(shape.w, shape.h, shape.b);
  const cells = openCells(shape);
  const heavy = Math.sign(lean(shape));
  const fit = cells.filter((i) => !heavy || shadeOf(shape, i) === heavy);
  const tips = fit.filter((i) => (near[i]?.length ?? 0) < 2);
  return tips.length ? tips : fit;
}

export function findPath(shape: Shape, random: Rng): readonly number[] | null {
  const cells = openCells(shape);
  const starts = random.shuffle(startsOf(shape)).slice(0, STARTS);
  for (const start of starts) {
    const level = { ...shape, path: [start, ...cells.filter((i) => i !== start)], candle: false };
    const found = new Solver(level, random).solve([start], BUDGET).path;
    if (found) return found;
  }
  return null;
}
