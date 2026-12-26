import type { Level } from './levels.ts';
import { listOf, record, text } from '../../engine/read.ts';
import { replayed } from '../../engine/stored.ts';
import { at } from '../../lib/util.ts';
import { SCROLL, Turn, WAIT } from './position.ts';

export type Kind = 'r' | 'a' | 'b' | 't' | 's' | 'w';
export type Item = 'k' | 'n' | 'h' | 's';
export type Move = string;

export const ITEMS: readonly Item[] = ['k', 'n', 'h', 's'];
const USED = 'knh';

export const moveName = (a: number): Move =>
  a < WAIT ? `g${a}` : a === WAIT ? 'w' : a < SCROLL ? `${USED.charAt((a - 5) >> 2)}${(a - 5) & 3}` : `s${a - SCROLL}`;

function moveNumber(a: Move): number {
  const kind = a.charAt(0);
  const d = Number(a[1]);
  if (kind === 'w') return WAIT;
  if (!(Number.isInteger(d) && d >= 0 && d < 4)) return -1;
  if (kind === 'g') return d;
  if (kind === 's') return SCROLL + d;
  const item = USED.indexOf(kind);
  return item < 0 ? -1 : 5 + item * 4 + d;
}

const HEALTH: Readonly<Record<Kind, number>> = { r: 1, a: 1, b: 1, t: 2, s: 1, w: 1 };

export interface Pos {
  h: number;
  p: number[];
  hp: number[];
  t: number[];
  down: boolean;
}

export interface Room {
  readonly w: number;
  readonly h: number;
  readonly n: number;
  readonly kinds: readonly Kind[];
  readonly wall: readonly boolean[];
  readonly pit: readonly boolean[];
  readonly side: readonly (readonly number[])[];
  readonly corner: readonly (readonly number[])[];
  readonly start: Pos;
}

export type Plan = { readonly hit: readonly number[] } | { readonly to: number } | null;

type Step = readonly [x: number, y: number];
const DIRS: readonly Step[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
const DIAG: readonly Step[] = [
  [1, -1],
  [1, 1],
  [-1, 1],
  [-1, -1],
];

const isKind = (c: string): c is Kind => c in HEALTH;

export function makeRoom(rows: readonly string[], items = ''): Room {
  const w = at(rows, 0).length;
  const h = rows.length;
  const cells = rows.join('').split('');
  const kinds: Kind[] = [];
  const p: number[] = [];
  const near = (list: readonly Step[]): number[][] =>
    cells.map((_, i) =>
      list.map(([x, y]) => {
        const a = (i % w) + x;
        const b = Math.floor(i / w) + y;
        return a < 0 || b < 0 || a >= w || b >= h ? -1 : b * w + a;
      }),
    );
  cells.forEach((c, i) => {
    if (isKind(c)) {
      kinds.push(c);
      p.push(i);
    }
  });
  const t = [0, 0, 0, 0];
  for (let i = 0; i < items.length; i += 2) t[ITEMS.indexOf(items[i] as Item)] = Number(items[i + 1]);
  return {
    w,
    h,
    n: cells.length,
    kinds,
    wall: cells.map((c) => c === '#'),
    pit: cells.map((c) => c === 'o'),
    side: near(DIRS),
    corner: near(DIAG),
    start: { h: cells.indexOf('@'), p, hp: kinds.map((k) => HEALTH[k]), t, down: false },
  };
}

const boards = new WeakMap<Room, Turn>();

function turnAt(room: Room, s: Pos): Turn {
  let turn = boards.get(room);
  if (!turn) boards.set(room, (turn = new Turn(room)));
  turn.load(s);
  return turn;
}

export const health = (k: Kind): number => HEALTH[k];

export const bodyAt = (s: Pos, i: number): number => s.p.findIndex((p, m) => p === i && at(s.hp, m) > 0);

export const cleared = (s: Pos): boolean => !s.down && s.hp.every((x) => !x);

export function plans(room: Room, s: Pos): Plan[] {
  const turn = turnAt(room, s);
  turn.plan();
  return turn.meant();
}

export function legal(room: Room, s: Pos, a: Move): boolean {
  const code = moveNumber(a);
  return !s.down && code >= 0 && turnAt(room, s).legal(code);
}

export function movesOf(room: Room, s: Pos): Move[] {
  return Array.from({ length: SCROLL + room.kinds.length }, (_, a) => moveName(a)).filter((a) => legal(room, s, a));
}

export function target(room: Room, s: Pos, a: Move): number {
  const d = Number(a[1]);
  if (a.startsWith('n') || a.startsWith('h')) return s.p[turnAt(room, s).inLine(d)] ?? -1;
  if (a.startsWith('s')) return s.p[d] ?? -1;
  if (a === 'w') return s.h;
  return at(at(room.side, s.h), d);
}

export function play(room: Room, s: Pos, a: Move, film?: Pos[]): Pos {
  const turn = turnAt(room, s);
  turn.plan();
  const shot =
    film &&
    ((down: boolean): void => {
      film.push(turn.pos(down));
    });
  return turn.pos(!turn.act(moveNumber(a), shot));
}

export interface State {
  m: Move[];
}

export interface Position {
  readonly room: Room;
  readonly turns: number;
  readonly best: number;
  readonly moves: Move[];
  readonly past: Pos[];
}

export function begin({ map, items, turns, best }: Level): Position {
  const room = makeRoom(map, items);
  return { room, turns, best, moves: [], past: [room.start] };
}

export function readState(saved: unknown, level: Level): Position | undefined {
  const position = begin(level);
  const { room, turns, moves, past } = position;
  const log = record<State>({ m: listOf(text) })(saved);
  const end =
    log &&
    replayed(room.start, log.m, (now, move) => {
      if (moves.length >= turns || cleared(now) || !legal(room, now, move)) return null;
      const after = play(room, now, move);
      moves.push(move);
      past.push(after);
      return after;
    });
  return end && position;
}
