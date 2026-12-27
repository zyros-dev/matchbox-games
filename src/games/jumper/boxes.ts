import { color } from '../../theme.ts';
import { HIGH, cream, disc, flame, hop, pill, shadow, type Pen } from './art.ts';
import type { Box } from './box.ts';

export const BREAK_TIME = 0.55;
const SMOKING = 3;
const BEND = 0.15;

export interface Pose {
  readonly time: number;
  readonly drawer: number;
}

function sleeve(pen: Pen, w: number, face: string, low: string, top: string): void {
  pill(pen, -w / 2 + 4, 7, w, HIGH, 7, shadow(0.35));
  pill(pen, -w / 2, -2, w, HIGH + 2, 7, low);
  pill(pen, -w / 2, -2, w, HIGH - 3, 7, face);
  pill(pen, -w / 2, -2, w, 7, 4, top);
  pill(pen, -w / 2 + 7, -1, w - 14, 2, 1, 'rgb(255 255 255 / 0.55)');
}

function striker(pen: Pen, x: number): void {
  pill(pen, x, 6, 7, 11, 2, color.woodLow);
  for (let i = 0; i < 3; i++) disc(pen, x + 2 + (i % 2) * 3, 8.5 + i * 3, 0.9, color.woodLight);
}

function drawer(pen: Pen, w: number, out: number): void {
  if (out < 1) return;
  pill(pen, w / 2 - 12, 3, 12 + out, HIGH - 9, 3, hop.tray);
  pill(pen, w / 2 - 12, HIGH - 9, 12 + out, 4, 2, hop.trayLow);
  for (let i = 0; i < 3; i++) {
    const x = w / 2 - 14 + i * 7 + out * 0.4;
    const up = out * (1.1 + 0.4 * (i % 2));
    pill(pen, x, -2 - up, 3, 9, 1.5, color.stick);
    disc(pen, x + 1.5, -2 - up, 3, hop.head);
  }
}

function plain(pen: Pen, w: number): void {
  sleeve(pen, w, hop.plain, hop.plainLow, hop.plainTop);
  striker(pen, -w / 2 + 3);
  striker(pen, w / 2 - 10);
  pill(pen, -w * 0.23, 6, w * 0.46, 11, 3, color.label);
  flame(pen, 0, 12, 5);
}

function arrow(pen: Pen, x: number, way: number): void {
  pen.beginPath();
  pen.moveTo(x + 4 * way, 11);
  pen.lineTo(x - 3 * way, 6.5);
  pen.lineTo(x - 3 * way, 15.5);
  pen.fill();
}

function mover(pen: Pen, w: number): void {
  sleeve(pen, w, hop.move, hop.moveLow, hop.moveTop);
  pen.fillStyle = cream;
  arrow(pen, -w / 2 + 10, -1);
  arrow(pen, w / 2 - 10, 1);
  pill(pen, -7, 9, 14, 4, 2, cream);
}

function heads(pen: Pen, w: number, lit: boolean): void {
  const count = 5;
  for (let i = 0; i < count; i++) {
    const x = -w / 2 + 7 + (i * (w - 14)) / (count - 1);
    pill(pen, x - 1.7, -3, 3.4, 9, 1.5, color.stick);
    if (lit) flame(pen, x, -8, 7 + 2 * Math.sin(i * 2.4));
    else {
      disc(pen, x, -3, 3.8, hop.head);
      disc(pen, x - 1, -4.2, 1.2, hop.headLight);
    }
  }
}

function tray(pen: Pen, w: number, lit: boolean): void {
  pill(pen, -w / 2 + 4, 9, w, HIGH - 4, 5, shadow(0.35));
  heads(pen, w, lit);
  pill(pen, -w / 2, 2, w, HIGH - 4, 4, hop.trayLow);
  pill(pen, -w / 2, 2, w, HIGH - 9, 4, hop.tray);
  pill(pen, -w / 2 + 5, 5, w - 10, 3, 1.5, hop.trayLow);
}

function coil(pen: Pen, height: number): void {
  pen.strokeStyle = hop.coil;
  pen.lineWidth = 3;
  pen.lineJoin = 'round';
  pen.beginPath();
  pen.moveTo(-9, 0);
  for (let i = 1; i <= 4; i++) pen.lineTo(i % 2 ? 9 : -9, (-height * i) / 4);
  pen.stroke();
}

function pad(pen: Pen, w: number, out: number): void {
  sleeve(pen, w, hop.flare, hop.flareLow, hop.flareTop);
  pill(pen, -w * 0.3, 7, w * 0.6, 9, 3, color.label);
  const height = 11 + out * 1.6;
  coil(pen, height);
  pill(pen, -15, -height - 5, 30, 6, 3, hop.coil);
  pill(pen, -15, -height - 1, 30, 2, 1, hop.coilLow);
}

function safe(pen: Pen, w: number): void {
  sleeve(pen, w, hop.catch, hop.catchLow, hop.flareTop);
  striker(pen, -w / 2 + 4);
  striker(pen, w / 2 - 11);
  pill(pen, -w * 0.22, 5, w * 0.44, 13, 4, color.label);
  flame(pen, -10, 12, 5);
  flame(pen, 0, 11, 6);
  flame(pen, 10, 12, 5);
}

