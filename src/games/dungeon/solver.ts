/** Searches every position a room can reach, for hints and tests. */
import { at } from '../../lib/util.ts';
import { cleared, movesOf, play, type Move, type Pos, type Room } from './rules.ts';

export interface Solved {
  readonly id: ReadonlyMap<string, number>;
  readonly all: readonly Pos[];
  readonly next: readonly (readonly (readonly [Move, number])[])[];
  /** The fewest turns to a win from each position, or -1 if none was found. */
  readonly turns: Int32Array;
}

export const keyOf = (s: Pos): string =>
  String.fromCharCode(s.h + 1, ...s.p.map((x, m) => (at(s.hp, m) ? x * 3 + at(s.hp, m) : 0)), ...s.t);

/** Every position reachable from s within `left` turns. */
export function solveRoom(room: Room, s: Pos, left: number, limit = 9e4): Solved | null {
  const id = new Map([[keyOf(s), 0]]);
  const all = [s];
  const depth = [0];
  const next: [Move, number][][] = [];
  const back: number[][] = [[]];
  for (let i = 0; i < all.length; i++) {
    if (all.length > limit) return null;
    const out: [Move, number][] = [];
    next[i] = out;
    const here = at(all, i);
    if (at(depth, i) >= left || cleared(here)) continue;
    for (const a of movesOf(room, here)) {
      const n = play(room, here, a);
      if (n.down) continue;
      const k = keyOf(n);
      let x = id.get(k);
      if (x === undefined) {
        x = all.length;
        id.set(k, x);
        all.push(n);
        depth.push(at(depth, i) + 1);
        back.push([]);
      }
      out.push([a, x]);
      at(back, x).push(i);
    }
  }
  const turns = new Int32Array(all.length).fill(-1);
  const q: number[] = [];
  all.forEach((n, i) => {
    if (cleared(n)) {
      turns[i] = 0;
      q.push(i);
    }
  });
  for (let k = 0; k < q.length; k++) {
    const to = at(q, k);
    for (const i of at(back, to))
      if ((turns[i] ?? 0) < 0) {
        turns[i] = (turns[to] ?? 0) + 1;
        q.push(i);
      }
  }
  return { id, all, next, turns };
}

/** A move from s that still wins within `left` turns. */
export function nextMove(solved: Solved, s: Pos, left: number): Move | null {
  const i = solved.id.get(keyOf(s));
  if (i === undefined || s.down) return null;
  const t = solved.turns[i] ?? -1;
  if (t < 1 || t > left) return null;
  return solved.next[i]?.find(([, j]) => solved.turns[j] === t - 1)?.[0] ?? null;
}
