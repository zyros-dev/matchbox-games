import type { Pen } from './art.ts';
import type { Box } from './box.ts';

const SHIVER_NEAR = 230;
const RING_TIME = 0.45;

interface Hit {
  age: number;
  readonly strong: number;
}

interface Ring {
  readonly x: number;
  readonly y: number;
  readonly color: string;
  age: number;
}

export interface Bounce {
  readonly sink: number;
  readonly tilt: number;
  readonly drawer: number;
}

const STILL: Bounce = { sink: 0, tilt: 0, drawer: 0 };

export class Wobbles {
  private readonly hits = new Map<number, Hit>();
  private readonly rings: Ring[] = [];
  private kick = 0;
  private push = 0;

  get camera(): number {
    return this.kick;
  }

  reset(): void {
    this.hits.clear();
    this.rings.length = 0;
    this.kick = this.push = 0;
  }

  land(box: Box, impact: number, boxes: readonly Box[]): void {
    const hard = Math.min(1.6, Math.max(0.7, impact / 650));
    const worn = 1 + (1 - box.lives / box.strength) * 0.8;
    for (const other of boxes)
      if (Math.abs(other.y - box.y) < SHIVER_NEAR) this.hits.set(other.id, { age: 0, strong: 0.2 * hard });
    this.hits.set(box.id, { age: 0, strong: hard * worn });
    this.push += 130 * hard * hard;
  }

  ring(x: number, y: number, color: string): void {
    this.rings.push({ x, y, color, age: 0 });
  }

  advance(dt: number): void {
    for (const [id, hit] of this.hits) {
      hit.age += dt;
      if (hit.age > 0.9) this.hits.delete(id);
    }
    for (const r of this.rings) r.age += dt;
    while ((this.rings[0]?.age ?? 0) > RING_TIME) this.rings.shift();
    const step = Math.min(dt, 1 / 40);
    this.push += (-260 * this.kick - 15 * this.push) * step;
    this.kick += this.push * step;
  }

  of(id: number): Bounce {
    const hit = this.hits.get(id);
    if (!hit) return STILL;
    const fade = hit.strong * Math.exp(-hit.age * 5.5);
    const swing = Math.sin(hit.age * 21);
    return {
      sink: fade * swing * 19,
      tilt: fade * Math.sin(hit.age * 15) * 0.13,
      drawer: hit.strong > 0.5 ? fade * Math.abs(Math.sin(hit.age * 13)) * 15 : 0,
    };
  }

  drawRings(pen: Pen): void {
    for (const r of this.rings) {
      const part = r.age / RING_TIME;
      pen.globalAlpha = 1 - part;
      pen.strokeStyle = r.color;
      pen.lineWidth = 7 * (1 - part) + 1;
      pen.beginPath();
      pen.arc(r.x, -r.y, 14 + part * 52, 0, 7);
      pen.stroke();
    }
    pen.globalAlpha = 1;
  }
}
