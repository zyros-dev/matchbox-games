/** The railway's own sounds: wood clacks, a toy whistle and wheels. */
import { rush, tone } from '../../feel/sound.ts';

/** A switch lever goes over: two hollow knocks of wood and metal. */
export function clack(): void {
  tone({ from: 520, to: 210, length: 0.05, loud: 0.14, wave: 'triangle' });
  tone({ from: 1500, to: 900, length: 0.03, loud: 0.05, wait: 0.045, wave: 'square' });
}

export function whistle(): void {
  for (const from of [740, 932]) tone({ from, to: from * 1.04, length: 0.32, loud: 0.045, wave: 'triangle' });
}

/** Wheels over a rail joint. */
export function wheel(): void {
  rush(0.12, 900, 520, 0.07);
  tone({ from: 170, to: 110, length: 0.05, loud: 0.06 });
}