function body(pen: Pen, box: Box, pose: Pose): void {
  const { w, kind } = box;
  const lit = box.gone > 0;
  if (kind === 'burn') tray(pen, w, lit);
  else if (kind === 'pad') pad(pen, w, pose.drawer);
  else {
    drawer(pen, w, pose.drawer);
    if (kind === 'plain') plain(pen, w);
    else if (kind === 'move') mover(pen, w);
    else safe(pen, w);
  }
}

function crack(pen: Pen, x: number, way: number): void {
  pen.beginPath();
  pen.moveTo(x, -2);
  pen.lineTo(x + 4 * way, 5);
  pen.lineTo(x - 2 * way, 10);
  pen.lineTo(x + 3 * way, 19);
  pen.stroke();
}

function scars(pen: Pen, w: number, wear: number): void {
  if (wear <= 0) return;
  disc(pen, -w * 0.28, 4, 5 + wear * 4, shadow(0.55));
  if (wear > 0.3) disc(pen, w * 0.3, 12, 3 + wear * 5, shadow(0.55));
  pen.strokeStyle = hop.crack;
  pen.lineWidth = 2.5;
  if (wear > 0.2) crack(pen, w * 0.16, 1);
  if (wear > 0.45) crack(pen, -w * 0.12, -1);
  if (wear > 0.7) {
    crack(pen, w * 0.34, -1);
    crack(pen, -w * 0.34, 1);
  }
}

function half(pen: Pen, box: Box, pose: Pose, side: number, bend: number, wear: number): void {
  const pivot = (side * box.w) / 2;
  pen.save();
  pen.translate(pivot, 4);
  pen.rotate(-side * bend);
  pen.translate(-pivot, -4);
  pen.beginPath();
  pen.rect(side < 0 ? -box.w : 0, -50, box.w, 100);
  pen.clip();
  body(pen, box, pose);
  if (box.kind !== 'burn') scars(pen, box.w, wear);
  pen.restore();
}

function breaking(pen: Pen, box: Box, pose: Pose): void {
  const part = box.gone / BREAK_TIME;
  if (part >= 1) return;
  pen.globalAlpha = 1 - part * part;
  for (const side of [-1, 1]) {
    pen.save();
    pen.translate(side * part * 22, part * part * 60 - Math.sin(part * Math.PI) * 10);
    pen.translate((side * box.w) / 4, 6);
    pen.rotate(side * part * 1.3);
    pen.translate((-side * box.w) / 4, -6);
    half(pen, box, pose, side, 0, 1);
    pen.restore();
  }
  pen.globalAlpha = 1;
}

function smoke(pen: Pen, box: Box, time: number): void {
  for (let i = 0; i < 5; i++) {
    const rise = (time * 0.9 + i * 0.2 + box.id * 0.37) % 1;
    const x = ((i - 2) / 5) * box.w + Math.sin(time * 3 + i) * 4;
    pen.globalAlpha = 0.55 * (1 - rise);
    disc(pen, x, -4 - rise * 30, 3 + rise * 5, hop.smoke);
    pen.globalAlpha = 1;
    if (i % 2) disc(pen, x + 5, -2 - rise * 8, 1.8 * (1 - rise), hop.core);
  }
}

export function drawBox(pen: Pen, box: Box, pose: Pose): void {
  if (box.gone > 0) {
    breaking(pen, box, pose);
    return;
  }
  const wear = box.kind === 'burn' ? 0 : 1 - box.lives / box.strength;
  if (wear <= 0) {
    body(pen, box, pose);
    return;
  }
  for (const side of [-1, 1]) half(pen, box, pose, side, wear * BEND, wear);
  if (box.lives <= SMOKING) smoke(pen, box, pose.time);
}

export function drawTrack(pen: Pen, swing: number, w: number): void {
  const reach = swing + w / 2;
  pill(pen, -reach, 7, reach * 2, 4, 2, 'rgb(23 168 150 / 0.25)');
  disc(pen, -reach, 9, 3.5, hop.moveLow);
  disc(pen, reach, 9, 3.5, hop.moveLow);
}

export function drawDrop(pen: Pen, time: number, gazeX: number, gazeY: number): void {
  const beat = 0.5 + 0.5 * Math.sin(time * 5);
  pen.strokeStyle = `rgb(143 216 255 / ${0.2 + 0.25 * beat})`;
  pen.lineWidth = 2;
  pen.beginPath();
  pen.arc(0, 2, 15 + beat * 2, 0, 7);
  pen.stroke();
  pen.save();
  pen.scale(1 + beat * 0.07, 1 - beat * 0.07);
  pen.fillStyle = hop.coldLow;
  pen.beginPath();
  pen.moveTo(0, -18);
  pen.bezierCurveTo(5, -8, 12, -3, 12, 4);
  pen.arc(0, 4, 12, 0, Math.PI);
  pen.bezierCurveTo(-12, -3, -5, -8, 0, -18);
  pen.fill();
  disc(pen, -1, 3, 9, hop.cold);
  disc(pen, -4.5, -1, 2.6, hop.coldLight);
  for (const side of [-1, 1]) {
    disc(pen, side * 4.5, 4, 3, hop.coldLight);
    disc(pen, side * 4.5 + gazeX * 1.6, 4 + gazeY * 1.6, 1.7, hop.eye);
  }
  pen.strokeStyle = hop.eye;
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(-8, -1);
  pen.lineTo(-2, 2);
  pen.moveTo(8, -1);
  pen.lineTo(2, 2);
  pen.stroke();
  pen.restore();
}
