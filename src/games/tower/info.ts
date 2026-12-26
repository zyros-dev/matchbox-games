import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, BLUE, RED, TEAL, block, shape } from '../../components/label.ts';

export const info: GameInfo = { id: 'tower', name: 'Tower', sleeve: SLEEVE.red, kind: 'run' };

export const icon = (): string =>
  block(20, 68, 56, 18, TEAL, 6) +
  block(26, 50, 48, 18, BLUE, 6) +
  block(22, 32, 48, 18, RED, 6) +
  block(40, 8, 46, 18, AMBER, 6) +
  shape('M10 12h18v4H10zM16 20h14v4H16z', 'rgba(255,230,214,.6)');
