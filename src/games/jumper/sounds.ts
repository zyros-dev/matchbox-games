import { rush, sound, tone } from '../../feel/sound.ts';

export const noise = {
  land: (streak: number) => {
    tone({ from: 230, to: 95, length: 0.1, loud: 0.15 });
    if (streak > 1) sound.note(Math.min(streak - 2, 9));
  },
  burn: () => {
    rush(0.3, 2600, 500, 0.14);
  },
  flare: () => {
    rush(0.9, 300, 3200, 0.26);
    tone({ from: 262, to: 1047, length: 0.7, loud: 0.09 });
    tone({ from: 392, to: 1568, length: 0.7, loud: 0.05, wait: 0.08 });
  },
  mote: () => {
    tone({ from: 1568, length: 0.14, loud: 0.07 });
    tone({ from: 2093, length: 0.24, loud: 0.06, wait: 0.07 });
  },
  splash: () => {
    rush(0.55, 4200, 900, 0.3);
    tone({ from: 500, to: 80, length: 0.3, loud: 0.14 });
  },
  fell: () => {
    tone({ from: 700, to: 90, length: 0.55, loud: 0.12 });
  },
} as const;
