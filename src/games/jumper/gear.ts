import { color } from '../../theme.ts';
import { disc, flame, hop, pill, type Pen } from './art.ts';
import type { Power } from './box.ts';

function ring(pen: Pen, sides: number, radius: number, dent: number, turn: number): void {
  pen.beginPath();
  for (let i = 0; i < sides; i++) {
    const angle = turn + (i * Math.PI * 2) / sides;
    const r = radius * (i % 2 ? dent : 1);
    pen.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  pen.closePath();
}

function jet(pen: Pen, y: number, half: number, long: number, ink: string): void {
  pen.fillStyle = ink;
  pen.beginPath();
  pen.moveTo(-half, y);
  pen.quadraticCurveTo(-half * 0.9, y + long * 0.5, 0, y + long);
  pen.quadraticCurveTo(half * 0.9, y + long * 0.5, half, y);
  pen.fill();
}

export function match(pen: Pen, long: number, fire: number): void {
  pill(pen, -5, -long / 2, 10, long, 4, color.stick);
  pill(pen, 1, -long / 2, 4, long, 2, color.stickLow);
  if (fire > 0) {
    jet(pen, long / 2, 10, fire * 1.5, hop.flame);
    jet(pen, long / 2 + 2, 5, fire * 0.9, hop.core);
  }
  disc(pen, 0, long / 2, 8, hop.rocket);
  disc(pen, -2.5, long / 2 - 2.5, 2.4, hop.headLight);
}

export function spring(pen: Pen, height: number): void {
  pen.strokeStyle = hop.coil;
  pen.lineWidth = 3.5;
  pen.lineJoin = 'round';
  pen.beginPath();
  pen.moveTo(-9, 0);
  for (let i = 1; i <= 4; i++) pen.lineTo(i % 2 ? 9 : -9, (height * i) / 4);
  pen.stroke();
  pill(pen, -11, height - 2, 22, 5, 2.5, hop.coil);
}

export function lantern(pen: Pen, size: number): void {
  pill(pen, -size, -size, size * 2, size * 2, size * 0.45, hop.glass);
  pen.strokeStyle = hop.lamp;
  pen.lineWidth = 3;
  pen.beginPath();
  pen.roundRect(-size, -size, size * 2, size * 2, size * 0.45);
  pen.stroke();
  pill(pen, -size * 0.7, -size - 6, size * 1.4, 7, 3, hop.lamp);
  pill(pen, -size * 0.8, size - 1, size * 1.6, 6, 3, hop.lamp);
  pen.beginPath();
  pen.arc(0, -size - 7, size * 0.3, Math.PI, 0);
  pen.stroke();
  pill(pen, -size + 4, -size + 5, 3, size, 1.5, 'rgb(255 255 255 / 0.6)');
}

export function moth(pen: Pen, size: number, time: number): void {
  const flap = 0.55 + 0.45 * Math.abs(Math.sin(time * 14));
  for (const side of [-1, 1]) {
    pen.save();
    pen.scale(side * flap, 1);
    pen.fillStyle = hop.moth;
    pen.beginPath();
    pen.ellipse(size * 0.7, -size * 0.25, size * 0.8, size * 0.55, -0.5, 0, 7);
    pen.ellipse(size * 0.5, size * 0.4, size * 0.5, size * 0.38, 0.5, 0, 7);
    pen.fill();
    disc(pen, size * 0.85, -size * 0.3, size * 0.2, hop.hot);
    pen.restore();
  }
  pill(pen, -size * 0.2, -size * 0.55, size * 0.4, size * 1.3, size * 0.2, hop.mothLow);
  pen.strokeStyle = hop.mothLow;
  pen.lineWidth = 1.5;
  pen.beginPath();
  pen.moveTo(-size * 0.45, -size);
  pen.lineTo(0, -size * 0.5);
  pen.lineTo(size * 0.45, -size);
  pen.stroke();
}

const FRAMES: Readonly<Record<Power, { sides: number; dent: number; turn: number; ink: string; fill: string }>> = {
  rocket: { sides: 16, dent: 0.76, turn: 0, ink: hop.rocket, fill: '#5c1022' },
  spring: { sides: 4, dent: 1, turn: Math.PI / 4, ink: hop.coil, fill: '#1f3d10' },
  lantern: { sides: 6, dent: 1, turn: 0, ink: color.glowTop, fill: '#4d3206' },
  moth: { sides: 24, dent: 1, turn: 0, ink: hop.moth, fill: '#4d1c3a' },
};

export function drawItem(pen: Pen, kind: Power, time: number): void {
  const frame = FRAMES[kind];
  const breath = 1 + Math.sin(time * 4) * 0.09;
  pen.save();
  pen.scale(breath, breath);
  disc(pen, 0, 0, 23 + Math.sin(time * 4) * 2, 'rgb(255 243 207 / 0.12)');
  ring(pen, frame.sides, frame.sides === 4 ? 23 : 19, frame.dent, frame.turn);
  pen.fillStyle = frame.fill;
  pen.fill();
  pen.strokeStyle = frame.ink;
  pen.lineWidth = 3.5;
  pen.lineJoin = 'round';
  pen.stroke();
  if (kind === 'rocket') {
    pen.rotate(Math.PI / 5);
    match(pen, 18, 9);
  } else if (kind === 'spring') {
    pen.translate(0, -9);
    spring(pen, 16);
  } else if (kind === 'lantern') {
    lantern(pen, 7);
    flame(pen, 0, 1, 6);
  } else moth(pen, 10, time * 0.4);
  pen.restore();
}
