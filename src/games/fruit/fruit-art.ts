import { at, mix } from '../../lib/util.ts';
import { BODY, PAINT } from './art.ts';

type Pen = CanvasRenderingContext2D;
type Detail = (pen: Pen) => void;

const R = 100;
const ROUND = Math.PI * 2;
export const EDGE = 1.3;

function oval(pen: Pen, x: number, y: number, rx: number, ry: number, fill: string, turn = 0): void {
  pen.fillStyle = fill;
  pen.beginPath();
  pen.ellipse(x, y, rx, ry, turn, 0, ROUND);
  pen.fill();
}

const disc = (pen: Pen, x: number, y: number, r: number, fill: string): void => {
  oval(pen, x, y, r, r, fill);
};

function curve(pen: Pen, points: readonly number[], color: string, width: number): void {
  const [x0 = 0, y0 = 0, cx = 0, cy = 0, x1 = 0, y1 = 0] = points;
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.lineCap = 'round';
  pen.beginPath();
  pen.moveTo(x0, y0);
  pen.quadraticCurveTo(cx, cy, x1, y1);
  pen.stroke();
}

function leaf(pen: Pen, x: number, y: number, long: number, turn: number): void {
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  pen.fillStyle = PAINT.leaf;
  pen.beginPath();
  pen.moveTo(0, 0);
  pen.quadraticCurveTo(long * 0.5, -long * 0.5, long, 0);
  pen.quadraticCurveTo(long * 0.5, long * 0.5, 0, 0);
  pen.fill();
  curve(pen, [4, 0, long * 0.4, -2, long * 0.75, 0], mix(PAINT.leaf, PAINT.foot, 0.3), 4);
  pen.restore();
}

function crown(pen: Pen): void {
  for (let i = -2; i <= 2; i++) leaf(pen, 0, -82, 46 - Math.abs(i) * 4, Math.PI / 2 + i * 0.75);
  curve(pen, [0, -78, 2, -92, 10, -97], PAINT.stem, 10);
}

function seeds(pen: Pen): void {
  const spots = [-62, -20, -38, -40, 40, -42, 64, -18, -70, 24, -40, 56, 0, 70, 42, 54, 70, 22, 0, -38];
  for (let i = 0; i < spots.length; i += 2) oval(pen, spots[i] ?? 0, spots[i + 1] ?? 0, 6, 9, PAINT.seed);
}

function net(pen: Pen): void {
  for (let i = -2; i <= 2; i++) {
    const step = i * 38;
    curve(pen, [step, -100, step * 2.1, 0, step, 100], PAINT.net, 5);
    curve(pen, [-100, step, 0, step * 1.7 + 12, 100, step], PAINT.net, 5);
  }
}

function stripes(pen: Pen): void {
  for (let i = -2; i <= 2; i++) {
    const x = i * 40;
    pen.strokeStyle = PAINT.stripe;
    pen.lineWidth = 15;
    pen.lineJoin = 'round';
    pen.beginPath();
    pen.moveTo(x, -105);
    for (let y = -105; y <= 105; y += 21) pen.lineTo(x * (1.9 - (y / 105) ** 2 * 0.9) + (y % 42 ? 8 : -8), y);
    pen.stroke();
  }
}

function hair(pen: Pen): void {
  for (let i = 0; i < 46; i++) {
    const angle = i * 2.4;
    const far = 20 + ((i * 37) % 70);
    const x = Math.cos(angle) * far;
    const y = Math.sin(angle) * far;
    curve(pen, [x, y, x + 8, y + 3, x + 12, y + 14], PAINT.coconutHair, 3.5);
  }
  for (const [x, y] of [
    [-22, -56],
    [20, -58],
    [0, -30],
  ] as const)
    disc(pen, x, y, 11, mix(PAINT.coconut, PAINT.foot, 0.55));
  oval(pen, 0, 24, 62, 44, mix(PAINT.coconutHair, PAINT.white, 0.45));
}

function kiwi(pen: Pen): void {
  disc(pen, 0, 0, 84, PAINT.kiwi);
  disc(pen, 0, 0, 58, mix(PAINT.kiwi, PAINT.kiwiHeart, 0.45));
  for (let i = 0; i < 16; i++) {
    const angle = (i * ROUND) / 16;
    oval(pen, Math.cos(angle) * 62, Math.sin(angle) * 62, 8, 4.5, PAINT.face, angle);
  }
  disc(pen, 0, 4, 44, PAINT.kiwiHeart);
}

function sprigs(pen: Pen): void {
  leaf(pen, -2, -84, 56, -2.7);
  leaf(pen, -2, -84, 48, -0.5);
}

const INSIDE: ReadonlySet<number> = new Set([7, 8, 9, 10]);

