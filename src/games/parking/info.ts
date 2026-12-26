import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, BLUE, DARK, RED, block, flat, line } from '../../components/label.ts';

export const info: GameInfo = { id: 'parking', name: 'Parking jam', sleeve: SLEEVE.amber };

export const icon = (): string =>
  block(12, 13, 44, 23, AMBER, 9) +
  flat(24, 17, 19, 12, '#7a4a10', 5) +
  block(63, 11, 24, 48, BLUE, 9) +
  flat(67, 24, 16, 13, '#152a78', 5) +
  block(12, 52, 44, 24, RED, 9) +
  flat(24, 56, 19, 13, '#6d1226', 5) +
  line('M66 70h20M79 63l8 7-8 7', DARK, 5);
