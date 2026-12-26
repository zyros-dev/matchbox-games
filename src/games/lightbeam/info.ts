import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, BLUE, RED, ball, block, line, shape } from '../../components/label.ts';

export const info: GameInfo = { id: 'lightbeam', name: 'Light beam', sleeve: SLEEVE.red };

export const icon = (): string =>
  line('M7 24L48 60L88 24', 'rgba(255,174,26,.35)', 13) +
  line('M7 24L48 60L88 24', AMBER, 5) +
  block(28, 63, 40, 12, BLUE, 6) +
  ball(12, 26, 11, RED) +
  shape('M84 8l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z', AMBER);
