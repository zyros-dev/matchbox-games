import type { Graph } from './search.ts';

const g = (list: ArrayLike<number>, i: number): number => list[i] ?? 0;

export function triesToWin({ size, done, first, to, weight }: Graph, most: number): (number | null)[] {
  let p = Float64Array.from(done.subarray(0, size));
  let len = new Float64Array(size);
  let np = Float64Array.from(p);
  let nlen = new Float64Array(size);
  const ratings: (number | null)[] = [null];
  for (let left = 1; left <= most; left++) {
    for (let i = 0; i < size; i++) {
      if (done[i] === 1) continue;
      let all = 0;
      let wins = 0;
      let long = 0;
      for (let e = g(first, i), end = g(first, i + 1); e < end; e++) {
        const w = g(weight, e);
        const x = g(to, e);
        all += w;
        wins += w * g(p, x);
        long += w * (1 + g(len, x));
      }
      np[i] = all ? wins / all : 0;
      nlen[i] = all ? long / all : 0;
    }
    [p, np] = [np, p];
    [len, nlen] = [nlen, len];
    const won = g(p, 0);
    ratings.push(won > 0 ? Math.round(Math.log2(g(len, 0) / won) * 1e6) / 1e6 : null);
  }
  return ratings;
}
