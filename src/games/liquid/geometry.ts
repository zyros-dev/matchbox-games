/** Shape of the bottles and where liquid settles in them at any angle. Units are bottle units, y down. */
import { at } from '../../lib/util.ts';
import { CAP } from './rules.ts';

export type Point = readonly [x: number, y: number];

export const WIDTH = 76;
/** Lip corners the liquid leaves from. */
export const LIP = { left: [23, 7], right: [53, 7] } as const;
/** Where the liquid stands in a full bottle, just under the shoulders. */
const FULL = 58;
const NORMAL_HEIGHT = 165;

function insideOutline(height: number): Point[] {
  const low = height - NORMAL_HEIGHT;
  const half: Point[] = [[27.2, 12]];
  const curve = (steps: number, f: (t: number) => Point): void => {
    for (let i = 0; i <= steps; i++) half.push(f(i / steps));
  };
  curve(10, (t) => {
    const u = 1 - t;
    return [
      27.2 * u ** 3 + 3 * 27.2 * u * u * t + 3 * 6.2 * u * t * t + 6.2 * t ** 3,
      22 * u ** 3 + 3 * 37 * u * u * t + 3 * 37 * u * t * t + 58.5 * t ** 3,
    ];
  });
  curve(8, (t) => {
    const u = 1 - t;
    return [6.2 * u * u + 2 * 6.2 * u * t + 28.2 * t * t, low + 141 * u * u + 2 * 162.8 * u * t + 162.8 * t * t];
  });
  return [...half, ...half.map(([x, y]): Point => [WIDTH - x, y]).reverse()];
}

function areaOf(shape: readonly Point[]): number {
  let sum = 0;
  shape.forEach(([x, y], i) => {
    const [a, b] = at(shape, (i + 1) % shape.length);
    sum += x * b - a * y;
  });
  return Math.abs(sum) / 2;
}

/** Height of a point once the bottle is turned by `angle` (clockwise, radians). */
const drop = ([x, y]: Point, angle: number): number => x * Math.sin(angle) + y * Math.cos(angle);

/** The part of a shape that lies lower than `line`. With side -1, the part above it. */
export function cut(shape: readonly Point[], angle: number, line: number, side: 1 | -1 = 1): Point[] {
  const out: Point[] = [];
  shape.forEach((p, i) => {
    const q = at(shape, (i + 1) % shape.length);
    const a = (drop(p, angle) - line) * side;
    const b = (drop(q, angle) - line) * side;
    if (a >= 0) out.push(p);
    if (a * b < 0) {
      const t = a / (a - b);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  });
  return out;
}

const UNIT = areaOf(cut(insideOutline(NORMAL_HEIGHT), 0, FULL)) / CAP;
const UNIT_HEIGHT = UNIT / 63.6;
const STEP = 0.05;

/** A bottle for a number of units. All sizes are equally wide. */
export class Glass {
  readonly cap: number;
  readonly height: number;
  readonly outer: string;
  readonly inner: string;
  readonly inside: readonly Point[];
  private spillTable: number[] | null = null;

  constructor(cap: number) {
    this.cap = cap;
    this.height = glassHeight(cap);
    const h = this.height;
    this.outer = `M25 9V21C25 35 4 35 4 58V${h - 24}Q4 ${h} 28 ${h}H48Q72 ${h} 72 ${h - 24}V58C72 35 51 35 51 21V9`;
    const b = h - 2.2;
    this.inner = `M27.2 12V22C27.2 37 6.2 37 6.2 58.5V${h - 24}Q6.2 ${b} 28.2 ${b}H47.8Q69.8 ${b} 69.8 ${h - 24}V58.5C69.8 37 48.8 37 48.8 22V12Z`;
    this.inside = insideOutline(h);
  }

  /** The height the surface settles at for a volume in units. */
  surface(angle: number, volume: number): number {
    let low = -320;
    let high = 320;
    for (let i = 0; i < 22; i++) {
      const mid = (low + high) / 2;
      if (areaOf(cut(this.inside, angle, mid)) > volume * UNIT) low = mid;
      else high = mid;
    }
    return (low + high) / 2;
  }

  /** The two ends of a level line across the inside. */
  chord(angle: number, line: number): { x0: number; x1: number } | null {
    let x0 = Infinity;
    let x1 = -Infinity;
    this.inside.forEach((p, i) => {
      const q = at(this.inside, (i + 1) % this.inside.length);
      const a = drop(p, angle) - line;
      const b = drop(q, angle) - line;
      if (a * b > 0 || a === b) return;
      const t = a / (a - b);
      const x = p[0] + (q[0] - p[0]) * t;
      const y = p[1] + (q[1] - p[1]) * t;
      const across = x * Math.cos(angle) - y * Math.sin(angle);
      x0 = Math.min(x0, across);
      x1 = Math.max(x1, across);
    });
    return x1 > x0 ? { x0, x1 } : null;
  }

  /** How far to tip the bottle (clockwise) so this volume just reaches its lip. */
  spillAngle(volume: number): number {
    this.spillTable ??= Array.from({ length: Math.round(this.cap / STEP) + 1 }, (_, i) => {
      const v = Math.max(i * STEP, 0.03);
      let low = 0;
      let high = 1.9;
      for (let k = 0; k < 16; k++) {
        const mid = (low + high) / 2;
        if (this.surface(mid, v) > drop([48.8, 13], mid)) low = mid;
        else high = mid;
      }
      return (low + high) / 2;
    });
    const table = this.spillTable;
    const place = Math.min(Math.max(volume, 0), this.cap) / STEP;
    const i = Math.min(Math.floor(place), table.length - 2);
    return at(table, i) + (at(table, i + 1) - at(table, i)) * (place - i);
  }
}

export function glassHeight(cap: number): number {
  return NORMAL_HEIGHT + (cap - CAP) * UNIT_HEIGHT;
}

const made = new Map<number, Glass>();
export function glassFor(cap: number): Glass {
  let glass = made.get(cap);
  if (!glass) made.set(cap, (glass = new Glass(cap)));
  return glass;
}
