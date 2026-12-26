import { rush, tone } from '../../feel/sound.ts';

let last = 0;

export function crackle(part: number): void {
  const now = performance.now();
  if (now - last < 45) return;
  last = now;
  const pitch = 330 * 2 ** (part * 1.6);
  tone({ from: pitch, to: pitch * 1.06, length: 0.09, loud: 0.055, wave: 'triangle' });
  rush(0.06, 2400 + part * 1800, 1800, 0.12);
}

export function hiss(): void {
  rush(0.18, 1500, 500, 0.14);
}
