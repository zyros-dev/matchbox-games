import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, BLUE, DARK, RED, ball, block, flat, line } from '../../components/label.ts';

export const info: GameInfo = { id: 'busgo', name: 'Bus go', sleeve: SLEEVE.blue };

export const icon = (): string =>
  ball(20, 17, 7.5, RED) +
  ball(40, 17, 7.5, BLUE) +
  ball(60, 17, 7.5, AMBER) +
  ball(80, 17, 7.5, RED) +
  block(14, 34, 72, 34, RED, 11) +
  flat(21, 41, 16, 13, '#6d1226', 4) +
  flat(42, 41, 16, 13, '#6d1226', 4) +
  flat(63, 41, 16, 13, '#6d1226', 4) +
  line('M25 73h12M63 73h12', DARK, 6);
