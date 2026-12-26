import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { dot, line } from '../../components/label.ts';

export const info: GameInfo = { id: 'fruit', name: 'Fruit merge', sleeve: SLEEVE.teal, kind: 'run' };

export const icon = (): string =>
  line('M31 32 Q34 16 46 12 M62 26 Q56 16 46 12', '#8fd44f', 5) +
  dot(34, 57, 25, '#f5701a') +
  dot(68, 47, 22, '#e5304c') +
  dot(27, 48, 6, '#ffd9a8') +
  dot(62, 39, 5, '#ffc2cc');
