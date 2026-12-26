import { Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { cut, glassFor, LIP, WIDTH, type Glass } from './geometry.ts';
import { color, LIQUIDS, spring } from '../../theme.ts';
import { at, mix } from '../../lib/util.ts';
import { markPicture, questionPicture } from '../../pixi/marks.ts';
import { Spring } from '../../lib/spring.ts';
import { across, PICTURE_SCALE, picture } from '../../pixi/textures.ts';

const PAD = 26;

/** Pictures that depend on the size of the bottle. */
interface GlassArt {
  readonly back: Texture;
  readonly shade: Texture;
  readonly front: Texture;
  readonly outline: Texture;
  readonly glow: Texture;
}

export interface BottleArt {
  readonly sizes: Map<number, GlassArt>;
  readonly locks: Map<number, Texture>;
  readonly funnel: Texture;
  readonly cork: Texture;
  readonly pool: Texture;
  readonly question: Texture;
  readonly marks: readonly Texture[];
}

function glassArt(glass: Glass): GlassArt {
  const HEIGHT = glass.height;
  const outer = new Path2D(glass.outer);
  const closed = new Path2D(glass.outer + 'z');
  const inner = new Path2D(glass.inner);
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
      c.ellipse(38, HEIGHT - 13, 23, 4.6, 0, 0, 7);
      c.stroke();
    }),
    shade: picture(WIDTH, HEIGHT, PAD, (c) => {
      c.fillStyle = across(c, 6, 70, [
        [0, 'rgba(22,2,28,.42)'],
        [0.16, 'rgba(22,2,28,.08)'],
        [0.3, 'rgba(255,255,255,.07)'],
        [0.46, 'rgba(255,255,255,0)'],
        [0.74, 'rgba(22,2,28,.1)'],
        [1, 'rgba(22,2,28,.45)'],
      ]);
      c.fill(inner);
    }),
    front: picture(WIDTH, HEIGHT, PAD, (c) => {
      c.fillStyle = across(c, 4, 72, [
        [0, 'rgba(255,217,208,.11)'],
        [0.3, 'rgba(255,217,208,.03)'],
        [0.75, 'rgba(255,217,208,.03)'],
        [1, 'rgba(255,217,208,.09)'],
      ]);
      c.fill(closed);
      const edge = c.createLinearGradient(4, 9, 72, HEIGHT);
      edge.addColorStop(0, 'rgba(255,227,208,.95)');
      edge.addColorStop(0.35, 'rgba(233,167,181,.6)');
      edge.addColorStop(0.7, 'rgba(183,122,156,.55)');
      edge.addColorStop(1, 'rgba(255,217,196,.85)');
      c.strokeStyle = edge;
      c.lineWidth = 1.7;
      c.stroke(outer);
      line(c, `M12.5 66V${HEIGHT - 43}`, 'rgba(255,255,255,.26)', 2.8);
      line(c, 'M13.5 51Q15.5 44 22 39.5', 'rgba(255,255,255,.5)', 2.4);
      lip(
        c,
        across(c, 20, 56, [
          [0, '#8f5a78'],
          [0.25, '#ecc9c6'],
          [0.55, '#bd899f'],
          [1, '#7c4a69'],
        ]),
      );
      line(c, 'M25 6.3H34', 'rgba(255,255,255,.5)', 1.5);
    }),
    outline: picture(WIDTH, HEIGHT, PAD, (c) => {
      c.strokeStyle = 'rgba(255,195,77,.3)';
      c.lineWidth = 11;
      c.stroke(outer);
      c.strokeStyle = 'rgba(255,195,77,.45)';
      c.lineWidth = 7;
      c.stroke(outer);
      c.strokeStyle = color.glowTop;
      c.lineWidth = 2.6;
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
  };
}

/** Wax over the lip and a tag in the color that opens it. */
function lockPicture(liquid: number): Texture {
  const hex = at(LIQUIDS, liquid).hex;
  const dark = mix(hex, '#200018', 0.45);
  return picture(WIDTH, 110, 14, (c) => {
    c.fillStyle = dark;
    c.fill(
      new Path2D(
        'M20 -5Q20-11 26-11H50Q56-11 56-5V12Q56 17 53 17T50 13V11H44V20Q44 25 41 25T38 20V12H31V15Q31 19 28 19T25 15V11H20Z',
      ),
    );
    c.fillStyle = hex;
    c.fill(
      new Path2D(
        'M20 -6Q20-12 26-12H50Q56-12 56-6V9Q56 13 53.5 13T51 9H43.500V17Q43.500 21 41 21T38.500 17V9H30.500V12Q30.500 15 28 15T25.500 12V9H20Z',
      ),
    );
    c.strokeStyle = 'rgba(255,255,255,.45)';
    c.lineWidth = 2;
    c.stroke(new Path2D('M26 -8.500H40'));
    c.strokeStyle = '#efc08a';
    c.lineWidth = 2;
    c.stroke(new Path2D('M27 18Q28 42 38 62M49 18Q48 42 38 62'));
    const disc = (y: number, r: number, style: string): void => {
      c.fillStyle = style;
      c.beginPath();
      c.arc(38, y, r, 0, 7);
      c.fill();
    };
    disc(80, 21, 'rgba(10,2,14,.4)');
    disc(78, 21, '#b97d4d');
    disc(77, 20.5, '#ffe6d0');
    disc(77, 16, hex);
    c.fillStyle = 'rgba(40,6,34,.85)';
    c.fill(new Path2D('M38 67.500a5.500 5.500 0 013 10l1.700 8.500h-9.400l1.700-8.500a5.500 5.500 0 013-10z'));
  });
}

