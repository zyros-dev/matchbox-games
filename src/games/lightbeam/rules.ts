/**
 * How light moves. Pure functions, no page.
 * Directions: 0 up, 1 right, 2 down, 3 left. Light: 0 white, 1 red, 2 amber, 3 blue.
 */
import { at } from '../../lib/util.ts';

export type Color = 0 | 1 | 2 | 3;

export type Cell =
  | { readonly t: 'empty' | 'rock' | 'bat' }
  | { readonly t: 'lamp'; readonly d: number }
  /** `o` is how it leans at the start: 0 like /, 1 like \. Cells of one group `g` turn together. */
  | { readonly t: 'mirror' | 'cube'; readonly o: number; readonly g: number }
  | { readonly t: 'glass' | 'crystal'; readonly c: Color };

export interface Board {
  readonly w: number;
  readonly h: number;
  readonly cells: readonly Cell[];
  readonly groups: number;
  readonly links: readonly (readonly [number, number])[];
  readonly crystals: readonly number[];
}

/** 1 when a group is turned from its start, 0 when not, undefined while the solver has not decided. */
export type Turns = readonly (number | undefined)[];

/** Light leaving cell `i` in direction `d`, `n` steps from its lamp. */
export interface Segment {
  readonly i: number;
  readonly d: number;
  readonly c: Color;
  readonly n: number;
  readonly key: number;
  /** It leaves the board, or stops at something. Unset when it goes on. */
  end?: 'wall' | 'stop';
}

export interface Trace {
  readonly segments: readonly Segment[];
  readonly lit: ReadonlySet<number>;
  readonly bats: ReadonlySet<number>;
  /** Groups the light touches. */
  readonly hit: ReadonlySet<number>;
  /** The first group the light met that is undecided, or -1. */
  readonly open: number;
  readonly won: boolean;
}

export const DX = [0, 1, 0, -1] as const;
export const DY = [-1, 0, 1, 0] as const;

function glassColor(k: number): Color {
  return k === 1 ? 1 : k === 2 ? 2 : k === 3 ? 3 : 0;
}

export function parse(rows: readonly string[], links: readonly (readonly [number, number])[] = []): Board {
  let groups = 0;
  const cells: Cell[] = [];
  Array.from(rows.join('')).forEach((ch, i) => {
    let k: number;
    if ((k = '^>v<'.indexOf(ch)) >= 0) cells.push({ t: 'lamp', d: k });
    else if ('ZNzn'.includes(ch)) {
      const link = links.find((l) => l[1] === i);
      const partner = link ? at(cells, link[0]) : null;
      const g = partner && 'g' in partner ? partner.g : groups++;
      cells.push({ t: ch === 'Z' || ch === 'N' ? 'mirror' : 'cube', o: ch === 'Z' || ch === 'z' ? 0 : 1, g });
    } else if ((k = ' rab'.indexOf(ch)) > 0) cells.push({ t: 'glass', c: glassColor(k) });
    else if ((k = 'CRAB'.indexOf(ch)) >= 0) cells.push({ t: 'crystal', c: glassColor(k) });
    else cells.push({ t: ch === '#' ? 'rock' : ch === 'w' ? 'bat' : 'empty' });
  });
  return {
    w: at(rows, 0).length,
    h: rows.length,
    cells,
    groups,
    links,
    crystals: cells.flatMap((c, i) => (c.t === 'crystal' ? [i] : [])),
  };
}

/** Follow all light. */
export function trace(board: Board, turned: Turns): Trace {
  const queue: Segment[] = [];
  const seen = new Set<number>();
  const segments: Segment[] = [];
  const lit = new Set<number>();
  const bats = new Set<number>();
  const hit = new Set<number>();
  let open = -1;
  const { w, h, cells } = board;
  const push = (i: number, d: number, c: Color, n: number): void => {
    const key = i * 16 + d * 4 + c;
    if (seen.has(key)) return;
    seen.add(key);
    queue.push({ i, d, c, n, key });
  };
  cells.forEach((c, i) => {
    if (c.t === 'lamp') push(i, c.d, 0, 0);
  });
  // The queue grows while it is read.
  for (const s of queue) {
    const { d, c, n } = s;
    const x = (s.i % w) + at(DX, d);
    const y = Math.floor(s.i / w) + at(DY, d);
    segments.push(s);
    if (x < 0 || y < 0 || x >= w || y >= h) {
      s.end = 'wall';
      continue;
    }
    const j = y * w + x;
    const o = at(cells, j);
    if (o.t === 'rock' || o.t === 'lamp') s.end = 'stop';
    else if (o.t === 'bat') {
      s.end = 'stop';
      bats.add(j);
    } else if (o.t === 'glass') {
      if (!c || c === o.c) push(j, d, o.c, n + 1);
      else s.end = 'stop';
    } else if (o.t === 'mirror' || o.t === 'cube') {
      hit.add(o.g);
      const turn = turned[o.g];
      if (turn === undefined) {
        if (open < 0) open = o.g;
        continue;
      }
      push(j, o.o ^ turn ? 3 - d : d ^ 1, c, n + 1);
      if (o.t === 'cube') push(j, d, c, n + 1);
    } else {
      if (o.t === 'crystal' && (!o.c || o.c === c)) lit.add(j);
      push(j, d, c, n + 1);
    }
  }
  const won = open < 0 && !bats.size && lit.size === board.crystals.length;
  return { segments, lit, bats, hit, open, won };
}

/** Every distinct way to win. Groups the light never reaches stay undecided. */
export function solutions(board: Board): Turns[] {
  const found: Turns[] = [];
  const t = Array.from({ length: board.groups }, (): number | undefined => undefined);
  const go = (): void => {
    const r = trace(board, t);
    if (r.bats.size) return;
    if (r.open < 0) {
      if (r.won) found.push([...t]);
      return;
    }
    for (const v of [0, 1]) {
      t[r.open] = v;
      go();
    }
    t[r.open] = undefined;
  };
  go();
  return found;
}

/** How many groups must be turned to get from here to a solution. */
export function distance(goal: Turns, turned: Turns): number {
  return goal.reduce<number>((n, v, g) => n + (v !== undefined && v !== turned[g] ? 1 : 0), 0);
}

/** The hint: the first group in the light that differs from the nearest solution. */
export function nextTurn(board: Board, found: readonly Turns[], turned: Turns): number | undefined {
  const goal = found.reduce((a, b) => (distance(b, turned) < distance(a, turned) ? b : a));
  return [...trace(board, turned).hit].find((g) => goal[g] !== undefined && goal[g] !== turned[g]);
}
