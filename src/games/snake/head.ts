import { color } from '../../theme.ts';
import { ART, circle, glow } from './art.ts';

export interface Head {
  readonly x: number;
  readonly y: number;
  readonly cell: number;
  readonly dir: readonly [number, number];
  readonly look: readonly [number, number];
  readonly time: number;
  readonly dead: boolean;
}

function tongues(pen: CanvasRenderingContext2D, { x, y, cell, dir, time }: Head): void {
  const [dx, dy] = dir;
  for (const [side, long, pace, fill] of [
    [-0.24, 0.85, 17, color.glowLow],
    [0.24, 0.75, 21, color.glowLow],
    [0, 1.05, 13, color.glow],
  ] as const) {
    const reach = cell * long * (1 + Math.sin(time * pace + side * 9) * 0.16);
    const sway = side + Math.sin(time * pace * 0.6) * 0.1;
    const sx = -dy * cell * 0.36;
    const sy = dx * cell * 0.36;
    const tipX = x - dx * reach - dy * sway * cell;
    const tipY = y - dy * reach + dx * sway * cell;
    pen.fillStyle = fill;
    pen.beginPath();
    pen.moveTo(x + sx, y + sy);
    pen.quadraticCurveTo(x - dx * cell * 0.5 + sx, y - dy * cell * 0.5 + sy, tipX, tipY);
    pen.quadraticCurveTo(x - dx * cell * 0.5 - sx, y - dy * cell * 0.5 - sy, x - sx, y - sy);
    pen.fill();
  }
}

function eye(pen: CanvasRenderingContext2D, head: Head, side: number): void {
  const { x, y, cell, dir, look, dead } = head;
  const ex = x + dir[0] * cell * 0.12 - dir[1] * side * cell * 0.25;
  const ey = y + dir[1] * cell * 0.12 + dir[0] * side * cell * 0.25;
  if (dead) {
    const r = cell * 0.11;
    pen.strokeStyle = color.cream;
    pen.lineWidth = Math.max(1.8, cell * 0.08);
    pen.beginPath();
    pen.moveTo(ex - r, ey - r);
    pen.lineTo(ex + r, ey + r);
    pen.moveTo(ex + r, ey - r);
    pen.lineTo(ex - r, ey + r);
    pen.stroke();
    return;
  }
  circle(pen, ex, ey, cell * 0.21, ART.ember);
  circle(pen, ex, ey, cell * 0.18, '#ffffff');
  circle(pen, ex + look[0] * cell * 0.07, ey + look[1] * cell * 0.07, cell * 0.105, color.glowInk);
}

export function drawSmoke(pen: CanvasRenderingContext2D, x: number, y: number, cell: number, age: number): void {
  for (let i = 0; i < 4; i++) {
    const rise = age * 1.6 - i * 0.22;
    if (rise <= 0 || rise >= 1.4) continue;
    pen.globalAlpha = 0.45 * (1 - rise / 1.4);
    const sway = Math.sin(rise * 6 + i * 2) * cell * 0.3;
    circle(pen, x + sway, y - rise * cell * 1.8, cell * (0.18 + rise * 0.28), color.dim);
  }
  pen.globalAlpha = 1;
}

export function drawHead(pen: CanvasRenderingContext2D, light: HTMLCanvasElement, head: Head): void {
  const { x, y, cell, dead } = head;
  if (!dead) {
    glow(pen, light, x, y, cell * 2.4);
    tongues(pen, head);
  }
  circle(pen, x, y + cell * 0.06, cell * 0.53, dead ? color.plumEdge : ART.ember);
  circle(pen, x, y, cell * 0.5, dead ? ART.ash : color.glow);
  if (!dead) circle(pen, x - cell * 0.05, y - cell * 0.08, cell * 0.36, color.glowTop);
  eye(pen, head, -1);
  eye(pen, head, 1);
}
