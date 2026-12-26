import type { Lesson } from '../../components/frame.ts';
import { card, HERO, ITEM_ART, MONSTER } from './art.ts';

const small = (art: string, x: number): string => `<g transform="translate(${x} 0)">${art}</g>`;
const item = (art: string): string => card(art, '-6 -6 52 52');

export const LESSONS: readonly Lesson[] = [
  {
    id: 'basics',
    title: 'Clear the room',
    text: 'Tap a tile to walk, or a monster beside you to strike. Beat them all before the torch burns out.',
    from: 1,
    art: card(small(HERO, 0) + small(MONSTER.r, 110), '-6 -14 222 116'),
  },
  {
    id: 'red',
    title: 'Red tiles',
    text: 'Red tiles are hit right after your move. Pale arrows show where monsters will walk.',
    from: 2,
    art: card(
      `<rect x="4" y="4" width="92" height="92" rx="18" fill="#e5304c"/>${small(HERO, 0)}${small(MONSTER.r, 110)}`,
      '-6 -14 222 116',
    ),
  },
  {
    id: 'a',
    title: 'Archer',
    text: 'It shoots in a straight line. The arrow stops at the first body, even a monster.',
    from: 6,
    art: card(MONSTER.a),
  },
  {
    id: 's',
    title: 'Empty armor',
    text: 'Your blade cannot hurt it. Pits and other monsters can.',
    from: 9,
    art: card(MONSTER.s),
  },
  {
    id: 'k',
    title: 'Boot',
    text: 'Kick a monster beside you back one tile. It loses its turn, and pits swallow it.',
    from: 12,
    art: item(ITEM_ART.k),
  },
  { id: 'b', title: 'Bat', text: 'It bites diagonally. Pits do not stop it.', from: 16, art: card(MONSTER.b) },
  {
    id: 'n',
    title: 'Knife',
    text: 'Throw it in a straight line. It hits the first monster in the way.',
    from: 20,
    art: item(ITEM_ART.n),
  },
  {
    id: 't',
    title: 'Troll',
    text: 'It takes two hits, and a hit makes it lose its turn. Its club lands on three tiles.',
    from: 24,
    art: card(MONSTER.t),
  },
  {
    id: 'h',
    title: 'Hook',
    text: 'Pull the first monster in line up beside you. It loses its turn, and pits swallow it.',
    from: 28,
    art: item(ITEM_ART.h),
  },
  {
    id: 'w',
    title: 'Witch',
    text: 'She never moves. She burns your tile and its corners, and anyone standing there.',
    from: 32,
    art: card(MONSTER.w),
  },
  {
    id: 'scroll',
    title: 'Scroll',
    text: 'Trade places with any monster. That monster loses its turn.',
    from: 36,
    art: item(ITEM_ART.s),
  },
];
