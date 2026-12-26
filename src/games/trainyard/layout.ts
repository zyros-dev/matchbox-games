/**
 * Where everything stands. `across` runs over the lanes and `along` is the travel direction: down on tall stages,
 * right on wide ones. All in stage pixels.
 */
import { at } from '../../lib/util.ts';
import type { Yard } from './rules.ts';

export type Point = readonly [number, number];

export interface Layout {
  readonly width: number;
  readonly height: number;
  readonly wide: boolean;
  /** The basic size: one toy block. */
  readonly unit: number;
  /** Between lanes and between rows. */
  readonly gapAcross: number;
  readonly gapAlong: number;
  /** Between carriages on the siding. */
  readonly gapCar: number;
  /** The point of a row and lane. */
  readonly node: (row: number, lane: number) => Point;
  /** Carriage number `i` waiting on the siding. */
  readonly parked: (i: number) => Point;
  /** A point on the siding line, `d` behind the front carriage. Negative is ahead of it. */
  readonly siding: (d: number) => Point;
  /** SVG path from the front carriage, round the loop and down to the first row. */
  readonly lead: string;
  /** SVG path of the siding under the carriages. */
  readonly yardTrack: string;
  readonly edge: (row: number, from: number, to: number) => string;
  /** Position and heading in degrees, a part `t` of the way along an edge. */
  readonly onEdge: (row: number, from: number, to: number, t: number) => readonly [number, number, number];
  /** The heading of an edge as it leaves its switch. */
  readonly angle: (dir: number) => number;
}

const f1 = (n: number): number => Math.round(n * 10) / 10;

export function measure(yard: Yard, width: number, height: number): Layout {
  const wide = width > height * 1.25;
  const A = wide ? width : height;
  const C = wide ? height : width;
  const depth = yard.grid.length;
  const n = yard.train.length;
  const used = Array.from(yard.ends).flatMap((end, a) => (yard.grid.some((r) => r[a]) || end !== '.' ? [a] : []));
  const lo = at(used, 0);
  const hi = at(used, used.length - 1);
  const L = hi - lo;
  // Free room kept at the edges.
  const C1 = C - 16;
  const A1 = A - 10;
  const u = Math.min(C1 / (L + 1.12), A1 / (depth + 2.58), 84);
  const x = L ? Math.min((C1 - u * 1.08) / L, u * 1.55) : 0;
  const s = Math.min((A1 - u * 2.58) / depth, u * 1.4);
  const q = Math.min(u * 0.86, (C - u * 0.55 - 16) / n);
  const top = (A - u * 2.58 - s * depth) / 2;
  const lane = (a: number): number => C / 2 + (a - (lo + hi) / 2) * x;
  const qa = top + u * 0.4;
  const first = top + u * 1.68;
  const row = (r: number): number => first + r * s;
  const len = (n - 1) * q;
  const ce = lane(yard.start);
  const turnR = u * 0.33;
  let c0 = Math.min(C / 2 - len / 2 + turnR / 2, ce - u * 0.75);
  c0 = Math.max(c0, turnR + u * 0.22 + 8);
  if (c0 + len + q / 2 > C - 8) c0 = Math.max(turnR + 9, C - 8 - q / 2 - len);
  const p = (c: number, a: number): Point => (wide ? [f1(a), f1(c)] : [f1(c), f1(a)]);
  const P = (c: number, a: number): string => p(c, a).join(' ');
  const back = qa + turnR * 2;
  const bend = Math.min(u * 0.45, first - back);
  // The front carriage swings round the end of the siding and comes back to the entrance.
  const lead =
    `M${P(c0, qa)}C${P(c0 - turnR * 1.35, qa)} ${P(c0 - turnR * 1.35, back)} ${P(c0, back)}` +
    (ce - bend > c0
      ? `L${P(ce - bend, back)}Q${P(ce, back)} ${P(ce, back + bend)}L${P(ce, first)}`
      : `Q${P(ce, back)} ${P(ce, first)}`);
  return {
    width,
    height,
    wide,
    unit: u,
    gapAcross: x,
    gapAlong: s,
    gapCar: q,
    node: (r, a) => p(lane(a), row(r)),
    parked: (i) => p(c0 + i * q, qa),
    siding: (d) => p(c0 + d, qa),
    lead,
    yardTrack: `M${P(Math.min(c0 + len + q * 0.55, C - 8), qa)}L${P(c0, qa)}`,
    edge: (r, a, b) =>
      `M${P(lane(a), row(r))}C${P(lane(a), row(r) + s * 0.5)} ${P(lane(b), row(r + 1) - s * 0.5)} ${P(lane(b), row(r + 1))}`,
    onEdge: (r, a, b, t) => {
      const k = 1 - t;
      const w = [k * k * k, 3 * k * k * t, 3 * k * t * t, t * t * t];
      const cs = [lane(a), lane(a), lane(b), lane(b)];
      const as = [row(r), row(r) + s * 0.5, row(r + 1) - s * 0.5, row(r + 1)];
      const c = w.reduce((z, v, i) => z + v * at(cs, i), 0);
      const al = w.reduce((z, v, i) => z + v * at(as, i), 0);
      const [vx, vy] = p(6 * k * t * (lane(b) - lane(a)), 1.5 * s * k * k + 1.5 * s * t * t);
      return [...p(c, al), Math.atan2(vy, vx) * 57.3];
    },
    angle: (d) => {
      const [vx, vy] = p(d * x * 1.15, s);
      return f1(Math.atan2(vy, vx) * 57.3);
    },
  };
}
