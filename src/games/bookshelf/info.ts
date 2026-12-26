import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, BLUE, RED, TEAL, WOOD, block, flat, turn } from '../../components/label.ts';

export const info: GameInfo = { id: 'bookshelf', name: 'Bookshelf', sleeve: SLEEVE.teal };

export const icon = (): string =>
  block(14, 24, 15, 50, RED, 4) +
  block(30, 32, 12, 42, AMBER, 4) +
  block(43, 18, 16, 56, BLUE, 4) +
  turn(13, 70, 74, block(63, 27, 13, 47, TEAL, 4)) +
  flat(18, 34, 7, 3, 'rgba(255,255,255,.7)', 1.5) +
  flat(47, 28, 8, 3, 'rgba(255,255,255,.7)', 1.5) +
  block(7, 73, 86, 10, WOOD, 4);
