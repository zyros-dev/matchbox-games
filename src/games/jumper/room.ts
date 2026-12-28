import { color } from '../../theme.ts';
import { disc, flame, pill, shadow, type Pen } from './art.ts';

export interface Frame {
  readonly width: number;
  readonly height: number;
  readonly left: number;
  readonly field: number;
  readonly scale: number;
  readonly floor: number;
  readonly level: number;
  readonly time: number;
}

const TINTS = ['107 45 76', '122 40 60', '84 42 110', '52 52 128', '24 78 112', '96 30 112'];

const scatter = (n: number): number => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;

function each(at: Frame, gap: number, depth: number, draw: (n: number, y: number) => void): void {
  const moved = at.floor * at.scale * depth;
  const first = Math.floor(moved / gap) - 1;
  for (let n = first; n * gap - moved < at.height + gap; n++) draw(n, at.height - (n * gap - moved));
}

function paper(pen: Pen, at: Frame): void {
  const step = Math.floor(at.level);
  const blend = Math.max(0, at.level - step - 0.8) * 5;
  const tint = (n: number): string => TINTS[n % TINTS.length] ?? '';
  pill(pen, at.left, -30, at.field, at.height + 60, 0, `rgb(${tint(step)} / ${0.34 * (1 - blend)})`);
  pill(pen, at.left, -30, at.field, at.height + 60, 0, `rgb(${tint(step + 1)} / ${0.34 * blend})`);
  const stripe = at.field / 8;
  for (let i = 0; i < 8; i += 2)
    pill(pen, at.left + stripe * i + stripe / 2, -30, stripe, at.height + 60, 0, shadow(0.1));
  each(at, 260, 0.3, (n, y) => {
    const x = at.left + at.field * (0.12 + 0.76 * scatter(n + 7));
    const size = 16 + 14 * scatter(n + 3);
    pill(pen, x - size, y - size * 1.2, size * 2, size * 2.4, 8, 'rgb(255 181 154 / 0.07)');
    pill(pen, x - size + 5, y - size * 1.2 + 5, size * 2 - 10, size * 2.4 - 10, 5, shadow(0.2));
    pen.globalAlpha = 0.14;
    flame(pen, x, y, size * 0.6);
    pen.globalAlpha = 1;
  });
  each(at, 61, 0.55, (n, y) => {
    pen.globalAlpha = 0.14 + 0.2 * scatter(n + 5);
    const sway = Math.sin(at.time + n) * 5;
    disc(pen, at.left + at.field * scatter(n) + sway, y, 1.4 + scatter(n + 9) * 1.6, color.glowTop);
    pen.globalAlpha = 1;
  });
}

function shelves(pen: Pen, at: Frame): void {
  if (at.left < 24) return;
  const inks = ['#7a2440', '#155f5c', '#4f2a82', '#8a5a1c'];
  pen.globalAlpha = 0.7;
  for (const [from, wide, side] of [
    [0, at.left - 10, 0],
    [at.left + at.field + 10, at.width - at.left - at.field - 10, 57],
  ] as const) {
    each(at, 130, 0.45, (row, y) => {
      const n = row + side;
      pill(pen, from + wide * 0.08, y, wide * 0.84, 9, 4, color.woodLow);
      pill(pen, from + wide * 0.08, y, wide * 0.84, 3, 2, color.wood);
      let x = from + wide * 0.14;
      for (let i = 0; i < 8 && x < from + wide * 0.8; i++) {
        const w = 22 + 26 * scatter(n * 9 + i);
        const h = 16 + 30 * scatter(n * 5 + i * 3);
        if (x + w > from + wide * 0.9) break;
        const ink = inks[Math.abs(n + i) % inks.length] ?? color.plum;
        pill(pen, x, y - h, w, h, 5, ink);
        pill(pen, x + 4, y - h + 5, w - 8, 6, 2, 'rgb(255 230 208 / 0.3)');
        x += w + 8 + 20 * scatter(n + i * 11);
      }
    });
  }
  pen.globalAlpha = 1;
}

function posts(pen: Pen, at: Frame): void {
  for (const x of [at.left - 3, at.left + at.field - 1]) {
    each(at, 46, 1, (_, y) => {
      pill(pen, x, y, 4, 26, 2, 'rgb(255 181 154 / 0.22)');
    });
  }
}

export function drawRoom(pen: Pen, at: Frame): void {
  shelves(pen, at);
  paper(pen, at);
  posts(pen, at);
}
