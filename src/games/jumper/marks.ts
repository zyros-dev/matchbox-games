import { color } from '../../theme.ts';
import { pill, type Pen } from './art.ts';
import { UNIT, WIDE } from './physics.ts';

const EVERY = 100;
const START = 30;

export function drawMarks(pen: Pen, floor: number, top: number): void {
  const first = Math.max(1, Math.ceil((floor - START) / UNIT / EVERY));
  pen.font = '900 13px Nunito, sans-serif';
  pen.textAlign = 'left';
  pen.textBaseline = 'bottom';
  for (let n = first; START + n * EVERY * UNIT < top; n++) {
    const y = -(START + n * EVERY * UNIT);
    for (let x = 4; x < WIDE; x += 18) pill(pen, x, y - 1, 9, 2, 1, 'rgb(255 230 214 / 0.2)');
    pen.fillStyle = color.dim;
    pen.globalAlpha = 0.7;
    pen.fillText(String(n * EVERY), 8, y - 3);
    pen.globalAlpha = 1;
  }
}

export function headShade(pen: Pen, height: number): CanvasGradient {
  const shade = pen.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, 'rgb(20 6 25 / 0.92)');
  shade.addColorStop(0.55, 'rgb(20 6 25 / 0.62)');
  shade.addColorStop(1, 'rgb(20 6 25 / 0)');
  return shade;
}

export function drawBest(pen: Pen, best: number): void {
  if (best <= 0) return;
  const y = -(START + best * UNIT);
  pen.save();
  pen.strokeStyle = pen.fillStyle = color.glow;
  pen.globalAlpha = 0.8;
  pen.lineWidth = 2;
  pen.setLineDash([8, 6]);
  pen.beginPath();
  pen.moveTo(0, y);
  pen.lineTo(WIDE, y);
  pen.stroke();
  pen.font = '800 13px Nunito';
  pen.textAlign = 'left';
  pen.textBaseline = 'alphabetic';
  pen.fillText('Your best', 8, y - 6);
  pen.restore();
}
