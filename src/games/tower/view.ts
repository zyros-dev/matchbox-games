import type { Board } from '../../components/board.ts';
import type { Room } from '../../components/run.ts';
import { calmMotion } from '../../lib/util.ts';
import { color } from '../../theme.ts';
import { paintOf, type Paint } from './art.ts';
import { ACROSS, DEEP, drawBox, screenX, screenY } from './box.ts';
import { BASE, TALL, type Axis, type Box, type Tower } from './rules.ts';
import { drawSky } from './sky.ts';

const WIDE = 330;
const HIGH = 440;
const LARGEST = 1.8;
const TOP_AT = 0.56;
const STAND = 46;
const CARD_FROM = 0.55;
const FOLLOW = 7;
const FALL = 900;
const RING_LIFE = 0.55;

interface Piece {
  readonly box: Box;
  readonly paint: Paint;
  readonly behind: boolean;
  readonly vx: number;
  readonly vz: number;
  readonly spin: number;
  y: number;
  vy: number;
  turn: number;
  age: number;
}

interface Ring {
  readonly box: Box;
  readonly y: number;
  readonly strong: number;
  age: number;
}

export class TowerView {
  private level = 0;
  private middle = { x: 0, z: 0 };
  private zoom = 0;
  private shake = 0;
  private squash = 0;
  private time = 0;
  private pieces: Piece[] = [];
  private rings: Ring[] = [];
  private top = 0;
  private readonly board: Board;

  constructor(board: Board) {
    this.board = board;
  }

  fit(room: Room): void {
    this.board.fit(room);
    this.top = room.top;
  }

  reset(): void {
    this.level = 0;
    this.middle = { x: 0, z: 0 };
    this.zoom = 0;
    this.shake = 0;
    this.squash = 0;
    this.pieces = [];
    this.rings = [];
  }

  cut(box: Box, count: number, axis: Axis, toward: number, whole: boolean): void {
    this.pieces.push({
      box: { ...box },
      paint: paintOf(count),
      behind: toward < 0,
      vx: axis === 'x' ? toward * (whole ? 70 : 45) : 0,
      vz: axis === 'z' ? toward * (whole ? 70 : 45) : 0,
      spin: (axis === 'x' ? toward : -toward) * (whole ? 2.4 : 3.6),
      y: (count - 1) * TALL,
      vy: 60,
      turn: 0,
      age: 0,
    });
    this.squash = 1;
    if (whole) this.shake = 1;
  }

  glow(tower: Tower, strong: number): void {
    this.rings.push({ box: { ...tower.top }, y: tower.count * TALL, strong, age: 0 });
    this.squash = 1;
  }

  spot(box: Box, level: number): { x: number; y: number } {
    const s = this.scale();
    return {
      x: this.board.width / 2 + (screenX(box.x, box.z) - screenX(this.middle.x, this.middle.z)) * s,
      y: this.anchor() + (screenY(box.x, box.z, level * TALL) - this.focus()) * s,
    };
  }

  draw(dt: number, tower: Tower): void {
    this.advance(dt, tower);
    const { board } = this;
    const { pen, width, height } = board;
    board.clear();
    const s = this.scale();
    drawSky(pen, { width, height, level: this.level, time: this.time, step: TALL * s });
    pen.save();
    const jolt = calmMotion() ? 0 : Math.sin(this.time * 70) * this.shake * 6;
    pen.translate(width / 2 + jolt, this.anchor());
    pen.scale(s, s);
    pen.translate(-screenX(this.middle.x, this.middle.z), -this.focus());
    this.fallen(true);
    this.stand();
    this.stack(tower, s);
    this.glowing();
    this.moving(tower);
    this.fallen(false);
    pen.restore();
  }

  private full(): number {
    const { width, height } = this.board;
    return Math.min(width / WIDE, height / HIGH + 0.12, LARGEST);
  }

  private scale(): number {
    const near = this.full();
    const tall = this.level * TALL + STAND + BASE + TALL;
    const room = this.floor() - this.top - 24;
    const far = Math.min(near, room / tall);
    return near + (far - near) * this.zoom;
  }

  private anchor(): number {
    const { height } = this.board;
    const near = Math.max(height * TOP_AT, this.top + 80 * this.full());
    return near + ((this.top + this.floor()) / 2 - near) * this.zoom;
  }

  private floor(): number {
    const { width, height } = this.board;
    return height > width ? height * CARD_FROM : height - 16;
  }

  private focus(): number {
    const near = -(this.level + 0.5) * TALL;
    const whole = -((this.level + 1) * TALL - STAND) / 2;
    return near + (whole - near) * this.zoom;
  }

