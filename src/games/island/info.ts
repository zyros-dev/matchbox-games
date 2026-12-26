import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { BLUE, DARK, GREEN, RED, block, flat, line, shape } from '../../components/label.ts';

export const info: GameInfo = { id: 'island', name: 'Island builder', sleeve: SLEEVE.teal };

export const icon = (): string =>
  shape('M4 66q46-30 92 0-8 14-46 14T4 66z', '#ffd98a') +
  shape('M4 66q46 14 92 0-8 14-46 14T4 66z', BLUE) +
  line('M12 72q8-4 16 0M66 74q8-4 16 0', 'rgba(255,255,255,.7)', 2.5) +
  shape('M14 58l16-34q2-3 4 0l16 34q-18 6-36 0z', GREEN) +
  shape('M32 22q1 0 2 2l16 34q-9 3-18 3z', '#4a9820') +
  block(59, 42, 22, 19, '#fff3e6', 3) +
  shape('M54 44l14-15q2-2 4 0l14 15q0 2-2 2H56q-2 0-2-2z', RED) +
  flat(67, 50, 7, 10, DARK, 2);
