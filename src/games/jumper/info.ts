import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, RED, TEAL, WHITE, ball, block, dot, flat, line } from '../../components/label.ts';

export const info: GameInfo = { id: 'jumper', name: 'Ember hop', sleeve: SLEEVE.violet, kind: 'run' };

export const icon = (): string =>
  block(12, 68, 44, 18, RED, 5) +
  flat(24, 71, 20, 6, WHITE, 2) +
  block(46, 46, 40, 17, TEAL, 5) +
  line('M34 60q-4-20 8-30', 'rgba(255,230,214,.55)', 4) +
  ball(46, 22, 14, AMBER) +
  dot(45, 20, 3, '#2a0030') +
  dot(54, 20, 3, '#2a0030');
