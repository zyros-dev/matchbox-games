import type { Lesson } from '../../components/frame.ts';
import { color } from '../../theme.ts';
import { bookArt } from './art.ts';
import { readLevel } from './rules.ts';

function shelfArt(books: string): string {
  const { books: list } = readLevel({ swaps: 1, fewest: 1, shelves: [{ rules: 'up', books }] });
  const w = 40;
  const from = 130 - (list.length * w) / 2;
  return (
    `<svg viewBox="0 0 260 132">` +
    list.map((b, i) => `<g transform="translate(${from + i * w} 8)">${bookArt(b, w, 106, 100)}</g>`).join('') +
    `<rect x="14" y="114" width="232" height="14" rx="7" fill="${color.wood}"/>` +
    `<path d="M24 116.500h212" stroke="${color.woodLight}" stroke-width="2" stroke-linecap="round"/></svg>`
  );
}

const card = (from: number, id: string, title: string, text: string, books: string): Lesson => ({
  id,
  title,
  text,
  from,
  art: shelfArt(books),
});

export const lessons = (): Lesson[] => [
  card(
    1,
    'basics',
    'Light the lamps',
    'Swap two books by tapping one and then the other. A shelf lights up when its books do what the tag says.',
    'g10 g20 p30 b40 b50',
  ),
  card(3, 'together', 'Colors together', 'Books of one color stand side by side.', 'b30 b50 r20 r40 g30'),
  card(9, 'numbers', 'Numbers', 'This tag reads the numbers. They go up from left to right.', 'i21 r42 b33 g55'),
  card(12, 'apart', 'Colors apart', 'Neighbors must have different colors.', 'b30 i40 b20 g50 i30'),
  card(16, 'hill', 'Up, then down', 'Heights climb to a peak, then drop.', 'r20 g40 b50 p30 i10'),
  card(22, 'chain', 'Chained books', 'A chained book stays where it is.', 'g20 b30* r40 p50'),
  card(25, 'only', 'Only these colors', 'This shelf takes only the two colors on its tag.', 'r40 b30 b50 r20'),
  card(29, 'ends', 'End colors', 'The first and last book share a color.', 'g40 r20 b50 p30 g20'),
  card(33, 'dip', 'Down, then up', 'Heights drop to a low point, then climb.', 'r50 g30 b10 p20 i40'),
  card(36, 'both', 'Two tags', 'A shelf with two tags must satisfy both.', 'r10 r20 b30 b50'),
  card(40, 'each', 'No color twice', 'Every book on this shelf has its own color.', 'r30 b50 g20 p40 i30'),
];

export const NEWS: Readonly<Record<number, string>> = {
  1: 'Tap two books to swap them.',
  2: 'Each swap counts, so plan them.',
  5: 'Books can trade between the two shelves.',
  7: 'Read the lower tag from left to right.',
  19: 'Three shelves, and every lamp must be on.',
};
