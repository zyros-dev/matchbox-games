import { Board } from '../../components/board.ts';
import type { Room } from '../../components/run.ts';
import { color } from '../../theme.ts';
import { calmMotion } from '../../lib/util.ts';
import { JUICE, PAINT } from './art.ts';
import { FruitArt } from './fruit-art.ts';
import { DOOM, FLOOR, HELD, LINE, RADII, WIDTH, type Crate } from './rules.ts';

interface Ring {
  x: number;
  y: number;
  r: number;
  age: number;
  color: string;
  text: string;
}

const WALL = 9;
const SKY = 8;
const FOOT = 14;
const STRIP = 46;
const RING_LIFE = 0.7;

export class View {
  private readonly board: Board;
  private readonly art = new FruitArt();
  private rings: Ring[] = [];
  private scale = 1;
  private left = 0;
  private above = 0;
  private top = 0;
  private side = false;
  private clock = 0;

  constructor(stage: HTMLElement) {
    this.board = new Board(stage);
  }

  resize(room: Room): void {
    this.board.fit(room);
    const { width, height, top } = room;
    this.top = top;
    this.side = height < 500 && width > height * 1.3;
    const head = this.side ? 4 : top + SKY;
    const under = this.side ? FOOT : FOOT + STRIP;
    const tall = height - head - under;
    this.scale = Math.min((width - 24 - WALL * 2) / WIDTH, tall / (this.side ? FLOOR - HELD + 40 : FLOOR), 1.6);
    this.left = this.side ? width / 2 + 80 : (width - WIDTH * this.scale) / 2;
    const spare = Math.max(0, tall - FLOOR * this.scale);
    this.above = this.side ? height - FOOT - FLOOR * this.scale : head + spare / 2;
    this.art.make(RADII, this.scale * Math.min(devicePixelRatio, 2));
  }

  worldX(x: number): number {
    return (x - this.left) / this.scale;
  }

  pageAt(x: number, y: number): { x: number; y: number } {
    return { x: this.left + x * this.scale, y: this.above + y * this.scale };
  }

  ring(x: number, y: number, kind: number, r: number, text: string): void {
    this.rings.push({ x, y, r, age: 0, color: JUICE[kind] ?? PAINT.white, text });
  }

  reset(): void {
    this.rings.length = 0;
  }

  draw(crate: Crate, dt: number): void {
    const { pen } = this.board;
    this.clock += dt;
    this.board.clear();
    pen.save();
    pen.translate(this.left, this.above);
    pen.scale(this.scale, this.scale);
    this.crate(pen);
    this.line(pen, crate);
    this.hand(pen, crate);
    for (const f of crate.fruits) this.art.draw(pen, f.kind, f.x, f.y, f.r, f.angle);
    this.warning(pen, crate);
    this.pops(pen, dt);
    pen.restore();
    this.coming(pen, crate);
    if (!this.side) this.ladder(pen);
  }

  private crate(pen: CanvasRenderingContext2D): void {
    const top = LINE - 14;
    const back = pen.createLinearGradient(0, top, 0, FLOOR);
    back.addColorStop(0, 'rgb(10 2 14 / 0.2)');
    back.addColorStop(1, 'rgb(10 2 14 / 0.55)');
    pen.fillStyle = back;
    pen.fillRect(0, top, WIDTH, FLOOR - top);
    this.plank(pen, -WALL, top - 4, WALL, FLOOR - top + 4);
    this.plank(pen, WIDTH, top - 4, WALL, FLOOR - top + 4);
    this.plank(pen, -WALL - 4, FLOOR, WIDTH + WALL * 2 + 8, 13);
  }

  private plank(pen: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    pen.fillStyle = color.woodLow;
    pen.beginPath();
    pen.roundRect(x, y, w, h, 5);
    pen.fill();
    pen.fillStyle = color.wood;
    pen.beginPath();
    pen.roundRect(x, y, w, h - 4, 5);
    pen.fill();
    pen.fillStyle = 'rgb(255 181 154 / 0.45)';
    pen.fillRect(x + 3, y + 1.5, w - 6, 2);
  }

  private line(pen: CanvasRenderingContext2D, crate: Crate): void {
    const worry = Math.min(1, crate.danger * 3);
    const blink = calmMotion() ? 1 : 0.65 + 0.35 * Math.sin(this.clock * 11);
    pen.strokeStyle = worry > 0 ? color.glow : color.dim;
    pen.globalAlpha = worry > 0 ? blink : 0.55;
    pen.lineWidth = worry > 0 ? 4 : 3;
    pen.lineCap = 'round';
    pen.setLineDash([9, 11]);
    pen.beginPath();
    pen.moveTo(6, LINE);
    pen.lineTo(WIDTH - 6, LINE);
    pen.stroke();
    pen.setLineDash([]);
    pen.globalAlpha = 1;
  }

