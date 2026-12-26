import { color } from '../../theme.ts';
import { HIGH, LANES, type Tile, type World } from './rules.ts';

const paint = {
  halo: 'rgba(255, 174, 26, 0.2)',
  lane: 'rgba(10, 2, 14, 0.5)',
  laneAlt: 'rgba(10, 2, 14, 0.38)',
  rail: 'rgba(255, 230, 214, 0.1)',
  shine: 'rgba(255, 255, 255, 0.55)',
  beam: 'rgba(255, 195, 77, 0.16)',
  key: '#f1d3ca',
  keyFoot: '#a9768a',
  stamp: 'rgba(74, 26, 16, 0.55)',
  wrong: '#e5304c',
  movingBody: '#9447f2',
  movingTop: '#ac6cff',
  movingFoot: '#57239c',
  movingHalo: 'rgba(148, 71, 242, 0.26)',
  longBody: '#f5701a',
  longFoot: '#97390c',
  longTrack: 'rgba(255, 174, 26, 0.3)',
} as const;

const BURN = 0.34;
const KEY_HIGH = 105;
const FOOT = 6;

export interface Field {
  left: number;
  top: number;
  width: number;
  height: number;
}

type Pen = CanvasRenderingContext2D;

export const laneWidth = (field: Field): number => field.width / LANES;
export const screenY = (field: Field, y: number): number => field.top + (y / HIGH) * field.height;

function round(pen: Pen, x: number, y: number, w: number, h: number, r: number, fill: string): void {
  pen.fillStyle = fill;
  pen.beginPath();
  pen.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  pen.fill();
}

export function tray(pen: Pen, field: Field): void {
  const { left, top, width, height } = field;
  const lane = laneWidth(field);
  round(pen, left - 6, top - 6, width + 12, height + 16, 22, color.plumEdge);
  round(pen, left - 6, top - 6, width + 12, height + 12, 22, color.plumLow);
  for (let i = 0; i < LANES; i++)
    round(pen, left + i * lane + 1, top, lane - 2, height, 12, i % 2 ? paint.laneAlt : paint.lane);
  pen.fillStyle = paint.rail;
  for (let i = 1; i < LANES; i++) pen.fillRect(left + i * lane - 1, top + 8, 2, height - 16);
}

export function keys(pen: Pen, field: Field, lit: readonly number[]): void {
  const lane = laneWidth(field);
  const high = (KEY_HIGH / HIGH) * field.height;
  const y = field.top + field.height - high;
  for (let i = 0; i < LANES; i++) {
    const glow = lit[i] ?? 0;
    const x = field.left + i * lane + 3;
    const sunk = glow * 4;
    round(pen, x, y + sunk, lane - 6, high - sunk, 9, paint.keyFoot);
    round(pen, x, y + sunk, lane - 6, high - sunk - FOOT, 9, paint.key);
    pen.globalAlpha = glow;
    round(pen, x, y + sunk, lane - 6, high - sunk - FOOT, 9, color.glow);
    pen.globalAlpha = glow * 0.9;
    pen.fillStyle = paint.beam;
    pen.fillRect(x, field.top, lane - 6, y - field.top);
    pen.globalAlpha = 1;
  }
  for (let i = 1; i < LANES; i++)
    round(pen, field.left + i * lane - lane * 0.16, y, lane * 0.32, high * 0.58, 5, color.plumEdge);
}

type Shades = readonly [string, string];

const SHADES: Readonly<Record<Tile['kind'], Shades>> = {
  tap: [color.glowTop, color.glowLow],
  long: [color.glowTop, paint.longBody],
  move: [paint.movingTop, paint.movingBody],
};

const shaded = new Map<Tile['kind'], CanvasGradient>();

function shade(pen: Pen, kind: Tile['kind']): CanvasGradient {
  let made = shaded.get(kind);
  if (!made) {
    made = pen.createLinearGradient(0, 0, 0, 1);
    const [top, low] = SHADES[kind];
    made.addColorStop(0, top);
    made.addColorStop(1, low);
    shaded.set(kind, made);
  }
  return made;
}

function stamp(pen: Pen, x: number, y: number, size: number): void {
  pen.fillStyle = paint.stamp;
  pen.beginPath();
  pen.ellipse(x - size * 0.18, y + size * 0.34, size * 0.27, size * 0.2, -0.4, 0, Math.PI * 2);
  pen.fill();
  pen.fillRect(x + size * 0.02, y - size * 0.5, size * 0.1, size * 0.84);
  pen.beginPath();
  pen.moveTo(x + size * 0.1, y - size * 0.5);
  pen.quadraticCurveTo(x + size * 0.56, y - size * 0.28, x + size * 0.38, y + size * 0.08);
  pen.quadraticCurveTo(x + size * 0.38, y - size * 0.18, x + size * 0.1, y - size * 0.24);
  pen.fill();
}

function body(pen: Pen, tile: Tile, x: number, y: number, w: number, h: number): void {
  const moving = tile.kind === 'move';
  const long = tile.kind === 'long';
  const r = Math.min(16, w * 0.22);
  const halo = moving ? paint.movingHalo : paint.halo;
  round(pen, x - 7, y - 7, w + 14, h + 14, r + 7, halo);
  round(pen, x - 3, y - 3, w + 6, h + 6, r + 3, halo);
  round(pen, x, y, w, h, r, moving ? paint.movingFoot : long ? paint.longFoot : color.glowEdge);
  pen.fillStyle = shade(pen, tile.kind);
  pen.beginPath();
  pen.roundRect(x, y, w, h - FOOT, r);
  pen.save();
  pen.translate(0, y);
  pen.scale(1, h);
  pen.fill();
  pen.restore();
  round(pen, x + r * 0.7, y + 3, w - r * 1.4, 3, 2, paint.shine);
}

