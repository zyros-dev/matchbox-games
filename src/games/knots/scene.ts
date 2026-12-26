/** Everything on the board that moves, and the clock for it. It runs only while something does. */
import { Spring } from '../../lib/spring.ts';
import { at, calmMotion } from '../../lib/util.ts';
import { color, spring } from '../../theme.ts';
import * as draw from './draw.ts';
import { CLEAR, dist, toSegment, type Board, type Move, type Point } from './rules.ts';

/** A rope end being dragged. */
export interface Drag {
  readonly end: number;
  readonly id: number;
  /** Where the finger came down, in screen pixels. */
  readonly x: number;
  readonly y: number;
  /** It was already picked up, so a tap puts it back. */
  readonly was: boolean;
  /** Where the loose end is, once the finger has moved. */
  point: Point | null;
  raw: Point;
  over: number;
}

export interface Shown {
  readonly board: Board;
  readonly pos: readonly number[];
  readonly held: number | null;
  readonly drag: Drag | null;
  readonly hint: Move | null;
}

/** One rope end on screen. Times are from performance.now. */
interface End {
  /** Where its glide started, and when. */
  from: Point;
  at: number;
  readonly lift: Spring;
  landed: number;
  refused: number;
  /** When it drops in at the start of a level. */
  born: number;
}

interface Rope {
  /** How far the middle of the rope is pushed aside. */
  readonly bx: Spring;
  readonly by: Spring;
  readonly glow: Spring;
  flash: number;
}

const GLIDE = 280;
const NONE = -1e6;

export class Scene {
  readonly canvas = document.createElement('canvas');
  view = draw.fit(360, 480);
  private readonly back = document.createElement('canvas');
  private readonly shown: () => Shown;
  private ends: End[] = [];
  private ropes: Rope[] = [];
  private sharp = 1;
  private running = false;
  private last = 0;

  constructor(shown: () => Shown) {
    this.shown = shown;
    this.canvas.setAttribute('aria-hidden', 'true');
  }

  /** A new level: ends drop into place and the ropes swing. */
  reset(free: readonly boolean[]): void {
    const { board, pos } = this.shown();
    const now = performance.now();
    this.ends = pos.map((c, e) => ({
      from: at(board.level.c, c),
      at: NONE,
      lift: new Spring(spring.lift),
      landed: NONE,
      refused: NONE,
      born: now + (e >> 1) * 60 + (e % 2) * 30,
    }));
    this.ropes = free.map((f) => ({
      bx: new Spring(spring.slosh),
      by: new Spring(spring.slosh),
      glow: new Spring({ k: 90, d: 19 }, f ? 1 : 0),
      flash: NONE,
    }));
    this.ropes.forEach((_, i) => {
      this.swing(i, i % 2 ? 70 : -70);
    });
  }

  resize(width: number, height: number): void {
    this.sharp = Math.min(3, devicePixelRatio || 1);
    this.view = draw.fit(width, height);
    for (const c of [this.canvas, this.back]) {
      c.width = Math.round(width * this.sharp);
      c.height = Math.round(height * this.sharp);
    }
    const pen = this.back.getContext('2d');
    if (pen) {
      this.place(pen);
      draw.drawBoard(pen, this.view, this.shown().board.level.c);
    }
    this.paint();
  }

  lift(held: number | null): void {
    this.ends.forEach((a, i) => {
      a.lift.target = i === held ? 1 : 0;
    });
  }

  light(free: readonly boolean[]): void {
    this.ropes.forEach((r, i) => {
      r.glow.target = at(free, i) ? 1 : 0;
    });
  }

  flash(rope: number, wait = 0): void {
    const r = this.ropes[rope];
    if (r) r.flash = performance.now() + wait;
  }

  shake(end: number): void {
    at(this.ends, end).refused = performance.now();
  }

