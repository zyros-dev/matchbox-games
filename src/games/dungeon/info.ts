import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, DARK, WOOD, block, shape } from '../../components/label.ts';

export const info: GameInfo = { id: 'dungeon', name: 'One-room dungeon', sleeve: SLEEVE.violet };

export const icon = (): string =>
  shape('M17 81V44a33 33 0 0166 0v37z', '#8c6b80') +
  shape('M26 81V45a24 24 0 0148 0v36z', DARK) +
  shape('M50 16l8 9v32H42V25z', '#eef3ff') +
  shape('M50 16l8 9v32h-8z', '#b9c6ee') +
  block(33, 56, 34, 9, AMBER, 4) +
  block(45, 63, 10, 16, WOOD, 4);
