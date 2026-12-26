import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, DARK, RED, TEAL, WOOD, ball, block, dot, flat, line } from '../../components/label.ts';

export const info: GameInfo = { id: 'trainyard', name: 'Train yard', sleeve: SLEEVE.violet };

export const icon = (): string =>
  block(16, 38, 50, 28, RED, 7) +
  block(56, 16, 28, 50, TEAL, 7) +
  flat(62, 23, 16, 15, '#fff3e6', 4) +
  block(23, 20, 13, 19, DARK, 4) +
  ball(29, 68, 10, DARK) +
  ball(50, 68, 10, DARK) +
  ball(73, 68, 10, DARK) +
  [29, 50, 73].map((x) => dot(x, 67, 3.4, AMBER)).join('') +
  line('M8 81h84', WOOD, 4);
