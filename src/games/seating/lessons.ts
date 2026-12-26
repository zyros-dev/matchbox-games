/** One card for each kind of rule, shown at the first level that needs it, with a small table that shows it. */
import { color } from '../../theme.ts';
import type { Lesson } from '../../components/frame.ts';
import { CAKE, CUSHION, PUNCH, face } from './art.ts';
import { COUNT, level } from './levels.ts';

/** Chairs 0 to 2 are the far side. `who` are guests, `yes` chairs that fit and `no` chairs that do not. */
interface Picture {
  readonly who?: Readonly<Record<number, string>>;
  readonly yes?: readonly number[];
  readonly no?: readonly number[];
  readonly ends?: boolean;
  readonly words?: boolean;
}

function diagram({ who = {}, yes = [], no = [], ends = false, words = false }: Picture): string {
  const x = (i: number): number => 60 + (i % 3) * 60;
  const y = (i: number): number => (i < 3 ? 25 : 105);
  const chairs = Array.from({ length: 6 }, (_, i) => {
    const cushion = ends && i % 3 === 0 ? CUSHION.cake : ends && i % 3 === 2 ? CUSHION.punch : CUSHION.plain;
    let out = `<rect x="${x(i) - 21}" y="${y(i) - 21}" width="42" height="42" rx="15" fill="${cushion}"/>`;
    const name = who[i];
    if (name !== undefined)
      out += `<svg x="${x(i) - 23}" y="${y(i) - 24}" width="46" height="46" viewBox="0 0 48 48">${face(name)}</svg>`;
    if (yes.includes(i))
      out += `<rect x="${x(i) - 21}" y="${y(i) - 21}" width="42" height="42" rx="15" fill="none" stroke="${color.glow}" stroke-width="4"/><path d="M${x(i) - 9} ${y(i)}l6 7l12-13" fill="none" stroke="${color.cream}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (no.includes(i))
      out += `<path d="M${x(i) - 8} ${y(i) - 8}l16 16m0-16l-16 16" fill="none" stroke="${color.cream}" stroke-width="5" stroke-linecap="round"/>`;
    return out;
  }).join('');
  const table = `<rect x="28" y="49" width="184" height="32" rx="12" fill="${color.wood}"/><rect x="36" y="51" width="168" height="3" rx="1.500" fill="${color.woodLight}"/>`;
  const food = ends
    ? `<g transform="translate(42 48) scale(.9)">${CAKE}</g><g transform="translate(162 48) scale(.9)">${PUNCH}</g>`
    : '';
  const text = words
    ? `<g fill="${color.cream}" font-size="13" font-weight="900"><text x="232" y="30">Shade</text><text x="236" y="110">Sun</text></g>`
    : '';
  return `<svg viewBox="0 0 ${words ? 278 : 240} 130" aria-hidden="true">${table}${food}${chairs}${text}</svg>`;
}

interface Card {
  readonly id: string;
  readonly title: string;
  readonly text: string;
  readonly picture: Picture;
}

const CARDS: readonly Card[] = [
  {
    id: 'n',
    title: 'Next to',
    text: 'Tap a guest, then a chair. Next to means side by side.',
    picture: { who: { 4: 'Dot' }, yes: [3, 5] },
  },
  {
    id: 'a',
    title: 'Across from',
    text: 'Across from means directly over the table.',
    picture: { who: { 4: 'Otto' }, yes: [1] },
  },
  {
    id: 'c',
    title: 'By the cake',
    text: 'The two pink chairs are by the cake.',
    picture: { ends: true, yes: [0, 3] },
  },
  {
    id: 'N',
    title: 'Not next to',
    text: 'Not next to rules out the chairs right beside that guest.',
    picture: { who: { 4: 'Bea' }, no: [3, 5] },
  },
  {
    id: 'su',
    title: 'Sun and shade',
    text: 'The top chairs are in the shade and the bottom chairs are in the sun.',
    picture: { words: true },
  },
  {
    id: 'p',
    title: 'By the punch',
    text: 'The two orange chairs are by the punch.',
    picture: { ends: true, yes: [2, 5] },
  },
  {
    id: 'A',
    title: 'Not across from',
    text: 'Not across from rules out the one chair directly over the table.',
    picture: { who: { 4: 'Sven' }, no: [1] },
  },
  {
    id: 'b',
    title: 'Between two guests',
    text: 'Between two guests means one on each side, in either order.',
    picture: { who: { 3: 'Rosa', 5: 'Hugo' }, yes: [4] },
  },
  {
    id: 'CP',
    title: 'Not by the cake or punch',
    text: 'Not by the cake rules out pink chairs. Not by the punch rules out orange.',
    picture: { ends: true, no: [0, 3] },
  },
  {
    id: 'o',
    title: 'Same side',
    text: 'Same side means the same long side of the table, near or far.',
    picture: { who: { 3: 'Nell' }, yes: [4, 5] },
  },
  {
    id: 'O',
    title: 'Other side',
    text: 'Other side means anywhere along the opposite long side.',
    picture: { who: { 4: 'Theo' }, yes: [0, 1, 2] },
  },
  {
    id: 'e',
    title: 'Table ends',
    text: 'The table ends are the four pink and orange chairs.',
    picture: { ends: true, yes: [0, 2, 3, 5] },
  },
  {
    id: 'f',
    title: 'Already seated',
    text: "Guests with a padlock have been seated by the couple and can't move.",
    picture: { who: { 1: 'Amos' } },
  },
  {
    id: 'v',
    title: 'By an empty chair',
    text: 'One chair will stay empty, and somebody wants to be right next to it.',
    picture: { who: { 3: 'Marge' }, yes: [4] },
  },
];

/** The first level with any of these rules. `f` stands for guests seated from the start. */
function first(keys: string): number {
  for (let n = 1; n <= COUNT; n++) {
    const l = level(n);
    if (Array.from(keys).some((k) => (k === 'f' ? l.fix > 0 : l.r.some((r) => r.k === k)))) return n;
  }
  return COUNT;
}

export const lessons = (): Lesson[] =>
  CARDS.map((c) => ({ id: c.id, title: c.title, text: c.text, art: diagram(c.picture), from: first(c.id) })).sort(
    (a, b) => a.from - b.from,
  );