  private advance(dt: number, tower: Tower): void {
    this.time += dt;
    const ease = 1 - Math.exp(-dt * FOLLOW);
    this.level += (tower.count - this.level) * ease;
    const aim = tower.over ? { x: 0, z: 0 } : tower.top;
    this.middle.x += (aim.x - this.middle.x) * ease;
    this.middle.z += (aim.z - this.middle.z) * ease;
    this.zoom += ((tower.over ? 1 : 0) - this.zoom) * ease;
    this.shake = Math.max(0, this.shake - dt * 3);
    this.squash = Math.max(0, this.squash - dt * 6);
    for (const p of this.pieces) {
      p.age += dt;
      p.vy -= FALL * dt;
      p.y += p.vy * dt;
      p.box.x += p.vx * dt;
      p.box.z += p.vz * dt;
      p.turn += p.spin * dt;
    }
    for (const r of this.rings) r.age += dt;
    this.pieces = this.pieces.filter((p) => p.age < 2);
    this.rings = this.rings.filter((r) => r.age < RING_LIFE);
  }

  private stand(): void {
    this.slab(34, -900, -10);
    this.slab(52, -22, -10);
    this.slab(BASE * 0.62, -12, 0);
  }

  private slab(half: number, low: number, high: number): void {
    const { pen } = this.board;
    const wide = half * 2 * ACROSS;
    const deep = half * 2 * DEEP;
    const quad = (fill: string, points: readonly number[]): void => {
      pen.fillStyle = fill;
      pen.beginPath();
      for (let i = 0; i < points.length; i += 2) pen.lineTo(points[i] ?? 0, points[i + 1] ?? 0);
      pen.fill();
    };
    quad(color.wood, [-wide, -high, 0, deep - high, 0, deep - low, -wide, -low]);
    quad(color.woodLow, [wide, -high, 0, deep - high, 0, deep - low, wide, -low]);
    quad(color.plum, [0, -deep - high, wide, -high, 0, deep - high, -wide, -high]);
    pen.strokeStyle = color.woodLight;
    pen.lineWidth = 2;
    pen.beginPath();
    pen.lineTo(-wide, -high);
    pen.lineTo(0, deep - high);
    pen.lineTo(wide, -high);
    pen.stroke();
  }

  private stack(tower: Tower, s: number): void {
    const { pen, height } = this.board;
    const seen = Math.ceil(height / (TALL * s)) + 6;
    const last = tower.boxes.length - 1;
    for (let i = Math.max(0, last - seen); i <= last; i++) {
      const box = tower.boxes[i];
      if (!box) continue;
      const sink = i === last && !calmMotion() ? Math.sin(this.squash * Math.PI) * 4 : 0;
      drawBox(pen, box, i * TALL - sink, paintOf(i), i === last);
    }
  }

  private moving(tower: Tower): void {
    const m = tower.mover;
    if (!m || tower.over) return;
    const { pen } = this.board;
    pen.fillStyle = 'rgba(10,2,14,.28)';
    pen.save();
    pen.transform(ACROSS, DEEP, -ACROSS, DEEP, 0, -(tower.count + 1) * TALL);
    const under = tower.top;
    const x0 = Math.max(m.x - m.w / 2, under.x - under.w / 2);
    const x1 = Math.min(m.x + m.w / 2, under.x + under.w / 2);
    const z0 = Math.max(m.z - m.d / 2, under.z - under.d / 2);
    const z1 = Math.min(m.z + m.d / 2, under.z + under.d / 2);
    if (x1 > x0 && z1 > z0) pen.fillRect(x0, z0, x1 - x0, z1 - z0);
    pen.restore();
    drawBox(pen, m, (tower.count + 1) * TALL, paintOf(tower.count + 1), true);
  }

  private glowing(): void {
    const { pen } = this.board;
    for (const ring of this.rings) {
      const part = ring.age / RING_LIFE;
      const grow = 6 + part * (20 + ring.strong * 5);
      const { x, z, w, d } = ring.box;
      pen.save();
      pen.transform(ACROSS, DEEP, -ACROSS, DEEP, 0, -ring.y);
      pen.globalAlpha = 1 - part;
      pen.strokeStyle = color.glowTop;
      pen.beginPath();
      pen.roundRect(x - w / 2 - grow, z - d / 2 - grow, w + grow * 2, d + grow * 2, 10 + grow / 2);
      pen.lineWidth = 9 * (1 - part) + 2;
      pen.stroke();
      pen.strokeStyle = color.cream;
      pen.lineWidth = 2;
      pen.stroke();
      pen.restore();
    }
  }

  private fallen(behind: boolean): void {
    const { pen } = this.board;
    for (const p of this.pieces) {
      if (p.behind !== behind) continue;
      const x = screenX(p.box.x, p.box.z);
      const y = screenY(p.box.x, p.box.z, p.y + TALL / 2);
      pen.save();
      pen.globalAlpha = Math.min(1, (2 - p.age) * 1.5);
      pen.translate(x, y);
      pen.rotate(calmMotion() ? 0 : p.turn);
      pen.translate(-x, -y);
      drawBox(pen, p.box, p.y, p.paint, false);
      pen.restore();
    }
  }
}
