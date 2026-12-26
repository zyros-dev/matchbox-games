import {
  below,
  check,
  flag,
  int,
  listOf,
  natural,
  nullable,
  record,
  salvaged,
  text,
  tuple,
} from '../../engine/read.ts';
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
  set: Setup;
  met: string[];
}

const color = below(10);
const rack = check(listOf(check(listOf(color), (tube) => tube.length <= 5)), (tubes) => tubes.length > 2);
const setupShape = record<Setup>({
  caps: listOf(natural),
  locks: listOf(nullable(color)),
  valves: listOf(flag),
  recipes: listOf(tuple<Recipe>(color, color, color)),
  goals: listOf(natural, 10),
});

function readSetup(saved: unknown, tubes: Board): Setup | undefined {
  if (saved === undefined) return tubes.every((t) => t.length <= 4) ? plainSetup(tubes.length) : undefined;
  const setup = setupShape(saved);
  if (!setup || [setup.caps, setup.locks, setup.valves].some((list) => list.length !== tubes.length)) return undefined;
  return tubes.every((t, i) => t.length <= (setup.caps[i] ?? 0)) ? setup : undefined;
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

export function parse(v: unknown): Save {
  const level = isRecord(v) ? int(1)(v['level']) : undefined;
  if (!isRecord(v) || level === undefined) return fresh(1, 1);
  const save = fresh(level, Math.max(natural(v['max']) ?? level, level));
  save.sym = v['sym'] === true;
  save.quiet = v['quiet'] === true;
  save.snd = !save.quiet;
  save.met = listOf(text)(v['met']) ?? save.met;
  const tubes = rack(v['T']);
  const setup = tubes && readSetup(v['set'], tubes);
  if (!tubes || !setup) return save;
  save.set = setup;
  save.T = tubes;
  save.hist = salvaged(check(rack, (b) => b.length === tubes.length))(v['hist']);
  save.extra = v['extra'] === true;
  save.hid = uncover(setup, tubes, listOf(natural)(v['hid']) ?? []);
  return save;
}
