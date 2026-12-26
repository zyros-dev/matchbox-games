/** Draws the board with PixiJS and plays the pours. It knows nothing about winning or saving. */
import { Application, Container, Graphics } from 'pixi.js';
import { Bottle, bottleArt, type BottleArt, type Unit } from '../../components/bottle.ts';
import { Particles } from '../../components/particles.ts';
import { LIQUIDS, time } from '../../theme.ts';
import { at, calmMotion, mix } from '../../util.ts';
import { LIP, WIDTH } from './geometry.ts';
import { arrange } from './layout.ts';
import type { Board, Setup } from './rules.ts';

interface Pour {
  readonly from: Bottle;
  readonly to: Bottle;
  readonly amount: number;
  readonly color: number;
  readonly made: number | null;
  readonly start: number;
  readonly turn: 1 | -1;
  readonly dx: number;
  readonly dy: number;
  readonly done: () => void;
  age: number;
}

export interface PourOrder {
  readonly from: number;
  readonly to: number;
  readonly amount: number;
  readonly color: number;
  /** The color that appears when the pour mixes. */
  readonly made: number | null;
  readonly done: () => void;
}

const ease = (t: number): number => t * t * (3 - 2 * t);
const EMBERS = ['#ffb84d', '#ffe3a0', '#ff8a2e'] as const;

export class Stage {
  bottles: Bottle[] = [];
  private readonly app: Application;
  private readonly art: BottleArt;
  private readonly pools = new Container();
  private readonly glass = new Container();
  private readonly streams = new Graphics();
  private readonly particles = new Particles();
  private readonly area: HTMLElement;
  private pours: Pour[] = [];
  private scale = 1;

  private constructor(app: Application, area: HTMLElement) {
    this.app = app;
    this.area = area;
    this.art = bottleArt();
    this.glass.sortableChildren = true;
    app.stage.addChild(this.pools, this.glass, this.streams, this.particles.view);
    app.ticker.add((t) => {
      this.step(Math.min(t.deltaMS, 40));
    });
  }

