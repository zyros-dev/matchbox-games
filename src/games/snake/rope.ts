import { color } from '../../theme.ts';
import { ART, circle } from './art.ts';
import type { Path } from './path.ts';

function trace(pen: CanvasRenderingContext2D, path: Path, to: number, lift: number): void {
  pen.beginPath();
  for (let i = 0; i < to; i++) {
    const x = (path.x[i] ?? 0) - lift * 0.5;
    const y = (path.y[i] ?? 0) - lift;
    if (path.gap[i] === 1) pen.moveTo(x, y);
    else pen.lineTo(x, y);
  }
}

function stroke(pen: CanvasRenderingContext2D, path: Path, width: number, f: string, lift = 0, to = path.count): void {
  pen.lineWidth = width;
  pen.strokeStyle = f;
  trace(pen, path, to, lift);
  pen.stroke();
}

function twists(pen: CanvasRenderingContext2D, path: Path, cell: number): void {
  const half = cell * 0.25;
  pen.lineWidth = Math.max(1.6, cell * 0.09);
  pen.strokeStyle = color.stickLow;
  pen.beginPath();
  for (let i = 2; i < path.count - 1; i += 2) {
    if (path.gap[i] === 1 || path.gap[i + 1] === 1) continue;
    const x = path.x[i] ?? 0;
    const y = path.y[i] ?? 0;
    const dx = (path.x[i + 1] ?? x) - (path.x[i - 1] ?? x);
    const dy = (path.y[i + 1] ?? y) - (path.y[i - 1] ?? y);
    const d = Math.hypot(dx, dy) || 1;
    const ax = (dx / d) * half * 0.55;
    const ay = (dy / d) * half * 0.55;
    const sx = (-dy / d) * half;
    const sy = (dx / d) * half;
    pen.moveTo(x + sx - ax, y + sy - ay);
    pen.lineTo(x - sx + ax, y - sy + ay);
  }
  pen.stroke();
}

function fray(pen: CanvasRenderingContext2D, path: Path, cell: number): void {
  const end = path.count - 1;
  if (end < 2) return;
  const x = path.x[end] ?? 0;
  const y = path.y[end] ?? 0;
  const way = Math.atan2(y - (path.y[end - 1] ?? y), x - (path.x[end - 1] ?? x));
  pen.lineWidth = Math.max(2, cell * 0.11);
  pen.strokeStyle = color.stick;
  pen.beginPath();
  for (const spread of [-0.6, 0, 0.6]) {
    pen.moveTo(x, y);
    pen.lineTo(x + Math.cos(way + spread) * cell * 0.5, y + Math.sin(way + spread) * cell * 0.5);
  }
  pen.stroke();
}

function along(path: Path, distance: number): number {
  let gone = 0;
  for (let i = 1; i < path.count; i++) {
    if (path.gap[i] === 1) continue;
    gone += Math.hypot((path.x[i] ?? 0) - (path.x[i - 1] ?? 0), (path.y[i] ?? 0) - (path.y[i - 1] ?? 0));
    if (gone >= distance) return i;
  }
  return -1;
}

function bulges(pen: CanvasRenderingContext2D, path: Path, cell: number, gulps: readonly number[]): void {
  for (const gulp of gulps) {
    const i = along(path, gulp * cell);
    if (i < 0) continue;
    const x = path.x[i] ?? 0;
    const y = path.y[i] ?? 0;
    circle(pen, x, y, cell * 0.45, ART.ropeEdge);
    circle(pen, x, y, cell * 0.37, color.stick);
    circle(pen, x, y, cell * 0.2, 'rgb(240 69 63 / 0.35)');
  }
}

export interface Rope {
  readonly path: Path;
  readonly cell: number;
  readonly gulps: readonly number[];
  readonly burnt: number;
}

export function drawRope(pen: CanvasRenderingContext2D, { path, cell, gulps, burnt }: Rope): void {
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  stroke(pen, path, cell * 0.72, 'rgb(10 2 14 / 0.4)', -cell * 0.2);
  stroke(pen, path, cell * 0.72, ART.ropeEdge);
  fray(pen, path, cell);
  stroke(pen, path, cell * 0.54, color.stick);
  twists(pen, path, cell);
  stroke(pen, path, cell * 0.13, ART.ropeShine, cell * 0.14);
  bulges(pen, path, cell, gulps);
  pen.lineCap = 'round';
  for (const length of [1.7, 1.1, 0.6]) {
    const to = along(path, length * cell);
    stroke(pen, path, cell * 0.54, 'rgb(255 122 34 / 0.38)', 0, to < 0 ? path.count : to);
  }
  if (burnt <= 0) return;
  const to = along(path, burnt * cell);
  const end = to < 0 ? path.count : to;
  stroke(pen, path, cell * 0.56, ART.ash, 0, end);
  pen.setLineDash([cell * 0.1, cell * 0.75]);
  stroke(pen, path, cell * 0.2, color.glowLow, 0, end);
  pen.setLineDash([]);
}
