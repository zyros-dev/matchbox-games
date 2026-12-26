import { Board } from '../../components/board.ts';
import type { Point, Way } from '../../components/pad.ts';
import type { Room } from '../../components/run.ts';
import { calmMotion } from '../../lib/util.ts';
import { color } from '../../theme.ts';
import { RIM, glow, glowSprite, paintField, type Field } from './art.ts';
import { COLS, ROWS, STEPS, WAYS, colOf, rowOf } from './grid.ts';
import { drawHead, drawSmoke } from './head.ts';
import { Path } from './path.ts';
import { drawRope } from './rope.ts';
import { GOLD_LIFE, GRACE, MARK_TIME, type World } from './rules.ts';
import { goldMatch, hole, mark, match, stone } from './things.ts';

const EDGE = 8;
const GULP_SPEED = 16;

interface Word {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  age: number;
}

export class View {
  private readonly board: Board;
  private readonly ground = document.createElement('canvas');
  private readonly path = new Path();
  private readonly warm = glowSprite('255 154 60');
  private readonly red = glowSprite('240 69 63');
  private field: Field = { x: 0, y: 0, cols: COLS, rows: ROWS, cell: 20 };
  private turned = false;
  private time = 0;
  private deadFor = 0;
  private foodAt = -1;
  private foodAge = 0;
  private gulps: number[] = [];
  private words: Word[] = [];
  private born = new Map<number, number>();

  constructor(stage: HTMLElement) {
    this.board = new Board(stage);
  }

  reset(): void {
    this.deadFor = 0;
    this.gulps = [];
    this.words = [];
    this.born.clear();
    this.foodAt = -1;
  }

  fit(room: Room): void {
    this.board.fit(room);
    const top = room.top + 6;
    const wide = room.width - (EDGE + RIM) * 2;
    const high = room.height - top - EDGE - RIM * 2 - 4;
    const tall = Math.min(wide / COLS, high / ROWS);
    const flat = Math.min(wide / ROWS, high / COLS);
    this.turned = flat > tall * 1.05;
    const cell = Math.min(46, this.turned ? flat : tall);
    const cols = this.turned ? ROWS : COLS;
    const rows = this.turned ? COLS : ROWS;
    const x = (room.width - cols * cell) / 2;
    const y = top + RIM + (high - rows * cell) / 2;
    this.field = { x, y, cols, rows, cell };
    this.paintGround();
  }

  worldWay(screen: Way): Way {
    if (!this.turned) return screen;
    return WAYS[(WAYS.indexOf(screen) + 1) % WAYS.length] ?? screen;
  }

  place(col: number, row: number): Point {
    const { x, y, cell } = this.field;
    const across = this.turned ? row : col;
    const down = this.turned ? COLS - 1 - col : row;
    return { x: x + (across + 0.5) * cell, y: y + (down + 0.5) * cell };
  }

  spot(at: number): Point {
    return this.place(colOf(at), rowOf(at));
  }

  swallow(): void {
    this.gulps.push(0.4);
  }

  say(text: string, at: number): void {
    const { x, y } = this.spot(at);
    this.words = [...this.words.slice(-3), { text, x: Math.max(36, Math.min(this.board.width - 36, x)), y, age: 0 }];
  }

  grew(at: number): void {
    this.born.set(at, this.time);
  }

  draw(world: World, dt: number): void {
    this.time += calmMotion() ? 0 : dt;
    if (world.dead) this.deadFor += dt;
    const { pen, width, height } = this.board;
    this.board.clear();
    pen.drawImage(this.ground, 0, 0, width, height);
    this.drawLand(world);
    this.drawMatches(world, dt);
    this.drawSnake(world, dt);
    this.drawWords(dt);
  }

  private paintGround(): void {
    const { width, height } = this.board;
    this.ground.width = Math.round(width * 2);
    this.ground.height = Math.round(height * 2);
    const pen = this.ground.getContext('2d');
    if (!pen) return;
    pen.setTransform(2, 0, 0, 2, 0, 0);
    paintField(pen, this.field);
  }

  private drawLand(world: World): void {
    const { pen } = this.board;
    const { cell } = this.field;
    for (const at of world.stones) {
      const { x, y } = this.spot(at);
      const age = this.time - (this.born.get(at) ?? -1);
      const pop = age < 0.3 && !calmMotion() ? 1 + Math.sin((age / 0.3) * Math.PI) * 0.35 : 1;
      stone(pen, x, y, cell * pop, at);
    }
    if (!world.mark) return;
    const { x, y } = this.spot(world.mark.at);
    mark(pen, x, y, cell, 1 - Math.max(0, world.mark.left) / MARK_TIME, this.time * 1.5);
  }

