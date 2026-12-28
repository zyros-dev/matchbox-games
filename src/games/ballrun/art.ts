import { CanvasTexture, SRGBColorSpace } from 'three';
import { SLEEVE } from '../../components/game.ts';
import { color } from '../../theme.ts';

export const paint = {
  lids: {
    rails: '#4a2670',
    level: '#4a2670',
    strip: '#17595a',
    lean: '#27397c',
    sway: '#155650',
    stairs: '#27397c',
    bridge: '#7d2436',
    corkscrew: '#4a2670',
    field: '#27397c',
    split: '#5c4312',
    holes: '#5c4312',
    sliders: '#7d2436',
  },
  card: '#d9a98a',
  cardDark: '#8a5a48',
  head: '#e8483f',
  downhill: '#d9774a',
  pit: '#0d0410',
  rail: color.stick,
  lip: color.glowTop,
  stillBox: '#d8364c',
  stillEdge: '#f0798a',
  stillMark: '#6d1a2c',
  movingBox: '#2fd6f5',
  movingEdge: '#c9f7ff',
  movingMark: '#06394f',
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

function arrows(pen: Pen, x: number, y: number, w: number, h: number): void {
  const reach = Math.min(w * 0.4, h * 1.1);
  const tall = Math.min(h * 0.36, reach * 0.8);
  pen.fillStyle = paint.movingMark;
  pen.beginPath();
  for (const side of [-1, 1]) {
    pen.moveTo(x + side * reach, y);
    pen.lineTo(x + side * reach * 0.3, y - tall);
    pen.lineTo(x + side * reach * 0.3, y + tall);
  }
  pen.fill();
  pen.fillRect(x - reach * 0.35, y - tall * 0.3, reach * 0.7, tall * 0.6);
}

function face(pen: Pen, { x, y, w, h }: Face, striker: boolean, moving: boolean): void {
  box(pen, x, y, w, h, moving ? paint.movingEdge : paint.stillEdge, 0);
  box(pen, x + 8, y + 8, w - 16, h - 16, moving ? paint.movingBox : paint.stillBox, 22);
  const high = h - (striker ? 118 : 72);
  box(pen, x + 36, y + 34, w - 72, high, moving ? '#ffffff' : color.label, 24);
  if (moving) arrows(pen, x + w / 2, y + 34 + high / 2, w - 72, high);
  else flame(pen, x + w / 2, y + 34 + high / 2, Math.min(high * 0.36, w * 0.2));
  if (striker) box(pen, x + 36, y + h - 62, w - 72, 30, moving ? paint.movingMark : paint.stillMark, 15);
}

export const blockTexture = (moving: boolean): CanvasTexture =>
  texture(ATLAS, (pen) => {
    pen.fillStyle = moving ? paint.movingBox : paint.stillBox;
    pen.fillRect(0, 0, ATLAS, ATLAS);
    for (const size of [0, 1, 2]) {
      face(pen, frontFace(size), true, moving);
      face(pen, topFace(size), false, moving);
    }
    face(pen, sideFace, true, moving);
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

export const gateTexture = (): CanvasTexture =>
  texture(
    512,
    (pen, wide) => {
      pen.fillStyle = 'rgba(255, 174, 26, 0.7)';
      pen.fillRect(0, 0, wide, 256);
      pen.fillStyle = '#fff3cf';
      pen.fillRect(0, 0, wide, 22);
      pen.fillRect(0, 234, wide, 22);
      pen.strokeStyle = '#fff3cf';
      pen.lineWidth = 30;
      pen.lineCap = pen.lineJoin = 'round';
      for (const x of [88, 200, 312, 424])
        for (const y of [72, 148]) {
          pen.beginPath();
          pen.moveTo(x - 40, y + 36);
          pen.lineTo(x, y);
          pen.lineTo(x + 40, y + 36);
          pen.stroke();
        }
    },
    256,
  );

export const labelTexture = (): CanvasTexture =>
  texture(
    256,
    (pen) => {
      pen.strokeStyle = 'rgba(255, 230, 214, 0.34)';
      pen.lineWidth = 10;
      pen.beginPath();
      pen.roundRect(10, 10, 236, 300, 30);
      pen.stroke();
      pen.lineWidth = 4;
      pen.beginPath();
      pen.roundRect(30, 30, 196, 260, 18);
      pen.stroke();
      pen.fillStyle = 'rgba(255, 230, 214, 0.12)';
      pen.beginPath();
      pen.roundRect(44, 44, 168, 160, 84);
      pen.fill();
      pen.globalAlpha = 0.42;
      flame(pen, 128, 120, 56);
      pen.globalAlpha = 1;
      pen.lineCap = 'round';
      pen.lineWidth = 14;
      pen.strokeStyle = 'rgba(255, 230, 214, 0.3)';
      for (const lean of [-1, 1]) {
        pen.beginPath();
        pen.moveTo(128 - lean * 72, 268);
        pen.lineTo(128 + lean * 72, 226);
        pen.stroke();
        pen.fillStyle = 'rgba(232, 72, 63, 0.55)';
        pen.beginPath();
        pen.arc(128 + lean * 74, 225, 15, 0, 7);
        pen.fill();
      }
    },
    320,
  );

export const strikerTexture = (): CanvasTexture =>
  texture(
    64,
    (pen, wide) => {
      pen.fillStyle = '#2b1416';
      pen.fillRect(0, 0, wide, 256);
      for (let i = 0; i < 420; i++) {
        pen.fillStyle = i % 3 ? '#4a2524' : '#6d3a30';
        pen.fillRect((i * 37) % 61, (i * 89) % 251, 3, 3);
      }
    },
    256,
  );
