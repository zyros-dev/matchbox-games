import type { Point } from '../../components/pad.ts';

const MOST = 4000;
const CURVE = 7;

export class Path {
  readonly x = new Float32Array(MOST);
  readonly y = new Float32Array(MOST);
  readonly gap = new Uint8Array(MOST);
  count = 0;

  build(runs: readonly (readonly Point[])[], radius: number, spacing: number): void {
    this.count = 0;
    for (const run of runs) {
      const first = run[0];
      if (!first) continue;
      this.put(first.x, first.y, 1);
      for (let i = 1; i < run.length - 1; i++) this.corner(run, i, radius, spacing);
      const last = run.at(-1) ?? first;
      this.line(last.x, last.y, spacing);
    }
  }

  private put(x: number, y: number, gap: number): void {
    if (this.count >= MOST) return;
    this.x[this.count] = x;
    this.y[this.count] = y;
    this.gap[this.count] = gap;
    this.count++;
  }

  private line(x: number, y: number, spacing: number): void {
    const fromX = this.x[this.count - 1] ?? x;
    const fromY = this.y[this.count - 1] ?? y;
    const length = Math.hypot(x - fromX, y - fromY);
    if (length < 0.01) return;
    const parts = Math.ceil(length / spacing);
    for (let i = 1; i <= parts; i++) this.put(fromX + ((x - fromX) * i) / parts, fromY + ((y - fromY) * i) / parts, 0);
  }

  private corner(run: readonly Point[], i: number, radius: number, spacing: number): void {
    const a = run[i - 1];
    const b = run[i];
    const c = run[i + 1];
    if (!a || !b || !c) return;
    const before = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    const after = Math.hypot(c.x - b.x, c.y - b.y) || 1;
    const k = Math.min(radius, before) / before;
    const m = Math.min(radius, after) / after;
    const inX = b.x + (a.x - b.x) * k;
    const inY = b.y + (a.y - b.y) * k;
    const outX = b.x + (c.x - b.x) * m;
    const outY = b.y + (c.y - b.y) * m;
    this.line(inX, inY, spacing);
    for (let step = 1; step <= CURVE; step++) {
      const t = step / CURVE;
      const u = 1 - t;
      this.put(u * u * inX + 2 * u * t * b.x + t * t * outX, u * u * inY + 2 * u * t * b.y + t * t * outY, 0);
    }
  }
}
