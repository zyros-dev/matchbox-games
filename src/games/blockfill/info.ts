import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, DARK, block, dot, line } from '../../components/label.ts';

export const info: GameInfo = { id: 'blockfill', name: 'One line', sleeve: SLEEVE.amber };

const tile = (x: number, y: number): string => block(x, y, 24, 25, DARK, 6);

export const icon = (): string =>
  tile(11, 11) +
  tile(38, 11) +
  tile(65, 11) +
  tile(11, 38) +
  tile(65, 38) +
  tile(11, 65) +
  tile(38, 65) +
  tile(65, 65) +
  line('M23 22H77V49M77 49V76H23V49', '#ff7a22', 9) +
  line('M23 22H77V76H23V49', '#ffd257', 4) +
  dot(23, 49, 10, AMBER) +
  dot(23, 49, 5, '#fff3cf');