  /** Set a rope swinging, across its own line. */
  swing(i: number, speed: number): void {
    const { board, pos } = this.shown();
    const [ax, ay] = draw.toView(this.view, at(board.level.c, at(pos, 2 * i)));
    const [bx, by] = draw.toView(this.view, at(board.level.c, at(pos, 2 * i + 1)));
    const len = Math.hypot(bx - ax, by - ay) || 1;
    this.push(i, (-(by - ay) / len) * speed, ((bx - ax) / len) * speed);
  }

  /** The slack rope trails behind a finger that moved from a to b. */
  trail(i: number, a: Point, b: Point): void {
    const [ax, ay] = draw.toView(this.view, a);
    const [bx, by] = draw.toView(this.view, b);
    this.push(i, (ax - bx) * 7, (ay - by) * 7);
  }

  /** Glide an end to the hole it is in now, from wherever it was drawn. */
  travel(e: number, from: Point): void {
    const { board, pos } = this.shown();
    const a = at(this.ends, e);
    a.from = from;
    a.at = performance.now();
    a.landed = a.at + GLIDE * 0.75;
    const far = dist(from, at(board.level.c, at(pos, e)));
    this.swing(e >> 1, Math.min(190, 40 + far * 2.2) * (e % 2 ? -1 : 1));
  }

  kick(): void {
    if (calmMotion()) {
      for (const r of this.ropes) {
        r.bx.settle(0);
        r.by.settle(0);
        r.glow.settle();
        r.flash = NONE;
      }
      for (const a of this.ends) {
        a.lift.settle();
        a.at = a.landed = a.refused = a.born = NONE;
      }
    }
    if (this.running) {
      return;
    }
    this.running = true;
    this.last = performance.now();
    this.paint();
    requestAnimationFrame(this.tick);
  }

  private readonly tick = (stamp: number): void => {
    const dt = Math.min(Math.max((stamp - this.last) / 1000, 0), 0.05);
    this.last = stamp;
    this.running = this.step(dt, performance.now());
    this.paint();
    if (this.running) requestAnimationFrame(this.tick);
  };

  private push(i: number, x: number, y: number): void {
    const r = this.ropes[i];
    if (!r) return;
    r.bx.speed += x;
    r.by.speed += y;
  }

  /** Advance the springs. False once everything is at rest. */
  private step(dt: number, now: number): boolean {
    let busy = false;
    for (const r of this.ropes) {
      const moving = [r.bx.step(dt), r.by.step(dt), r.glow.step(dt), now - r.flash < 600];
      if (moving.includes(true)) busy = true;
    }
    for (const a of this.ends) {
      const moving = [a.lift.step(dt), now - a.at < GLIDE, now - a.landed < 340, now - a.refused < 320];
      if (moving.includes(true) || now - a.born < 340) busy = true;
    }
    return busy;
  }

  /** Where an end is drawn right now, in board units. */
  private spot(e: number, now: number): Point {
    const { board, pos, drag } = this.shown();
    if (drag?.end === e && drag.point) return drag.over >= 0 ? at(board.level.c, drag.over) : drag.point;
    const a = at(this.ends, e);
    const to = at(board.level.c, at(pos, e));
    const t = (now - a.at) / GLIDE;
    if (t >= 1) return to;
    const u = Math.max(0, t) - 1;
    const q = 1 + 2.3 * u * u * u + 1.3 * u * u;
    return [a.from[0] + (to[0] - a.from[0]) * q, a.from[1] + (to[1] - a.from[1]) * q];
  }

  /** Draw in board units from here on. */
  private place(pen: CanvasRenderingContext2D): void {
    const { view, sharp } = this;
    pen.setTransform(sharp * view.k, 0, 0, sharp * view.k, sharp * view.ox, sharp * view.oy);
  }