const DETAILS: readonly Detail[] = [
  (pen) => {
    curve(pen, [8, -66, 14, -100, 50, -96], PAINT.leaf, 13);
    oval(pen, 4, -68, 24, 10, mix(PAINT.cherry, PAINT.foot, 0.4));
  },
  (pen) => {
    seeds(pen);
    crown(pen);
  },
  (pen) => {
    curve(pen, [4, -94, -46, -30, -8, 60], mix(PAINT.plum, PAINT.foot, 0.28), 8);
    curve(pen, [2, -80, 4, -94, 16, -97], PAINT.stem, 11);
  },
  (pen) => {
    for (let i = 0; i < 12; i++)
      disc(pen, Math.cos(i * 2.6) * (48 + i * 2), Math.sin(i * 2.6) * 66, 3.5, mix(PAINT.mandarin, PAINT.foot, 0.2));
    disc(pen, 0, -74, 10, mix(PAINT.leaf, PAINT.foot, 0.25));
    leaf(pen, 2, -76, 58, -0.25);
  },
  (pen) => {
    oval(pen, -90, 0, 13, 20, mix(PAINT.lemon, PAINT.leaf, 0.45));
    oval(pen, 90, 0, 13, 20, mix(PAINT.lemon, PAINT.leaf, 0.45));
    for (let i = 0; i < 9; i++)
      disc(pen, Math.cos(i * 2.2) * 58, Math.sin(i * 2.2) * 62, 4, mix(PAINT.lemon, PAINT.white, 0.55));
  },
  kiwi,
  (pen) => {
    pen.globalAlpha = 0.55;
    oval(pen, 44, 24, 34, 52, PAINT.appleSide, 0.5);
    pen.globalAlpha = 1;
    oval(pen, 0, -80, 30, 12, mix(PAINT.apple, PAINT.foot, 0.35));
    curve(pen, [0, -76, -2, -92, 12, -99], PAINT.stem, 11);
    leaf(pen, 6, -82, 52, 0.15);
  },
  (pen) => {
    oval(pen, -40, 30, 48, 56, PAINT.peachSide, -0.4);
    curve(pen, [0, -90, 52, -34, 24, 30], mix(PAINT.peach, PAINT.foot, 0.22), 8);
  },
  hair,
  (pen) => {
    net(pen);
    curve(pen, [-20, -92, 0, -84, 20, -92], PAINT.stem, 10);
    curve(pen, [0, -86, 0, -92, 4, -99], PAINT.stem, 10);
  },
  stripes,
];

function face(pen: Pen, kind: number): void {
  const ink = PAINT.face;
  const big = kind < 2 ? 1.25 : 1;
  const y = kind === 1 ? 6 : 10;
  for (const side of [-1, 1]) {
    oval(pen, side * 28 * big, y, 9 * big, 11 * big, ink);
    disc(pen, side * 28 * big - 3, y - 4, 3.6 * big, PAINT.white);
    pen.globalAlpha = 0.5;
    oval(pen, side * 48 * big, y + 17, 12, 7, PAINT.blush);
    pen.globalAlpha = 1;
  }
  curve(pen, [-11, y + 15, 0, y + 30, 11, y + 15], ink, 6 * big);
}

function sprite(size: number, draw: Detail): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.ceil(size);
  const pen = canvas.getContext('2d');
  if (!pen) return canvas;
  const scale = canvas.width / (R * 2 * EDGE);
  pen.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
  draw(pen);
  return canvas;
}

function skin(pen: Pen, kind: number): void {
  const color = at(BODY, kind);
  disc(pen, 0, 0, R, mix(color, PAINT.foot, 0.3));
  disc(pen, 0, 0, R - 7, color);
  const clip = new Path2D();
  clip.arc(0, 0, R - 4, 0, ROUND);
  pen.save();
  if (INSIDE.has(kind)) pen.clip(clip);
  at(DETAILS, kind)(pen);
  pen.restore();
  if (kind === 7) sprigs(pen);
  face(pen, kind);
}

function light(pen: Pen): void {
  const shade = pen.createRadialGradient(-28, -40, 20, -8, -12, R + 8);
  shade.addColorStop(0, 'rgb(255 255 255 / 0.22)');
  shade.addColorStop(0.55, 'rgb(255 255 255 / 0)');
  shade.addColorStop(1, 'rgb(42 0 48 / 0.34)');
  disc(pen, 0, 0, R - 1, '#000000');
  pen.globalCompositeOperation = 'source-in';
  pen.fillStyle = shade;
  pen.fillRect(-R, -R, R * 2, R * 2);
  pen.globalCompositeOperation = 'source-over';
  oval(pen, -46, -56, 21, 12, 'rgb(255 255 255 / 0.7)', -0.65);
  disc(pen, -68, -28, 6, 'rgb(255 255 255 / 0.6)');
}

export class FruitArt {
  private skins: HTMLCanvasElement[] = [];
  private shine: HTMLCanvasElement | null = null;

  make(radii: readonly number[], scale: number): void {
    this.skins = radii.map((r, kind) =>
      sprite(r * scale * 2 * EDGE, (pen) => {
        skin(pen, kind);
      }),
    );
    this.shine = sprite(Math.max(...radii) * scale * 2 * EDGE, light);
  }

  draw(pen: Pen, kind: number, x: number, y: number, r: number, angle: number): void {
    const drawn = this.skins[kind];
    if (!drawn || !this.shine) return;
    const size = r * 2 * EDGE;
    pen.save();
    pen.translate(x, y);
    pen.save();
    pen.rotate(angle);
    pen.drawImage(drawn, -size / 2, -size / 2, size, size);
    pen.restore();
    pen.drawImage(this.shine, -size / 2, -size / 2, size, size);
    pen.restore();
  }
}
