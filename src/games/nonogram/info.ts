import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, DARK, WHITE, block } from '../../components/label.ts';

export const info: GameInfo = { id: 'nonogram', name: 'Nonogram', sleeve: SLEEVE.blue };

const HEART = ['.#.#.', '#####', '#####', '.###.', '..#..'];

const number = (x: number, y: number, n: number): string =>
  `<text x="${x}" y="${y}" font-family="Nunito" font-weight="900" font-size="12" fill="${DARK}" text-anchor="middle">${n}</text>`;

export const icon = (): string =>
  HEART.map((row, y) =>
    Array.from(row, (c, x) => block(27 + x * 12.6, 24 + y * 12.6, 11.4, 11.4, c === '#' ? AMBER : WHITE, 3)).join(''),
  ).join('') +
  [2, 5, 5, 3, 1].map((n, y) => number(18, 34 + y * 12.6, n)).join('') +
  [2, 4, 4, 4, 2].map((n, x) => number(33 + x * 12.6, 19, n)).join('');
