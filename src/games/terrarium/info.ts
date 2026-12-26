import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { DARK, GREEN, WOOD, block, line, shape } from '../../components/label.ts';

export const info: GameInfo = { id: 'terrarium', name: 'Terrarium', sleeve: SLEEVE.green };

export const icon = (): string =>
  shape('M27 22h46q18 16 16 36-2 22-22 22H33q-20 0-22-22-2-20 16-36z', 'rgba(255,255,255,.8)') +
  shape('M12 61q38-13 76 0-3 19-21 19H33q-18 0-21-19z', WOOD) +
  shape('M14 68q36-10 72 0-6 12-19 12H33q-13 0-19-12z', '#8a5636') +
  line('M50 62V40', GREEN, 5) +
  shape('M50 48Q28 48 27 30q21 0 23 18z', GREEN) +
  shape('M50 42q2-18 23-18-1 18-23 18z', '#7fd145') +
  line('M27 22h46q18 16 16 36-2 22-22 22H33q-20 0-22-22-2-20 16-36z', DARK, 2.6) +
  block(24, 11, 52, 11, DARK, 5) +
  line('M19 44q2-7 7-12', 'rgba(255,255,255,.9)', 3.5);
