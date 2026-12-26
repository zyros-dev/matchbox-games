import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, DARK, GREEN, ball, letter, line, shape } from '../../components/label.ts';

export const info: GameInfo = { id: 'lettergarden', name: 'Letter garden', sleeve: SLEEVE.teal };

export const icon = (): string =>
  line('M50 50v33', GREEN, 6) +
  shape('M50 76q2-16 22-17 0 17-22 17z', GREEN) +
  [0, 72, 144, 216, 288]
    .map((a) => {
      const at = (a * Math.PI) / 180;
      return ball(
        Number((50 + 19 * Math.sin(at)).toFixed(1)),
        Number((34 - 19 * Math.cos(at)).toFixed(1)),
        13,
        '#ff7fb6',
      );
    })
    .join('') +
  ball(50, 35, 14, AMBER) +
  letter(50, 43, 'B', DARK, 22);
