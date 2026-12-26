/** The board, ropes and pegs on a 2D canvas. All sizes are board units; light comes from above. */
import { color, LIQUIDS, type Mark } from '../../theme.ts';
import { at, mix } from '../../lib/util.ts';
import type { Point } from './rules.ts';

type Pen = CanvasRenderingContext2D;

/** How the 100 x 120 board sits on the canvas. A wide stage turns it on its side. */
export interface View {
  readonly k: number;
  readonly ox: number;
  readonly oy: number;
  readonly W: number;
  readonly H: number;
  readonly turned: boolean;
}

export function fit(width: number, height: number): View {
  const up = Math.min((width - 24) / 100, (height - 16) / 123);
  const side = Math.min((width - 24) / 120, (height - 16) / 103);
  const turned = side > up;
  const k = Math.max(0.5, Math.min(6, Math.max(up, side)));
  const W = turned ? 120 : 100;
  const H = turned ? 100 : 120;
  return { k, W, H, turned, ox: (width - W * k) / 2, oy: (height - H * k) / 2 - k };
}

export const toView = (v: View, p: Point): Point => (v.turned ? [p[1], 100 - p[0]] : p);

/** Stage pixels to board units. */
export function toBoard(v: View, x: number, y: number): Point {
  const a = (x - v.ox) / v.k;
  const b = (y - v.oy) / v.k;
  return v.turned ? [100 - b, a] : [a, b];
}

export const toStage = (v: View, p: Point): Point => {
  const [x, y] = toView(v, p);
  return [v.ox + x * v.k, v.oy + y * v.k];
};

const alpha = (hex: string, a: number): string =>
  hex +
  Math.round(a * 255)
    .toString(16)
    .padStart(2, '0');

export const ropeColor = (i: number): string => at(LIQUIDS, i % LIQUIDS.length).hex;
const ropeMark = (i: number): Mark => at(LIQUIDS, i % LIQUIDS.length).mark;

function disc(pen: Pen, x: number, y: number, r: number, fill: string | CanvasGradient): void {
  pen.beginPath();
  pen.arc(x, y, r, 0, Math.PI * 2);
  pen.fillStyle = fill;
  pen.fill();
}

function ring(pen: Pen, x: number, y: number, r: number, width: number, paint: string): void {
  pen.beginPath();
  pen.arc(x, y, r, 0, Math.PI * 2);
  pen.lineWidth = width;
  pen.strokeStyle = paint;
  pen.stroke();
}

function box(pen: Pen, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient): void {
  pen.beginPath();
  pen.roundRect(x, y, w, h, r);
  pen.fillStyle = fill;
  pen.fill();
}

function down(pen: Pen, y: number, h: number, top: string, low: string): CanvasGradient {
  const g = pen.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, top);
  g.addColorStop(1, low);
  return g;
}

/** The plum board with its sunken holes. Drawn once for each size. */
export function drawBoard(pen: Pen, v: View, holes: readonly Point[]): void {
  const { W, H } = v;
  box(pen, 0.8, 4.2, W - 1.6, H, 8, alpha(color.shadow, 0.35));
  box(pen, 0, 2.2, W, H, 8, color.plumEdge);
  box(pen, 0, 0, W, H, 8, down(pen, 0, H, mix(color.plum, color.cream, 0.04), color.plumLow));
  pen.beginPath();
  pen.roundRect(0.5, 0.5, W - 1, H - 1, 7.5);
  pen.lineWidth = 0.9;
  pen.strokeStyle = down(pen, 0, H * 0.25, alpha(color.cream, 0.32), alpha(color.cream, 0));
  pen.stroke();
  for (const hole of holes) {
    const [x, y] = toView(v, hole);
    disc(pen, x, y + 0.75, 4.9, alpha(color.cream, 0.2));
    disc(pen, x, y, 4.9, mix(color.plumLow, color.shadow, 0.62));
    disc(pen, x, y + 1.1, 3.6, mix(color.plumLow, color.shadow, 0.35));
  }
}

