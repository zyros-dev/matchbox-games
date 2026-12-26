import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, DARK, ball, block, flat } from '../../components/label.ts';

export const info: GameInfo = { id: 'mazepaint', name: 'Maze paint', sleeve: SLEEVE.teal };

export const icon = (): string =>
  flat(10, 8, 80, 76, DARK, 14) +
  flat(18, 16, 20, 60, AMBER, 8) +
  flat(18, 56, 64, 20, AMBER, 8) +
  flat(62, 16, 20, 60, AMBER, 8) +
  block(42, 16, 16, 36, '#8a4149', 5) +
  ball(72, 27, 13, '#ffe6d6');
