import { buzz } from '../../feel/haptics.ts';
import { rush, sound, tone } from '../../feel/sound.ts';
import type { Happening } from './rules.ts';

export function play({ kind, amount }: Happening): void {
  if (kind === 'pass') {
    sound.note(amount);
    if (amount > 1) buzz(10);
  } else if (kind === 'land') tone({ from: 230, to: 90, length: 0.09, loud: 0.13 });
  else if (kind === 'close') {
    sound.pick();
    buzz(12);
  } else if (kind === 'smash') {
    rush(0.3, 1600, 180, 0.45);
    sound.cork(5);
    buzz(30);
  } else if (kind === 'bank') {
    sound.pick();
    tone({ from: 1568, length: 0.2, loud: 0.05, wait: 0.07 });
  } else if (kind === 'lose') {
    tone({ from: 330, to: 110, length: 0.3, loud: 0.13, wave: 'square', wait: 0.04 });
    buzz(25);
  } else if (kind === 'boost') {
    sound.mix();
    buzz(20);
  } else if (kind === 'ignite') {
    rush(0.5, 300, 2200, 0.4);
    sound.cork(amount + 3);
    buzz(30);
  } else if (kind === 'crack') {
    rush(0.14, 3600, 2200, 0.3);
    tone({ from: 2100, to: 900, length: 0.09, loud: 0.06, wave: 'triangle' });
  } else if (kind === 'hot') {
    rush(0.35, 2500, 4200, 0.18);
    buzz(12);
  } else tone({ from: 520, to: 60, length: 0.35, loud: 0.14, wave: 'sawtooth' });
}
