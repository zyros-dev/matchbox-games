import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { DARK, GREEN, WHITE, ball, dot, line, shape } from '../../components/label.ts';

export const info: GameInfo = { id: 'ants', name: 'Ant colony', sleeve: SLEEVE.red };

export const icon = (): string =>
  line('M40 52l-10 20M50 54v20M58 50l11 20M42 40L30 26M52 40l2-18M60 38l8-14M80 34l5-13M84 37l11-8', DARK, 4) +
  ball(27, 52, 15, DARK) +
  ball(50, 47, 10, DARK) +
  ball(73, 41, 13, DARK) +
  dot(78, 38, 3, WHITE) +
  shape('M70 66q14-14 24-6 2 14-16 18-8-2-8-12z', GREEN) +
  line('M74 72q8-4 14-9', '#7fd145', 2.5);
