import { at } from '../../lib/util.ts';
import { Arranger, swapsTo } from './fast.ts';
import type { Level, Order, Swap } from './rules.ts';

export interface Best {
  readonly cost: number;
  readonly swap: Swap | null;
}

export function best(level: Level, order: Order, max: number): Best | null {
  const books = order.map((id, place) => ({ ...at(level.books, id), id: place }));
  const arranger = new Arranger({ ...level, books }, Infinity);
  for (let cost = 0; cost <= max; cost++) {
    const from = arranger.arrange(cost);
    if (from) return { cost, swap: swapsTo(from)[0] ?? null };
  }
  return null;
}
