import type { Board } from '../../components/board.ts';
import type { Room } from '../../components/run.ts';
import { calmMotion } from '../../lib/util.ts';
import { color } from '../../theme.ts';
import { disc, glowSprite, hop, shadow } from './art.ts';
import type { Box } from './box.ts';
import { drawBox, drawDrop, drawTrack } from './boxes.ts';
import { Wobbles } from './fx.ts';
import { drawItem, moth } from './gear.ts';
import { Hero, type Look } from './hero.ts';
import { drawBest, drawMarks, headShade } from './marks.ts';
import { WIDE, heightOf, offset, wrap } from './physics.ts';
import { Puffs } from './puffs.ts';
import { drawRoom } from './room.ts';
import type { World } from './rules.ts';

const SEEN = 600;
const LEVEL = 200;
const WARNING = 1;

export class View {
  readonly hero = new Hero();
  readonly puffs = new Puffs();
  readonly wobbles = new Wobbles();
  private readonly board: Board;
  private readonly warm = glowSprite(256, 'rgb(255 150 50 / 0.34)', 'rgb(255 120 40 / 0)');
  private readonly dark = glowSprite(256, 'rgb(10 2 14 / 0)', 'rgb(10 2 14 / 0.42)');
  private shade: CanvasGradient | null = null;
  private head = 0;
  private time = 0;
  private surge = 0;
  private shake = 0;
  private flash = 0;
  private gone = 0;
  private fit = { scale: 1, left: 0 };

  constructor(board: Board) {
    this.board = board;
  }

  get scale(): number {
    return this.fit.scale;
  }

  resize(room: Room): void {
    this.board.fit(room);
    this.head = room.top + 14;
    this.shade = headShade(this.board.pen, this.head);
    this.measure();
  }

  reset(): void {
    this.surge = this.shake = this.flash = this.gone = 0;
    this.hero.reset();
    this.puffs.reset();
    this.wobbles.reset();
  }

  jolt(by: number): void {
    this.shake = by;
    this.flash = by;
  }

  draw(world: World, dt: number, best: number): void {
    this.advance(world, dt);
    const { board } = this;
    const { pen, width, height } = board;
    const { scale, left } = this.fit;
    board.clear();
    pen.save();
    if (!calmMotion())
      pen.translate(
        Math.sin(this.time * 61) * this.shake * 7,
        Math.cos(this.time * 47) * this.shake * 5 + this.wobbles.camera,
      );
    const field = WIDE * scale;
    const level = heightOf(world.floor) / LEVEL;
    drawRoom(pen, { width, height, left, field, scale, floor: world.floor, level, time: this.time });
    pen.beginPath();
    pen.rect(left, -30, field, height + 60);
    pen.clip();
    this.light(world);
    pen.translate(left, height + world.floor * scale);
    pen.scale(scale, scale);
    this.world(world, best);
    pen.restore();
    this.streaks();
    this.cap();
  }

  private world(world: World, best: number): void {
    const { pen } = this.board;
    const top = world.floor + this.board.height / this.fit.scale + 40;
    drawMarks(pen, world.floor, top);
    drawBest(pen, best);
    this.boxes(world, top);
    this.drops(world, top);
    this.items(world, top);
    this.ember(world);
    if (calmMotion()) return;
    this.wobbles.drawRings(pen);
    this.puffs.draw(pen);
  }

  private cap(): void {
    if (!this.shade) return;
    const { pen, width } = this.board;
    pen.fillStyle = this.shade;
    pen.fillRect(0, 0, width, this.head);
  }

  private measure(): void {
    const { width, height } = this.board;
    const far = calmMotion() ? 1 : 1 - this.surge * 0.16;
    const scale = Math.min(width / WIDE, height / SEEN) * far;
    this.fit = { scale, left: (width - WIDE * scale) / 2 };
  }

  private advance(world: World, dt: number): void {
    this.time += dt;
    const surging = world.blasting || world.rocketing;
    this.surge += ((surging ? 1 : 0) - this.surge) * (1 - Math.exp(-dt * (surging ? 9 : 4)));
    this.shake = Math.max(0, this.shake - dt * 2.6);
    this.flash = Math.max(0, this.flash - dt * 3);
    this.gone = world.dead ? this.gone + dt : 0;
    this.measure();
    this.puffs.advance(dt);
    this.wobbles.advance(dt);
    this.hero.advance(dt, this.look(world));
    if (!world.dead) this.hero.remember(world.x, -world.y);
    if (world.rocketing) this.trail(world);
  }

  private trail(world: World): void {
    const spray = { x: world.x, y: world.y - 80, count: 2, speed: 150, size: 4.5, fall: 900 };
    this.puffs.spray({ ...spray, color: hop.core });
    this.puffs.spray({ ...spray, color: hop.flame });
  }

  private look(world: World): Look {
    const gear = world.gear?.kind ?? null;
    return {
      x: world.x,
      speed: world.rocketing ? 900 : world.speed,
      out: world.dead !== null,
      surging: world.blasting || world.rocketing,
      gear,
      worn: this.worn(world),
      calm: calmMotion(),
    };
  }

