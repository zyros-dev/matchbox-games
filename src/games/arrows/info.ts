import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, RED, dot, line, shape } from '../../components/label.ts';
import { color } from '../../theme.ts';

export const info: GameInfo = { id: 'arrows', name: 'Arrows', sleeve: SLEEVE.red };

export const icon = (): string =>
  line('M14 62V36Q14 28 22 28H46', color.stick, 9) +
  shape('M42 15L66 28L42 41Z', RED) +
  line('M80 70V42', color.stick, 9) +
  shape('M67 46L80 20L93 46Z', RED) +
  line('M26 60H54', color.stickLow, 9) +
  dot(56, 60, 9, AMBER);