/** Draw the shared parts. Call once, after the font has loaded. */
export function bottleArt(): BottleArt {
  return {
    sizes: new Map(),
    locks: new Map(),
    funnel: picture(WIDTH, 40, 24, (c) => {
      c.fillStyle = '#7d4a22';
      c.fill(new Path2D('M11 -13H65L49 9V18H27V9Z'));
      c.fillStyle = across(c, 11, 65, [
        [0, '#c98a3e'],
        [0.3, '#ffd98a'],
        [0.6, '#e2a24a'],
        [1, '#9a5f28'],
      ]);
      c.fill(new Path2D('M11 -15H65L48.500 7V16H27.500V7Z'));
      c.fillStyle = '#5a3314';
      c.beginPath();
      c.ellipse(38, -15, 27, 5, 0, 0, 7);
      c.fill();
      c.strokeStyle = '#ffe3a6';
      c.lineWidth = 2;
      c.stroke();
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

function cached<T>(store: Map<number, T>, key: number, make: () => T): T {
  let value = store.get(key);
  if (value === undefined) store.set(key, (value = make()));
  return value;
}

/** What kind of bottle this is. It never changes during a level. */
export interface BottleKind {
  readonly cap: number;
  readonly valve: boolean;
  readonly lock: number | null;
}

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
  /** 0 while locked, 1 once the lock has flown off. */
  readonly lockOff = new Spring({ k: 60, d: 12 });
  readonly kind: BottleKind;
  readonly glass: Glass;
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
  private readonly funnel: Sprite | null;
  private readonly lock: Sprite | null;
  private readonly labels: Sprite[] = [];
  private readonly art: BottleArt;
  private clock = 0;
  private home = { x: 0, y: 0, scale: 1 };

  constructor(art: BottleArt, kind: BottleKind) {
    this.art = art;
    this.kind = kind;
    this.glass = glassFor(kind.cap);
    const size = cached(art.sizes, kind.cap, () => glassArt(this.glass));
    const { lock } = kind;
    this.lock =
      lock === null
        ? null
        : part(
            cached(art.locks, lock, () => lockPicture(lock)),
            14,
          );
    this.funnel = kind.valve ? part(art.funnel, 24) : null;
    this.pool = new Sprite(art.pool);
    this.pool.anchor.set(0.5);
    this.outline = part(size.outline);
    this.glow = part(size.glow);
    this.shade = part(size.shade);
    this.cork = part(art.cork, 2);
    const labels = new Container();
    for (let i = 0; i < kind.cap; i++) {
      const s = new Sprite(art.question);
      s.anchor.set(0.5);
      s.scale.set(PICTURE_SCALE * 0.95);
      this.labels.push(s);
      labels.addChild(s);
    }
    this.body.addChild(
      this.glow,
      part(size.back),
      this.liquid,
      this.shade,
      labels,
      part(size.front),
      this.cork,
      this.outline,
    );
    if (this.funnel) this.body.addChild(this.funnel);
    if (this.lock) this.body.addChild(this.lock);
    this.view.addChild(this.body);
  }

  place(x: number, y: number, scale: number): void {
    this.home = { x, y, scale };
  }

  /** The lip the liquid leaves from, in screen pixels. */
  lipAt(): { x: number; y: number } {
    const [px, py] = LIP[this.lipSide];
    const { x, y, scale } = this.home;
    return { x: x + (px + this.dx - WIDTH / 2) * scale, y: y + (py + this.dy - this.glass.height) * scale };
  }

  /** Screen height of the liquid surface. */
  surfaceAt(): number {
    return (
      this.home.y +
      (this.glass.surface(0, this.units.length - this.drained + this.gained) - this.glass.height) * this.home.scale
    );
  }

  step(dt: number): boolean {
    this.clock += dt;
    let busy = this.hinted;
    for (const s of [this.lift, this.squash, this.slosh, this.shake, this.pick, this.corkUp, this.lockOff])
      busy = s.step(dt) || busy;
    this.draw();
    return busy;
  }

  draw(): void {
    const { x, y, scale } = this.home;
    const q = this.squash.value;
    const pulse = this.hinted ? 0.62 + 0.38 * Math.sin(this.clock * 6) : 0;
    this.view.pivot.set(WIDTH / 2, this.glass.height);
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
    if (this.funnel) this.funnel.visible = !this.corked;
    if (this.lock) {
      const off = this.lockOff.value;
      this.lock.visible = off < 0.97;
      this.lock.alpha = 1 - off;
      this.lock.position.set(-14 + off * 26, -14 - off * 60);
      this.lock.rotation = off * 0.7;
      this.liquid.tint = mix('#94809c', '#ffffff', Math.min(1, Math.max(0, off)));
    }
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
      const next = this.glass.surface(angle, volume);
      const shape = cut(cut(this.glass.inside, angle, next), angle, line, -1);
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
    const ends = this.glass.chord(angle, line);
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
      s.position.set(WIDTH / 2, this.glass.surface(0, i + 0.5) + 2);
    });
  }
}
