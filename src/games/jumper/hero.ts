import { disc, flame, flameShape, hop, type Pen } from './art.ts';
import { RADIUS, offset } from './physics.ts';

const STIFF = 420;
const DAMP = 17;
const TRAIL = 9;

export interface Look {
  readonly x: number;
  readonly speed: number;
  readonly out: boolean;
  readonly blasting: boolean;
}

export class Hero {
  private squash = 0;
  private push = 0;
  private side = 0;
  private lastX: number | null = null;
  private time = 0;
  private readonly trail: { x: number; y: number }[] = [];

  reset(): void {
    this.squash = this.push = this.side = 0;
    this.lastX = null;
    this.trail.length = 0;
  }

  land(): void {
    this.squash = 0.42;
    this.push = 0;
  }

  advance(dt: number, look: Look): void {
    this.time += dt;
    this.push += (-STIFF * this.squash - DAMP * this.push) * Math.min(dt, 1 / 40);
    this.squash += this.push * Math.min(dt, 1 / 40);
    const moved = this.lastX === null || dt <= 0 ? 0 : offset(this.lastX, look.x) / dt;
    this.lastX = look.x;
    this.side += (Math.max(-420, Math.min(420, moved)) - this.side) * Math.min(1, dt * 18);
  }

  remember(x: number, y: number): void {
    this.trail.unshift({ x, y });
    if (this.trail.length > TRAIL) this.trail.pop();
  }

  tail(pen: Pen): void {
    this.trail.forEach((spot, i) => {
      const part = 1 - i / TRAIL;
      pen.globalAlpha = 0.28 * part;
      disc(pen, spot.x, spot.y, RADIUS * (0.25 + 0.65 * part), i % 2 ? hop.flame : hop.core);
    });
    pen.globalAlpha = 1;
  }

  draw(pen: Pen, look: Look): void {
    const lean = this.side / 420;
    const stretch = Math.max(-0.1, Math.min(0.26, Math.abs(look.speed) / 3600));
    const tall = 1 + stretch - this.squash;
    const wide = 1 / Math.max(0.6, tall);
    pen.save();
    pen.translate(0, RADIUS * (1 - tall));
    pen.rotate(lean * 0.22);
    pen.scale(wide, tall);
    this.body(pen, look, lean);
    this.face(pen, look, lean);
    pen.restore();
  }

  private body(pen: Pen, look: Look, lean: number): void {
    const flick = Math.sin(this.time * 17) * 2;
    const up = look.out ? 0 : Math.max(-1, Math.min(1, look.speed / 650));
    pen.fillStyle = look.out ? hop.ash : hop.flame;
    flameShape(pen, 0, -7, look.out ? 12 : 19 + flick - up * 4, -lean * 13 + flick);
    disc(pen, 0, 0, RADIUS + 1.5, look.out ? hop.ash : hop.flame);
    if (look.out) return;
    disc(pen, 0, 1, RADIUS - 1.5, '#ffb52e');
    disc(pen, 0, 3, RADIUS - 5, hop.core);
    if (look.blasting) flame(pen, 0, RADIUS + 8, 11 + flick);
  }

  private face(pen: Pen, look: Look, lean: number): void {
    const gazeX = lean * 3;
    const gazeY = Math.max(-2.4, Math.min(2.4, -look.speed / 260));
    for (const side of [-1, 1]) {
      const x = side * 5.6 + lean * 3;
      if (look.out) {
        this.shut(pen, x);
        continue;
      }
      disc(pen, x, -2, 5, '#ffffff');
      disc(pen, x + gazeX * 0.7, -2 + gazeY * 0.8, 2.9, hop.eye);
      disc(pen, x + gazeX * 0.7 - 1, -3 + gazeY * 0.8, 1, '#ffffff');
    }
    pen.strokeStyle = pen.fillStyle = hop.eye;
    pen.lineWidth = 1.8;
    pen.beginPath();
    if (look.blasting || look.out) {
      pen.ellipse(lean * 3, 7, 3, 3.4, 0, 0, 7);
      pen.fill();
      return;
    }
    pen.arc(lean * 3, 5, 3.4, 0.25, Math.PI - 0.25);
    pen.stroke();
  }

  private shut(pen: Pen, x: number): void {
    pen.strokeStyle = hop.eye;
    pen.lineWidth = 2;
    pen.beginPath();
    pen.moveTo(x - 2.5, -4.5);
    pen.lineTo(x + 2.5, 0.5);
    pen.moveTo(x + 2.5, -4.5);
    pen.lineTo(x - 2.5, 0.5);
    pen.stroke();
  }
}
