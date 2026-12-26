/**
 * The save lives under `liquid-sort`. People are playing: never rename the key or a field.
 * `quiet` and `hid` were added later and may be missing.
 */
import { isRecord } from '../../util.ts';
import { build, CAP, hiddenOn, uncover, type Board } from './rules.ts';

export const KEY = 'liquid-sort';

export interface Save {
  level: number;
  max: number;
  T: Board;
  hist: Board[];
  extra: boolean;
  sym: boolean;
  snd: boolean;
  quiet: boolean;
  hid: number[];
}

const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

function isBoard(v: unknown): v is Board {
  return (
    Array.isArray(v) &&
    v.length > 2 &&
    v.every((t: unknown) => Array.isArray(t) && t.length <= CAP && t.every((c) => isCount(c) && c < 10))
  );
}

export function fresh(level: number, max: number): Save {
  const T = build(level);
  return {
    level,
    max: Math.max(level, max),
    T,
    hist: [],
    extra: false,
    sym: false,
    snd: true,
    quiet: false,
    hid: hiddenOn(level, T),
  };
}

/** Read a save of any age. A damaged board restarts its level but keeps the progress. */
export function parse(v: unknown): Save {
  if (!isRecord(v) || !isCount(v['level']) || v['level'] < 1) return fresh(1, 1);
  const level = v['level'];
  const max = isCount(v['max']) ? Math.max(v['max'], level) : level;
  const save = fresh(level, max);
  save.sym = v['sym'] === true;
  save.quiet = v['quiet'] === true;
  save.snd = !save.quiet;
  const T = v['T'];
  if (!isBoard(T)) return save;
  const hist: unknown = v['hist'];
  save.T = T;
  save.hist = Array.isArray(hist) ? hist.filter(isBoard).filter((b) => b.length === T.length) : [];
  save.extra = v['extra'] === true;
  const hid: unknown = v['hid'];
  save.hid = uncover(T, Array.isArray(hid) && hid.every(isCount) ? hid : []);
  return save;
}
