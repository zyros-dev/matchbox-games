import { color, LIQUIDS } from '../../theme.ts';
import { at, mix } from '../../lib/util.ts';

export const ART = {
  floor: '#1a0719',
  floorDot: '#5a3356',
  wall: '#6f3040',
  wallAlt: '#662b3d',
  wallTop: '#99484f',
  wallDark: '#44192f',
  grain: 'rgba(30, 3, 22, 0.34)',
  seam: 'rgba(30, 3, 22, 0.45)',
  lit: color.woodLight,
  ball: '#fff1e4',
  ballShade: '#c9a2b4',
} as const;

const PAINTS = [0, 1, 7, 6, 4, 5, 3, 2] as const;

export const paintOf = (level: number): string => at(LIQUIDS, at(PAINTS, level % PAINTS.length)).hex;

export const paleOf = (paint: string): string => mix(paint, '#ffffff', 0.45);

export function glowSprite(paint: string): HTMLCanvasElement {
  const size = 64;
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = size;
  const pen = sprite.getContext('2d');
  if (!pen) return sprite;
  const fade = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, `${paint}ff`);
  fade.addColorStop(1, `${paint}00`);
  pen.fillStyle = fade;
  pen.fillRect(0, 0, size, size);
  return sprite;
}

export function drawBall(pen: CanvasRenderingContext2D, r: number): void {
  pen.fillStyle = 'rgba(10, 2, 14, 0.45)';
  pen.beginPath();
  pen.ellipse(0, r * 0.28, r * 1.04, r * 0.92, 0, 0, 7);
  pen.fill();
  const body = pen.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r);
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.55, ART.ball);
  body.addColorStop(1, ART.ballShade);
  pen.fillStyle = body;
  pen.beginPath();
  pen.arc(0, 0, r, 0, 7);
  pen.fill();
  pen.lineWidth = Math.max(1.5, r * 0.1);
  pen.strokeStyle = 'rgba(58, 10, 40, 0.55)';
  pen.stroke();
  pen.fillStyle = '#ffffff';
  pen.beginPath();
  pen.ellipse(-r * 0.32, -r * 0.42, r * 0.28, r * 0.17, -0.6, 0, 7);
  pen.fill();
}

const rect = (x: number, y: number, s: number, f: string): string =>
  `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="7" fill="${f}"/>`;

export function lessonArt(kind: 'roll' | 'turn' | 'arrow'): string {
  const floor = [0, 1, 2, 3, 4].map((i) => rect(20 + i * 40, 30, 40, i < 3 ? '#12b5a2' : ART.floor)).join('');
  const ball = (x: number): string => `<circle cx="${x}" cy="50" r="15" fill="${ART.ball}"/>`;
  const extra = {
    roll: ball(120),
    turn:
      rect(180, 30, 40, ART.floor) +
      `<path d="M182 68Q200 50 218 32" stroke="${ART.lit}" stroke-width="7" fill="none" stroke-linecap="round"/>` +
      ball(80),
    arrow:
      `<path d="M148 36l16 14-16 14" stroke="${color.glow}" stroke-width="7" fill="none" stroke-linecap="round"/>` +
      ball(80),
  }[kind];
  const wall = `<rect x="220" y="24" width="20" height="52" rx="6" fill="${ART.wall}"/>`;
  return `<svg viewBox="0 0 260 100" aria-hidden="true">${floor}${extra}${wall}</svg>`;
}
