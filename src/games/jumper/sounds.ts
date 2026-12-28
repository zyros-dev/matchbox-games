import { rush, sound, tone } from '../../feel/sound.ts';
import type { Power } from './box.ts';

const TAKEN: Readonly<Record<Power, () => void>> = {
  rocket: () => {
    rush(2, 260, 1900, 0.2);
    tone({ from: 196, to: 784, length: 0.6, loud: 0.09 });
  },
  spring: () => {
    tone({ from: 220, to: 880, length: 0.14, loud: 0.12, wave: 'triangle' });
    tone({ from: 330, to: 1320, length: 0.16, loud: 0.09, wait: 0.1, wave: 'triangle' });
  },
  lantern: () => {
    tone({ from: 1760, length: 0.35, loud: 0.07 });
    tone({ from: 2637, length: 0.3, loud: 0.04, wait: 0.06 });
  },
  moth: () => {
    for (let i = 0; i < 5; i++) tone({ from: 880 + i * 110, length: 0.09, loud: 0.05, wait: i * 0.05 });
  },
};

export const noise = {
  land: (streak: number, hard: number) => {
    tone({ from: 260, to: 85, length: 0.11, loud: 0.12 + hard * 0.08 });
    tone({ from: 420, to: 620, length: 0.09, loud: 0.04, wait: 0.05 });
    if (streak > 1) sound.note(Math.min(streak - 2, 9));
  },
  take: (kind: Power) => {
    TAKEN[kind]();
  },
  burn: () => {
    rush(0.3, 2600, 500, 0.14);
  },
  crumble: () => {
    rush(0.25, 900, 180, 0.3);
    tone({ from: 190, to: 55, length: 0.2, loud: 0.18, wave: 'triangle' });
  },
  pad: () => {
    rush(0.9, 300, 3200, 0.26);
    tone({ from: 180, to: 1100, length: 0.45, loud: 0.11, wave: 'triangle' });
  },
  ended: () => {
    tone({ from: 660, to: 330, length: 0.2, loud: 0.07 });
  },
  shatter: () => {
    rush(0.3, 5200, 2400, 0.25);
    for (let i = 0; i < 4; i++) tone({ from: 2400 - i * 320, length: 0.18, loud: 0.06, wait: i * 0.045 });
  },
  splash: () => {
    rush(0.55, 4200, 900, 0.3);
    tone({ from: 500, to: 80, length: 0.3, loud: 0.14 });
  },
  fell: () => {
    tone({ from: 700, to: 90, length: 0.55, loud: 0.12 });
  },
} as const;