  static async open(area: HTMLElement, canvas: HTMLCanvasElement): Promise<Stage> {
    const app = new Application();
    await app.init({
      canvas,
      resizeTo: window,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio, 3),
      preference: 'webgl',
    });
    return new Stage(app, area);
  }

  /** Wake the clock. It stops by itself when nothing moves, to save battery. */
  wake(): void {
    if (!this.app.ticker.started) this.app.ticker.start();
  }

  show(setup: Setup, board: Board, hidden: readonly number[], marks: boolean): void {
    const kinds = board.map((_, i) => ({
      cap: at(setup.caps, i),
      valve: at(setup.valves, i),
      lock: setup.locks[i] ?? null,
    }));
    // Keep the bottles that are still right, from the first one on.
    const same = this.bottles.findIndex(({ kind }, i) => {
      const k = kinds[i];
      return k?.cap !== kind.cap || k.valve !== kind.valve || k.lock !== kind.lock;
    });
    while (this.bottles.length > (same < 0 ? board.length : same)) {
      const extra = this.bottles.pop();
      extra?.pool.destroy();
      extra?.view.destroy({ children: true });
    }
    while (this.bottles.length < board.length) {
      const bottle = new Bottle(this.art, at(kinds, this.bottles.length));
      this.bottles.push(bottle);
      this.pools.addChild(bottle.pool);
      this.glass.addChild(bottle.view);
    }
    board.forEach((tube, i) => {
      const bottle = at(this.bottles, i);
      const covered = hidden[i] ?? 0;
      bottle.units = tube.map((c, k): Unit => ({ color: c, hidden: k < covered }));
      bottle.showMarks = marks;
    });
    this.wake();
  }

  /** Set one bottle to its final contents. */
  settle(index: number, tube: readonly number[], covered: number, marks: boolean): void {
    const bottle = at(this.bottles, index);
    const wasHidden = bottle.units[covered]?.hidden === true && tube.length > covered;
    bottle.units = tube.map((c, k): Unit => ({ color: c, hidden: k < covered }));
    bottle.showMarks = marks;
    if (wasHidden && !calmMotion()) {
      bottle.squash.speed = -3;
      const colors = [mix(at(LIQUIDS, tube.at(-1) ?? 0).hex, '#ffffff', 0.3)];
      this.particles.burst({
        x: bottle.view.x,
        y: bottle.surfaceAt(),
        count: 10,
        colors,
        speed: 150,
        life: 0.6,
        size: 6,
      });
    }
    this.wake();
  }

  /** Place everything again. Returns the box of each bottle and the shelf heights, in screen pixels. */
  layout(): { boxes: DOMRectReadOnly[]; shelves: number[] } {
    const area = this.area.getBoundingClientRect();
    const plan = arrange(
      this.bottles.map((b) => b.kind.cap),
      area.width,
      area.height,
    );
    this.scale = plan.scale;
    const boxes = plan.spots.map((spot, i) => {
      const x = area.left + spot.x;
      const y = area.top + spot.y;
      at(this.bottles, i).place(x, y, plan.scale);
      const w = WIDTH * plan.scale;
      const h = at(this.bottles, i).glass.height * plan.scale;
      return new DOMRectReadOnly(x - w / 2, y - h, w, h);
    });
    this.wake();
    return { boxes, shelves: plan.shelves.map((y) => area.top + y) };
  }

  /** New level: the bottles drop onto the shelves one after another. */
  arrive(): void {
    if (calmMotion()) return;
    this.bottles.forEach((b, i) => {
      b.lift.value = 46 + i * 16;
      b.slosh.speed = i % 2 ? 2.4 : -2.4;
    });
    this.wake();
  }

  pick(index: number | null): void {
    this.bottles.forEach((b, i) => {
      const on = i === index;
      if (on === (b.pick.target === 1)) return;
      b.pick.target = on ? 1 : 0;
      b.lift.target = on ? 15 : 0;
      if (calmMotion()) {
        b.lift.settle();
        return;
      }
      b.slosh.speed += (b.slosh.value > 0 ? -1 : 1) * (on ? 2.2 : 1.5);
      if (on) b.squash.speed = -3.2;
    });
    this.wake();
  }

  refuse(index: number): void {
    const b = at(this.bottles, index);
    if (!calmMotion()) b.shake.speed = 190;
    this.wake();
  }

  hint(index: number | null): void {
    this.bottles.forEach((b, i) => (b.hinted = i === index));
    this.wake();
  }

  get pouring(): boolean {
    return this.pours.length > 0;
  }

  /** Finish pours at once, all of them or only those that use a bottle. */
  hurry(index?: number): void {
    const b = index === undefined ? null : at(this.bottles, index);
    for (const p of [...this.pours]) if (!b || p.from === b || p.to === b) this.finish(p, true);
  }

  pour({ from, to, amount, color, made, done }: PourOrder): void {
    const a = at(this.bottles, from);
    const b = at(this.bottles, to);
    a.pick.target = 0;
    b.gainColor = made ?? color;
    if (calmMotion()) {
      a.pick.settle(0);
      a.lift.settle(0);
      done();
      this.wake();
      return;
    }
    // The body of the bottle stays toward the middle of the screen.
    const turn = b.view.x > this.app.screen.width / 2 || (b.view.x === a.view.x && b.view.x > 0) ? 1 : -1;
    a.lipSide = turn > 0 ? 'right' : 'left';
    const lip = LIP[a.lipSide][0];
    a.view.zIndex = 10;
    this.pours.push({
      from: a,
      to: b,
      amount,
      color,
      made,
      turn,
      start: a.units.length,
      dx: (b.view.x - a.view.x) / this.scale + WIDTH / 2 - lip + turn * 3,
      dy: (b.view.y - a.view.y) / this.scale + a.glass.height - b.glass.height - (b.kind.valve ? 40 : 23),
      done,
      age: 0,
    });
    this.wake();
  }

  /** The cork drops in and embers fly. */
  complete(index: number): void {
    const b = at(this.bottles, index);
    b.corked = true;
    if (calmMotion()) {
      b.corkUp.settle(0);
      this.wake();
      return;
    }
    b.corkUp.value = 1;
    b.corkUp.target = 0;
    b.squash.speed = 5;
    const { x, y } = b.view;
    const tall = b.glass.height * this.scale;
    const colors = [at(LIQUIDS, b.units.at(-1)?.color ?? 0).hex, ...EMBERS];
    this.particles.burst({
      x,
      y: y - tall,
      count: 20,
      colors,
      speed: 330,
      life: 1.1,
      size: 9,
      gravity: 260,
      spread: 2.6,
    });
    this.particles.burst({
      x,
      y: y - tall * 0.5,
      count: 16,
      colors: EMBERS,
      speed: 210,
      life: 1.5,
      size: 6,
      gravity: -90,
    });
    // The neighbors feel it.
    this.bottles.forEach((other) => {
      const near = Math.hypot(other.view.x - x, other.view.y - y);
      if (other !== b && near < tall * 1.1) {
        other.squash.speed += 1.3;
        other.slosh.speed += other.view.x > x ? 1.5 : -1.5;
      }
    });
    this.wake();
  }

  /** Colors met and became a new one. */
  mixed(index: number, color: number): void {
    if (calmMotion()) return;
    const b = at(this.bottles, index);
    const hex = at(LIQUIDS, color).hex;
    b.squash.speed = 4.5;
    b.slosh.speed += 1.6;
    this.particles.burst({
      x: b.view.x,
      y: b.surfaceAt(),
      count: 18,
      colors: [mix(hex, '#ffffff', 0.35), hex],
      speed: 210 * this.scale,
      life: 0.9,
      size: 9 * this.scale,
      gravity: 180,
      spread: 2.4,
    });
    this.wake();
  }

  /** Show which locks are off. With `play`, one that opens now flies off. */
  setLocks(open: readonly boolean[], play = false): void {
    this.bottles.forEach((b, i) => {
      const off = (open[i] ?? true) ? 1 : 0;
      if (b.kind.lock === null || b.lockOff.target === off) return;
      if (!play || off === 0 || calmMotion()) {
        b.lockOff.settle(off);
        return;
      }
      b.lockOff.target = 1;
      b.squash.speed = 4;
      this.particles.burst({
        x: b.view.x,
        y: b.view.y - b.glass.height * this.scale,
        count: 14,
        colors: [at(LIQUIDS, b.kind.lock).hex, ...EMBERS],
        speed: 240,
        life: 0.9,
        size: 7,
        gravity: 300,
      });
    });
    this.wake();
  }

  setCorks(on: readonly boolean[]): void {
    this.bottles.forEach((b, i) => {
      const corked = on[i] ?? false;
      if (b.corked && corked) return;
      b.corked = corked;
      b.corkUp.settle(corked ? 0 : 1);
    });
  }

  celebrate(): void {
    if (calmMotion()) return;
    const { width, height } = this.app.screen;
    for (const side of [0, 1])
      this.particles.burst({
        x: side * width,
        y: height * 0.72,
        count: 15,
        colors: [],
        look: 'match',
        speed: 1050,
        life: 2.3,
        size: 34,
        gravity: 950,
        aim: side ? -2.1 : -1.04,
        spread: 0.8,
      });
    this.particles.burst({
      x: width / 2,
      y: height * 0.55,
      count: 40,
      colors: EMBERS,
      speed: 520,
      life: 1.9,
      size: 9,
      gravity: -40,
    });
    this.bottles.forEach((b, i) => {
      b.lift.speed = 190 + (i % 3) * 70;
    });
    this.wake();
  }

  private finish(p: Pour, now: boolean): void {
    this.pours = this.pours.filter((x) => x !== p);
    const { from, to } = p;
    from.view.zIndex = 0;
    from.tilt = from.dx = from.dy = 0;
    from.drained = to.gained = to.drained = 0;
    from.lift.settle(0);
    if (!now) {
      from.squash.speed = 2.6;
      from.slosh.value = p.turn * 0.1;
    }
    p.done();
  }

  private step(ms: number): void {
    const dt = ms / 1000;
    this.streams.clear();
    for (const p of [...this.pours]) this.stepPour(p, ms);
    let busy = this.pours.length > 0;
    for (const b of this.bottles) busy = b.step(dt) || busy;
    busy = this.particles.step(dt) || busy;
    if (!busy) {
      // Draw this last frame, then rest.
      this.app.render();
      this.app.ticker.stop();
    }
  }

  private stepPour(p: Pour, ms: number): void {
    const { from, to, amount, turn } = p;
    p.age += ms;
    const flow = 90 + amount * time.perUnit;
    const t = p.age;
    if (t >= time.reach + flow + time.back) {
      this.finish(p, false);
      return;
    }
    const reach = Math.min(1, t / time.reach);
    const back = Math.max(0, (t - time.reach - flow) / time.back);
    const moved = amount * Math.min(1, Math.max(0, (t - time.reach) / flow));
    const near = back > 0 ? 1 - ease(back) : ease(reach);
    from.lift.settle(from.lift.value * (1 - reach));
    from.dx = p.dx * near;
    from.dy = p.dy * near - Math.sin(near * Math.PI) * 12;
    from.drained = moved;
    // Each unit poured turns one unit already there into the new color too.
    to.gained = p.made === null ? moved : moved * 2;
    to.drained = p.made === null ? 0 : moved;
    const tip = from.glass.spillAngle(p.start - moved);
    from.tilt = turn * tip * (back > 0 ? near : reach ** 1.6);
    if (moved <= 0) return;
    if (back === 0) {
      to.slosh.value = Math.sin(t / 34) * 0.045;
      if (to.gained > 0.15 && t % 48 < ms) this.splash(to, p.color);
    }
    this.drawStream(p, back);
  }

  private splash(to: Bottle, liquid: number): void {
    const light = mix(at(LIQUIDS, liquid).hex, '#ffffff', 0.35);
    this.particles.burst({
      x: to.view.x,
      y: to.surfaceAt() - 2,
      count: 2,
      colors: [light],
      look: 'drop',
      speed: 100 * this.scale,
      life: 0.34,
      size: 5 * this.scale,
      gravity: 520,
      spread: 1.7,
    });
  }

  private drawStream(p: Pour, back: number): void {
    if (back > 0.35) return;
    const k = this.scale;
    const lip = p.from.lipAt();
    const x = p.to.view.x;
    const end = p.to.surfaceAt();
    // The tail falls away once the pour ends.
    const top = lip.y + (end - lip.y) * Math.min(1, back / 0.35);
    const first = Math.min(1, (p.age - time.reach) / 70);
    const bottom = lip.y + (end - lip.y) * first;
    if (bottom <= top) return;
    const wide = 3.4 * k;
    const hex = at(LIQUIDS, p.color).hex;
    const start = back > 0 ? x : lip.x;
    const bend = Math.min(26 * k, (bottom - top) * 0.6);
    const wave = Math.sin(p.age / 40) * 0.5 * k;
    this.streams
      .moveTo(start - wide * 1.25, top)
      .bezierCurveTo(
        start - wide * 1.2,
        top + bend * 0.5,
        x - wide + wave,
        top + bend * 0.5,
        x - wide * 0.9 + wave,
        top + bend,
      )
      .lineTo(x - wide * 0.85, bottom)
      .lineTo(x + wide * 0.85, bottom)
      .lineTo(x + wide * 0.9 + wave, top + bend)
      .bezierCurveTo(x + wide + wave, top + bend * 0.5, start + wide * 1.2, top + bend * 0.5, start + wide * 1.25, top)
      .closePath()
      .fill(hex);
    this.streams
      .moveTo(x - wide * 0.25 + wave, top + bend)
      .lineTo(x - wide * 0.25, bottom - 3 * k)
      .stroke({ color: mix(hex, '#ffffff', 0.55), width: 1.4 * k, alpha: 0.75, cap: 'round' });
    if (first < 1) return;
    const ring = 9 + ((p.age / 26) % 9);
    this.streams
      .ellipse(x, end, ring * k, ring * 0.2 * k)
      .stroke({ color: '#ffffff', width: 1.3 * k, alpha: 0.7 * (1 - (ring - 9) / 10) });
    this.streams.ellipse(x, end, 6.5 * k, 1.9 * k).fill({ color: mix(hex, '#ffffff', 0.75) });
  }
}
