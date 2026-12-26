import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, RED, TEAL, WOOD, ball, dot } from '../../components/label.ts';

export const info: GameInfo = { id: 'seating', name: 'Seating plan', sleeve: SLEEVE.red };

export const icon = (): string =>
  [0, 60, 120, 180, 240, 300]
    .map((a, i) => {
      const at = (a * Math.PI) / 180;
      return ball(
        Number((50 + 34 * Math.cos(at)).toFixed(1)),
        Number((45 + 32 * Math.sin(at)).toFixed(1)),
        9.5,
        [RED, AMBER, TEAL][i % 3] ?? RED,
      );
    })
    .join('') +
  ball(50, 46, 21, WOOD) +
  dot(50, 44, 14, '#fff3e6') +
  dot(50, 44, 8, '#ffd9c0');
