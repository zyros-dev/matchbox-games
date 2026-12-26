import { int, listOf, oneOf, or, record, tuple } from '../../engine/read.ts';
import { replayed } from '../../engine/stored.ts';
export const OPS = ['+', '-', '*', '/'] as const;
export type Op = (typeof OPS)[number];
export const SIGN: Readonly<Record<Op, string>> = { '+': '+', '-': '−', '*': '×', '/': '÷' };

export const isOp = (v: unknown): v is Op => OPS.some((o) => o === v);

export interface Marble {
  readonly id: number;
  readonly v: number;
  readonly e: string;
  readonly p: Op | null;
}

export type Move = [number, number, Op];

export interface Position {
  readonly marbles: readonly Marble[];
  readonly ops: readonly Op[];
}

export interface Level extends Position {
  readonly wanted: readonly number[];
}

export const levelFrom = (marbles: readonly number[], ops: readonly Op[], wanted: readonly number[]): Level => ({
  marbles: marbles.map((v, id) => ({ id, v, e: String(v), p: null })),
  ops,
  wanted,
});

export function calc(op: Op, a: number, b: number): number {
  const x = Math.max(a, b);
  const y = Math.min(a, b);
  if (op === '+') return x + y;
  if (op === '-') return x - y;
  if (op === '*') return x * y;
  return x % y ? 0 : x / y;
}

function wrap(m: Marble, op: Op, right: boolean): string {
  const sum = m.p === '+' || m.p === '-';
  const need =
    op !== '+' &&
    ((sum && (op !== '-' || right)) || (right && ((m.p === '/' && op === '*') || (m.p !== null && op === '/'))));
  return need ? `(${m.e})` : m.e;
}

export interface Merged extends Position {
  readonly made: Marble;
  readonly text: string;
}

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

export interface State {
  m: Move[];
  k: Op | '';
}

export interface Saved extends State {
  position: Position;
}

export function readState(saved: unknown, level: Position): Saved | undefined {
  const move = tuple<Move>(int(), int(), oneOf(...OPS));
  const log = record<State>({ m: listOf(move), k: or(oneOf('', ...OPS), '') })(saved);
  const position = log && replayed(level, log.m, merge);
  if (!position) return undefined;
  const kind = position.ops.find((o) => o === log.k) ?? position.ops[0] ?? '';
  return { m: log.m, k: kind, position };
}
