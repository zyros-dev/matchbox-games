/** One card for the basics, then one for each new rule at the level that brings it. */
import type { Lesson } from '../../components/frame.ts';
import { color } from '../../theme.ts';
import { art, badge } from './art.ts';
import { FROM } from './levels.ts';

const place = (x: number, y: number, size: number, inner: string): string =>
  inner.replace('<svg ', `<svg x="${x}" y="${y}" width="${size}" height="${size}" `);
const card = (inner: string): string => `<svg viewBox="0 0 240 120">${inner}</svg>`;
const arrow = (d: string): string =>
  `<path d="${d}" fill="none" stroke="${color.glow}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
const squares = (x: number): string =>
  [0, 1, 2, 3]
    .map(
      (i) =>
        `<rect x="${x + (i % 2) * 46}" y="${14 + Math.floor(i / 2) * 46}" width="42" height="42" rx="10" fill="${color.shadow}" opacity="0.5"/>`,
    )
    .join('');

export const lessons: readonly Lesson[] = [
  {
    id: 'basics',
    title: 'Pack the case',
    text: 'Drag everything in until the lining is covered.',
    art: card(place(14, 14, 92, art('clock', 0)) + arrow('M112 60H134M124 50L136 60L124 70') + squares(146)),
    from: 1,
  },
  {
    id: 'turn',
    title: 'Turn things',
    text: 'Tap a thing to turn it.',
    art: card(
      place(20, 14, 92, art('sock', 0)) +
        arrow('M108 36Q122 18 136 36M137 22V37H123') +
        place(134, 14, 92, art('sock', 1)),
    ),
    from: 3,
  },
  {
    id: 'pockets',
    title: 'Pockets',
    text: 'Nothing can go on a stitched leather pocket.',
    art: card(
      `<rect x="74" y="14" width="92" height="92" rx="18" fill="${color.wood}"/><rect x="85" y="25" width="70" height="70" rx="12" fill="none" stroke="${color.stick}" stroke-width="4" stroke-dasharray="9 9"/><circle cx="120" cy="60" r="10" fill="${color.stick}"/>`,
    ),
    from: 6,
  },
  {
    id: 'upright',
    title: 'This way up',
    text: 'A thing with an arrow has to stay upright.',
    art: card(place(50, 14, 92, art('cactus', 0)) + place(150, 40, 46, badge('up'))),
    from: FROM.upright,
  },
  {
    id: 'hinge',
    title: 'The hinge',
    text: 'Nothing can lie across the hinge.',
    art: card(
      squares(26) +
        squares(126) +
        `<rect x="114" y="6" width="12" height="108" rx="6" fill="${color.wood}"/>` +
        [22, 52, 82]
          .map((y) => `<rect x="114" y="${y}" width="12" height="16" rx="3" fill="${color.stick}"/>`)
          .join(''),
    ),
    from: FROM.hinge,
  },
  {
    id: 'wet',
    title: 'Keep it dry',
    text: 'A wet thing must not touch a thing that must stay dry, except across the hinge.',
    art: card(
      place(18, 8, 96, art('umbrella', 0)) +
        place(72, 12, 36, badge('wet')) +
        place(130, 8, 96, art('passport', 0)) +
        place(188, 12, 36, badge('dry')),
    ),
    from: FROM.wet,
  },
];
