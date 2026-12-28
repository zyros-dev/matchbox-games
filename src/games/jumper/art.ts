import { SLEEVE } from '../../components/game.ts';
import { color } from '../../theme.ts';

export type Pen = CanvasRenderingContext2D;

export const hop = {
  plain: SLEEVE.red,
  plainLow: '#7e1b34',
  plainTop: '#f0677a',
  move: '#17a896',
  moveLow: '#0a5a58',
  moveTop: '#62dcc4',
  tray: '#e3a96b',
  trayLow: '#8f5530',
  head: '#ff4a3a',
  headLight: '#ff9a7a',
  flare: '#8a45dd',
  flareLow: '#4a1c86',
  flareTop: '#bb86ff',
  catch: SLEEVE.violet,
  catchLow: '#441a70',
  coil: '#8ee04a',
  coilLow: '#3f7a1c',
  lamp: '#e8b44c',
  glass: 'rgb(255 243 207 / 0.2)',
  moth: '#ff9ccc',
  mothLow: '#b2487c',
  rocket: '#e5304c',
  smoke: '#b9a0b0',
  crack: '#23060f',
  cold: '#8fd8ff',
  coldLow: '#3d8fd0',
  coldLight: '#eafaff',
  flame: '#ff7a22',
  core: '#ffd257',
  hot: '#fff3cf',
  eye: '#2a0a20',
  ash: '#6d5560',
} as const;

export const HIGH = 22;

export function pill(pen: Pen, x: number, y: number, w: number, h: number, r: number, fill: string): void {
  pen.fillStyle = fill;
  pen.beginPath();
  pen.roundRect(x, y, w, h, r);
  pen.fill();
}

export function disc(pen: Pen, x: number, y: number, r: number, fill: string): void {
  pen.fillStyle = fill;
  pen.beginPath();
  pen.arc(x, y, r, 0, 7);
  pen.fill();
}

export function glowSprite(size: number, inner: string, outer: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const pen = canvas.getContext('2d');
  if (!pen) return canvas;
  const half = size / 2;
  const fill = pen.createRadialGradient(half, half, 0, half, half, half);
  fill.addColorStop(0, inner);
  fill.addColorStop(1, outer);
  pen.fillStyle = fill;
  pen.fillRect(0, 0, size, size);
  return canvas;
}

export function flameShape(pen: Pen, x: number, y: number, size: number, lean: number): void {
  pen.beginPath();
  pen.moveTo(x + lean, y - size);
  pen.bezierCurveTo(x + size * 0.2, y - size * 0.55, x + size * 0.75, y - size * 0.25, x + size * 0.55, y + size * 0.2);
  pen.bezierCurveTo(
    x + size * 0.35,
    y + size * 0.62,
    x - size * 0.35,
    y + size * 0.62,
    x - size * 0.55,
    y + size * 0.2,
  );
  pen.bezierCurveTo(x - size * 0.75, y - size * 0.25, x - size * 0.15, y - size * 0.4, x + lean, y - size);
  pen.fill();
}

export function flame(pen: Pen, x: number, y: number, size: number, lean = 0): void {
  pen.fillStyle = hop.flame;
  flameShape(pen, x, y, size, lean);
  pen.fillStyle = hop.core;
  flameShape(pen, x, y + size * 0.18, size * 0.55, lean * 0.5);
}

export const shadow = (alpha: number): string => `rgb(10 2 14 / ${alpha})`;

export const cream = color.cream;
