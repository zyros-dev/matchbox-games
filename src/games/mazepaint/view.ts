import { calmMotion } from '../../lib/util.ts';
import { color } from '../../theme.ts';
import { drawBall, glowSprite, paleOf } from './art.ts';
import { arrange, drawFloor, drawTiles, drawWalls, middle, type Geometry, type Spot } from './board.ts';
import type { Dir, Level } from './rules.ts';

interface Roll {
  readonly cells: readonly number[];
  readonly paints: boolean;
}

type Step = Roll | { readonly bump: Dir };

export interface Hooks {
  readonly thud: (dir: Dir, cells: number) => void;
  readonly idle: () => void;
}

const SPREAD = 240;
const SQUASH = 260;
const BUMP = 150;
const RING = 600;
const SWAY = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;

function layer(width: number, height: number, sharp: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * sharp));
  canvas.height = Math.max(1, Math.round(height * sharp));
  const pen = canvas.getContext('2d');
  if (!pen) throw new Error('No canvas');
  pen.setTransform(sharp, 0, 0, sharp, 0, 0);
  return [canvas, pen];
}

export class View {
  geo!: Geometry;
  private readonly canvas: HTMLCanvasElement;
  private readonly pen: CanvasRenderingContext2D;
  private readonly level: Level;
  private readonly paint: string;
  private readonly glow: HTMLCanvasElement;
  private readonly hooks: Hooks;
  private floor!: HTMLCanvasElement;
  private top!: HTMLCanvasElement;
  private width = 0;
  private height = 0;
  private readonly painted = new Map<number, number>();
  private queue: Step[] = [];
  private now: Step | null = null;
  private since = 0;
  private lasts = 0;
  private ball: number;
  private hit: { readonly dir: Dir; readonly at: number } | null = null;
  private hinted: { readonly dir: Dir; readonly at: number } | null = null;
  private burstAt = -RING;
  private busy = 0;
  private frameId = 0;

  constructor(canvas: HTMLCanvasElement, level: Level, paint: string, hooks: Hooks) {
    const pen = canvas.getContext('2d');
    if (!pen) throw new Error('No canvas');
    this.canvas = canvas;
    this.pen = pen;
    this.level = level;
    this.paint = paint;
    this.hooks = hooks;
    this.glow = glowSprite(paint);
    this.ball = level.start;
  }

  get rolling(): boolean {
    return this.now !== null || this.queue.length > 0;
  }

  layout(width: number, height: number): void {
    const sharp = Math.min(devicePixelRatio, 2.5);
    this.width = width;
    this.height = height;
    this.geo = arrange(width, height, this.level);
    this.canvas.width = Math.round(width * sharp);
    this.canvas.height = Math.round(height * sharp);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    const [floor, floorPen] = layer(width, height, sharp);
    drawFloor(floorPen, this.geo, this.level);
    const [top, topPen] = layer(width, height, sharp);
    drawWalls(topPen, this.geo, this.level);
    drawTiles(topPen, this.geo, this.level);
    this.floor = floor;
    this.top = top;
    this.wake(0);
  }

  fits(width: number, height: number): boolean {
    return width === this.width && height === this.height;
  }

  reset(painted: Iterable<number>, ball: number): void {
    this.painted.clear();
    for (const cell of painted) this.painted.set(cell, -SPREAD);
    this.ball = ball;
    this.queue = [];
    this.now = null;
    this.hit = null;
    this.hinted = null;
    this.burstAt = -RING;
    this.wake(0);
  }

  rewind(painted: ReadonlySet<number>, cells: readonly number[]): void {
    this.reset(painted, cells[0] ?? this.ball);
    this.queue.push({ cells, paints: false });
    this.wake(0);
  }

  roll(cells: readonly number[]): void {
    this.hinted = null;
    this.queue.push({ cells, paints: true });
    this.wake(0);
  }

  bump(dir: Dir): void {
    if (this.queue.length > 3) return;
    this.queue.push({ bump: dir });
    this.wake(0);
  }

  hint(dir: Dir): void {
    this.hinted = { dir, at: performance.now() };
    this.wake(2400);
  }

  burst(): void {
    this.burstAt = performance.now();
    this.wake(RING);
  }

