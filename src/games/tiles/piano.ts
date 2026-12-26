import { tone } from '../../feel/sound.ts';

const HARMONICS = [
  { times: 1, loud: 0.15, length: 1.1 },
  { times: 2.001, loud: 0.06, length: 0.6 },
  { times: 3.004, loud: 0.026, length: 0.38 },
  { times: 4.01, loud: 0.012, length: 0.22 },
] as const;

export function piano(freq: number, soft = 1): void {
  for (const { times, loud, length } of HARMONICS) tone({ from: freq * times, length, loud: loud * soft });
  tone({ from: freq * 6, to: freq * 3, length: 0.03, loud: 0.02 * soft, wave: 'triangle' });
}
