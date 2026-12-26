import { CanvasTexture, SRGBColorSpace } from 'three';
import { SLEEVE } from '../../components/game.ts';
import { color } from '../../theme.ts';

export const paint = {
  floor: '#7f3a48',
  floorOdd: '#773644',
  wall: color.plumEdge,
  ramp: color.stickLow,
  rail: color.stick,
  head: '#f0453f',
  lip: color.glowTop,
  boost: color.glow,
  rim: color.glowEdge,
  emberBase: '#ff8414',
  emberBand: '#ffae30',
  emberCrack: '#8a1f1c',
  spark: ['#ffd257', '#ff9a3c', '#ff7a22', '#fff3cf'],
  star: '#ffd9c2',
  towers: [SLEEVE.red, SLEEVE.amber, SLEEVE.teal, SLEEVE.blue, SLEEVE.violet],
} as const;

type Pen = CanvasRenderingContext2D;

function texture(size: number, draw: (pen: Pen, size: number) => void, high = size): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = high;
  const pen = canvas.getContext('2d');
  if (!pen) throw new Error('No canvas on this phone');
  draw(pen, size);
  const made = new CanvasTexture(canvas);
  made.colorSpace = SRGBColorSpace;
  made.anisotropy = 8;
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

export interface Face {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export const ATLAS = 1024;

const FACE_X = [0, 226, 562] as const;
const FACE_W = [220, 330, 462] as const;

export const frontFace = (size: number): Face => ({ x: FACE_X[size] ?? 0, y: 0, w: FACE_W[size] ?? 220, h: 297 });
export const topFace = (size: number): Face => ({ x: FACE_X[size] ?? 0, y: 304, w: FACE_W[size] ?? 220, h: 231 });
export const sideFace: Face = { x: 0, y: 544, w: 231, h: 297 };

function face(pen: Pen, { x, y, w, h }: Face, striker: boolean): void {
  box(pen, x, y, w, h, '#f0798a', 0);
  box(pen, x + 8, y + 8, w - 16, h - 16, '#d8364c', 22);
  const high = h - (striker ? 118 : 72);
  box(pen, x + 36, y + 34, w - 72, high, color.label, 24);
  flame(pen, x + w / 2, y + 34 + high / 2, Math.min(high * 0.36, w * 0.2));
  if (striker) box(pen, x + 36, y + h - 62, w - 72, 30, '#6d1a2c', 15);
}

export const blockTexture = (): CanvasTexture =>
  texture(ATLAS, (pen) => {
    pen.fillStyle = '#d8364c';
    pen.fillRect(0, 0, ATLAS, ATLAS);
    for (const size of [0, 1, 2]) {
      face(pen, frontFace(size), true);
      face(pen, topFace(size), false);
    }
    face(pen, sideFace, true);
  });

export const towerTexture = (): CanvasTexture =>
  texture(
    256,
    (pen, w) => {
      box(pen, 0, 0, w, 128, '#8a8a8a', 0);
      box(pen, 8, 8, w - 16, 112, '#cfcfcf', 18);
      box(pen, 42, 28, w - 84, 60, '#ffffff', 14);
      box(pen, 42, 100, w - 84, 14, '#555555', 7);
    },
    128,
  );

export const fadeTexture = (stops: readonly (readonly [number, string])[]): CanvasTexture =>
  texture(128, (pen, size) => {
    const half = size / 2;
    const fade = pen.createRadialGradient(half, half, 0, half, half, half);
    for (const [at, hue] of stops) fade.addColorStop(at, hue);
    pen.fillStyle = fade;
    pen.fillRect(0, 0, size, size);
  });

export const boostTexture = (): CanvasTexture =>
  texture(256, (pen, size) => {
    pen.fillStyle = 'rgba(255, 174, 26, 0.4)';
    pen.beginPath();
    pen.roundRect(8, 0, size - 16, size, 28);
    pen.fill();
    pen.strokeStyle = '#ffe08a';
    pen.lineWidth = 26;
    pen.lineCap = pen.lineJoin = 'round';
    for (const y of [52, 128, 204]) {
      pen.beginPath();
      pen.moveTo(56, y + 24);
      pen.lineTo(size / 2, y - 24);
      pen.lineTo(size - 56, y + 24);
      pen.stroke();
    }
  });
