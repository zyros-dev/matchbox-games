import { at } from './util.ts';

export interface Rng {
  /** 0 up to, but not including, 1. */
  (): number;
  int: (n: number) => number;
  pick: <T>(list: readonly T[]) => T;
  shuffle: <T>(list: readonly T[]) => T[];
}

/** The same seed always gives the same numbers. Levels depend on this, so never change it. */
export function rng(seed: number): Rng {
  let s = (seed * 7919 + 13) | 0;
  const next = (): number => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (n: number): number => (next() * n) | 0;
  return Object.assign(next, {
    int,
    pick: <T>(list: readonly T[]): T => at(list, int(list.length)),
    shuffle: <T>(list: readonly T[]): T[] => {
      const out = [...list];
      for (let i = out.length - 1; i > 0; i--) {
        const j = int(i + 1);
        [out[i], out[j]] = [at(out, j), at(out, i)];
      }
      return out;
    },
  });
}
