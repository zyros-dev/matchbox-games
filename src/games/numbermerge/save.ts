/** The saved position: the merges made and the stamp in use. The shape is the first version's, do not change it. */
import { isRecord } from '../../lib/util.ts';
import { COUNT } from './levels.ts';
import { isOp, level, merge, type Move, type Op, type Position } from './rules.ts';

export interface State {
  m: Move[];
  /** '' once every stamp is used. */
  k: Op | '';
}

function isMove(v: unknown): v is Move {
  if (!Array.isArray(v) || v.length !== 3) return false;
  const [from, to, op] = v as unknown[];
  return Number.isInteger(from) && Number.isInteger(to) && isOp(op);
}

export interface Saved extends State {
  position: Position;
}

/** Saved positions are unknown until checked. Null means start the level again. */
export function read(v: unknown, n: number): Saved | null {
  if (n > COUNT || !isRecord(v)) return null;
  const { m, k } = v;
  if (!Array.isArray(m) || !m.every(isMove) || !(k === undefined || k === '' || isOp(k))) return null;
  let position: Position = level(n);
  for (const move of m) {
    const next = merge(position, move);
    if (!next) return null;
    position = next;
  }
  const kind = position.ops.find((o) => o === k) ?? position.ops[0] ?? '';
  return { m, k: kind, position };
}
