import { ARROWS, TURNS, WALL, type Dir, type Level } from './rules.ts';
import { color } from '../../theme.ts';
import { ART } from './art.ts';

export interface Spot {
  readonly x: number;
  readonly y: number;
}

export interface Geometry {
  readonly cell: number;
  readonly edge: number;
  readonly cols: number;
  readonly rows: number;
  readonly left: number;
  readonly top: number;
  readonly turned: boolean;
}

const EDGE = 0.22;
const LARGEST = 72;

function size(width: number, height: number, cols: number, rows: number): number {
  return Math.min(LARGEST, (width - 12) / (cols + EDGE * 2), (height - 8) / (rows + EDGE * 2));
}

export function arrange(width: number, height: number, level: Level): Geometry {
  const upright = size(width, height, level.w, level.h);
  const sideways = size(width, height, level.h, level.w);
  const turned = sideways > upright * 1.1;
  const cell = Math.max(8, Math.floor(turned ? sideways : upright));
  const cols = turned ? level.h : level.w;
  const rows = turned ? level.w : level.h;
  const edge = Math.round(cell * EDGE);
  return {
    cell,
    edge,
    cols,
    rows,
    turned,
    left: Math.round((width - cols * cell) / 2),
    top: Math.round((height - rows * cell) / 2),
  };
}

export const turnDir = (geo: Geometry, dir: Dir): Dir => (geo.turned ? ((3 - dir) as Dir) : dir);

export function middle(geo: Geometry, level: Level, i: number): Spot {
  const x = i % level.w;
  const y = Math.floor(i / level.w);
  const [col, row] = geo.turned ? [y, x] : [x, y];
  return { x: geo.left + (col + 0.5) * geo.cell, y: geo.top + (row + 0.5) * geo.cell };
}

export function drawFloor(pen: CanvasRenderingContext2D, geo: Geometry, level: Level): void {
  const { cell, edge, left, top, cols, rows } = geo;
  pen.fillStyle = 'rgba(10, 2, 14, 0.45)';
  pen.beginPath();
  pen.roundRect(left - edge, top - edge + 7, cols * cell + edge * 2, rows * cell + edge * 2, edge + 8);
  pen.fill();
  pen.fillStyle = ART.floor;
  pen.fillRect(left, top, cols * cell, rows * cell);
  pen.fillStyle = ART.floorDot;
  for (let i = 0; i < level.cells.length; i++) {
    if (level.cells.charAt(i) === WALL) continue;
    const { x, y } = middle(geo, level, i);
    pen.beginPath();
    pen.arc(x, y, Math.max(2, cell * 0.07), 0, 7);
    pen.fill();
  }
}

class Walls {
  private readonly pen: CanvasRenderingContext2D;
  private readonly geo: Geometry;
  private readonly solid: (col: number, row: number) => boolean;

  constructor(pen: CanvasRenderingContext2D, geo: Geometry, level: Level) {
    this.pen = pen;
    this.geo = geo;
    this.solid = (col, row) => {
      if (col < 0 || row < 0 || col >= geo.cols || row >= geo.rows) return true;
      const [x, y] = geo.turned ? [row, col] : [col, row];
      return level.cells.charAt(y * level.w + x) === WALL;
    };
  }

  draw(): void {
    for (let row = 0; row < this.geo.rows; row++)
      for (let col = 0; col < this.geo.cols; col++)
        if (this.solid(col, row)) this.block(col, row);
        else this.shade(col, row);
    this.frame();
  }

  private shade(col: number, row: number): void {
    const { pen } = this;
    const { cell, left, top } = this.geo;
    const x = left + col * cell;
    const y = top + row * cell;
    pen.fillStyle = 'rgba(10, 2, 14, 0.42)';
    if (this.solid(col, row - 1)) pen.fillRect(x, y, cell, cell * 0.16);
    pen.fillStyle = 'rgba(10, 2, 14, 0.24)';
    if (this.solid(col - 1, row)) pen.fillRect(x, y, cell * 0.09, cell);
  }