/** An empty hole that the held end can go to. */
export function drawReach(pen: Pen, [x, y]: Point, strong: boolean): void {
  disc(pen, x, y, strong ? 8.2 : 6.4, alpha(color.glow, strong ? 0.3 : 0.16));
  disc(pen, x, y, 4.9, mix(color.shadow, color.glow, strong ? 0.65 : 0.45));
  ring(pen, x, y, strong ? 6.2 : 5.3, strong ? 1.7 : 1.2, color.glow);
}

/** How far a short rope goes, around the end that stays. */
export function drawCircle(pen: Pen, v: View, [x, y]: Point, r: number): void {
  pen.save();
  pen.beginPath();
  pen.roundRect(0, 0, v.W, v.H, 8);
  pen.clip();
  pen.setLineDash([2.4, 2.8]);
  ring(pen, x, y, r, 0.9, alpha(color.cream, 0.45));
  pen.restore();
}

/** Points along a rope from a to b whose middle is pushed aside by bend. */
export function curve(a: Point, b: Point, bend: Point): Point[] {
  const n = Math.max(12, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6));
  const cx = (a[0] + b[0]) / 2 + bend[0] * 2;
  const cy = (a[1] + b[1]) / 2 + bend[1] * 2;
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return [u * u * a[0] + 2 * u * t * cx + t * t * b[0], u * u * a[1] + 2 * u * t * cy + t * t * b[1]];
  });
}

function stroke(pen: Pen, pts: readonly Point[], width: number, paint: string, dx = 0, dy = 0): void {
  pen.beginPath();
  pts.forEach((p, i) => {
    if (i) pen.lineTo(p[0] + dx, p[1] + dy);
    else pen.moveTo(p[0] + dx, p[1] + dy);
  });
  pen.lineWidth = width;
  pen.strokeStyle = paint;
  pen.stroke();
}

/** The same line moved sideways: positive is toward the light above. */
function beside(pts: readonly Point[], by: number): Point[] {
  const first = at(pts, 0);
  const last = at(pts, pts.length - 1);
  const flip = last[0] - first[0] >= 0 ? -1 : 1;
  return pts.map((p, i) => {
    const a = at(pts, Math.max(0, i - 1));
    const b = at(pts, Math.min(pts.length - 1, i + 1));
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const s = (by * flip) / len;
    return [p[0] - (b[1] - a[1]) * s, p[1] + (b[0] - a[0]) * s];
  });
}

/** The light around a rope that touches no other. */
export function drawGlow(pen: Pen, pts: readonly Point[], rope: number, strength: number): void {
  const c = mix(ropeColor(rope), '#ffffff', 0.4);
  for (const [w, a] of [
    [17, 0.13],
    [12.5, 0.24],
    [9, 0.6],
  ] as const)
    stroke(pen, pts, w, alpha(c, a * strength));
}

export function drawRope(pen: Pen, pts: readonly Point[], rope: number, raised: number): void {
  const base = ropeColor(rope);
  const dark = mix(base, color.night, 0.55);
  stroke(pen, pts, 6.6, alpha(color.shadow, 0.3), 0.5 + raised, 2.3 + raised * 2);
  stroke(pen, pts, 5.8, mix(base, color.night, 0.62));
  stroke(pen, pts, 4.8, mix(base, color.night, 0.22));
  stroke(pen, beside(pts, 0.5), 3.5, base);
  // the twist: short slanted strands, dark with a light one behind
  let run = 1.5;
  const strands: [Point, Point][] = [];
  for (let i = 1; i < pts.length; i++) {
    const a = at(pts, i - 1);
    const b = at(pts, i);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!len) continue;
    const ux = (b[0] - a[0]) / len;
    const uy = (b[1] - a[1]) / len;
    for (; run < len; run += 3.2) {
      const x = a[0] + ux * run;
      const y = a[1] + uy * run;
      strands.push([
        [x - ux * 1.1 - uy * 1.9, y - uy * 1.1 + ux * 1.9],
        [x + ux * 1.1 + uy * 1.9, y + uy * 1.1 - ux * 1.9],
      ]);
    }
    run -= len;
  }
  pen.lineCap = 'butt';
  for (const [p, q] of strands) {
    stroke(pen, [p, q], 0.75, alpha(dark, 0.5));
    stroke(pen, [p, q], 0.6, alpha('#ffffff', 0.17), 0.75, -0.4);
  }
  pen.lineCap = 'round';
  stroke(pen, beside(pts, 1.25), 0.85, alpha('#ffffff', 0.5));
}

