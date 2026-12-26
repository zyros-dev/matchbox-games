export interface Level {
  readonly w: number;
  readonly s: string;
  readonly name: string;
}

export const EMPTY = '.';
export const FILL = '#';
export const CROSS = 'x';

export type Cell = typeof EMPTY | typeof FILL | typeof CROSS;

export const heightOf = (level: Level): number => level.s.length / level.w;

export const lineCount = (level: Level): number => level.w + heightOf(level);

export function cellsOf(level: Level, line: number): number[] {
  const h = heightOf(level);
  if (line < h) return Array.from({ length: level.w }, (_, x) => line * level.w + x);
  return Array.from({ length: h }, (_, y) => y * level.w + line - h);
}

export function runs(filled: readonly boolean[]): number[] {
  const out: number[] = [];
  let run = 0;
  for (const on of [...filled, false]) {
    if (on) run++;
    else if (run) {
      out.push(run);
      run = 0;
    }
  }
  return out;
}

export const clueOf = (level: Level, line: number): number[] =>
  runs(cellsOf(level, line).map((i) => level.s[i] !== EMPTY));

export const cluesOf = (level: Level): number[][] =>
  Array.from({ length: lineCount(level) }, (_, line) => clueOf(level, line));

export function matches(level: Level, now: string, line: number): boolean {
  return runs(cellsOf(level, line).map((i) => now[i] === FILL)).join() === clueOf(level, line).join();
}

export const doneLines = (level: Level, now: string): boolean[] =>
  Array.from({ length: lineCount(level) }, (_, line) => matches(level, now, line));

export const isWon = (level: Level, now: string): boolean => doneLines(level, now).every(Boolean);

export function autoCrossed(level: Level, now: string): Set<number> {
  const out = new Set<number>();
  doneLines(level, now).forEach((done, line) => {
    if (!done) return;
    for (const i of cellsOf(level, line)) if (now[i] === EMPTY) out.add(i);
  });
  return out;
}

function fromStart(cells: readonly Cell[], clue: readonly number[]): number {
  let found = 0;
  let i = 0;
  while (i < cells.length && found < clue.length) {
    if (cells[i] === CROSS) i++;
    else if (cells[i] === FILL) {
      let end = i;
      while (cells[end] === FILL) end++;
      const closed = end === cells.length || cells[end] === CROSS;
      if (!closed || end - i !== clue[found]) break;
      found++;
      i = end;
    } else break;
  }
  return found;
}

export function dimmed(level: Level, now: string, line: number): boolean[] {
  const clue = clueOf(level, line);
  if (matches(level, now, line)) return clue.map(() => true);
  const auto = autoCrossed(level, now);
  const cells = cellsOf(level, line).map((i) => (auto.has(i) ? CROSS : (now[i] as Cell)));
  const head = fromStart(cells, clue);
  const tail = fromStart([...cells].reverse(), [...clue].reverse());
  return clue.map((_, k) => k < head || k >= clue.length - tail);
}

export function set(now: string, i: number, cell: Cell): string {
  return now.slice(0, i) + cell + now.slice(i + 1);
}

export interface Stroke {
  readonly start: number;
  readonly from: Cell;
  readonly to: Cell;
}

export function strokeAt(now: string, i: number, marking: boolean): Stroke {
  const from = now[i] as Cell;
  const wanted = marking ? CROSS : FILL;
  return { start: i, from, to: from === EMPTY ? wanted : EMPTY };
}

export function span(w: number, start: number, over: number): number[] {
  const dx = (over % w) - (start % w);
  const dy = Math.floor(over / w) - Math.floor(start / w);
  const along = Math.abs(dx) >= Math.abs(dy);
  const length = Math.abs(along ? dx : dy);
  const step = (along ? 1 : w) * Math.sign(along ? dx : dy);
  return Array.from({ length: length + 1 }, (_, k) => start + k * step);
}

export function paintStroke(level: Level, before: string, stroke: Stroke, over: number): string {
  const auto = autoCrossed(level, before);
  return span(level.w, stroke.start, over).reduce((now, i) => {
    const held = i !== stroke.start && auto.has(i);
    return now[i] === stroke.from && !held ? set(now, i, stroke.to) : now;
  }, before);
}
