import { disc, type Pen } from './art.ts';

interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  color: string;
  fall: number;
}

const MOST = 90;

export interface Spray {
  readonly x: number;
  readonly y: number;
  readonly count: number;
  readonly color: string;
  readonly speed: number;
  readonly size: number;
  readonly fall: number;
}

export class Puffs {
  private readonly all: Puff[] = Array.from({ length: MOST }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    age: 1,
    life: 1,
    size: 0,
    color: '#fff',
    fall: 0,
  }));
  private next = 0;

  reset(): void {
    for (const p of this.all) p.age = p.life;
  }

  spray({ x, y, count, color, speed, size, fall }: Spray): void {
    for (let i = 0; i < count; i++) {
      const p = this.all[this.next++ % MOST];
      if (!p) return;
      const angle = Math.PI * (1 + Math.random());
      const fast = speed * (0.4 + Math.random() * 0.6);
      p.x = x + (Math.random() - 0.5) * 24;
      p.y = -y;
      p.vx = Math.cos(angle) * fast;
      p.vy = Math.sin(angle) * fast * 0.8;
      p.age = 0;
      p.life = 0.3 + Math.random() * 0.35;
      p.size = size * (0.6 + Math.random() * 0.4);
      p.color = color;
      p.fall = fall;
    }
  }

  advance(dt: number): void {
    for (const p of this.all) {
      if (p.age >= p.life) continue;
      p.age += dt;
      p.vy += p.fall * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  draw(pen: Pen): void {
    for (const p of this.all) {
      if (p.age >= p.life) continue;
      const left = 1 - p.age / p.life;
      pen.globalAlpha = left;
      disc(pen, p.x, p.y, p.size * (0.4 + 0.6 * left), p.color);
    }
    pen.globalAlpha = 1;
  }
}
