import { disc, flame, flameShape, hop, type Pen } from './art.ts';
import type { Power } from './box.ts';
import { lantern, match, spring } from './gear.ts';
import { RADIUS, offset } from './physics.ts';

const STIFF = 460;
const DAMP = 8;
const LAG = 170;
const LAG_DAMP = 11;
const TRAIL = 9;
const SPIN_TIME = 0.55;
const SLICE = 1 / 90;

export interface Look {
  readonly x: number;
  readonly speed: number;
  readonly out: boolean;
  readonly surging: boolean;
  readonly gear: Power | null;
  readonly worn: boolean;
  readonly calm: boolean;
}

class Spring {
  value = 0;
  private push = 0;
  private readonly stiff: number;
  private readonly damp: number;

  constructor(stiff: number, damp: number) {
    this.stiff = stiff;
    this.damp = damp;
  }

  set(value: number): void {
    this.value = value;
    this.push = 0;
  }

  follow(aim: number, dt: number): void {
    for (let left = dt; left > 0; left -= SLICE) {
      const slice = Math.min(left, SLICE);
      this.push += (this.stiff * (aim - this.value) - this.damp * this.push) * slice;
      this.value += this.push * slice;
    }
  }
}

export class Hero {
  private readonly squash = new Spring(STIFF, DAMP);
  private readonly side = new Spring(LAG, LAG_DAMP);
  private readonly rise = new Spring(LAG, LAG_DAMP);
  private lastX: number | null = null;
  private time = 0;
  private spin = 1;
  private turns = 0;
  private readonly trail: { x: number; y: number }[] = [];

  reset(): void {
    for (const s of [this.squash, this.side, this.rise]) s.set(0);
    this.lastX = null;
    this.spin = 1;
    this.turns = 0;
    this.trail.length = 0;
  }

  land(impact: number): void {
    this.squash.set(0.46 + 0.16 * Math.min(1, impact / 1300));
    this.spin = 1;
    this.turns = 0;
  }

  launch(): void {
    this.turns = 1;
  }

  advance(dt: number, look: Look): void {
    this.time += dt;
    this.squash.follow(0, dt);
    const moved = this.lastX === null || dt <= 0 ? 0 : offset(this.lastX, look.x) / dt;
    this.lastX = look.x;
    this.side.follow(Math.max(-420, Math.min(420, moved)) / 420, dt);
    this.rise.follow(Math.max(-1.3, Math.min(1.3, look.speed / 650)), dt);
    if (this.turns && look.speed < 160 && look.speed !== 0) {
      this.turns = 0;
      this.spin = 0;
    }
    this.spin = look.gear === 'rocket' ? 1 : Math.min(1, this.spin + dt / SPIN_TIME);
  }

  remember(x: number, y: number): void {
    this.trail.unshift({ x, y });
    if (this.trail.length > TRAIL) this.trail.pop();
  }

  tail(pen: Pen): void {
    this.trail.forEach((spot, i) => {
      const part = 1 - i / TRAIL;
      pen.globalAlpha = 0.18 * part;
      disc(pen, spot.x, spot.y, RADIUS * (0.25 + 0.65 * part), i % 2 ? hop.flame : hop.core);
    });
    pen.globalAlpha = 1;
  }

  draw(pen: Pen, look: Look): void {
    const lean = look.calm ? 0 : this.side.value;
    const stretch = Math.min(0.34, Math.abs(look.speed) / 2500);
    const tall = look.calm ? 1 : Math.max(0.55, Math.min(1.55, 1 + stretch - this.squash.value));
    pen.save();
    this.ride(pen, look, tall);
    pen.translate(0, RADIUS * (1 - tall));
    pen.rotate(lean * 0.3 + (look.calm || this.spin >= 1 ? 0 : (1 - Math.cos(this.spin * Math.PI)) * Math.PI));
    pen.scale(1 / tall ** 0.8, tall);
    this.body(pen, look, lean);
    this.face(pen, look, lean);
    pen.restore();
    if (look.gear === 'lantern' && look.worn) lantern(pen, RADIUS + 8 + Math.sin(this.time * 5));
  }

  private ride(pen: Pen, look: Look, tall: number): void {
    if (!look.worn) return;
    pen.save();
    if (look.gear === 'rocket') {
      pen.translate(0, RADIUS + 30);
      pen.scale(1.3, 1.1);
      match(pen, 56, 34 + Math.sin(this.time * 40) * 7);
    } else if (look.gear === 'spring') {
      pen.translate(0, RADIUS - 2);
      spring(pen, 8 + 12 * Math.max(0.2, tall - 0.3));
    }
    pen.restore();
  }

  private body(pen: Pen, look: Look, lean: number): void {
    const flick = Math.sin(this.time * 17) * 2;
    const up = look.out || look.calm ? 0 : this.rise.value;
    pen.fillStyle = look.out ? hop.ash : hop.flame;
    const size = look.out ? 12 : 20 + flick - up * 6 + Math.max(0, -up) * 3;
    flameShape(pen, 0, -7, size, -lean * 17 + flick);
    disc(pen, 0, 0, RADIUS + 1.5, look.out ? hop.ash : hop.flame);
    if (look.out) return;
    disc(pen, 0, 1, RADIUS - 1.5, '#ffb52e');
    disc(pen, 0, 3, RADIUS - 5, hop.core);
    if (look.surging) flame(pen, 0, RADIUS + 8, 11 + flick);
  }

  private face(pen: Pen, look: Look, lean: number): void {
    const up = look.calm ? 0 : this.rise.value;
    const low = up * 2.6;
    for (const side of [-1, 1]) {
      const x = side * 5.6 + lean * 3.4;
      if (look.out) {
        this.shut(pen, x);
        continue;
      }
      disc(pen, x, -2 + low, 5.2, '#ffffff');
      disc(pen, x + lean * 2.4, -2 + low - up * 2.6, 2.9, hop.eye);
      disc(pen, x + lean * 2.4 - 1, -3 + low - up * 2.6, 1, '#ffffff');
    }
    this.mouth(pen, look, lean * 3.4, 5 + low);
  }

  private mouth(pen: Pen, look: Look, x: number, y: number): void {
    pen.strokeStyle = pen.fillStyle = hop.eye;
    pen.lineWidth = 1.8;
    pen.beginPath();
    if (look.surging || look.out || this.spin < 1) {
      pen.ellipse(x, y + 2, 3, 3.6, 0, 0, 7);
      pen.fill();
      return;
    }
    pen.arc(x, y, 3.4, 0.25, Math.PI - 0.25);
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
