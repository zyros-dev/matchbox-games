/** The words on screen: tips, rule cards and names. */
import type { Lesson } from '../../components/frame.ts';
import { lessonArt } from './art.ts';
import { LEVELS } from './levels.ts';
import { SIGN, type Op } from './rules.ts';

export const TIP: Readonly<Record<number, string>> = {
  1: 'Tap one marble, then the other.',
  2: 'Find two marbles that make 5.',
  3: 'Use every stamp.',
  9: '− takes the smaller from the larger.',
  10: 'Tap a stamp to switch to it.',
  17: '× multiplies two marbles.',
  28: '÷ divides the larger by the smaller.',
};

export const NAME: Readonly<Record<Op, string>> = { '+': 'Add', '-': 'Take away', '*': 'Multiply', '/': 'Divide' };

/** The line under the level title. After the first levels it shows the stamps in the mix. */
export function topic(n: number, stamps: readonly Op[]): string {
  if (n > LEVELS.length) return [...new Set(stamps)].map((op) => SIGN[op]).join(' ');
  return n < 9 ? 'Adding' : n < 17 ? 'Taking away' : n < 28 ? 'Multiplying' : n < 37 ? 'Dividing' : 'All four';
}

export const LESSONS: readonly Lesson[] = [
  {
    id: 'basics',
    title: 'Merge the marbles',
    text: 'Tap two marbles, or drag one onto the other. Use every stamp, and leave a marble for each tag.',
    art: lessonArt('+', 4, 2, 6),
    from: 1,
  },
  {
    id: 'minus',
    title: 'Take away',
    text: 'The amber stamp is in use. Tap another to switch. − takes the smaller from the larger.',
    art: lessonArt('-', 8, 5, 3),
    from: 9,
  },
  {
    id: 'times',
    title: 'Multiply',
    text: 'The × stamp multiplies two marbles.',
    art: lessonArt('*', 5, 4, 20),
    from: 17,
  },
  {
    id: 'divide',
    title: 'Divide',
    text: '÷ divides the larger by the smaller. The answer must be whole.',
    art: lessonArt('/', 12, 3, 4),
    from: 28,
  },
];