  paint(): void {
    const pen = this.canvas.getContext('2d');
    if (!pen || !this.ends.length) return;
    const { board, pos, held, drag, hint } = this.shown();
    const { view, ends, ropes } = this;
    const now = performance.now();
    const onView = (c: number): Point => draw.toView(view, at(board.level.c, c));
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (this.back.width) pen.drawImage(this.back, 0, 0);
    this.place(pen);
    pen.lineCap = 'round';
    pen.lineJoin = 'round';

    const where = pos.map((_, e) => draw.toView(view, this.spot(e, now)));
    const lines = ropes.map((r, i) => draw.curve(at(where, 2 * i), at(where, 2 * i + 1), [r.bx.value, r.by.value]));
    const empty = board.level.c.map((_, c) => c).filter((c) => !pos.includes(c));
    if (held !== null) {
      const max = at(board.level.r, held >> 1)[2];
      if (max < 150) draw.drawCircle(pen, view, at(where, held ^ 1), max);
    }
    ropes.forEach((r, i) => {
      if (r.glow.value > 0.02) draw.drawGlow(pen, at(lines, i), i, Math.min(1, r.glow.value));
    });
    where.forEach((p, e) => {
      if (board.bolted.has(e)) draw.drawPlate(pen, p);
    });
    // the picked rope goes on top
    const raised = held === null ? -1 : held >> 1;
    const order = ropes.map((_, i) => i).sort((a, b) => Number(a === raised) - Number(b === raised));
    for (const i of order) {
      draw.drawRope(pen, at(lines, i), i, i === raised ? at(ends, held ?? 0).lift.value : 0);
      const t = (now - at(ropes, i).flash) / 600;
      if (t >= 0 && t < 1) draw.drawFlash(pen, at(lines, i), t);
    }
    if (held !== null)
      for (const c of empty) {
        if (!board.reaches(pos, held, c) || (hint && hint[1] !== c)) continue;
        draw.drawReach(pen, onView(c), drag?.over === c || hint?.[1] === c);
      }
    // a hole under a rope still shows, so it can be found
    pen.globalAlpha = 0.45;
    pen.lineWidth = 1.3;
    pen.strokeStyle = color.cream;
    for (const c of empty) {
      const [x, y] = onView(c);
      if (drag?.over === c) continue;
      if (!lines.some((_, i) => toSegment([x, y], at(where, 2 * i), at(where, 2 * i + 1)) < 3.5)) continue;
      pen.beginPath();
      pen.arc(x, y, 3.2, 0, Math.PI * 2);
      pen.stroke();
    }
    pen.globalAlpha = 1;

    const sorted = pos.map((_, e) => e).sort((a, b) => Number(a === held) - Number(b === held));
    for (const e of sorted) {
      const a = at(ends, e);
      const p = at(where, e);
      const landed = (now - a.landed) / 340;
      const refused = (now - a.refused) / 320;
      const born = Math.max(0, Math.min(1, (now - a.born) / 340));
      const shake = refused >= 0 && refused < 1 ? Math.sin(refused * Math.PI * 5) * 2.2 * (1 - refused) : 0;
      const left = born - 1;
      draw.drawPeg(pen, [p[0] + shake, p[1] - (1 - born) * 10], {
        rope: e >> 1,
        lift: a.lift.value,
        squash: landed >= 0 && landed < 1 ? Math.sin(landed * Math.PI * 2.5) * (1 - landed) : 0,
        scale: born <= 0 ? 0 : 1 + 2.7 * left ** 3 + 1.7 * left ** 2,
      });
    }

    // A crossing shows itself. A rope on or right beside an end hides under the peg, so that end gets a ring once
    // nothing is on its way.
    if (ends.every((a) => now - a.at >= GLIDE))
      for (const contact of board.contacts(pos)) {
        if (drag?.point && contact.ropes.includes(drag.end >> 1)) continue;
        const end = pos.find((c) => dist(at(board.level.c, c), contact.point) < CLEAR);
        if (end !== undefined) draw.drawTouch(pen, onView(end), 8.4);
      }
    if (hint) draw.drawArrow(pen, at(where, hint[0]), onView(hint[1]));
  }
}
