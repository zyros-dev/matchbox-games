/**
 * One turn: you act, then every marked tile is struck, then monsters walk, then they show their next plan.
 * A plan depends only on where everybody stands, so a position holds nothing hidden.
 *
 * Moves: g0-g3 step or strike (up right down left), w wait, k0-k3 kick, n0-n3 knife, h0-h3 hook, s0.. swap with monster.
 */
import { at } from '../../lib/util.ts';

export type Kind = 'r' | 'a' | 'b' | 't' | 's' | 'w';
export type Item = 'k' | 'n' | 'h' | 's';
export type Move = string;

export const ITEMS: readonly Item[] = ['k', 'n', 'h', 's'];
const HEALTH: Readonly<Record<Kind, number>> = { r: 1, a: 1, b: 1, t: 2, s: 1, w: 1 };

/** h your tile, p monster tiles, hp monster health (0 is gone), t uses left of each item, down when you were hit. */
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
  /** For every tile the tile up, right, down and left of it, or -1. */
  readonly side: readonly (readonly number[])[];
  /** The same for the four diagonals. */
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

/** map: rows split by '/'. . floor, # pillar, o pit, @ you, or a monster letter. items: 'k1n2'. */
export function makeRoom(map: string, items = ''): Room {
  const rows = map.split('/');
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

export const health = (k: Kind): number => HEALTH[k];

export const bodyAt = (s: Pos, i: number): number => s.p.findIndex((p, m) => p === i && at(s.hp, m) > 0);

export const cleared = (s: Pos): boolean => !s.down && s.hp.every((x) => !x);

const next = (room: Room, i: number, d: number): number => at(at(room.side, i), d);

const open = (room: Room, j: number): boolean => j >= 0 && !at(room.wall, j);

/** Steps from every tile to you, for walkers or for the bat. */
function distances(room: Room, h: number, flies: boolean): number[] {
  const d = Array.from({ length: room.n }, () => 99);
  const q = [h];
  d[h] = 0;
  if (flies)
    for (const j of at(room.side, h))
      if (open(room, j)) {
        d[j] = 1;
        q.push(j);
      }
  for (let k = 0; k < q.length; k++) {
    const from = at(q, k);
    for (const j of at(flies ? room.corner : room.side, from))
      if (open(room, j) && d[j] === 99 && (flies || !at(room.pit, j))) {
        d[j] = at(d, from) + 1;
        q.push(j);
      }
  }
  return d;
}

/** The tiles monster m will hit from where it stands, or null if you are out of its reach. */
function strike(room: Room, s: Pos, k: Kind, i: number): number[] | null {
  if (k === 'w') return [s.h, ...at(room.corner, s.h).filter((j) => open(room, j))];
  if (k === 'b') return at(room.corner, i).includes(s.h) ? [s.h] : null;
  for (let d = 0; d < 4; d++) {
    if (k === 'a') {
      const line: number[] = [];
      let see = false;
      for (let j = next(room, i, d); open(room, j); j = next(room, j, d)) {
        line.push(j);
        if (j === s.h) see = true;
      }
      if (see) return line;
    } else if (next(room, i, d) === s.h) {
      if (k !== 't') return [s.h];
      return [s.h, next(room, s.h, (d + 1) % 4), next(room, s.h, (d + 3) % 4)].filter((j) => open(room, j));
    }
  }
  return null;
}

/** The plan of every monster: tiles it will hit, a tile it will walk to, or nothing. */
export function plans(room: Room, s: Pos): Plan[] {
  const taken = new Set<number>();
  const found: (number[] | undefined)[] = [];
  const col = (i: number): number => i % room.w;
  const row = (i: number): number => Math.floor(i / room.w);
  return room.kinds.map((k, m): Plan => {
    if (at(s.hp, m) === 0) return null;
    const i = at(s.p, m);
    const hit = strike(room, s, k, i);
    if (hit) return { hit };
    const flies = k === 'b';
    const dist = (found[flies ? 1 : 0] ??= distances(room, s.h, flies));
    let to = -1;
    let best = -1;
    for (const j of at(flies ? room.corner : room.side, i)) {
      if (
        !open(room, j) ||
        (at(room.pit, j) && !flies) ||
        at(dist, j) >= at(dist, i) ||
        taken.has(j) ||
        j === s.h ||
        bodyAt(s, j) >= 0
      )
        continue;
      const straight = flies
        ? -Math.abs(col(j) - col(s.h)) - Math.abs(row(j) - row(s.h)) + 99
        : col(j) === col(i)
          ? Math.abs(row(i) - row(s.h)) + 0.5
          : Math.abs(col(i) - col(s.h));
      if (straight > best) {
        best = straight;
        to = j;
      }
    }
    if (to < 0) return null;
    taken.add(to);
    return { to };
  });
}

export function firstInLine(room: Room, s: Pos, from: number, d: number): number {
  for (let j = next(room, from, d); open(room, j); j = next(room, j, d)) {
    const m = bodyAt(s, j);
    if (m >= 0) return m;
  }
  return -1;
}

const count = (s: Pos, item: string): number => s.t[ITEMS.indexOf(item as Item)] ?? 0;

export function legal(room: Room, s: Pos, a: Move): boolean {
  if (s.down) return false;
  const kind = a[0] ?? '';
  const d = Number(a[1]);
  if (kind === 'w') return true;
  if (kind === 's') return count(s, 's') > 0 && (s.hp[d] ?? 0) > 0 && !at(room.pit, at(s.p, d));
  if (!(d >= 0 && d < 4)) return false;
  const j = next(room, s.h, d);
  if (kind === 'g') {
    if (!open(room, j)) return false;
    const m = bodyAt(s, j);
    return m >= 0 ? room.kinds[m] !== 's' : !at(room.pit, j);
  }
  if (!count(s, kind)) return false;
  if (kind === 'k') return j >= 0 && bodyAt(s, j) >= 0;
  const m = firstInLine(room, s, s.h, d);
  if (kind === 'n') return m >= 0 && room.kinds[m] !== 's';
  if (kind === 'h') return m >= 0 && s.p[m] !== j;
  return false;
}

export function movesOf(room: Room, s: Pos): Move[] {
  const four = (k: string): Move[] => [0, 1, 2, 3].map((d) => `${k}${d}`);
  return [...four('g'), 'w', ...four('k'), ...four('n'), ...four('h'), ...room.kinds.map((_, i) => `s${i}`)].filter(
    (a) => legal(room, s, a),
  );
}

/** The tile a player taps to make move a. */
export function target(room: Room, s: Pos, a: Move): number {
  const d = Number(a[1]);
  if (a.startsWith('n') || a.startsWith('h')) return s.p[firstInLine(room, s, s.h, d)] ?? -1;
  if (a.startsWith('s')) return s.p[d] ?? -1;
  if (a === 'w') return s.h;
  return next(room, s.h, d);
}

const copy = (s: Pos): Pos => ({ h: s.h, p: [...s.p], hp: [...s.hp], t: [...s.t], down: s.down });

/** Plays one legal move. `film`, if given, collects the three moments of the turn for the animation. */
export function play(room: Room, s: Pos, a: Move, film?: Pos[]): Pos {
  const plan = plans(room, s);
  const n = copy(s);
  n.down = false;
  const kind = a[0] ?? '';
  const d = Number(a[1]);
  const shot = (): void => {
    film?.push(copy(n));
  };
  const hurtOne = (m: number): void => {
    n.hp[m] = at(n.hp, m) - 1;
    plan[m] = null;
  };
  const flies = (m: number): boolean => room.kinds[m] === 'b';
  const moveTo = (m: number, to: number): void => {
    n.p[m] = to;
    if (at(room.pit, to) && !flies(m)) n.hp[m] = 0;
  };
  if (kind === 'g') {
    const j = next(room, s.h, d);
    const m = bodyAt(n, j);
    if (m >= 0) hurtOne(m);
    else n.h = j;
  } else if (kind !== 'w') {
    const item = ITEMS.indexOf(kind as Item);
    n.t[item] = at(n.t, item) - 1;
    if (kind === 'k') {
      const j = next(room, s.h, d);
      const m = bodyAt(n, j);
      const to = next(room, j, d);
      plan[m] = null;
      if (open(room, to) && bodyAt(n, to) < 0) moveTo(m, to);
    } else if (kind === 'n') hurtOne(firstInLine(room, n, n.h, d));
    else if (kind === 'h') {
      const j = next(room, s.h, d);
      const m = firstInLine(room, n, n.h, d);
      plan[m] = null;
      while (at(n.hp, m) && n.p[m] !== j) moveTo(m, next(room, at(n.p, m), (d + 2) % 4));
    } else {
      plan[d] = null;
      n.h = at(n.p, d);
      n.p[d] = s.h;
    }
  }
  shot();
  const hurt = new Set<number | 'you'>();
  plan.forEach((q, m) => {
    if (!q || !('hit' in q) || at(n.hp, m) === 0) return;
    for (const i of q.hit) {
      const b = i === n.h ? 'you' : bodyAt(n, i);
      if (b !== -1) {
        hurt.add(b);
        if (room.kinds[m] === 'a') break;
      }
    }
  });
  for (const b of hurt)
    if (b === 'you') n.down = true;
    else n.hp[b] = at(n.hp, b) - 1;
  shot();
  if (!n.down)
    plan.forEach((q, m) => {
      if (q && 'to' in q && at(n.hp, m) > 0 && q.to !== n.h && bodyAt(n, q.to) < 0) n.p[m] = q.to;
    });
  shot();
  return n;
}
