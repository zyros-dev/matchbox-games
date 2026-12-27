import { rush, sound, tone } from '../../feel/sound.ts';

export const noise = {
  leap: () => {
    tone({ from: 320, to: 760, length: 0.22, loud: 0.09 });
  },
  land: () => {
    tone({ from: 210, to: 85, length: 0.1, loud: 0.16 });
  },
  near: (streak: number) => {
    rush(0.14, 1800, 3200, 0.1);
    sound.note(streak + 2);
  },
  boost: () => {
    rush(0.6, 300, 2400, 0.22);
    tone({ from: 392, to: 1175, length: 0.45, loud: 0.07 });
  },
  crash: () => {
    rush(0.3, 900, 120, 0.35);
    tone({ from: 160, to: 60, length: 0.3, loud: 0.2 });
  },
  fall: () => {
    tone({ from: 700, to: 90, length: 0.55, loud: 0.12 });
  },
} as const;
