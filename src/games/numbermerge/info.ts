import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, BLUE, DARK, WHITE, block, letter } from '../../components/label.ts';

export const info: GameInfo = { id: 'numbermerge', name: 'Number merge', sleeve: SLEEVE.violet };

export const icon = (): string =>
  block(9, 38, 34, 34, BLUE, 9) +
  letter(26, 63, '2', WHITE) +
  block(57, 38, 34, 34, BLUE, 9) +
  letter(74, 63, '2', WHITE) +
  block(30, 10, 40, 40, AMBER, 10) +
  letter(50, 39, '4', DARK, 31);
