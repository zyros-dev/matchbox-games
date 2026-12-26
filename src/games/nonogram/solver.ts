import { at } from '../../lib/util.ts';
import { CROSS, EMPTY, FILL, autoCrossed, cellsOf, clueOf, lineCount, runs, type Level } from './rules.ts';

const tables = new Map<number, Map<string, number[]>>();

function patterns(length: number, clue: string): number[] {
  let table = tables.get(length);
  if (!table) {
    table = new Map();
    for (let mask = 0; mask < 1 << length; mask++) {
      const key = runs(Array.from({ length }, (_, i) => ((mask >> i) & 1) === 1)).join();
      const list = table.get(key);
      if (list) list.push(mask);
      else table.set(key, [mask]);
    }
    tables.set(length, table);
  }
  return table.get(clue) ?? [];
}

export interface Known {
  readonly on: number;
  readonly off: number;
}

export interface Forced extends Known {
  readonly ways: number;
}

export function lineSolve(length: number, clue: string, { on, off }: Known): Forced {
  const full = (1 << length) - 1;
  let every = full;
  let any = 0;
  let ways = 0;
  for (const p of patterns(length, clue)) {
    if ((p & on) !== on || (p & off) !== 0) continue;
    every &= p;
    any |= p;
    ways++;
  }
  return ways ? { on: every, off: full & ~any, ways } : { on: 0, off: 0, ways };
}

export interface Trace {
  readonly solved: boolean;
  readonly rounds: number;
  readonly openers: number;
  readonly effort: number;
}

interface Line {
  readonly cells: readonly number[];
  readonly clue: string;
}

const linesOf = (level: Level): Line[] =>
  Array.from({ length: lineCount(level) }, (_, k) => ({ cells: cellsOf(level, k), clue: clueOf(level, k).join() }));

function knownIn(cells: readonly number[], board: readonly string[]): Known {
  let on = 0;
  let off = 0;
  for (let k = 0; k < cells.length; k++) {
    const c = board[cells[k] ?? 0];
    if (c === FILL) on |= 1 << k;
    else if (c === CROSS) off |= 1 << k;
  }
  return { on, off };
}

function thought(known: Known, forced: Forced): number {
  if (forced.ways === 1 && !known.on && !known.off) return 0.3;
  if (!known.on && !known.off) return 1;
  return 1 + Math.log2(1 + forced.ways) / 2;
}

export function trace(level: Level): Trace {
  const lines = linesOf(level);
  const board = Array.from(level.s, () => EMPTY as string);
  let rounds = 0;
  let openers = 0;
  let effort = 0;
  let left = board.length;
  while (left > 0) {
    const found = new Map<number, string>();
    for (const { cells, clue } of lines) {
      const known = knownIn(cells, board);
      const forced = lineSolve(cells.length, clue, known);
      const fresh = (forced.on | forced.off) & ~(known.on | known.off);
      if (!fresh) continue;
      effort += thought(known, forced);
      if (!rounds) openers++;
      cells.forEach((i, k) => {
        if ((fresh >> k) & 1) found.set(i, (forced.on >> k) & 1 ? FILL : CROSS);
      });
    }
    if (!found.size) break;
    for (const [i, c] of found) board[i] = c;
    left -= found.size;
    rounds++;
  }
  return { solved: left === 0, rounds, openers: openers / lines.length, effort };
}

export function rate(level: Level): number | null {
  const t = trace(level);
  if (!t.solved) return null;
  const size = level.s.length;
  const score = (size - 16) / 14 + t.rounds * 0.34 + (1 - t.openers) * 1.6 + t.effort / 14;
  return Math.round((score * 0.8 - 0.2) * 1000) / 1000;
}

export interface Clue {
  readonly line: number;
  readonly cell: number;
  readonly to: typeof FILL | typeof CROSS | typeof EMPTY;
  readonly wrong: boolean;
}

function mistake(level: Level, now: string): Clue | null {
  for (let i = 0; i < now.length; i++) {
    const filled = level.s[i] !== EMPTY;
    if ((now[i] === FILL && !filled) || (now[i] === CROSS && filled))
      return { line: Math.floor(i / level.w), cell: i, to: EMPTY, wrong: true };
  }
  return null;
}

export function hint(level: Level, now: string): Clue | null {
  const wrong = mistake(level, now);
  if (wrong) return wrong;
  const auto = autoCrossed(level, now);
  const board = Array.from(now, (c, i) => (auto.has(i) ? CROSS : c));
  let best: Clue | null = null;
  let most = 0;
  linesOf(level).forEach(({ cells, clue }, line) => {
    const known = knownIn(cells, board);
    const forced = lineSolve(cells.length, clue, known);
    const seen = known.on | known.off;
    const fill = cells.filter((_, k) => ((forced.on & ~seen) >> k) & 1);
    const cross = cells.filter((_, k) => ((forced.off & ~seen) >> k) & 1);
    const score = fill.length ? 10 + fill.length : cross.length;
    if (score <= most) return;
    most = score;
    best = { line, cell: at(fill.length ? fill : cross, 0), to: fill.length ? FILL : CROSS, wrong: false };
  });
  return best;
}
