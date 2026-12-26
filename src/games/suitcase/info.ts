import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, DARK, RED, block, dot, flat, line } from '../../components/label.ts';

export const info: GameInfo = { id: 'suitcase', name: 'Suitcase', sleeve: SLEEVE.blue };

export const icon = (): string =>
  line('M37 28v-9q0-6 6-6h14q6 0 6 6v9', DARK, 6) +
  block(12, 27, 76, 50, RED, 11) +
  flat(26, 27, 8, 46, '#a81a36', 0) +
  flat(66, 27, 8, 46, '#a81a36', 0) +
  block(40, 40, 20, 17, AMBER, 5) +
  dot(50, 47, 3.2, DARK);