  private drawHoles(world: World): void {
    const { pen } = this.board;
    for (const at of world.holes ?? []) {
      const { x, y } = this.spot(at);
      hole(pen, x, y, this.field.cell, this.time * 3);
    }
  }

  private drawMatches(world: World, dt: number): void {
    const { pen } = this.board;
    const { cell } = this.field;
    if (world.food !== this.foodAt) {
      this.foodAt = world.food;
      this.foodAge = 0;
    }
    this.foodAge += dt;
    if (world.food >= 0) {
      const { x, y } = this.spot(world.food);
      const grown = calmMotion()
        ? 1
        : Math.min(1, this.foodAge * 5) + Math.sin(Math.min(1, this.foodAge * 4) * 3) * 0.2;
      const breath = 1 + Math.sin(this.time * 4) * 0.06;
      glow(pen, this.red, x, y, cell * 1.25 * breath);
      match(pen, x, y, cell * 1.12 * grown * breath);
    }
    if (!world.gold) return;
    const { x, y } = this.spot(world.gold.at);
    const share = world.gold.left / GOLD_LIFE;
    goldMatch(pen, this.warm, { x, y, cell: cell * 1.15, share, flicker: Math.sin(this.time * 19) * 0.3 });
  }

  private runs(world: World): Point[][] {
    const { body, way } = world;
    const lean = world.stuck || world.dead ? 0.22 * Math.min(1, world.waited / GRACE) : world.moved;
    const head = body[0]?.at ?? 0;
    const [dx, dy] = STEPS[way];
    let run = [this.place(colOf(head) + dx * lean, rowOf(head) + dy * lean)];
    const runs = [run];
    const last = body.length - 1;
    for (let i = 0; i < last; i++) {
      const link = body[i];
      if (!link) continue;
      run.push(this.spot(link.at));
      if (link.via === null) continue;
      run = [this.spot(link.via)];
      runs.push(run);
    }
    const end = body[last];
    const before = body[last - 1];
    if (!end || !before) return runs;
    const toward = before.via ?? before.at;
    const t = world.growing ? 0 : world.stuck || world.dead ? 0 : world.moved;
    const col = colOf(end.at) + (colOf(toward) - colOf(end.at)) * t;
    const row = rowOf(end.at) + (rowOf(toward) - rowOf(end.at)) * t;
    run.push(this.place(col, row));
    return runs;
  }

  private drawSnake(world: World, dt: number): void {
    const { pen } = this.board;
    const { cell } = this.field;
    const runs = this.runs(world);
    this.path.build(runs, cell * 0.5, cell * 0.2);
    this.gulps = this.gulps.map((g) => g + dt * GULP_SPEED).filter((g) => g < world.body.length);
    drawRope(pen, { path: this.path, cell, gulps: this.gulps, burnt: this.deadFor * 22 });
    this.drawHoles(world);
    const head = runs[0]?.[0];
    if (!head) return;
    const shake = world.stuck && !calmMotion() ? Math.sin(this.time * 90) * cell * 0.06 : 0;
    drawHead(pen, this.warm, {
      x: head.x + shake,
      y: head.y,
      cell,
      dir: this.screenStep(world.way),
      look: this.screenStep(world.facing),
      time: this.time,
      dead: world.dead,
    });
    if (world.dead && !calmMotion()) drawSmoke(pen, head.x, head.y, cell, this.deadFor);
  }

  private screenStep(way: Way): readonly [number, number] {
    const [dx, dy] = STEPS[way];
    return this.turned ? [dy, -dx] : [dx, dy];
  }

  private drawWords(dt: number): void {
    const { pen } = this.board;
    this.words = this.words.filter((w) => (w.age += dt) < 0.8);
    pen.font = '900 20px Nunito, sans-serif';
    pen.textAlign = 'center';
    pen.lineJoin = 'round';
    pen.lineWidth = 5;
    pen.strokeStyle = color.plumEdge;
    pen.fillStyle = color.cream;
    for (const w of this.words) {
      pen.globalAlpha = Math.min(1, (0.8 - w.age) * 3);
      const y = w.y - 18 - (calmMotion() ? 0 : w.age * 30);
      pen.strokeText(w.text, w.x, y);
      pen.fillText(w.text, w.x, y);
    }
    pen.globalAlpha = 1;
  }
}
