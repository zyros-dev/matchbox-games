import { tone } from '../../feel/sound.ts';
import { buzz } from '../../feel/haptics.ts';

export const knock = (): void => {
  tone({ from: 170, to: 85, length: 0.09, loud: 0.15 });
  tone({ from: 700, to: 420, length: 0.03, loud: 0.035, wave: 'triangle' });
  buzz(14);
};
export const engine = (): void => {
  tone({ from: 70, to: 190, length: 0.6, loud: 0.07, wave: 'sawtooth' });
  tone({ from: 587, length: 0.08, loud: 0.06, wave: 'triangle' });
  tone({ from: 587, length: 0.15, loud: 0.06, wait: 0.12, wave: 'triangle' });
};
