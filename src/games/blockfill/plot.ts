import type { Rng } from '../../lib/rng.ts';
import { ACROSS, DOWN, type Shape } from './shape.ts';

export type Spot = readonly [number, number];

const SIDES: readonly Spot[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

export class Plot {
  private readonly filled = new Set<number>();

  has(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < ACROSS && y < DOWN && this.filled.has(y * ACROSS + x);
  }

  put(x: number, y: number, on = true): void {
    if (x < 0 || y < 0 || x >= ACROSS || y >= DOWN) return;
    if (on) this.filled.add(y * ACROSS + x);
    else this.filled.delete(y * ACROSS + x);
  }

  fill(x: number, y: number, w: number, h: number): void {
    for (let row = y; row < y + h; row++) for (let col = x; col < x + w; col++) this.put(col, row);
  }

  get size(): number {
    return this.filled.size;
  }

  spots(): Spot[] {
    return [...this.filled].sort((a, b) => a - b).map((i) => [i % ACROSS, Math.floor(i / ACROSS)]);
  }

  neighbours(x: number, y: number): number {
    return SIDES.filter(([dx, dy]) => this.has(x + dx, y + dy)).length;
  }

  beside(x: number, y: number): Spot[] {
    return SIDES.map(([dx, dy]) => [x + dx, y + dy] as const);
  }

  whole(): boolean {
    const [first] = this.spots();
    if (!first) return false;
    const key = ([x, y]: Spot): number => y * ACROSS + x;
    const seen = new Map([[key(first), first]]);
    for (const spot of seen.values())
      for (const next of this.beside(...spot)) if (this.has(...next)) seen.set(key(next), next);
    return seen.size === this.size;
  }

  tips(): number {
    return this.spots().filter(([x, y]) => this.neighbours(x, y) < 2).length;
  }

  lean(): number {
    return this.spots().reduce((sum, [x, y]) => sum + ((x + y) % 2 ? 1 : -1), 0);
  }

  private corner(x: number, y: number): boolean {
    const across = this.has(x - 1, y) !== this.has(x + 1, y);
    const down = this.has(x, y - 1) !== this.has(x, y + 1);
    return this.neighbours(x, y) === 2 && across && down;
  }

  private trim(x: number, y: number): boolean {
    const tips = this.tips();
    this.put(x, y, false);
    if (this.whole() && this.tips() <= tips) return true;
    this.put(x, y);
    return false;
  }

  balance(random: Rng): boolean {
    for (let lean = this.lean(); Math.abs(lean) > 1; lean = this.lean()) {
      const heavy = lean > 0 ? 1 : 0;
      const corners = this.spots().filter(([x, y]) => (x + y) % 2 === heavy && this.corner(x, y));
      if (!random.shuffle(corners).some(([x, y]) => this.trim(x, y))) return false;
    }
    return true;
  }

  shape(): Shape {
    const spots = this.spots();
    const left = Math.min(...spots.map(([x]) => x));
    const top = Math.min(...spots.map(([, y]) => y));
    const w = Math.max(...spots.map(([x]) => x)) - left + 1;
    const h = Math.max(...spots.map(([, y]) => y)) - top + 1;
    const b = Array.from({ length: w * h }, (_, i) => (this.has(left + (i % w), top + Math.floor(i / w)) ? '.' : '#'));
    return { w, h, b: b.join('') };
  }
}
