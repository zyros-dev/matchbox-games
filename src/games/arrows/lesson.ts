import type { Lesson } from '../../components/frame.ts';
import { color } from '../../theme.ts';
import { headArt } from './art.ts';

const picture =
  `<svg viewBox="0 0 400 170" aria-hidden="true">` +
  `<path d="M50 120H120V50H180" fill="none" stroke="${color.stick}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="M210 50H360" fill="none" stroke="${color.glow}" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 20"/>` +
  `<g transform="translate(180 50)">${headArt()}</g></svg>`;

export const lesson: Lesson = {
  id: 'basics',
  from: 1,
  title: 'Let them out',
  text: 'Tap an arrow to slide it off the board. If something is in its way, you lose a match.',
  art: picture,
};