  private worn(world: World): boolean {
    const { gear } = world;
    if (!gear || gear.kind === 'lantern') return true;
    const ending = gear.kind === 'spring' ? gear.left <= 1 : gear.left <= WARNING;
    return !ending || Math.floor(this.time * 9) % 2 === 0;
  }

  private light(world: World): void {
    const { pen, height } = this.board;
    const { scale, left } = this.fit;
    const x = left + world.x * scale;
    const y = height - (world.y - world.floor) * scale;
    const far = 1100 * scale;
    pen.drawImage(this.dark, x - far, y - far, far * 2, far * 2);
    const near = 150 * scale;
    pen.drawImage(this.warm, x - near, y - near, near * 2, near * 2);
  }

  private around(x: number, y: number, reach: number, draw: () => void): void {
    const { pen } = this.board;
    for (const at of [x - WIDE, x, x + WIDE]) {
      if (at + reach < 0 || at - reach > WIDE) continue;
      pen.save();
      pen.translate(at, -y);
      draw();
      pen.restore();
    }
  }

  private boxes(world: World, top: number): void {
    const { pen } = this.board;
    for (const box of world.course.boxes) {
      if (box.y > top) continue;
      if (box.swing && !box.gone)
        this.around(box.x, box.y, box.swing + box.w, () => {
          drawTrack(pen, box.swing, box.w);
        });
      this.box(world, box);
    }
  }

  private box(world: World, box: Box): void {
    const { pen } = this.board;
    const calm = calmMotion();
    const bounce = this.wobbles.of(box.id);
    const sag = box.kind === 'burn' ? 0 : (1 - box.lives / box.strength) * 3;
    this.around(world.xOf(box), box.y - (calm ? 0 : bounce.sink) - sag, box.w, () => {
      if (!calm) pen.rotate(bounce.tilt);
      drawBox(pen, box, { time: this.time, drawer: calm ? 0 : bounce.drawer });
    });
  }

  private drops(world: World, top: number): void {
    const { pen } = this.board;
    for (const drop of world.course.drops) {
      if (drop.y > top) continue;
      const dx = offset(drop.x, world.x);
      const dy = drop.y - world.y;
      const far = Math.hypot(dx, dy) || 1;
      this.around(drop.x, drop.y + Math.sin(this.time * 3 + drop.x) * 3, 22, () => {
        drawDrop(pen, this.time + drop.x, dx / far, dy / far);
      });
    }
  }

  private items(world: World, top: number): void {
    const { pen } = this.board;
    for (const item of world.course.items) {
      if (item.y > top) continue;
      this.around(item.x, item.y + Math.sin(this.time * 2.5 + item.x) * 4, 28, () => {
        drawItem(pen, item.kind, this.time + item.x);
      });
    }
  }

  private moth(world: World): void {
    if (world.gear?.kind !== 'moth' || !this.worn(world)) return;
    const { pen } = this.board;
    const box = world.lured();
    const dx = box ? offset(world.x, world.xOf(box)) : 0;
    const dy = box ? box.y - world.y : 60;
    const far = Math.hypot(dx, dy) || 1;
    const lead = 40 + Math.sin(this.time * 6) * 8;
    const x = wrap(world.x + (dx / far) * lead + Math.sin(this.time * 9) * 5);
    this.around(x, world.y + (dy / far) * lead, 20, () => {
      moth(pen, 15, this.time);
    });
    for (let i = 1; i < 4; i++) {
      const part = (i + ((this.time * 3) % 1)) / 5;
      this.around(wrap(world.x + dx * part), world.y + dy * part, 6, () => {
        disc(pen, 0, 0, 2.5, hop.moth);
      });
    }
  }

  private ember(world: World): void {
    const { pen } = this.board;
    const sunk = Math.max(0, this.gone - 0.15);
    const y = Math.max(world.y - sunk * sunk * 520, world.floor + 10);
    if (world.dead === 'fell') {
      this.around(world.x, world.floor + 14, 40, () => {
        disc(pen, 0, 0, 22, shadow(0.5));
        disc(pen, 0, 4, 10, hop.ash);
      });
      return;
    }
    if (!world.dead) this.hero.tail(pen);
    this.around(world.x, y, 60, () => {
      this.hero.draw(pen, this.look(world));
    });
    this.moth(world);
  }

  private streaks(): void {
    const { pen, width, height } = this.board;
    if (this.flash > 0 && !calmMotion()) {
      pen.fillStyle = `rgb(255 195 77 / ${this.flash * 0.22})`;
      pen.fillRect(0, 0, width, height);
    }
    if (this.surge < 0.05 || calmMotion()) return;
    pen.strokeStyle = color.glowTop;
    pen.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const x = ((i * 0.618) % 1) * width;
      const long = 40 + ((i * 37) % 90);
      const y = ((this.time * (900 + (i % 5) * 260) + i * 131) % (height + long * 2)) - long;
      pen.globalAlpha = this.surge * (0.25 + (i % 3) * 0.18);
      pen.lineWidth = 1.5 + (i % 3);
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(x, y + long * this.surge);
      pen.stroke();
    }
    pen.globalAlpha = 1;
  }
}
