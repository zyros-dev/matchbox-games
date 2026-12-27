import { color } from '../../theme.ts';
import { HIGH, cream, disc, flame, hop, pill, shadow, type Pen } from './art.ts';
import type { Box } from './box.ts';

const BURN_TIME = 0.5;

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

function tray(pen: Pen, w: number): void {
  pill(pen, -w / 2 + 4, 9, w, HIGH - 4, 5, shadow(0.35));
  heads(pen, w, false);
  pill(pen, -w / 2, 2, w, HIGH - 4, 4, hop.trayLow);
  pill(pen, -w / 2, 2, w, HIGH - 9, 4, hop.tray);
  pill(pen, -w / 2 + 5, 5, w - 10, 3, 1.5, hop.trayLow);
}

function burning(pen: Pen, w: number, gone: number): void {
  const part = Math.min(1, gone / BURN_TIME);
  pen.globalAlpha = 1 - part * part;
  for (const side of [-1, 1]) {
    pen.save();
    pen.translate(side * (w / 4 + part * 14), part * part * 42);
    pen.rotate(side * part * 0.9);
    pill(pen, -w / 4, 2, w / 2, HIGH - 5, 3, part > 0.25 ? hop.ash : hop.trayLow);
    heads(pen, w / 2, true);
    pen.restore();
  }
  pen.globalAlpha = 1;
}

function chevron(pen: Pen, y: number): void {
  pen.beginPath();
  pen.moveTo(-9, y + 6);
  pen.lineTo(0, y);
  pen.lineTo(9, y + 6);
  pen.stroke();
}

function flare(pen: Pen, w: number, time: number): void {
  disc(pen, 0, 6, w * 0.62, 'rgb(255 174 26 / 0.14)');
  disc(pen, 0, 6, w * 0.48, 'rgb(255 174 26 / 0.14)');
  sleeve(pen, w, hop.flare, hop.flareLow, hop.flareTop);
  pill(pen, -w / 2 + 4, 7, w - 8, 9, 3, color.glow);
  pill(pen, -w / 2 + 4, 7, w - 8, 3, 1.5, color.glowTop);
  pen.strokeStyle = color.glowTop;
  pen.lineWidth = 3.5;
  pen.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const rise = (time * 1.4 + i / 3) % 1;
    pen.globalAlpha = Math.sin(rise * Math.PI);
    chevron(pen, -8 - rise * 34);
  }
  pen.globalAlpha = 1;
  flame(pen, -w / 2 + 9, -4, 7 + Math.sin(time * 14));
  flame(pen, w / 2 - 9, -4, 7 + Math.cos(time * 12));
}

function landing(pen: Pen, w: number, zone: number): void {
  sleeve(pen, w, hop.catch, hop.catchLow, hop.flareTop);
  striker(pen, -w / 2 + 4);
  striker(pen, w / 2 - 11);
  pill(pen, -19, 5, 38, 13, 4, color.label);
  pen.fillStyle = color.glowInk;
  pen.font = '900 12px Nunito, sans-serif';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(`x${zone + 1}`, 0, 12);
}

export function drawBox(pen: Pen, box: Box, time: number): void {
  const { w, kind } = box;
  if (box.burnt > 0) {
    if (box.burnt < BURN_TIME) burning(pen, w, box.burnt);
    return;
  }
  if (kind === 'plain') plain(pen, w);
  else if (kind === 'move') mover(pen, w);
  else if (kind === 'burn') tray(pen, w);
  else if (kind === 'flare') flare(pen, w, time);
  else landing(pen, w, box.zone);
}

export function drawTrack(pen: Pen, swing: number, w: number): void {
  const half = swing + w / 2;
  pill(pen, -half, 7, half * 2, 4, 2, 'rgb(23 168 150 / 0.25)');
  disc(pen, -half, 9, 3.5, hop.moveLow);
  disc(pen, half, 9, 3.5, hop.moveLow);
}

export function drawDrop(pen: Pen, time: number): void {
  const beat = 0.5 + 0.5 * Math.sin(time * 5);
  pen.strokeStyle = `rgb(143 216 255 / ${0.2 + 0.25 * beat})`;
  pen.lineWidth = 2;
  pen.beginPath();
  pen.arc(0, 2, 16 + beat * 2, 0, 7);
  pen.stroke();
  pen.fillStyle = hop.coldLow;
  pen.beginPath();
  pen.moveTo(0, -18);
  pen.bezierCurveTo(5, -8, 12, -3, 12, 4);
  pen.arc(0, 4, 12, 0, Math.PI);
  pen.bezierCurveTo(-12, -3, -5, -8, 0, -18);
  pen.fill();
  disc(pen, -1, 3, 9, hop.cold);
  disc(pen, -4.5, 0, 3, hop.coldLight);
  pen.strokeStyle = hop.eye;
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(-6, 3);
  pen.lineTo(-2, 5);
  pen.moveTo(6, 3);
  pen.lineTo(2, 5);
  pen.moveTo(-3, 11);
  pen.quadraticCurveTo(0, 8, 3, 11);
  pen.stroke();
}

export function drawMote(pen: Pen, time: number): void {
  const bob = Math.sin(time * 4) * 2;
  disc(pen, 0, bob, 11, 'rgb(255 174 26 / 0.3)');
  pen.fillStyle = color.glowTop;
  pen.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5 - Math.PI / 2 + Math.sin(time * 2) * 0.3;
    const r = i % 2 ? 3.8 : 9;
    pen.lineTo(Math.cos(angle) * r, bob + Math.sin(angle) * r);
  }
  pen.fill();
  disc(pen, 0, bob, 2.6, hop.hot);
}