/** A bright run along a rope that has just come free. */
export function drawFlash(pen: Pen, pts: readonly Point[], t: number): void {
  const n = pts.length - 1;
  const from = Math.max(0, Math.floor((t * 1.35 - 0.35) * n));
  const to = Math.min(n, Math.ceil(t * 1.35 * n));
  if (to <= from) return;
  stroke(pen, pts.slice(from, to + 1), 5.2, alpha('#ffffff', 0.7 * (1 - t * 0.6)));
}

function shape(pen: Pen, mark: Mark, r: number, ink: string): void {
  pen.fillStyle = ink;
  pen.strokeStyle = ink;
  const poly = (pts: readonly Point[]): void => {
    pen.beginPath();
    pts.forEach(([x, y], i) => {
      if (i) pen.lineTo(x * r, y * r);
      else pen.moveTo(x * r, y * r);
    });
    pen.closePath();
    pen.fill();
  };
  const spokes = (count: number, inner: number, turn: number): Point[] =>
    Array.from({ length: count * 2 }, (_, i) => {
      const a = turn + (i * Math.PI) / count;
      const d = i % 2 ? inner : 1.15;
      return [Math.cos(a) * d, Math.sin(a) * d];
    });
  switch (mark) {
    case 'circle':
      disc(pen, 0, 0, r * 0.85, ink);
      break;
    case 'triangle':
      poly([
        [0, -1.05],
        [1, 0.7],
        [-1, 0.7],
      ]);
      break;
    case 'square':
      box(pen, -r * 0.75, -r * 0.75, r * 1.5, r * 1.5, r * 0.2, ink);
      break;
    case 'diamond':
      poly([
        [0, -1.1],
        [0.85, 0],
        [0, 1.1],
        [-0.85, 0],
      ]);
      break;
    case 'star':
      poly(spokes(5, 0.5, -Math.PI / 2));
      break;
    case 'cross':
      box(pen, -r, -r * 0.33, r * 2, r * 0.66, r * 0.2, ink);
      box(pen, -r * 0.33, -r, r * 0.66, r * 2, r * 0.2, ink);
      break;
    case 'ring':
      ring(pen, 0, 0, r * 0.68, r * 0.45, ink);
      break;
    case 'bar':
      box(pen, -r, -r * 0.4, r * 2, r * 0.8, r * 0.3, ink);
      break;
    case 'moon':
      pen.beginPath();
      pen.arc(0, 0, r, 0.6, Math.PI * 2 - 0.6);
      pen.arc(r * 0.55, 0, r * 0.7, Math.PI * 2 - 1, 1, true);
      pen.fill();
      break;
    case 'drop':
      disc(pen, 0, r * 0.25, r * 0.7, ink);
      poly([
        [-0.62, 0],
        [0, -1.15],
        [0.62, 0],
      ]);
      break;
  }
}

/** The iron plate under an end that cannot move. */
export function drawPlate(pen: Pen, [x, y]: Point): void {
  // a cold steel, so it reads as metal against the plum
  const iron = mix(color.dim, '#56607a', 0.7);
  box(pen, x - 8.4, y - 6, 18, 17, 2.6, alpha(color.shadow, 0.45));
  box(pen, x - 9, y - 7, 18, 17.6, 2.6, mix(iron, color.night, 0.55));
  box(pen, x - 9, y - 9, 18, 17.6, 2.6, down(pen, y - 9, 17.6, mix(iron, color.cream, 0.38), iron));
  disc(pen, x, y + 0.8, 7.2, alpha(color.night, 0.4));
  for (const dx of [-6.6, 6.6])
    for (const dy of [-6.6, 6.2]) {
      disc(pen, x + dx, y + dy + 0.4, 1.5, mix(iron, color.night, 0.65));
      disc(pen, x + dx, y + dy, 1.25, color.cream);
    }
}

