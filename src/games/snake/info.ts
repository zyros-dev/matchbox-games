import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { DARK, RED, WHITE, ball, dot, line } from '../../components/label.ts';

export const info: GameInfo = { id: 'snake', name: 'Snake', sleeve: SLEEVE.green, kind: 'run' };

const ROPE = 'M14 62h34q14 0 14-14V42q0-12 10-14';

export const icon = (): string =>
  line(ROPE, DARK, 17) +
  line(ROPE, '#efc08a', 12) +
  line('M20 59l5 7M34 59l5 7M48 58l6 6M59 44l7 3', '#b97d4d', 3) +
  ball(74, 27, 15, '#ffae1a') +
  dot(69, 24, 4.5, WHITE) +
  dot(80, 24, 4.5, WHITE) +
  dot(70, 23, 2.3, DARK) +
  dot(81, 23, 2.3, DARK) +
  line('M26 34l6-14', '#b97d4d', 5) +
  ball(33, 18, 7, RED);
