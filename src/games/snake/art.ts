import { color } from '../../theme.ts';

export const ART = {
  ropeEdge: '#5d3320',
  ropeShine: '#ffe2b4',
  ember: '#d85a14',
  core: '#fff3cf',
  matchRed: '#f0453f',
  matchDark: '#a3202c',
  matchShine: '#ffb3a6',
  goldDark: '#c9780c',
  stone: '#8b7189',
  stoneTop: '#b59db0',
  stoneFoot: '#3b2238',
  hole: '#12b5a2',
  holeShine: '#8ff0e2',
  ash: '#6a5560',
} as const;

export function circle(pen: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
  pen.fillStyle = fill;
  pen.beginPath();
  pen.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  pen.fill();
}

export function glowSprite(rgb: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const pen = canvas.getContext('2d');
  if (!pen) return canvas;
  const light = pen.createRadialGradient(48, 48, 4, 48, 48, 48);
  light.addColorStop(0, `rgb(${rgb} / 0.55)`);
  light.addColorStop(0.45, `rgb(${rgb} / 0.2)`);
  light.addColorStop(1, `rgb(${rgb} / 0)`);
  pen.fillStyle = light;
  pen.fillRect(0, 0, 96, 96);
  return canvas;
}

export function glow(pen: CanvasRenderingContext2D, sprite: HTMLCanvasElement, x: number, y: number, r: number): void {
  pen.drawImage(sprite, x - r, y - r, r * 2, r * 2);
}

function slab(pen: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, f: string): void {
  pen.fillStyle = f;
  pen.beginPath();
  pen.roundRect(x, y, w, h, r);
  pen.fill();
}

export interface Field {
  readonly x: number;
  readonly y: number;
  readonly cols: number;
  readonly rows: number;
  readonly cell: number;
}

export const RIM = 7;

export function paintField(pen: CanvasRenderingContext2D, { x, y, cols, rows, cell }: Field): void {
  const w = cols * cell;
  const h = rows * cell;
  const round = cell * 0.55 + RIM;
  slab(pen, x - RIM, y - RIM + 8, w + RIM * 2, h + RIM * 2, round, 'rgb(10 2 14 / 0.45)');
  slab(pen, x - RIM, y - RIM + 5, w + RIM * 2, h + RIM * 2, round, color.woodLow);
  slab(pen, x - RIM, y - RIM, w + RIM * 2, h + RIM * 2, round, color.wood);
  pen.globalAlpha = 0.45;
  slab(pen, x - RIM + round * 0.6, y - RIM + 1.2, w + RIM * 2 - round * 1.2, 2, 1, color.woodLight);
  pen.globalAlpha = 1;
  slab(pen, x - 1, y - 1, w + 2, h + 2, cell * 0.55, color.plumEdge);
  slab(pen, x, y + 2, w, h - 2, cell * 0.55, color.plumLow);
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) {
      const shade = (row + col) % 2 ? 'rgb(10 2 14 / 0.26)' : 'rgb(10 2 14 / 0.4)';
      slab(pen, x + col * cell + 1, y + row * cell + 1, cell - 2, cell - 2, cell * 0.26, shade);
    }
}
