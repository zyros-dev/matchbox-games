import { calmMotion } from '../../lib/util.ts';
import { color } from '../../theme.ts';
import { night } from './art.ts';

type Pen = CanvasRenderingContext2D;

export interface View {
  readonly width: number;
  readonly height: number;
  readonly level: number;
  readonly time: number;
  readonly step: number;
}

const scatter = (n: number): number => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;

const STARS = Array.from({ length: 90 }, (_, i) => ({
  x: scatter(i + 1),
  y: scatter(i + 101),
  size: i % 11 === 0 ? 3 : 1.4 + (i % 3) * 0.4,
}));

const HOUSES = Array.from({ length: 14 }, (_, i) => ({
  wide: 46 + ((i * 37) % 40),
  tall: 30 + ((i * 53) % 70),
  chimney: i % 3 !== 1,
  lit: i % 4,
}));

const within = (v: number): number => Math.max(0, Math.min(1, v));

function wash(pen: Pen, view: View, top: string, low: string, alpha: number): void {
  if (alpha <= 0) return;
  const fill = pen.createLinearGradient(0, 0, 0, view.height);
  fill.addColorStop(0, top);
  fill.addColorStop(1, low);
  pen.globalAlpha = alpha;
  pen.fillStyle = fill;
  pen.fillRect(0, 0, view.width, view.height);
  pen.globalAlpha = 1;
}

function stars(pen: Pen, view: View): void {
  const alpha = within((view.level - 16) / 18);
  if (alpha <= 0) return;
  const drift = view.level * view.step * 0.08;
  pen.fillStyle = night.star;
  for (const [i, s] of STARS.entries()) {
    const twinkle = calmMotion() ? 1 : 0.7 + 0.3 * Math.sin(view.time * 2 + i);
    pen.globalAlpha = alpha * twinkle * (i % 2 || view.level > 34 ? 1 : 0.3);
    pen.beginPath();
    pen.arc(s.x * view.width, (s.y * view.height + drift) % view.height, s.size, 0, 7);
    pen.fill();
  }
  pen.globalAlpha = 1;
}

function moon(pen: Pen, x: number, y: number, r: number): void {
  pen.fillStyle = night.moon;
  pen.globalAlpha = 0.12;
  pen.beginPath();
  pen.arc(x, y, r * 1.7, 0, 7);
  pen.fill();
  pen.globalAlpha = 1;
  pen.beginPath();
  pen.arc(x, y, r, 0, 7);
  pen.fill();
  pen.fillStyle = night.moonShade;
  pen.beginPath();
  pen.arc(x + r * 0.3, y - r * 0.2, r * 0.22, 0, 7);
  pen.arc(x - r * 0.35, y + r * 0.3, r * 0.15, 0, 7);
  pen.fill();
}

function windowFrame(pen: Pen, view: View): void {
  const alpha = within((16 - view.level) / 6);
  if (alpha <= 0) return;
  const w = Math.min(104, view.width * 0.3);
  const h = w * 1.3;
  const x = view.width * 0.06;
  const y = view.height * 0.26 + view.level * view.step * 0.6;
  pen.globalAlpha = alpha;
  pen.fillStyle = color.woodLow;
  pen.beginPath();
  pen.roundRect(x - 7, y - 7, w + 14, h + 14, 14);
  pen.fill();
  pen.fillStyle = night.roofSky;
  pen.beginPath();
  pen.roundRect(x, y, w, h, 9);
  pen.fill();
  moon(pen, x + w * 0.66, y + h * 0.28, w * 0.13);
  pen.globalAlpha = alpha;
  pen.fillStyle = color.wood;
  pen.fillRect(x + w / 2 - 2.5, y, 5, h);
  pen.fillRect(x, y + h / 2 - 2.5, w, 5);
  pen.beginPath();
  pen.roundRect(x - 13, y + h + 4, w + 26, 10, 4);
  pen.fill();
  pen.globalAlpha = 1;
}

function roofs(pen: Pen, view: View, ground: number, fill: string, shift: number): void {
  let x = -shift;
  for (let i = shift % 5; x < view.width; i++) {
    const house = HOUSES[i % HOUSES.length];
    if (!house) return;
    const top = ground - house.tall;
    pen.fillStyle = fill;
    pen.beginPath();
    pen.moveTo(x, view.height);
    pen.lineTo(x, top);
    pen.lineTo(x + house.wide / 2, top - house.wide * 0.3);
    pen.lineTo(x + house.wide, top);
    pen.lineTo(x + house.wide, view.height);
    pen.fill();
    if (house.chimney) pen.fillRect(x + house.wide * 0.7, top - house.wide * 0.34, 9, house.wide * 0.3);
    if (house.lit < 2) {
      pen.fillStyle = night.lit;
      pen.fillRect(x + house.wide * (0.25 + house.lit * 0.3), top + 12, 8, 11);
    }
    x += house.wide + 3;
  }
}

export function drawSky(pen: Pen, view: View): void {
  const outside = within((view.level - 9) / 7);
  const high = within((view.level - 26) / 14);
  wash(pen, view, night.roofSky, night.roofGlow, outside * (1 - high));
  wash(pen, view, night.starSky, night.starGlow, high);
  stars(pen, view);
  windowFrame(pen, view);
  if (outside <= 0) return;
  const fall = Math.max(0, view.level - 16) * view.step * 0.3;
  pen.globalAlpha = outside;
  moon(pen, view.width * 0.82, view.height * 0.24 + fall * 0.12, Math.min(34, view.width * 0.08));
  pen.globalAlpha = outside;
  roofs(pen, view, view.height * 0.74 + fall * 0.7, night.house, 40);
  roofs(pen, view, view.height * 0.86 + fall, night.houseNear, 11);
  pen.globalAlpha = 1;
}