  spot(cell: number): Spot {
    return middle(this.geo, this.level, cell);
  }

  stop(): void {
    cancelAnimationFrame(this.frameId);
    this.frameId = 0;
  }

  private wake(span: number): void {
    this.busy = Math.max(this.busy, performance.now() + span);
    this.frameId ||= requestAnimationFrame(this.step);
  }

  private readonly step = (time: number): void => {
    this.frameId = 0;
    const clock = Math.max(time, performance.now());
    const was = this.rolling;
    this.advance(clock);
    this.draw(clock);
    const still = this.rolling;
    if (still || clock < this.busy) this.frameId ||= requestAnimationFrame(this.step);
    if (was && !still) this.hooks.idle();
  };

  private advance(clock: number): void {
    if (!this.now) this.begin(clock);
    const step = this.now;
    if (!step) return;
    const done = (clock - this.since) / this.lasts >= 1;
    if ('cells' in step) this.follow(step, clock);
    if (!done) return;
    this.now = null;
    if ('cells' in step) this.land(step, clock);
    this.busy = Math.max(this.busy, clock + Math.max(SPREAD, SQUASH) + 40);
    this.begin(clock);
  }

  private begin(clock: number): void {
    const step = this.queue.shift();
    if (!step) return;
    this.now = step;
    this.since = clock;
    const length = 'cells' in step ? Math.min(190, 60 + 19 * (step.cells.length - 1)) : BUMP;
    this.lasts = length / (1 + this.queue.length * 0.6);
    if ('bump' in step) this.hit = { dir: step.bump, at: clock };
  }

  private along(clock: number, cells: readonly number[]): number {
    const t = Math.min(1, Math.max(0, (clock - this.since) / this.lasts));
    return Math.pow(t, 1.35) * (cells.length - 1);
  }

  private follow(step: Roll, clock: number): void {
    if (!step.paints) return;
    const reached = Math.round(this.along(clock, step.cells));
    for (let i = 0; i <= reached; i++) {
      const cell = step.cells[i];
      if (cell !== undefined && !this.painted.has(cell)) this.painted.set(cell, clock);
    }
  }

  private land(step: Roll, clock: number): void {
    const end = step.cells[step.cells.length - 1] ?? this.ball;
    const before = step.cells[step.cells.length - 2] ?? end;
    this.ball = end;
    const a = this.spot(before);
    const b = this.spot(end);
    const dir: Dir = Math.abs(b.x - a.x) > Math.abs(b.y - a.y) ? (b.x > a.x ? 1 : 3) : b.y > a.y ? 2 : 0;
    this.hit = { dir, at: clock };
    this.hooks.thud(dir, step.cells.length - 1);
  }

  private where(clock: number): Spot {
    const step = this.now;
    if (!step || !('cells' in step)) return this.spot(this.ball);
    const d = this.along(clock, step.cells);
    const i = Math.min(Math.floor(d), step.cells.length - 2);
    const a = this.spot(step.cells[i] ?? this.ball);
    const b = this.spot(step.cells[i + 1] ?? this.ball);
    return { x: a.x + (b.x - a.x) * (d - i), y: a.y + (b.y - a.y) * (d - i) };
  }

  private draw(clock: number): void {
    const { pen, width, height } = this;
    pen.clearRect(0, 0, width, height);
    pen.drawImage(this.floor, 0, 0, width, height);
    this.drawPaint(clock);
    pen.drawImage(this.top, 0, 0, width, height);
    this.drawGlow(clock);
    this.drawHint(clock);
    this.drawBallAt(clock);
    this.drawRing(clock);
  }

