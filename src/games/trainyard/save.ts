import { isRecord } from '../../lib/util.ts';
import { bolted, type Bits, type Yard } from './rules.ts';

export interface State {
  bits: Bits;
  order: number[];
  runs: number;
  past: [Bits, number[]][];
}

const KEPT = 60;

export function read(v: unknown, yard: Yard): State | null {
  if (!isRecord(v)) return null;
  const isBits = (b: unknown): b is Bits =>
    Array.isArray(b) &&
    b.length === yard.switches.length &&
    b.every((x) => x === 0 || x === 1) &&
    yard.switches.every((s) => (bolted(s) ? b[s.id] === 0 : s.mate === null || b[s.id] === b[s.mate]));
  const isOrder = (o: unknown): o is number[] =>
    Array.isArray(o) &&
    o.length === yard.train.length &&
    new Set(o).size === o.length &&
    o.every((x) => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < o.length) &&
    (yard.loose || o.every((x, i) => x === i));
  const isStep = (p: unknown): p is [Bits, number[]] => Array.isArray(p) && isBits(p[0]) && isOrder(p[1]);
  const { bits, order, runs = 0, past = [] } = v;
  if (!isBits(bits) || !isOrder(order)) return null;
  if (typeof runs !== 'number' || !Number.isInteger(runs) || runs < 0) return null;
  if (!Array.isArray(past) || !past.every(isStep)) return null;
  return { bits, order, runs, past };
}

export const packed = ({ bits, order, runs, past }: State): State => ({ bits, order, runs, past: past.slice(-KEPT) });
