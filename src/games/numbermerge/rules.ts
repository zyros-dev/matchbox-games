/** What a stamp does, what is allowed and what wins. Pure functions, no page. */
import { at } from '../../lib/util.ts';
import { LEVELS } from './levels.ts';

export const OPS = ['+', '-', '*', '/'] as const;
export type Op = (typeof OPS)[number];
export const SIGN: Readonly<Record<Op, string>> = { '+': '+', '-': '−', '*': '×', '/': '÷' };

export const isOp = (v: unknown): v is Op => OPS.some((o) => o === v);

export interface Marble {
  /** Also its place on the tray. A merged marble takes the place of the second one. */
  readonly id: number;
  readonly v: number;
  /** The sum that made it. */
  readonly e: string;
  /** The last stamp used on it, for brackets. */
  readonly p: Op | null;
}

/** From, to, stamp. Saved in this shape. */
export type Move = [number, number, Op];

export interface Position {
  readonly marbles: readonly Marble[];
  /** The stamps not used yet. */
  readonly ops: readonly Op[];
}

export interface Level extends Position {
  readonly wanted: readonly number[];
}

export function level(n: number): Level {
  const [marbles, stamps, wanted] = at(LEVELS, n - 1);
  return {
    marbles: marbles.split(' ').map((v, id) => ({ id, v: Number(v), e: v, p: null })),
    ops: Array.from(stamps).filter(isOp),
    wanted: wanted.split(' ').map(Number),
  };
}

/** 0 means not allowed. Minus and divide work from the larger number. */
export function calc(op: Op, a: number, b: number): number {
  const x = Math.max(a, b);
  const y = Math.min(a, b);
  if (op === '+') return x + y;
  if (op === '-') return x - y;
  if (op === '*') return x * y;
  return x % y ? 0 : x / y;
}

/** Brackets only where the written sum needs them. */
function wrap(m: Marble, op: Op, right: boolean): string {
  const sum = m.p === '+' || m.p === '-';
  const need =
    op !== '+' &&
    ((sum && (op !== '-' || right)) || (right && ((m.p === '/' && op === '*') || (m.p !== null && op === '/'))));
  return need ? `(${m.e})` : m.e;
}

export interface Merged extends Position {
  readonly made: Marble;
  /** The single step in words, such as "4 + 2 = 6". */
  readonly text: string;
}

/** The position after a move, or null if it is not allowed. */
export function merge(pos: Position, [from, to, op]: Move): Merged | null {
  const a = pos.marbles.find((m) => m.id === from);
  const b = pos.marbles.find((m) => m.id === to);
  const used = pos.ops.indexOf(op);
  if (!a || !b || a === b || used < 0) return null;
  const v = calc(op, a.v, b.v);
  if (!v) return null;
  const [x, y] = a.v >= b.v ? [a, b] : [b, a];
  const made: Marble = { id: to, v, p: op, e: `${wrap(x, op, false)} ${SIGN[op]} ${wrap(y, op, true)}` };
  return {
    marbles: [...pos.marbles.filter((m) => m !== a && m !== b), made],
    ops: pos.ops.filter((_, i) => i !== used),
    made,
    text: `${x.v} ${SIGN[op]} ${y.v} = ${v}`,
  };
}

/** For each wanted number, whether a marble of its own shows it. */
export function filled(marbles: readonly Marble[], wanted: readonly number[]): boolean[] {
  const have = marbles.map((m) => m.v);
  return wanted.map((w) => {
    const i = have.indexOf(w);
    if (i >= 0) have.splice(i, 1);
    return i >= 0;
  });
}

export function isWon(pos: Position, wanted: readonly number[]): boolean {
  return !pos.ops.length && filled(pos.marbles, wanted).every(Boolean);
}
