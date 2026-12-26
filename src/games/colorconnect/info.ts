import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, BLUE, RED, ball, line } from '../../components/label.ts';

export const info: GameInfo = { id: 'colorconnect', name: 'Color connect', sleeve: SLEEVE.violet };

export const icon = (): string =>
  line('M22 22V52H46', RED, 12) +
  line('M46 22H74V66H52', BLUE, 12) +
  line('M22 70H38', AMBER, 12) +
  ball(22, 22, 11, RED) +
  ball(46, 52, 11, RED) +
  ball(46, 22, 11, BLUE) +
  ball(52, 66, 11, BLUE) +
  ball(22, 70, 9, AMBER);
