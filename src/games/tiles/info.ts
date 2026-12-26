import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, DARK, WHITE, block, flat } from '../../components/label.ts';

export const info: GameInfo = { id: 'tiles', name: 'Piano tiles', sleeve: SLEEVE.amber, kind: 'run' };

export const icon = (): string =>
  flat(10, 6, 80, 78, DARK, 10) +
  flat(29, 8, 2, 74, 'rgba(255,230,214,.22)', 1) +
  flat(49, 8, 2, 74, 'rgba(255,230,214,.22)', 1) +
  flat(69, 8, 2, 74, 'rgba(255,230,214,.22)', 1) +
  block(31, 56, 18, 24, AMBER, 5) +
  block(71, 34, 18, 24, AMBER, 5) +
  block(11, 12, 18, 24, AMBER, 5) +
  flat(56, 10, 5, 16, WHITE, 2.5) +
  `<ellipse cx="54" cy="26" rx="6" ry="4.5" fill="${WHITE}"/>` +
  flat(56, 10, 12, 5, WHITE, 2.5);
