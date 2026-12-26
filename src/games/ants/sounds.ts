/** The sounds of earth. */
import { rush, tone } from '../../feel/sound.ts';

/** A dry crunch, a little higher with each dig of one drag. */
export function crunch(nth: number, hard: boolean): void {
  const up = Math.min(nth, 10) * 45;
  rush(0.12, (hard ? 500 : 900) + up, (hard ? 250 : 420) + up, hard ? 0.55 : 0.4);
  tone({ from: (hard ? 120 : 190) + up / 3, to: 80, length: 0.07, loud: 0.12, wave: 'triangle' });
}

/** Loose earth falling back into a tunnel. */
export function tumble(): void {
  rush(0.22, 700, 200, 0.4);
  tone({ from: 160, to: 70, length: 0.16, loud: 0.12 });
}
