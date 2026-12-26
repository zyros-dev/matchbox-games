/** Embers, drops and flying matches on a canvas over the page. The clock stops when nothing flies. */
import { calmMotion } from '../lib/util.ts';

export interface Burst {
  /** Screen pixels. */
  readonly x: number;
  readonly y: number;
  readonly count: number;
  readonly colors: readonly string[];
  readonly look?: 'ember' | 'drop' | 'match';
  /** Pixels a second. */
  readonly speed?: number;
  /** Seconds. */
  readonly life?: number;
  readonly size?: number;
  readonly gravity?: number;
  /** Direction in radians and how wide it spreads. Up is -PI/2. */
  readonly aim?: number;
  readonly spread?: number;
}

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  spin: number;
  age: number;
  readonly life: number;
  readonly size: number;
  readonly gravity: number;
  readonly color: string;
  readonly look: 'ember' | 'drop' | 'match';
}

export const EMBERS = ['#ffd257', '#ff9a3c', '#ff7a22', '#fff3cf'] as const;

export class Sparks {
  private readonly canvas: HTMLCanvasElement;
  private readonly pen: CanvasRenderingContext2D | null;
  private bits: Bit[] = [];
  private last = 0;
  private running = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.pen = canvas.getContext('2d');
  }

  burst(b: Burst): void {
    if (calmMotion()) return;
    const { look = 'ember', speed = 220, life = 0.8, size = 8, gravity = 220 } = b;
    const { aim = -Math.PI / 2, spread = Math.PI * 2 } = b;
    for (let i = 0; i < b.count; i++) {
      const angle = aim + (Math.random() - 0.5) * spread;
      const fast = speed * (0.35 + Math.random() * 0.65);
      this.bits.push({
        x: b.x,
        y: b.y,
        vx: Math.cos(angle) * fast,
        vy: Math.sin(angle) * fast,
        turn: Math.random() * 6,
        spin: (Math.random() - 0.5) * 16,
        age: 0,
        life: life * (0.6 + Math.random() * 0.4),
        size: size * (0.55 + Math.random() * 0.45),
        gravity,
        color: b.colors[i % b.colors.length] ?? '#ffffff',
        look,
      });
    }
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this.step);
  }

  /** For a won level: matches fly up from the bottom corners. */
  celebrate(): void {
    const speed = Math.min(1150, innerHeight * 1.35);
    const both = {
      y: innerHeight + 10,
      look: 'match',
      speed,
      life: 2.2,
      size: 30,
      gravity: 900,
      colors: ['#fff'],
    } as const;
    this.burst({ ...both, x: 0, count: 14, aim: -1.15, spread: 0.6 });
    this.burst({ ...both, x: innerWidth, count: 14, aim: -1.99, spread: 0.6 });
    this.burst({ x: innerWidth / 2, y: innerHeight * 0.42, count: 34, colors: EMBERS, speed: 420, life: 1.3, size: 9 });
  }

  private readonly step = (now: number): void => {
    const { pen, canvas } = this;
    if (!pen) return;
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    const sharp = Math.min(devicePixelRatio, 2);
    const width = Math.round(innerWidth * sharp);
    const height = Math.round(innerHeight * sharp);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, width, height);
    this.bits = this.bits.filter((b) => (b.age += dt) < b.life);
    for (const b of this.bits) {
      const slow = Math.exp(-dt * (b.gravity > 400 ? 0.8 : 2.4));
      b.vx *= slow;
      b.vy = b.vy * slow + b.gravity * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.turn += b.spin * dt;
      this.draw(pen, b, sharp);
    }
    this.running = this.bits.length > 0;
    if (this.running) requestAnimationFrame(this.step);
  };

  private draw(pen: CanvasRenderingContext2D, b: Bit, sharp: number): void {
    const left = 1 - b.age / b.life;
    pen.globalAlpha = Math.min(1, left * 2.2);
    pen.setTransform(sharp, 0, 0, sharp, b.x * sharp, b.y * sharp);
    if (b.look === 'match') {
      const s = b.size / 26;
      pen.rotate(b.turn);
      pen.scale(s, s);
      pen.fillStyle = '#efc08a';
      pen.beginPath();
      pen.roundRect(-13, -1.8, 22, 3.6, 1.5);
      pen.fill();
      pen.fillStyle = '#f0453f';
      pen.beginPath();
      pen.ellipse(9, 0, 4, 3.4, 0, 0, 7);
      pen.fill();
      return;
    }
    const r = (b.size / 2) * (0.4 + 0.6 * Math.min(1, left * 1.6));
    pen.fillStyle = b.color;
    if (b.look === 'ember') {
      const solid = pen.globalAlpha;
      pen.globalAlpha = solid * 0.28;
      pen.beginPath();
      pen.arc(0, 0, r * 1.9, 0, 7);
      pen.fill();
      pen.globalAlpha = solid;
    }
    pen.beginPath();
    pen.arc(0, 0, r, 0, 7);
    pen.fill();
  }
}
