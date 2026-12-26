import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, DARK, TEAL, VIOLET, WHITE, block, letter, line } from '../../components/label.ts';

export const info: GameInfo = { id: 'wordladder', name: 'Word ladder', sleeve: SLEEVE.amber };

export const icon = (): string =>
  line('M30 82L35 8M70 82L65 8', '#8a5636', 7) +
  [18, 40, 62].map((y, i) => block(24, y, 52, 18, [AMBER, TEAL, VIOLET][i] ?? AMBER, 6)).join('') +
  letter(38, 32, 'C', DARK, 15) +
  letter(50, 32, 'A', DARK, 15) +
  letter(62, 32, 'T', DARK, 15) +
  letter(38, 54, 'C', WHITE, 15) +
  letter(50, 54, 'O', WHITE, 15) +
  letter(62, 54, 'T', WHITE, 15) +
  letter(38, 76, 'D', WHITE, 15) +
  letter(50, 76, 'O', WHITE, 15) +
  letter(62, 76, 'T', WHITE, 15);