  private drawPaint(clock: number): void {
    const { pen, geo } = this;
    const { cell } = geo;
    pen.fillStyle = this.paint;
    for (const [i, since] of this.painted) {
      const { x, y } = this.spot(i);
      const grown = calmMotion() ? 1 : Math.min(1, (clock - since) / SPREAD);
      if (grown >= 1) pen.fillRect(x - cell / 2 - 0.5, y - cell / 2 - 0.5, cell + 1, cell + 1);
      else {
        const side = cell * (0.4 + 0.6 * grown + 0.18 * Math.sin(grown * Math.PI));
        pen.beginPath();
        pen.roundRect(x - side / 2, y - side / 2, side, side, (side / 2) * (1 - grown * 0.7));
        pen.fill();
      }
    }
    pen.fillStyle = paleOf(this.paint);
    pen.globalAlpha = 0.5;
    for (const i of this.painted.keys()) {
      const { x, y } = this.spot(i);
      pen.beginPath();
      pen.ellipse(
        x - cell * 0.14 + (i % 3) * cell * 0.1,
        y + ((i % 5) - 2) * cell * 0.06,
        cell * 0.13,
        cell * 0.06,
        -0.5,
        0,
        7,
      );
      pen.fill();
    }
    pen.globalAlpha = 1;
  }

  private drawGlow(clock: number): void {
    const { pen, geo } = this;
    const reach = geo.cell * 2;
    pen.globalCompositeOperation = 'lighter';
    for (const [i, since] of this.painted) {
      const { x, y } = this.spot(i);
      const fresh = Math.max(0, 1 - (clock - since) / 500);
      const won = Math.max(0, 1 - (clock - this.burstAt) / RING);
      pen.globalAlpha = 0.11 + fresh * 0.22 + won * 0.25;
      pen.drawImage(this.glow, x - reach / 2, y - reach / 2, reach, reach);
    }
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = 'source-over';
  }

  private drawHint(clock: number): void {
    if (!this.hinted || this.rolling) return;
    const { pen, geo } = this;
    const { x, y } = this.spot(this.ball);
    const beat = clock < this.busy && !calmMotion() ? Math.sin((clock - this.hinted.at) / 130) : 0;
    pen.save();
    pen.translate(x, y);
    pen.rotate((this.hinted.dir * Math.PI) / 2);
    pen.translate(0, -geo.cell * (0.85 + beat * 0.12));
    const s = geo.cell * 0.36;
    pen.lineJoin = 'round';
    pen.lineWidth = 4;
    pen.strokeStyle = color.glowInk;
    pen.fillStyle = color.glow;
    pen.beginPath();
    pen.moveTo(0, -s);
    pen.lineTo(s, s * 0.45);
    pen.lineTo(-s, s * 0.45);
    pen.closePath();
    pen.stroke();
    pen.fill();
    pen.restore();
  }

  private drawBallAt(clock: number): void {
    const { pen, geo } = this;
    const r = geo.cell * 0.38;
    let { x, y } = this.where(clock);
    let wide = 1;
    let tall = 1;
    const step = this.now;
    const hit = this.hit;
    const age = hit ? (clock - hit.at) / SQUASH : 1;
    if (step && 'cells' in step) {
      const a = this.spot(step.cells[Math.floor(this.along(clock, step.cells))] ?? this.ball);
      const flat = Math.abs(a.y - y) < 0.5;
      if (!calmMotion()) [wide, tall] = flat ? [1.14, 0.88] : [0.88, 1.14];
    } else if (hit && age < 1 && !calmMotion()) {
      const [dx, dy] = SWAY[hit.dir];
      const push = Math.cos(age * Math.PI * 2.5) * (1 - age) ** 2;
      const thin = 1 - 0.34 * push;
      const fat = 1 + 0.26 * push;
      [wide, tall] = dx ? [thin, fat] : [fat, thin];
      x += dx * r * 0.34 * push;
      y += dy * r * 0.34 * push;
    }
    pen.save();
    pen.translate(x, y);
    pen.scale(wide, tall);
    drawBall(pen, r);
    pen.restore();
  }

  private drawRing(clock: number): void {
    const age = (clock - this.burstAt) / RING;
    if (age >= 1 || age < 0 || calmMotion()) return;
    const { pen, geo } = this;
    const { x, y } = this.spot(this.ball);
    pen.strokeStyle = paleOf(this.paint);
    pen.globalAlpha = 1 - age;
    pen.lineWidth = 8 * (1 - age) + 1;
    pen.beginPath();
    pen.arc(x, y, geo.cell * (0.4 + 3 * age), 0, 7);
    pen.stroke();
    pen.globalAlpha = 1;
  }
}
