/**
 * The save lives under `liquid-sort`. People are playing: never rename the key or a field.
 * `quiet`, `hid`, `set` and `met` were added later and may be missing.
 */
import { isRecord } from '../../lib/util.ts';
import { build } from './levels.ts';
import { plainSetup, uncover, type Board, type Recipe, type Setup } from './rules.ts';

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
  /** The rules of this level. Saves from before the special bottles have none, and are played plain. */
  set: Setup;
  /** Special rules that have been explained. */
  met: string[];
}

const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

function isBoard(v: unknown): v is Board {
  return (
    Array.isArray(v) &&
    v.length > 2 &&
    v.every((t: unknown) => Array.isArray(t) && t.length <= 5 && t.every((c) => isCount(c) && c < 10))
  );
}

const isList = <T>(v: unknown, test: (x: unknown) => x is T): v is T[] => Array.isArray(v) && v.every(test);
const isColor = (v: unknown): v is number => isCount(v) && v < 10;
const isLock = (v: unknown): v is number | null => v === null || isColor(v);
const isFlag = (v: unknown): v is boolean => typeof v === 'boolean';
const isText = (v: unknown): v is string => typeof v === 'string';
const isRecipe = (v: unknown): v is Recipe => isList(v, isColor) && v.length === 3;

function readSetup(v: unknown, T: Board): Setup | null {
  if (v === undefined) return T.every((t) => t.length <= 4) ? plainSetup(T.length) : null;
  if (!isRecord(v)) return null;
  const { caps, locks, valves, recipes, goals } = v;
  const right =
    isList(caps, isCount) &&
    isList(locks, isLock) &&
    isList(valves, isFlag) &&
    isList(recipes, isRecipe) &&
    isList(goals, isCount);
  if (!right || goals.length !== 10) return null;
  if ([caps, locks, valves].some((list) => list.length !== T.length)) return null;
  return T.every((t, i) => t.length <= (caps[i] ?? 0)) ? { caps, locks, valves, recipes, goals } : null;
}

export function fresh(level: number, max: number): Save {
  const { board, setup, hidden } = build(level);
  return {
    level,
    max: Math.max(level, max),
    T: board,
    hist: [],
    extra: false,
    sym: false,
    snd: true,
    quiet: false,
    hid: [...hidden],
    set: setup,
    met: [],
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
  if (isList(v['met'], isText)) save.met = v['met'];
  const T = v['T'];
  const set = isBoard(T) ? readSetup(v['set'], T) : null;
  if (!isBoard(T) || !set) return save;
  save.set = set;
  const hist: unknown = v['hist'];
  save.T = T;
  save.hist = Array.isArray(hist) ? hist.filter(isBoard).filter((b) => b.length === T.length) : [];
  save.extra = v['extra'] === true;
  const hid: unknown = v['hid'];
  save.hid = uncover(set, T, Array.isArray(hid) && hid.every(isCount) ? hid : []);
  return save;
}
