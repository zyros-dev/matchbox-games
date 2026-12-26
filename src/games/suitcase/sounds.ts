/** Cloth and clasps. */
import { rush, tone } from '../../feel/sound.ts';

export const rustle = (): void => {
  rush(0.12, 900, 420, 0.12);
};
export const click = (wait = 0): void => {
  tone({ from: 2100, to: 900, length: 0.035, loud: 0.11, wave: 'triangle', wait });
  tone({ from: 520, to: 260, length: 0.07, loud: 0.16, wait: wait + 0.025 });
};