export interface PegLook {
  readonly rope: number;
  /** 0 rests, 1 is picked up. */
  readonly lift: number;
  /** Wider than tall when above 0: the landing. */
  readonly squash: number;
  readonly scale: number;
}

export function drawPeg(pen: Pen, [x, y]: Point, { rope, lift, squash, scale }: PegLook): void {
  if (scale <= 0) return;
  const base = ropeColor(rope);
  pen.save();
  pen.translate(x, y);
  disc(pen, 0.4 + lift, 3 + lift * 2.2, 6.1 * scale, alpha(color.shadow, 0.4));
  const up = -lift * 1.8;
  pen.translate(0, up);
  pen.scale(scale * (1 + lift * 0.16 + squash * 0.16), scale * (1 + lift * 0.16 - squash * 0.16));
  if (lift > 0.02) {
    disc(pen, 0, 0.8, 8.8, alpha(color.glow, 0.3 * Math.min(1, lift)));
    ring(pen, 0, 0.8, 7.6, 1.5, alpha(color.glowTop, Math.min(1, lift)));
  }
  const edge = mix(base, color.night, 0.42);
  disc(pen, 0, 1.7, 6, edge);
  box(pen, -6, 0, 12, 1.7, 0, edge);
  disc(pen, 0, 0, 6, down(pen, -6, 12, mix(base, '#ffffff', 0.28), mix(base, color.night, 0.08)));
  ring(pen, 0, 0, 5.55, 0.7, alpha('#ffffff', 0.28));
  const pale = rope % LIQUIDS.length === 2 || rope % LIQUIDS.length === 9;
  pen.save();
  pen.translate(0, 0.45);
  shape(pen, ropeMark(rope), 2.7, alpha(color.night, 0.45));
  pen.translate(0, -0.45);
  shape(pen, ropeMark(rope), 2.7, pale ? color.glowInk : color.cream);
  pen.restore();
  pen.beginPath();
  pen.ellipse(-2.3, -3.4, 1.9, 1, -0.6, 0, Math.PI * 2);
  pen.fillStyle = alpha('#ffffff', 0.55);
  pen.fill();
  pen.restore();
}

/** A stitched ring round an end that another rope lies on. */
export function drawTouch(pen: Pen, [x, y]: Point, r: number): void {
  ring(pen, x, y, r, 1.8, alpha(color.night, 0.8));
  pen.setLineDash([(r * Math.PI) / 7, (r * Math.PI) / 10.5]);
  ring(pen, x, y, r, 0.85, color.cream);
  pen.setLineDash([]);
}

export function drawArrow(pen: Pen, a: Point, b: Point): void {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (d < 22) return;
  const ux = (b[0] - a[0]) / d;
  const uy = (b[1] - a[1]) / d;
  const s: Point = [a[0] + ux * 11, a[1] + uy * 11];
  const t: Point = [b[0] - ux * 9, b[1] - uy * 9];
  const head: Point[] = [
    [t[0] - ux * 4 - uy * 3.6, t[1] - uy * 4 + ux * 3.6],
    t,
    [t[0] - ux * 4 + uy * 3.6, t[1] - uy * 4 - ux * 3.6],
  ];
  for (const [w, paint] of [
    [3.8, color.night],
    [2, color.glowTop],
  ] as const) {
    pen.setLineDash([0.1, 4.8]);
    stroke(pen, [s, t], w, paint);
    pen.setLineDash([]);
    stroke(pen, head, w, paint);
  }
}
