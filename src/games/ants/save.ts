/**
 * The position under `arcade-ants`: `{ par, past }`, the same as the first version. See rules.ts for `par`.
 */
import { at, isRecord } from '../../lib/util.ts';
import { posted, type Level, type Par } from './rules.ts';

export interface State {
  par: number[];
  past: number[][];
}

/** The undo history kept in a save. */
export const KEPT = 40;

/** Every dug square must lead back to the nest, one neighbor at a time, and the rules must allow it. */
function isTunnels(L: Level, v: unknown): v is number[] {
  if (!Array.isArray(v) || v.length !== L.n) return false;
  const whole = v.every((p: unknown) => typeof p === 'number' && Number.isInteger(p) && p >= -1 && p < L.n);
  if (!whole || v[L.nest] !== L.nest) return false;
  const par: Par = v as number[];
  const soldiers = posted(L, par);
  return par.every((p, i) => {
    if (p < 0 || i === L.nest) return true;
    if (L.kind[i] === '#' || (!soldiers && L.guard[i]) || !at(L.nb, i).includes(p)) return false;
    let here = i;
    for (let steps = 0; steps < L.n && here !== L.nest; steps++) {
      here = at(par, here);
      if (here < 0) return false;
    }
    return here === L.nest;
  });
}

/** Saved positions are unknown until checked. Null means start the level again. */
export function read(v: unknown, L: Level): State | null {
  if (!isRecord(v)) return null;
  const { par, past = [] } = v;
  if (!isTunnels(L, par) || !Array.isArray(past) || !past.every((p) => isTunnels(L, p))) return null;
  return { par: [...par], past: past.map((p) => [...p]) };
}
