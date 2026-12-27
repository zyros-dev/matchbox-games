import type { Board } from '../../components/board.ts';
import type { Room } from '../../components/run.ts';
import { calmMotion } from '../../lib/util.ts';
import { color } from '../../theme.ts';
import { disc, glowSprite, hop, shadow, type Pen } from './art.ts';
import type { Box } from './box.ts';
import { drawBox, drawDrop, drawMote, drawTrack } from './boxes.ts';
import { Hero, type Look } from './hero.ts';
import { Puffs } from './puffs.ts';
import { WIDE } from './physics.ts';
import { drawRoom } from './room.ts';
import type { World } from './rules.ts';

const SEEN = 600;
const DIP_TIME = 0.28;

export class View {
  readonly hero = new Hero();
  readonly puffs = new Puffs();
  private readonly board: Board;
  private readonly warm = glowSprite(256, 'rgb(255 150 50 / 0.34)', 'rgb(255 120 40 / 0)');
  private readonly dark = glowSprite(256, 'rgb(10 2 14 / 0)', 'rgb(10 2 14 / 0.42)');
  private time = 0;
  private surge = 0;
  private settle = 0;
  private shake = 0;
  private flash = 0;
  private gone = 0;
  private dip = { id: -1, age: 1 };
  private fit = { scale: 1, left: 0 };

  constructor(board: Board) {
    this.board = board;
  }

  get scale(): number {
    return this.fit.scale;
  }

  resize(room: Room): void {
    this.board.fit(room);
    this.measure();
  }

  reset(): void {
    this.surge = this.settle = this.shake = this.flash = this.gone = 0;
    this.dip = { id: -1, age: 1 };
    this.hero.reset();
    this.puffs.reset();
  }

  land(box: Box): void {
    this.dip = { id: box.id, age: 0 };
    this.hero.land();
  }

  jolt(by: number): void {
    this.shake = by;
    this.flash = 1;
  }

  spot(world: World, x: number, y: number): { x: number; y: number } {
    const { scale, left } = this.fit;
    return { x: left + x * scale, y: this.board.height - (y - world.floor) * scale };
  }

  draw(world: World, dt: number): void {
    this.advance(world, dt);
    const { board } = this;
    const { pen, width, height } = board;
    const { scale, left } = this.fit;
    board.clear();
    pen.save();
    if (!calmMotion())
      pen.translate(Math.sin(this.time * 61) * this.shake * 7, Math.cos(this.time * 47) * this.shake * 5);
    const field = WIDE * scale;
    drawRoom(pen, { width, height, left, field, scale, floor: world.floor, zone: world.zone, time: this.time });
    pen.beginPath();
    pen.rect(left, -30, field, height + 60);
    pen.clip();
    this.light(world);
    pen.translate(left, height + world.floor * scale);
    pen.scale(scale, scale);
    this.boxes(world);
    this.drops(world);
    this.ember(world);
    this.puffs.draw(pen);
    pen.restore();
    this.streaks();
  }

  private measure(): void {
    const { width, height } = this.board;
    const far = calmMotion() ? 1 : 1 - this.settle - this.surge * 0.14;
    const scale = Math.min(width / WIDE, height / SEEN) * far;
    this.fit = { scale, left: (width - WIDE * scale) / 2 };
  }

  private advance(world: World, dt: number): void {
    this.time += dt;
    const ease = (rate: number): number => 1 - Math.exp(-dt * rate);
    this.surge += ((world.blasting ? 1 : 0) - this.surge) * ease(world.blasting ? 9 : 4);
    this.settle += (Math.min(0.1, world.zone * 0.035) - this.settle) * ease(3);
    this.shake = Math.max(0, this.shake - dt * 2.6);
    this.flash = Math.max(0, this.flash - dt * 3);
    this.dip.age += dt;
    this.gone = world.dead ? this.gone + dt : 0;
    this.measure();
    this.puffs.advance(dt);
    this.hero.advance(dt, this.look(world));
    if (!world.dead) this.hero.remember(world.x, -world.y);
  }

  private look(world: World): Look {
    return { x: world.x, speed: world.speed, out: world.dead !== null, blasting: world.blasting };
  }

  private light(world: World): void {
    const { pen } = this.board;
    const at = this.spot(world, world.x, world.y);
    const s = this.fit.scale;
    const far = 1100 * s;
    pen.drawImage(this.dark, at.x - far, at.y - far, far * 2, far * 2);
    const near = 150 * s;
    pen.drawImage(this.warm, at.x - near, at.y - near, near * 2, near * 2);
  }

  private around(pen: Pen, x: number, y: number, reach: number, draw: () => void): void {
    for (const at of [x - WIDE, x, x + WIDE]) {
      if (at + reach < 0 || at - reach > WIDE) continue;
      pen.save();
      pen.translate(at, -y);
      draw();
      pen.restore();
    }
  }

  private boxes(world: World): void {
    const { pen } = this.board;
    const top = world.floor + this.board.height / this.fit.scale + 40;
    for (const box of world.course.boxes) {
      if (box.y > top) continue;
      if (box.swing && !box.burnt) {
        pen.save();
        pen.translate(box.x, -box.y);
        drawTrack(pen, box.swing, box.w);
        pen.restore();
      }
      const x = world.xOf(box);
      const sink =
        box.id === this.dip.id && this.dip.age < DIP_TIME ? Math.sin((this.dip.age / DIP_TIME) * Math.PI) * 7 : 0;
      this.around(pen, x, box.y - sink, box.w, () => {
        drawBox(pen, box, this.time);
      });
      if (box.mote)
        this.around(pen, x, box.y + 30, 14, () => {
          drawMote(pen, this.time);
        });
    }
  }

  private drops(world: World): void {
    const { pen } = this.board;
    const top = world.floor + this.board.height / this.fit.scale + 40;
    for (const drop of world.course.drops) {
      if (drop.y > top) continue;
      this.around(pen, drop.x, drop.y + Math.sin(this.time * 3 + drop.x) * 2, 20, () => {
        drawDrop(pen, this.time + drop.x);
      });
    }
  }

  private ember(world: World): void {
    const { pen } = this.board;
    const sunk = Math.max(0, this.gone - 0.15);
    const y = Math.max(world.y - sunk * sunk * 520, world.floor + 10);
    if (world.dead === 'fell') {
      this.around(pen, world.x, world.floor + 14, 40, () => {
        disc(pen, 0, 0, 22, shadow(0.5));
        disc(pen, 0, 4, 10, hop.ash);
      });
      return;
    }
    if (!world.dead) this.hero.tail(pen);
    this.around(pen, world.x, y, 40, () => {
      this.hero.draw(pen, this.look(world));
    });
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
