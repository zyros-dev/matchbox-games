/** The saved position: `p` is the hole of every rope end, `h` the moves taken as [end, hole it left]. */
import { at, isRecord } from '../../lib/util.ts';
import { makeBoard, type Level, type Move } from './rules.ts';

export interface State {
  p: number[];
  h: Move[];
}

/** Saved positions are unknown until checked. Null means start the level again. */
export function read(v: unknown, L: Level): State | null {
  if (!isRecord(v)) return null;
  const board = makeBoard(L);
  const hole = (c: unknown): c is number => typeof c === 'number' && Number.isInteger(c) && c >= 0 && c < L.c.length;
  const move = (m: unknown): m is Move => {
    if (!Array.isArray(m) || m.length !== 2) return false;
    const [e, c] = m as unknown[];
    return typeof e === 'number' && Number.isInteger(e) && e >= 0 && e < board.start.length && hole(c);
  };
  const { p } = v;
  const h = v['h'] ?? [];
  if (!Array.isArray(p) || p.length !== board.start.length || !p.every(hole)) return null;
  if (new Set(p).size !== p.length || !board.measure(p).pairs) return null;
  if (L.f.some((e) => at(p, e) !== at(board.start, e))) return null;
  // A position from another version of the level can have ropes that are too short.
  if (!p.every((c, e) => board.reaches(p, e, c))) return null;
  if (!Array.isArray(h) || !h.every(move)) return null;
  return { p: p.slice(), h: h.slice() };
}