function chevrons(pen: Pen, x: number, y: number, way: number, size: number): void {
  pen.strokeStyle = color.cream;
  pen.lineWidth = 4;
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  pen.beginPath();
  for (const shift of [-0.45, 0.45]) {
    const at = x + shift * size * way;
    pen.moveTo(at - (size / 4) * way, y - size / 2);
    pen.lineTo(at + (size / 4) * way, y);
    pen.lineTo(at - (size / 4) * way, y + size / 2);
  }
  pen.stroke();
}

function holdMarks(pen: Pen, tile: Tile, x: number, y: number, w: number, h: number, part: number): void {
  const middle = x + w / 2;
  round(pen, middle - 5, y + 14, 10, h - 40, 5, paint.longTrack);
  round(pen, middle - 5, y + 14, 10, h - 40, 5, 'rgba(74, 26, 16, 0.35)');
  const filled = (h - 40) * part;
  if (filled > 0) round(pen, middle - 6, y + h - 26 - filled, 12, filled, 6, color.cream);
  const ring = Math.min(w * 0.2, 16);
  pen.strokeStyle = color.cream;
  pen.lineWidth = tile.finger === null ? 4 : 7;
  pen.beginPath();
  pen.arc(middle, y + h - 14 - ring, ring, 0, Math.PI * 2);
  pen.stroke();
}

function burnt(pen: Pen, x: number, y: number, w: number, h: number, part: number): void {
  const left = h * (1 - part);
  pen.globalAlpha = 1 - part;
  round(pen, x, y, w, left, 14, color.cream);
  pen.globalAlpha = Math.min(1, (1 - part) * 1.6);
  round(pen, x + 2, y + left - 5, w - 4, 7, 3, color.glowTop);
  pen.globalAlpha = 1;
}

export function note(pen: Pen, field: Field, world: World, t: Tile, next: number): void {
  const lane = laneWidth(field);
  const x = field.left + world.laneOf(t) * lane + 4;
  const y = screenY(field, world.top(t));
  const w = lane - 8;
  const h = (t.length / HIGH) * field.height;
  if (y > field.top + field.height || y + h < field.top) return;
  const hit = t.hitAt >= 0;
  if (hit && t.kind !== 'long') {
    const part = (world.time - t.hitAt) / BURN;
    if (part < 1) burnt(pen, x, y, w, h, Math.max(0, part));
    return;
  }
  if (hit && t.finger === null) {
    pen.globalAlpha = 0.35;
    body(pen, t, x, y, w, h);
    pen.globalAlpha = 1;
    return;
  }
  body(pen, t, x, y, w, h);
  if (t.kind === 'long') {
    const part = hit ? Math.min(1, (world.distance - t.hitDistance) / (t.length * 0.8)) : 0;
    holdMarks(pen, t, x, y, w, h, part);
  }
  if (t.kind === 'tap') stamp(pen, x + w / 2, y + (h - FOOT) / 2, Math.min(w * 0.42, h * 0.4));
  if (t.kind === 'move' && world.slide(t) < 1)
    chevrons(pen, x + w / 2, y + h / 2, Math.sign(t.lane - t.from), Math.min(26, h * 0.5));
  if (next > 0) {
    pen.globalAlpha = next;
    pen.strokeStyle = color.cream;
    pen.lineWidth = 3;
    pen.beginPath();
    pen.roundRect(x - 2, y - 2, w + 4, h + 4, Math.min(18, w * 0.25));
    pen.stroke();
    pen.globalAlpha = 1;
  }
}

export function wrongMark(pen: Pen, field: Field, lane: number, y: number, seconds: number): void {
  const wide = laneWidth(field);
  const x = field.left + lane * wide + 4;
  const high = (200 / HIGH) * field.height;
  const top = Math.min(field.top + field.height - high, Math.max(field.top, screenY(field, y) - high / 2));
  pen.globalAlpha = Math.floor(seconds * 9) % 2 ? 0.55 : 1;
  round(pen, x, top, wide - 8, high, 14, paint.wrong);
  pen.globalAlpha = 1;
  const middle = x + (wide - 8) / 2;
  const size = Math.min(16, wide * 0.2);
  pen.strokeStyle = color.cream;
  pen.lineWidth = 6;
  pen.lineCap = 'round';
  pen.beginPath();
  pen.moveTo(middle - size, top + high / 2 - size);
  pen.lineTo(middle + size, top + high / 2 + size);
  pen.moveTo(middle + size, top + high / 2 - size);
  pen.lineTo(middle - size, top + high / 2 + size);
  pen.stroke();
}

export function words(pen: Pen, text: string, x: number, y: number, size: number, fill: string, wide: number): void {
  pen.font = `900 ${size}px Nunito, sans-serif`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.lineJoin = 'round';
  pen.lineWidth = 6;
  pen.strokeStyle = color.plumEdge;
  pen.strokeText(text, x, y, wide);
  pen.fillStyle = fill;
  pen.fillText(text, x, y, wide);
}
