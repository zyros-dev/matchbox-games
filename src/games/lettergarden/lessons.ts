import type { Lesson } from '../../components/frame.ts';
import * as art from './art.ts';

const drawing = (inside: string): string => `<svg viewBox="0 0 220 120">${inside}</svg>`;
const tiles = (word: string, x: number, y: number): string =>
  Array.from(word)
    .map((ch, i) => `<g transform="translate(${x + i * 44} ${y})">${art.tile(44, ch)}</g>`)
    .join('');

export const LESSONS: readonly Lesson[] = [
  {
    id: 'spell',
    title: 'Spell words',
    text: 'Swipe across the petals to spell a word. Words fill the bed above.',
    art: drawing(
      `<g class="vine"><path class="vine-glow" d="M66 80Q110 20 154 80" stroke-width="20"/><path class="vine-line" d="M66 80Q110 20 154 80" stroke-width="8"/></g>${tiles('PEA', 66, 80)}`,
    ),
    from: 1,
  },
  {
    id: 'tap',
    title: 'Or tap them',
    text: 'Tap petals one by one, then tap the middle of the flower.',
    from: 2,
  },
  {
    id: 'skip',
    title: 'Short words count',
    text: 'A word can leave some of the letters out.',
    from: 3,
  },
  {
    id: 'bees',
    title: 'Bees',
    text: 'A real word that is not in the bed brings a bee. Three bees open a letter.',
    art: drawing(
      [50, 110, 170].map((x, i) => `<g transform="translate(${x} ${i === 1 ? 50 : 70})">${art.bee(24)}</g>`).join(''),
    ),
    from: 4,
  },
  {
    id: 'choose',
    title: 'Choose a square',
    text: 'Tap an empty square, then Hint, to open that one.',
    from: 5,
  },
];
