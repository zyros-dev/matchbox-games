import { at } from '../../lib/util.ts';
import type { Book, Level, Order, Swap } from './rules.ts';

export function search(level: Level, order: Order, max: number, each: (from: readonly number[]) => boolean): void {
  const count = order.length;
  const root = Array.from({ length: count }, (_, i) => i);
  const used: boolean[] = root.map(() => false);
  const from: number[] = root.map(() => -1);
  const here = order.map((i) => at(level.books, i));
  let stop = false;
  const stopped = (): boolean => stop;

  const find = (x: number): number => {
    while (at(root, x) !== x) x = at(root, x);
    return x;
  };
  const shelf = (k: number, cost: number): void => {
    if (k === level.shelves.length) {
      stop = each(from);
      return;
    }
    place(k, 0, [], cost);
  };
  const place = (k: number, j: number, row: Book[], cost: number): void => {
    if (stop) return;
    const s = at(level.shelves, k);
    if (j === s.size) {
      shelf(k + 1, cost);
      return;
    }
    const pos = s.at + j;
    const rp = find(pos);
    const full = j === s.size - 1;
    for (let q = -1; q < count && !stopped(); q++) {
      const src = q < 0 ? pos : q;
      if (q === pos || at(used, src)) continue;
      if (src !== pos && (at(here, src).fixed || at(here, pos).fixed)) continue;
      const rs = find(src);
      const add = rs === rp ? 0 : 1;
      if (cost + add > max) continue;
      row.push(at(here, src));
      if (s.rules.every((r) => r.test(row, full) < 0)) {
        used[src] = true;
        from[pos] = src;
        if (add) root[rs] = rp;
        place(k, j + 1, row, cost + add);
        if (add) root[rs] = rs;
        used[src] = false;
      }
      row.pop();
    }
  };
  shelf(0, 0);
}

export interface Best {
  readonly cost: number;
  readonly swap: Swap | null;
}

export function best(level: Level, order: Order, max: number): Best | null {
  for (let cost = 0; cost <= max; cost++) {
    let found: number[] | null = null;
    search(level, order, cost, (from) => {
      found = [...from];
      return true;
    });
    const to = found as number[] | null;
    if (to) {
      const p = to.findIndex((src, i) => src !== i);
      return { cost, swap: p < 0 ? null : [p, at(to, p)] };
    }
  }
  return null;
}
