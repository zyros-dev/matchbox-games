import { color } from '../../theme.ts';
import { night, type Paint } from './art.ts';
import { TALL, type Box } from './rules.ts';

export const ACROSS = Math.cos(Math.PI / 6);
export const DEEP = 0.5;

export const screenX = (x: number, z: number): number => (x - z) * ACROSS;
export const screenY = (x: number, z: number, y: number): number => (x + z) * DEEP - y;

type Pen = CanvasRenderingContext2D;

function flame(pen: Pen, size: number): void {
  pen.beginPath();
  pen.moveTo(0, -size);
  pen.bezierCurveTo(size * 0.9, -size * 0.2, size * 0.75, size * 0.8, 0, size * 0.8);
  pen.bezierCurveTo(-size * 0.75, size * 0.8, -size * 0.8, -size * 0.1, 0, -size);
  pen.fill();
}

function label(pen: Pen, box: Box, y: number): void {
  const w = box.w * 0.64;
  const d = box.d * 0.64;
  pen.save();
  pen.transform(ACROSS, DEEP, -ACROSS, DEEP, screenX(box.x, box.z), screenY(box.x, box.z, y));
  pen.fillStyle = color.label;
  pen.beginPath();
  pen.roundRect(-w / 2, -d / 2, w, d, Math.min(w, d) * 0.18);
  pen.fill();
  const size = Math.min(w, d) * 0.3;
  pen.rotate(-Math.PI / 4);
  pen.fillStyle = color.glowLow;
  flame(pen, size);
  pen.translate(0, size * 0.3);
  pen.fillStyle = color.glowTop;
  flame(pen, size * 0.5);
  pen.restore();
}

function face(pen: Pen, x0: number, z0: number, x1: number, z1: number, y: number, fill: string): void {
  quad(pen, x0, z0, x1, z1, y, y + TALL, fill);
}

function quad(pen: Pen, x0: number, z0: number, x1: number, z1: number, low: number, high: number, fill: string): void {
  pen.fillStyle = fill;
  pen.beginPath();
  pen.moveTo(screenX(x0, z0), screenY(x0, z0, low));
  pen.lineTo(screenX(x1, z1), screenY(x1, z1, low));
  pen.lineTo(screenX(x1, z1), screenY(x1, z1, high));
  pen.lineTo(screenX(x0, z0), screenY(x0, z0, high));
  pen.closePath();
  pen.fill();
}

function striker(pen: Pen, x0: number, x1: number, z: number, y: number): void {
  const inset = Math.min(8, (x1 - x0) * 0.12);
  const from = x0 + inset;
  const to = x1 - inset;
  quad(pen, from, z, to, z, y + 5, y + TALL - 5, night.striker);
  pen.fillStyle = night.grit;
  for (let x = from + 2, k = 0; x < to - 2; x += 2.7, k++)
    pen.fillRect(screenX(x, z), screenY(x, z, y + 7 + ((k * 7) % 12)), 1.3, 1.3);
}

function drawer(pen: Pen, x: number, z0: number, z1: number, y: number, paint: Paint): void {
  const inset = Math.min(7, (z1 - z0) * 0.14);
  quad(pen, x, z1 - inset, x, z0 + inset, y + 4, y + TALL - 5, paint.tray);
  quad(pen, x, z1 - inset, x, z0 + inset, y + TALL - 10, y + TALL - 5, paint.trayShade);
}

function lid(pen: Pen, box: Box, y: number, paint: Paint): void {
  const x0 = box.x - box.w / 2;
  const x1 = box.x + box.w / 2;
  const z0 = box.z - box.d / 2;
  const z1 = box.z + box.d / 2;
  const high = y + TALL;
  pen.beginPath();
  pen.moveTo(screenX(x0, z0), screenY(x0, z0, high));
  pen.lineTo(screenX(x1, z0), screenY(x1, z0, high));
  pen.lineTo(screenX(x1, z1), screenY(x1, z1, high));
  pen.lineTo(screenX(x0, z1), screenY(x0, z1, high));
  pen.closePath();
  pen.fillStyle = paint.top;
  pen.fill();
  pen.strokeStyle = paint.edge;
  pen.lineWidth = 1.6;
  pen.lineJoin = 'round';
  pen.stroke();
}

export function drawBox(pen: Pen, box: Box, y: number, paint: Paint, labelled: boolean): void {
  const x0 = box.x - box.w / 2;
  const x1 = box.x + box.w / 2;
  const z0 = box.z - box.d / 2;
  const z1 = box.z + box.d / 2;
  face(pen, x0, z1, x1, z1, y, paint.left);
  face(pen, x1, z1, x1, z0, y, paint.right);
  if (box.w > 14) striker(pen, x0, x1, z1, y);
  if (box.d > 14) drawer(pen, x1, z0, z1, y, paint);
  quad(pen, x0, z1, x1, z1, y, y + 2.5, 'rgba(10,2,14,.35)');
  quad(pen, x1, z1, x1, z0, y, y + 2.5, 'rgba(10,2,14,.35)');
  lid(pen, box, y, paint);
  if (labelled && box.w > 24 && box.d > 24) label(pen, box, y + TALL);
}
