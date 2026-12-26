/** The rule cards. */
import type { Lesson } from '../../components/frame.ts';
import { bust } from './cast.ts';
import { itemArt } from './items.ts';

const lessonArt = (inner: string): string => `<svg viewBox="0 0 200 70" aria-hidden="true">${inner}</svg>`;
const inBox = (svg: string, x: number): string => svg.replace('<svg ', `<svg x="${x}" y="2" width="66" height="66" `);
const arrow =
  '<path d="M82 36h32m-10-10l11 10-11 10" fill="none" stroke="#ffc34d" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>';

export const LESSONS: readonly Lesson[] = [
  {
    id: 'basics',
    title: 'Night train',
    text: 'Tap something on the trolley, then tap its window. Ring the bell when all are filled. Tap a line to cross it out.',
    art: lessonArt(inBox(itemArt('tea'), 8) + arrow + inBox(bust('Nell'), 124)),
    from: 1,
  },
  {
    id: 'opposite',
    title: 'The opposite game',
    text: 'Everything Nell says tonight is false.',
    art: lessonArt(inBox(bust('Nell'), 67)),
    from: 15,
  },
  {
    id: 'mistaken',
    title: 'Somebody is mistaken',
    text: 'On some nights exactly one statement is false.',
    art: lessonArt(inBox(bust('Haddad'), 67)),
    from: 20,
  },
];
