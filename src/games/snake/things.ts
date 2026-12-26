import { color } from '../../theme.ts';
import { ART, circle, glow } from './art.ts';

export function flame(pen: CanvasRenderingContext2D, x: number, y: number, size: number, lean: number): void {
  const tongue = (s: number, fill: string): void => {
    pen.fillStyle = fill;
    pen.beginPath();
    pen.moveTo(x + lean * s, y - s * 1.5);
    pen.bezierCurveTo(x + s * 0.85, y - s * 0.4, x + s * 0.7, y + s * 0.45, x, y + s * 0.45);
    pen.bezierCurveTo(x - s * 0.7, y + s * 0.45, x - s * 0.85, y - s * 0.4, x + lean * s, y - s * 1.5);
    pen.fill();
  };
  tongue(size, color.glowLow);
  tongue(size * 0.58, color.glowTop);
  tongue(size * 0.28, ART.core);
}

function stick(pen: CanvasRenderingContext2D, x: number, y: number, tx: number, ty: number, wide: number): void {
  pen.lineCap = 'round';
  for (const [f, w, lift] of [
    [color.stickLow, wide, 0],
    [color.stick, wide * 0.55, wide * 0.18],
  ] as const) {
    pen.strokeStyle = f;
    pen.lineWidth = w;
    pen.beginPath();
    pen.moveTo(x - lift, y - lift * 0.4);
    pen.lineTo(tx - lift, ty - lift * 0.4);
    pen.stroke();
  }
}

export function match(pen: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  stick(pen, x - s * 0.34, y + s * 0.38, x, y, s * 0.18);
  circle(pen, x + s * 0.07, y - s * 0.05, s * 0.33, ART.matchDark);
  circle(pen, x + s * 0.05, y - s * 0.09, s * 0.28, ART.matchRed);
  circle(pen, x - s * 0.04, y - s * 0.19, s * 0.08, ART.matchShine);
}

export interface Gold {
  readonly x: number;
  readonly y: number;
  readonly cell: number;
  readonly share: number;
  readonly flicker: number;
}

export function goldMatch(pen: CanvasRenderingContext2D, light: HTMLCanvasElement, gold: Gold): void {
  const { x, y, cell, share, flicker } = gold;
  glow(pen, light, x, y, cell * 1.6);
  pen.lineCap = 'round';
  pen.lineWidth = Math.max(3, cell * 0.13);
  pen.strokeStyle = 'rgb(10 2 14 / 0.6)';
  pen.beginPath();
  pen.arc(x, y, cell * 0.66, 0, Math.PI * 2);
  pen.stroke();
  pen.strokeStyle = color.glowTop;
  pen.beginPath();
  pen.arc(x, y, cell * 0.66, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * share);
  pen.stroke();
  const top = y + cell * 0.2 - cell * 0.4 * share;
  stick(pen, x, y + cell * 0.45, x, top, cell * 0.18);
  flame(pen, x, top - cell * 0.22, cell * 0.2, flicker);
  circle(pen, x, top, cell * 0.22, ART.goldDark);
  circle(pen, x, top - cell * 0.02, cell * 0.18, color.glow);
  circle(pen, x - cell * 0.06, top - cell * 0.07, cell * 0.05, ART.core);
}

export function stone(pen: CanvasRenderingContext2D, x: number, y: number, s: number, seed: number): void {
  const part = (dx: number, dy: number, w: number, h: number, f: string): void => {
    pen.fillStyle = f;
    pen.beginPath();
    pen.roundRect(x + dx * s, y + dy * s, w * s, h * s, [
      s * (0.3 + (seed % 3) * 0.08),
      s * 0.4,
      s * 0.22,
      s * (0.25 + (seed % 2) * 0.15),
    ]);
    pen.fill();
  };
  part(-0.46, -0.32, 0.94, 0.84, 'rgb(10 2 14 / 0.45)');
  part(-0.46, -0.42, 0.92, 0.88, ART.stoneFoot);
  part(-0.46, -0.45, 0.92, 0.76, ART.stone);
  part(-0.34, -0.4, 0.55, 0.34, ART.stoneTop);
  circle(pen, x + s * (0.2 - (seed % 4) * 0.07), y + s * 0.1, s * 0.07, ART.stoneFoot);
}

export function mark(pen: CanvasRenderingContext2D, x: number, y: number, s: number, near: number, beat: number): void {
  pen.lineWidth = Math.max(2.5, s * 0.11);
  pen.strokeStyle = color.glowLow;
  pen.setLineDash([s * 0.22, s * 0.2]);
  pen.lineDashOffset = beat * s;
  pen.beginPath();
  pen.roundRect(x - s * 0.42, y - s * 0.42, s * 0.84, s * 0.84, s * 0.28);
  pen.stroke();
  pen.setLineDash([]);
  pen.globalAlpha = 0.85;
  stone(pen, x, y, s * (0.2 + 0.45 * near), 1);
  pen.globalAlpha = 1;
}

export function hole(pen: CanvasRenderingContext2D, x: number, y: number, s: number, spin: number): void {
  circle(pen, x, y, s * 0.58, ART.hole);
  circle(pen, x, y + s * 0.04, s * 0.45, color.shadow);
  pen.lineCap = 'round';
  pen.lineWidth = Math.max(2, s * 0.09);
  pen.strokeStyle = ART.holeShine;
  for (const [r, from] of [
    [0.3, spin],
    [0.15, spin * 1.7 + 3],
  ] as const) {
    pen.beginPath();
    pen.arc(x, y + s * 0.04, s * r, from, from + 2.2);
    pen.stroke();
  }
}