  private block(col: number, row: number): void {
    const { pen, solid } = this;
    const { cell, left, top } = this.geo;
    const x = left + col * cell;
    const y = top + row * cell;
    const [up, right, down, leftward] = [
      solid(col, row - 1),
      solid(col + 1, row),
      solid(col, row + 1),
      solid(col - 1, row),
    ];
    const r = cell * 0.24;
    const corners = [up || leftward ? 0 : r, up || right ? 0 : r, down || right ? 0 : r, down || leftward ? 0 : r];
    const foot = down ? 0 : Math.max(4, cell * 0.16);
    pen.fillStyle = ART.wallDark;
    pen.beginPath();
    pen.roundRect(x, y, cell, cell, corners);
    pen.fill();
    pen.fillStyle = (col + row * 2) % 3 ? ART.wall : ART.wallAlt;
    pen.beginPath();
    pen.roundRect(x, y, cell, cell - foot, corners);
    pen.fill();
    pen.fillStyle = ART.seam;
    if (down) pen.fillRect(x, y + cell - 2, cell, 2);
    if (right) pen.fillRect(x + cell - 1.5, y + 2, 1.5, cell - foot - 4);
    pen.fillStyle = 'rgba(255, 181, 154, 0.16)';
    if (up) pen.fillRect(x + 3, y + 1, cell - 6, 1.5);
    this.grain(x, y, col * 7 + row * 13);
    if (!up) {
      pen.fillStyle = ART.wallTop;
      pen.beginPath();
      pen.roundRect(x, y, cell, cell * 0.2, [corners[0] ?? 0, corners[1] ?? 0, 0, 0]);
      pen.fill();
      pen.fillStyle = ART.lit;
      pen.globalAlpha = 0.85;
      const from = leftward ? x : x + r * 0.7;
      const to = right ? x + cell : x + cell - r * 0.7;
      pen.fillRect(from, y + 1, to - from, Math.max(2, cell * 0.06));
      pen.globalAlpha = 1;
    }
  }

  private grain(x: number, y: number, seed: number): void {
    const { pen } = this;
    const { cell } = this.geo;
    pen.strokeStyle = ART.grain;
    pen.lineWidth = Math.max(1.5, cell * 0.05);
    pen.lineCap = 'round';
    pen.beginPath();
    for (let k = 0; k < 2; k++) {
      const n = (seed + k * 5) % 9;
      const gy = y + cell * (0.34 + k * 0.28) + (n % 3) * 1.5;
      const gx = x + cell * (0.1 + (n % 4) * 0.08);
      pen.moveTo(gx, gy);
      pen.quadraticCurveTo(gx + cell * 0.25, gy - cell * 0.06, gx + cell * (0.3 + (n % 3) * 0.14), gy);
    }
    pen.stroke();
  }

  private frame(): void {
    const { pen } = this;
    const { cell, edge, left, top, cols, rows } = this.geo;
    const w = cols * cell;
    const h = rows * cell;
    pen.fillStyle = ART.wallDark;
    pen.beginPath();
    pen.roundRect(left - edge, top - edge, w + edge * 2, h + edge * 2, edge + 8);
    pen.rect(left, top, w, h);
    pen.fill('evenodd');
    pen.strokeStyle = ART.lit;
    pen.lineWidth = 2;
    pen.globalAlpha = 0.28;
    pen.beginPath();
    pen.moveTo(left - edge + 10, top - edge + 1.5);
    pen.lineTo(left + w + edge - 10, top - edge + 1.5);
    pen.stroke();
    pen.globalAlpha = 1;
  }
}

export function drawWalls(pen: CanvasRenderingContext2D, geo: Geometry, level: Level): void {
  new Walls(pen, geo, level).draw();
}

function drawBumper(pen: CanvasRenderingContext2D, cell: number, slash: boolean): void {
  const h = cell * 0.4;
  pen.scale(slash ? 1 : -1, 1);
  pen.lineCap = 'round';
  for (const [shift, width, stroke] of [
    [cell * 0.07, 0.17, 'rgba(10, 2, 14, 0.6)'],
    [0, 0.17, ART.wallTop],
    [-cell * 0.035, 0.06, ART.lit],
  ] as const) {
    pen.strokeStyle = stroke;
    pen.lineWidth = cell * width;
    pen.beginPath();
    pen.moveTo(-h, h + shift);
    pen.quadraticCurveTo(cell * 0.1, cell * 0.1 + shift, h, -h + shift);
    pen.stroke();
  }
}

function drawArrow(pen: CanvasRenderingContext2D, cell: number, dir: Dir): void {
  pen.rotate((dir * Math.PI) / 2);
  pen.lineCap = pen.lineJoin = 'round';
  for (const [width, stroke] of [
    [0.2, 'rgba(10, 2, 14, 0.7)'],
    [0.1, color.cream],
  ] as const) {
    pen.strokeStyle = stroke;
    pen.lineWidth = cell * width;
    for (const y of [-cell * 0.12, cell * 0.14]) {
      pen.beginPath();
      pen.moveTo(-cell * 0.2, y + cell * 0.08);
      pen.lineTo(0, y - cell * 0.12);
      pen.lineTo(cell * 0.2, y + cell * 0.08);
      pen.stroke();
    }
  }
}

export function drawTiles(pen: CanvasRenderingContext2D, geo: Geometry, level: Level): void {
  for (let i = 0; i < level.cells.length; i++) {
    const tile = level.cells.charAt(i);
    const turn = (TURNS as readonly string[]).indexOf(tile);
    const arrow = (ARROWS as readonly string[]).indexOf(tile);
    if (turn < 0 && arrow < 0) continue;
    const { x, y } = middle(geo, level, i);
    pen.save();
    pen.translate(x, y);
    if (turn >= 0) drawBumper(pen, geo.cell, turn === 0);
    else drawArrow(pen, geo.cell, turnDir(geo, arrow as Dir));
    pen.restore();
  }
}
