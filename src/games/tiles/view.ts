import { Board } from '../../components/board.ts';
import type { Room } from '../../components/run.ts';
import { EMBERS, type Sparks } from '../../feel/sparks.ts';
import { calmMotion } from '../../lib/util.ts';
import { color } from '../../theme.ts';
import { keys, laneWidth, note, screenY, tray, words, wrongMark, type Field } from './art.ts';
import { HIGH, LANES, type News, type World } from './rules.ts';

const SAID: Readonly<Record<News, string>> = {
  long: 'Hold the long ones',
  pair: 'Two at once: tap both',
  move: 'Some change lanes',
};
const WORD_TIME = 1.7;
const EDGE = 24;

export class View {
  private readonly stage: HTMLElement;
  private readonly board: Board;
  private readonly field: Field = { left: 0, top: 0, width: 1, height: 1 };
  private readonly lit = [0, 0, 0, 0];
  private offset = { x: 0, y: 0 };
  private title = '';
  private titleAge = WORD_TIME;
  private news = '';
  private newsAge = WORD_TIME;
  private crashed = 0;
  private clock = 0;

  constructor(stage: HTMLElement) {
    this.stage = stage;
    this.board = new Board(stage);
  }

  resize(room: Room): void {
    this.board.fit(room);
    const top = room.top + 12;
    const height = room.height - top - 14;
    const width = Math.min(room.width - 24, 480, Math.max(264, height * 0.75));
    Object.assign(this.field, { left: (room.width - width) / 2, top, width, height });
    const box = this.stage.getBoundingClientRect();
    this.offset = { x: box.x, y: box.y };
  }

  reset(): void {
    this.lit.fill(0);
    this.titleAge = this.newsAge = WORD_TIME;
    this.title = this.news = '';
    this.crashed = 0;
  }

  spot(x: number, y: number): { lane: number; y: number } | null {
    const { left, top, width, height } = this.field;
    if (x < left - EDGE || x > left + width + EDGE) return null;
    const lane = Math.min(LANES - 1, Math.max(0, Math.floor((x - left) / laneWidth(this.field))));
    return { lane, y: ((y - top) / height) * HIGH };
  }

  press(lane: number): void {
    this.lit[lane] = 1;
  }

  announce(title: string): void {
    this.title = title;
    this.titleAge = 0;
  }

  spark(lane: number, y: number, sparks: Sparks, big: boolean): void {
    const wide = laneWidth(this.field);
    sparks.burst({
      x: this.offset.x + this.field.left + (lane + 0.5) * wide,
      y: this.offset.y + Math.min(screenY(this.field, y), this.field.top + this.field.height - 8),
      count: big ? 22 : 9,
      colors: EMBERS,
      speed: big ? 320 : 210,
      life: 0.6,
      size: big ? 9 : 7,
    });
  }

  draw(world: World, dt: number): void {
    const { pen } = this.board;
    const { left, top, width, height } = this.field;
    this.age(world, dt);
    this.board.clear();
    tray(pen, this.field);
    keys(pen, this.field, this.lit);
    pen.save();
    pen.beginPath();
    pen.rect(left - 8, top, width + 16, height);
    pen.clip();
    const front = world.front();
    const pulse = calmMotion() ? 0.9 : 0.65 + Math.sin(this.clock * 7) * 0.35;
    for (const t of world.tiles) {
      note(pen, this.field, world, t, front.includes(t) ? pulse : 0);
      if (t.news && t.news !== this.news && world.bottom(t) > 0 && t.hitAt < 0) this.tell(t.news);
    }
    const { crash } = world;
    if (crash) wrongMark(pen, this.field, crash.lane, crash.y, this.crashed);
    pen.restore();
    this.captions();
  }

  private tell(news: News): void {
    const said = SAID[news];
    if (this.news === said) return;
    this.news = said;
    this.newsAge = 0;
  }

  private age(world: World, dt: number): void {
    this.clock += dt;
    this.titleAge += dt;
    this.newsAge += dt;
    if (world.crash) this.crashed += dt;
    for (let i = 0; i < LANES; i++) this.lit[i] = Math.max(0, (this.lit[i] ?? 0) - dt * 4);
  }

  private captions(): void {
    const { pen } = this.board;
    const { left, top, width, height } = this.field;
    const middle = left + width / 2;
    if (this.titleAge < WORD_TIME) {
      const rise = calmMotion() ? 0 : this.titleAge * height * 0.09;
      pen.globalAlpha = Math.min(1, (WORD_TIME - this.titleAge) * 2.5);
      words(pen, this.title, middle, top + height * 0.24 - rise, 30, color.cream, width - 16);
    }
    if (this.newsAge < WORD_TIME) {
      pen.globalAlpha = Math.min(1, (WORD_TIME - this.newsAge) * 2.5);
      words(pen, this.news, middle, top + height * 0.56, 22, color.glowTop, width - 16);
    }
    pen.globalAlpha = 1;
  }
}
