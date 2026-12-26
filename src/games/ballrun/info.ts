import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, DARK, RED, WOOD, ball, block, flat, line } from '../../components/label.ts';

export const info: GameInfo = { id: 'ballrun', name: 'Ball run', sleeve: SLEEVE.blue, kind: 'run' };

export const icon = (): string =>
  line('M36 12 12 78M60 12l24 66', WOOD, 6) +
  line('M44 24h8M41 40h14M36 58h24', WOOD, 4) +
  block(50, 22, 18, 16, RED, 4) +
  flat(54, 27, 10, 6, DARK, 2) +
  ball(46, 62, 15, AMBER);
