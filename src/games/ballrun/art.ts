import { CanvasTexture, SRGBColorSpace } from 'three';
import { SLEEVE } from '../../components/game.ts';
import { color } from '../../theme.ts';

export const paint = {
  plank: color.wood,
  plankOdd: '#763544',
  rung: color.stickLow,
  rail: color.stick,
  head: '#f0453f',
  lip: color.glowTop,
  boost: color.glow,
  rim: color.glowEdge,
  spark: ['#ffd257', '#ff9a3c', '#ff7a22', '#fff3cf'],
  star: '#ffd9c2',
  towers: [SLEEVE.red, SLEEVE.amber, SLEEVE.teal, SLEEVE.blue, SLEEVE.violet],
} as const;

type Pen = CanvasRenderingContext2D;

function texture(size: number, draw: (pen: Pen, size: number) => void): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const pen = canvas.getContext('2d');
  if (!pen) throw new Error('No canvas on this phone');
  draw(pen, size);
  const made = new CanvasTexture(canvas);
  made.colorSpace = SRGBColorSpace;
  return made;
}

function box(pen: Pen, x: number, y: number, w: number, h: number, hue: string, round = 8): void {
  pen.fillStyle = hue;
  pen.beginPath();
  pen.roundRect(x, y, w, h, round);
  pen.fill();
}

function flame(pen: Pen, x: number, y: number, s: number): void {
  pen.fillStyle = '#ff7a22';
  pen.beginPath();
  pen.moveTo(x, y - s);
  pen.bezierCurveTo(x + s, y - s * 0.1, x + s * 0.7, y + s * 0.8, x, y + s * 0.8);
  pen.bezierCurveTo(x - s * 0.7, y + s * 0.8, x - s, y - s * 0.1, x, y - s);
  pen.fill();
  pen.fillStyle = '#ffd257';
  pen.beginPath();
  pen.ellipse(x, y + s * 0.32, s * 0.34, s * 0.45, 0, 0, 7);
  pen.fill();
}

export const blockTexture = (): CanvasTexture =>
  texture(128, (pen, size) => {
    box(pen, 0, 0, size, size, '#ff9aa6', 0);
    box(pen, 5, 5, size - 10, size - 10, '#d8364c', 14);
    box(pen, 20, 18, size - 40, size - 52, color.label, 12);
    flame(pen, size / 2, 56, 26);
    box(pen, 20, size - 26, size - 40, 12, '#6d1a2c', 6);
  });

export const towerTexture = (): CanvasTexture =>
  texture(64, (pen, size) => {
    box(pen, 0, 0, size, size, '#8a8a8a', 0);
    box(pen, 3, 3, size - 6, size - 6, '#cfcfcf', 6);
    box(pen, 12, 13, size - 24, size - 32, '#ffffff', 5);
    box(pen, 12, size - 14, size - 24, 6, '#555555', 3);
  });

export const emberTexture = (): CanvasTexture =>
  texture(128, (pen, size) => {
    box(pen, 0, 0, size, size, '#ff8a1c', 0);
    for (let i = 0; i < 26; i++) {
      const x = (i * 53) % size;
      const y = (i * 29 + 17) % size;
      pen.fillStyle = i % 3 === 0 ? '#8f1f22' : i % 3 === 1 ? '#ffe27a' : '#ffb02e';
      pen.beginPath();
      pen.ellipse(x, y, 6 + (i % 5) * 2, 4 + (i % 4) * 2, i, 0, 7);
      pen.fill();
    }
  });

export const fadeTexture = (inner: string, middle: string, outer: string): CanvasTexture =>
  texture(64, (pen, size) => {
    const half = size / 2;
    const fade = pen.createRadialGradient(half, half, 0, half, half, half);
    fade.addColorStop(0, inner);
    fade.addColorStop(0.5, middle);
    fade.addColorStop(1, outer);
    pen.fillStyle = fade;
    pen.fillRect(0, 0, size, size);
  });

export const boostTexture = (): CanvasTexture =>
  texture(128, (pen, size) => {
    pen.fillStyle = 'rgba(255, 174, 26, 0.35)';
    pen.fillRect(8, 0, size - 16, size);
    pen.strokeStyle = '#ffd257';
    pen.lineWidth = 13;
    pen.lineCap = pen.lineJoin = 'round';
    for (const y of [26, 64, 102]) {
      pen.beginPath();
      pen.moveTo(32, y + 12);
      pen.lineTo(size / 2, y - 12);
      pen.lineTo(size - 32, y + 12);
      pen.stroke();
    }
  });