  private hand(pen: CanvasRenderingContext2D, crate: Crate): void {
    if (crate.lost) return;
    const r = RADII[crate.hand] ?? 13;
    const x = Math.max(r, Math.min(WIDTH - r, crate.aim));
    const end = crate.landing(x, r);
    pen.strokeStyle = 'rgb(255 230 214 / 0.35)';
    pen.lineWidth = 2.5;
    pen.setLineDash([2, 9]);
    pen.lineCap = 'round';
    pen.beginPath();
    pen.moveTo(x, HELD + r);
    pen.lineTo(x, end);
    pen.stroke();
    pen.setLineDash([]);
    pen.strokeStyle = 'rgb(255 230 214 / 0.3)';
    pen.beginPath();
    pen.arc(x, end, r - 1, 0, Math.PI * 2);
    pen.stroke();
    const fresh = crate.fruits.some((f) => f.age < 0.2 && f.y < HELD + r);
    if (crate.wait <= 0 && !fresh) this.art.draw(pen, crate.hand, x, HELD, r, 0);
  }

  private warning(pen: CanvasRenderingContext2D, crate: Crate): void {
    if (crate.danger < 0.2) return;
    pen.strokeStyle = color.glow;
    pen.lineWidth = 5;
    for (const f of crate.fruits) {
      if (f.above < 0.35) continue;
      const left = Math.max(0.03, 1 - f.above / DOOM);
      pen.beginPath();
      pen.arc(f.x, f.y, f.r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
      pen.stroke();
    }
    this.word(pen, crate.lost ? 'Too full!' : 'Too high!', WIDTH / 2, LINE + 22, 24, color.glowTop);
  }

  private pops(pen: CanvasRenderingContext2D, dt: number): void {
    this.rings = this.rings.filter((ring) => (ring.age += dt) < RING_LIFE);
    for (const ring of this.rings) {
      const t = ring.age / RING_LIFE;
      if (!calmMotion() && t < 0.5) {
        pen.globalAlpha = 1 - t * 2;
        pen.strokeStyle = ring.color;
        pen.lineWidth = 7 * (1 - t);
        pen.beginPath();
        pen.arc(ring.x, ring.y, ring.r * (0.9 + t * 1.2), 0, Math.PI * 2);
        pen.stroke();
      }
      pen.globalAlpha = Math.min(1, (1 - t) * 2.5);
      const x = Math.max(34, Math.min(WIDTH - 34, ring.x));
      this.word(pen, ring.text, x, ring.y - ring.r * 0.5 - (calmMotion() ? 0 : t * 30), 22, color.cream);
      pen.globalAlpha = 1;
    }
  }

  private word(pen: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill: string): void {
    pen.font = `900 ${size}px Nunito, sans-serif`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.lineJoin = 'round';
    pen.lineWidth = 5;
    pen.strokeStyle = color.plumEdge;
    pen.strokeText(text, x, y);
    pen.fillStyle = fill;
    pen.fillText(text, x, y);
  }

  private coming(pen: CanvasRenderingContext2D, crate: Crate): void {
    const x = this.side ? this.left - 30 : this.board.width - 24;
    const y = this.side ? this.board.height / 2 : this.top - 10;
    this.word(pen, 'Next', x - 36, y, 13, color.dim);
    this.art.draw(pen, crate.next, x, y, Math.min(16, 8 + crate.next * 2), 0);
  }

  private ladder(pen: CanvasRenderingContext2D): void {
    const wide = Math.min(this.board.width - 16, 420);
    const unit = wide / RADII.reduce((sum, _, kind) => sum + this.chip(kind) * 2 + 3, 0);
    const y = Math.min(this.board.height - STRIP / 2, this.above + (FLOOR + 13) * this.scale + STRIP / 2);
    let x = (this.board.width - wide) / 2;
    for (let kind = 0; kind < RADII.length; kind++) {
      const r = this.chip(kind) * unit;
      this.art.draw(pen, kind, x + r, y, r, 0);
      x += r * 2 + 3 * unit;
    }
  }

  private chip(kind: number): number {
    return 9 + kind * 0.9;
  }
}
