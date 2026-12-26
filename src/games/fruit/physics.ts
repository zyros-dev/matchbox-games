import { at } from '../../lib/util.ts';

export interface Ball {
  readonly id: number;
  readonly slot: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  r: number;
  hit: number;
}

export const SLOTS = 220;
const GRAVITY = 1500;
const BOUNCE = 0.22;
const BOUNCE_FROM = 90;
const GRIP = 0.5;
const NEAR = 0.8;
const SLOP = 0.12;
const PUSH = 0.55;
const SPEED_PASSES = 8;
const PLACE_PASSES = 5;
const ROLL_DRAG = 0.9;
const AIR_DRAG = 0.12;
const WALLS = 3;
const CONTACTS = SLOTS * 8;
const ROW = SLOTS + WALLS;

interface Contact {
  a: Ball;
  b: Ball | null;
  nx: number;
  ny: number;
  ima: number;
  imb: number;
  rb: number;
  jn: number;
  jt: number;
  target: number;
  cell: number;
}

const inverseMass = (ball: Ball): number => 100 / (ball.r * Math.sqrt(ball.r));

export class Solver {
  private readonly contacts: Contact[] = [];
  private readonly savedN = new Float64Array(SLOTS * ROW);
  private readonly savedT = new Float64Array(SLOTS * ROW);
  private readonly savedKey = new Float64Array(SLOTS * ROW);
  private readonly savedAt = new Int32Array(SLOTS * ROW);
  private count = 0;
  private tick = 1;

  private readonly width: number;
  private readonly floor: number;

  constructor(width: number, floor: number) {
    this.width = width;
    this.floor = floor;
  }

  step(balls: readonly Ball[], dt: number): void {
    this.tick++;
    for (const ball of balls) {
      ball.vy += GRAVITY * dt;
      ball.hit = 0;
    }
    this.collect(balls);
    this.warm();
    for (let pass = 0; pass < SPEED_PASSES; pass++) this.solveSpeeds(pass);
    this.remember();
    this.move(balls, dt);
    for (let pass = 0; pass < PLACE_PASSES; pass++) this.solvePlaces(balls, pass);
  }

  forget(): void {
    this.savedAt.fill(0);
    this.count = 0;
  }

  private collect(balls: readonly Ball[]): void {
    this.count = 0;
    for (let i = 0; i < balls.length; i++) {
      const a = at(balls, i);
      for (let k = i + 1; k < balls.length; k++) {
        const b = at(balls, k);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const reach = a.r + b.r + NEAR;
        const far = dx * dx + dy * dy;
        if (far >= reach * reach) continue;
        const d = Math.sqrt(far);
        if (d > 0.001) this.touch(a, b, dx / d, dy / d, b.slot);
        else this.touch(a, b, 0, -1, b.slot);
      }
      if (a.x - a.r < NEAR) this.touch(a, null, -1, 0, SLOTS);
      if (a.x + a.r > this.width - NEAR) this.touch(a, null, 1, 0, SLOTS + 1);
      if (a.y + a.r > this.floor - NEAR) this.touch(a, null, 0, 1, SLOTS + 2);
    }
  }

  private touch(a: Ball, b: Ball | null, nx: number, ny: number, other: number): void {
    if (this.count >= CONTACTS) return;
    let c = this.contacts[this.count];
    if (!c) {
      c = { a, b, nx, ny, ima: 0, imb: 0, rb: 0, jn: 0, jt: 0, target: 0, cell: 0 };
      this.contacts.push(c);
    }
    this.count++;
    c.a = a;
    c.b = b;
    c.nx = nx;
    c.ny = ny;
    c.ima = inverseMass(a);
    c.imb = b ? inverseMass(b) : 0;
    c.rb = b ? b.r : 0;
    c.cell = a.slot * ROW + other;
    const closing = ((b?.vx ?? 0) - a.vx) * nx + ((b?.vy ?? 0) - a.vy) * ny;
    c.target = closing < -BOUNCE_FROM ? -BOUNCE * closing : 0;
    if (closing < -BOUNCE_FROM) {
      a.hit = Math.max(a.hit, -closing);
      if (b) b.hit = Math.max(b.hit, -closing);
    }
  }

  private warm(): void {
    for (let i = 0; i < this.count; i++) {
      const c = at(this.contacts, i);
      const known = this.savedAt[c.cell] === this.tick - 1 && this.savedKey[c.cell] === this.keyOf(c);
      c.jn = known ? (this.savedN[c.cell] ?? 0) : 0;
      c.jt = known ? (this.savedT[c.cell] ?? 0) : 0;
      this.apply(c, c.jn, c.jt);
    }
  }

  private keyOf(c: Contact): number {
    return c.a.id * 1e6 + (c.b?.id ?? 0);
  }

  private remember(): void {
    for (let i = 0; i < this.count; i++) {
      const c = at(this.contacts, i);
      this.savedAt[c.cell] = this.tick;
      this.savedKey[c.cell] = this.keyOf(c);
      this.savedN[c.cell] = c.jn;
      this.savedT[c.cell] = c.jt;
    }
  }

  private apply(c: Contact, jn: number, jt: number): void {
    const { a, b, nx, ny, ima, imb } = c;
    const px = nx * jn - ny * jt;
    const py = ny * jn + nx * jt;
    a.vx -= px * ima;
    a.vy -= py * ima;
    a.spin -= (2 * jt * ima) / a.r;
    if (!b) return;
    b.vx += px * imb;
    b.vy += py * imb;
    b.spin -= (2 * jt * imb) / b.r;
  }

  private solveSpeeds(pass: number): void {
    const back = pass % 2 === 1;
    for (let i = 0; i < this.count; i++) {
      const c = at(this.contacts, back ? this.count - 1 - i : i);
      const { a, b, nx, ny } = c;
      const dvx = (b ? b.vx : 0) - a.vx;
      const dvy = (b ? b.vy : 0) - a.vy;
      const share = c.ima + c.imb;
      const slide = dvy * nx - dvx * ny - a.spin * a.r - (b ? b.spin * c.rb : 0);
      const most = GRIP * c.jn;
      const jt = Math.max(-most, Math.min(most, c.jt - slide / (3 * share)));
      const jn = Math.max(0, c.jn - (dvx * nx + dvy * ny - c.target) / share);
      this.apply(c, jn - c.jn, jt - c.jt);
      c.jn = jn;
      c.jt = jt;
    }
  }

  private move(balls: readonly Ball[], dt: number): void {
    const air = 1 - AIR_DRAG * dt;
    const roll = 1 - ROLL_DRAG * dt;
    for (const ball of balls) {
      ball.vx *= air;
      ball.vy *= air;
      ball.spin *= roll;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.angle += ball.spin * dt;
    }
  }

  private solvePlaces(balls: readonly Ball[], pass: number): void {
    for (let i = 0; i < this.count; i++) {
      const { a, b, ima, imb } = at(this.contacts, pass % 2 ? this.count - 1 - i : i);
      if (!b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      const over = a.r + b.r - d - SLOP;
      if (over <= 0 || d < 0.001) continue;
      const by = (over * PUSH) / (d * (ima + imb));
      a.x -= dx * by * ima;
      a.y -= dy * by * ima;
      b.x += dx * by * imb;
      b.y += dy * by * imb;
    }
    for (const ball of balls) this.keepInside(ball);
  }

  private keepInside(ball: Ball): void {
    if (ball.x < ball.r) ball.x = ball.r;
    if (ball.x > this.width - ball.r) ball.x = this.width - ball.r;
    if (ball.y > this.floor - ball.r) ball.y = this.floor - ball.r;
  }
}
