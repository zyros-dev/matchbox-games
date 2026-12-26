import { Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { chord, cut, HEIGHT, INNER, INSIDE, LIP, OUTER, surface, WIDTH } from '../games/liquid/geometry.ts';
import { color, LIQUIDS, spring } from '../theme.ts';
import { at, mix } from '../util.ts';
import { markPicture, questionPicture } from './marks.ts';
import { Spring } from './spring.ts';
import { across, PICTURE_SCALE, picture } from './textures.ts';

const PAD = 26;

export interface BottleArt {
  readonly back: Texture;
  readonly shade: Texture;
  readonly front: Texture;
  readonly outline: Texture;
  readonly glow: Texture;
  readonly cork: Texture;
  readonly pool: Texture;
  readonly question: Texture;
  readonly marks: readonly Texture[];
}

/** Draw the bottle parts. Call once, after the font has loaded. */
export function bottleArt(): BottleArt {
  const outer = new Path2D(OUTER);
  const closed = new Path2D(OUTER + 'z');
  const inner = new Path2D(INNER);
  const line = (c: CanvasRenderingContext2D, d: string, style: string, width: number): void => {
    c.strokeStyle = style;
    c.lineWidth = width;
    c.stroke(new Path2D(d));
  };
  const lip = (c: CanvasRenderingContext2D, style: string | CanvasGradient): void => {
    c.fillStyle = style;
    c.beginPath();
    c.roundRect(20, 4, 36, 8.5, 4.25);
    c.fill();
  };
  return {
    back: picture(WIDTH, HEIGHT, PAD, (c) => {
      c.fillStyle = 'rgba(14,3,20,.42)';
      c.fill(inner);
      c.strokeStyle = 'rgba(255,217,208,.2)';
      c.lineWidth = 1.6;
      c.beginPath();
      c.ellipse(38, 152, 23, 4.6, 0, 0, 7);
      c.stroke();
    }),
    shade: picture(WIDTH, HEIGHT, PAD, (c) => {
      c.fillStyle = across(c, 9, 67, [
        [0, 'rgba(22,2,28,.5)'],
        [0.16, 'rgba(22,2,28,.08)'],
        [0.3, 'rgba(255,255,255,.15)'],
        [0.46, 'rgba(255,255,255,0)'],
        [0.74, 'rgba(22,2,28,.1)'],
        [1, 'rgba(22,2,28,.55)'],
      ]);
      c.fill(inner);
    }),
    front: picture(WIDTH, HEIGHT, PAD, (c) => {
      c.fillStyle = across(c, 4, 72, [
        [0, 'rgba(255,217,208,.2)'],
        [0.3, 'rgba(255,217,208,.05)'],
        [0.75, 'rgba(255,217,208,.03)'],
        [1, 'rgba(255,217,208,.17)'],
      ]);
      c.fill(closed);
      const glass = c.createLinearGradient(4, 9, 72, 165);
      glass.addColorStop(0, 'rgba(255,227,208,.95)');
      glass.addColorStop(0.35, 'rgba(233,167,181,.6)');
      glass.addColorStop(0.7, 'rgba(183,122,156,.55)');
      glass.addColorStop(1, 'rgba(255,217,196,.85)');
      c.strokeStyle = glass;
      c.lineWidth = 2.7;
      c.stroke(outer);
      line(c, 'M16 151Q38 162 60 151', 'rgba(255,255,255,.2)', 3);
      line(c, 'M15 62V132', 'rgba(255,255,255,.16)', 7);
      line(c, 'M15 62V132', 'rgba(255,255,255,.42)', 3.6);
      line(c, 'M15 141v3', 'rgba(255,255,255,.45)', 4);
      line(c, 'M17 51Q19 44 26 39', 'rgba(255,255,255,.82)', 3.4);
      line(c, 'M62.500 66V128', 'rgba(255,224,214,.28)', 2.4);
      lip(
        c,
        across(c, 20, 56, [
          [0, '#8f5a78'],
          [0.25, '#ffeadf'],
          [0.5, '#c995a8'],
          [1, '#7c4a69'],
        ]),
      );
      line(c, 'M25 6.300H36', 'rgba(255,255,255,.85)', 2);
    }),
    outline: picture(WIDTH, HEIGHT, PAD, (c) => {
      c.strokeStyle = 'rgba(255,195,77,.3)';
      c.lineWidth = 11;
      c.stroke(outer);
      c.strokeStyle = 'rgba(255,195,77,.45)';
      c.lineWidth = 7;
      c.stroke(outer);
      c.strokeStyle = color.glowTop;
      c.lineWidth = 3.6;
      c.stroke(outer);
      lip(c, color.glowTop);
    }),
    glow: picture(WIDTH, HEIGHT, PAD, (c) => {
      c.shadowColor = '#fff';
      c.shadowBlur = 58;
      c.fillStyle = '#fff';
      c.fill(closed);
      c.shadowBlur = 24;
      c.globalAlpha = 0.35;
      c.fill(closed);
    }),
    cork: picture(24, 27, 2, (c) => {
      c.fillStyle = across(c, 1, 23, [
        [0, '#a9683d'],
        [0.3, '#f0b981'],
        [0.65, '#cf8a55'],
        [1, '#81482f'],
      ]);
      c.fill(new Path2D('M1 5Q1 1 5 1H19Q23 1 23 5L21.500 26H2.500z'));
      c.fillStyle = '#ffd9a8';
      c.beginPath();
      c.ellipse(12, 3.4, 10.4, 2.7, 0, 0, 7);
      c.fill();
    }),
    pool: picture(60, 60, 0, (c) => {
      const g = c.createRadialGradient(30, 30, 0, 30, 30, 30);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.5, 'rgba(255,255,255,.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 60, 60);
    }),
    question: questionPicture(),
    marks: LIQUIDS.map((l) => markPicture(l.mark)),
  };
}

export interface Unit {
  readonly color: number;
  readonly hidden: boolean;
}

interface Band {
  readonly color: number;
  readonly hidden: boolean;
  amount: number;
}

const FACE = LIQUIDS.map((l) => l.hex);
const TOP = LIQUIDS.map((l) => mix(l.hex, '#ffffff', 0.42));
const EDGE = LIQUIDS.map((l) => mix(l.hex, '#ffffff', 0.25));

function part(texture: Texture, pad = PAD): Sprite {
  const s = new Sprite(texture);
  s.scale.set(PICTURE_SCALE);
  s.position.set(-pad, -pad);
  return s;
}

/** A glass bottle of layered liquid that stays level while the glass moves. */
export class Bottle {
  /** Stands at its bottom center. */
  readonly view = new Container();
  /** Light it throws on the shelf. Sits behind every bottle. */
  readonly pool: Sprite;
  readonly lift = new Spring(spring.lift);
  readonly squash = new Spring(spring.squash);
  readonly slosh = new Spring(spring.slosh);
  readonly shake = new Spring({ k: 900, d: 16 });
  readonly pick = new Spring(spring.lift);
  readonly corkUp = new Spring(spring.pop, 1);
  units: readonly Unit[] = [];
  /** Units gone from the top while pouring out. */
  drained = 0;
  /** Units added on top while being poured into. */
  gained = 0;
  gainColor = 0;
  corked = false;
  /** A pour target shown by a hint pulses. */
  hinted = false;
  showMarks = false;
  /** Tilt and offset while pouring, in bottle units. */
  tilt = 0;
  lipSide: 'left' | 'right' = 'left';
  dx = 0;
  dy = 0;
  private readonly body = new Container();
  private readonly liquid = new Graphics();
  private readonly outline: Sprite;
  private readonly glow: Sprite;
  private readonly cork: Sprite;
  private readonly shade: Sprite;
  private readonly labels: Sprite[] = [];
  private readonly art: BottleArt;
  private clock = 0;
  private home = { x: 0, y: 0, scale: 1 };

  constructor(art: BottleArt) {
    this.art = art;
    this.pool = new Sprite(art.pool);
    this.pool.anchor.set(0.5);
    this.outline = part(art.outline);
    this.glow = part(art.glow);
    this.shade = part(art.shade);
    this.cork = part(art.cork, 2);
    const labels = new Container();
    for (let i = 0; i < 4; i++) {
      const s = new Sprite(art.question);
      s.anchor.set(0.5);
      s.scale.set(PICTURE_SCALE * 0.95);
      this.labels.push(s);
      labels.addChild(s);
    }
    this.body.addChild(
      this.glow,
      part(art.back),
      this.liquid,
      this.shade,
      labels,
      part(art.front),
      this.cork,
      this.outline,
    );
    this.view.addChild(this.body);
  }

  place(x: number, y: number, scale: number): void {
    this.home = { x, y, scale };
  }

  /** The lip the liquid leaves from, in screen pixels. */
  lipAt(): { x: number; y: number } {
    const [px, py] = LIP[this.lipSide];
    const { x, y, scale } = this.home;
    return { x: x + (px + this.dx - WIDTH / 2) * scale, y: y + (py + this.dy - HEIGHT) * scale };
  }

  /** Screen height of the liquid surface. */
  surfaceAt(): number {
    return this.home.y + (surface(0, this.units.length - this.drained + this.gained) - HEIGHT) * this.home.scale;
  }

  step(dt: number): boolean {
    this.clock += dt;
    let busy = this.hinted;
    for (const s of [this.lift, this.squash, this.slosh, this.shake, this.pick, this.corkUp]) busy = s.step(dt) || busy;
    this.draw();
    return busy;
  }

  draw(): void {
    const { x, y, scale } = this.home;
    const q = this.squash.value;
    const pulse = this.hinted ? 0.62 + 0.38 * Math.sin(this.clock * 6) : 0;
    this.view.pivot.set(WIDTH / 2, HEIGHT);
    this.view.position.set(x + this.shake.value * scale, y - this.lift.value * scale);
    this.view.scale.set(scale * (1 + q * 0.5 + pulse * 0.012), scale * (1 - q));
    const [px, py] = LIP[this.lipSide];
    this.body.pivot.set(px, py);
    this.body.position.set(px + this.dx, py + this.dy);
    this.body.rotation = this.tilt;
    this.outline.alpha = Math.min(1, Math.max(this.pick.value, pulse));
    const top = this.units.at(-1);
    this.glow.visible = this.corked;
    this.glow.alpha = 0.42 * Math.min(1, Math.max(0, 1 - this.corkUp.value));
    if (top) this.glow.tint = at(FACE, top.color);
    this.cork.visible = this.corked;
    this.cork.position.set(24, -16 - this.corkUp.value * 46);
    this.cork.alpha = Math.min(1, 3.5 - Math.abs(this.corkUp.value) * 3);
    this.drawLiquid();
    const lit = top ?? (this.gained > 0 ? { color: this.gainColor, hidden: false } : null);
    this.pool.position.set(x + 5 * scale, y + 7);
    this.pool.width = 82 * scale;
    this.pool.height = 20;
    this.pool.tint = lit && !lit.hidden ? at(FACE, lit.color) : color.shadow;
    this.pool.alpha =
      (lit ? (this.corked ? 0.75 : 0.42) : 0.3) * (1 - Math.min(0.75, this.lift.value / 40)) * (this.dy < -8 ? 0.2 : 1);
  }

  private bands(): Band[] {
    const out: Band[] = [];
    for (const u of this.units) {
      const last = out.at(-1);
      if (last?.color === u.color && last.hidden === u.hidden) last.amount++;
      else if (last?.hidden && u.hidden) last.amount++;
      else out.push({ color: u.color, hidden: u.hidden, amount: 1 });
    }
    let less = this.drained;
    while (less > 0) {
      const last = out.at(-1);
      if (!last) break;
      const taken = Math.min(less, last.amount);
      last.amount -= taken;
      less -= taken;
      if (last.amount < 0.001) out.pop();
    }
    if (this.gained > 0) {
      const last = out.at(-1);
      if (last && !last.hidden && last.color === this.gainColor) last.amount += this.gained;
      else out.push({ color: this.gainColor, hidden: false, amount: this.gained });
    }
    return out;
  }

  private drawLiquid(): void {
    const g = this.liquid.clear();
    const bands = this.bands();
    this.shade.alpha = bands.length ? 1 : 0.4;
    const angle = this.tilt + this.slosh.value;
    let volume = 0;
    let line = 400;
    const joins: { line: number; band: Band }[] = [];
    for (const band of bands) {
      volume += band.amount;
      const next = surface(angle, volume);
      const shape = cut(cut(INSIDE, angle, next), angle, line, -1);
      if (shape.length > 2) g.poly(shape.flat(), true).fill(band.hidden ? color.hidden : at(FACE, band.color));
      if (line < 400) joins.push({ line, band });
      line = next;
    }
    for (const { line: height, band } of joins)
      this.oval(
        angle,
        height,
        6.5,
        band.hidden ? color.hidden : at(FACE, band.color),
        band.hidden ? null : at(EDGE, band.color),
      );
    const last = bands.at(-1);
    if (last) this.oval(angle, line, 4.6, last.hidden ? color.hidden : at(TOP, last.color), null);
    this.drawLabels(bands.length > 0 && Math.abs(angle) < 0.25);
  }

  /** A level surface seen slightly from above. */
  private oval(angle: number, line: number, depth: number, fill: string, rim: string | null): void {
    const ends = chord(angle, line);
    if (!ends) return;
    const rx = (ends.x1 - ends.x0) / 2;
    const ry = Math.min(depth, rx * 0.2) * Math.max(0.35, Math.cos(angle));
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const mid = (ends.x0 + ends.x1) / 2;
    const point = (t: number): [number, number] => {
      const along = mid + Math.cos(t) * rx;
      const down = line + Math.sin(t) * ry;
      return [along * cos + down * sin, down * cos - along * sin];
    };
    const around = Array.from({ length: 28 }, (_, i) => point((i / 28) * Math.PI * 2)).flat();
    this.liquid.poly(around, true).fill(fill);
    if (rim === null) return;
    const front = Array.from({ length: 15 }, (_, i) => point((i / 14) * Math.PI)).flat();
    this.liquid.poly(front, false).stroke({ color: rim, width: 1.3, alpha: 0.6 });
  }

  private drawLabels(show: boolean): void {
    this.labels.forEach((s, i) => {
      const u = this.units[i];
      const left = this.units.length - this.drained;
      s.visible = show && u !== undefined && i < left - 0.5 && (u.hidden || this.showMarks);
      if (!s.visible || !u) return;
      s.texture = u.hidden ? this.art.question : at(this.art.marks, u.color);
      s.position.set(WIDTH / 2, surface(0, i + 0.5) + 2);
    });
  }
}
