import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, DARK, RED, VIOLET, ball, flat, shape } from '../../components/label.ts';

export const info: GameInfo = { id: 'bounce', name: 'Ember drop', sleeve: SLEEVE.violet, kind: 'run' };

export const icon = (): string =>
  flat(36, 6, 18, 78, DARK, 6) +
  flat(8, 40, 46, 13, VIOLET, 6) +
  flat(58, 68, 26, 13, VIOLET, 6) +
  flat(8, 68, 34, 13, RED, 5) +
  shape('M10 69l5-11 5 11 3-11 6 11 5-11 6 11z', RED) +
  ball(68, 27, 14, AMBER);
