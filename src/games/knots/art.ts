/** Small drawings for the rule cards. */
import { color, LIQUIDS } from '../../theme.ts';
import { at } from '../../lib/util.ts';
import type { Point } from './rules.ts';

const paint = (i: number): string => at(LIQUIDS, i).hex;

const hole = ([x, y]: Point): string =>
  `<circle cx="${x}" cy="${y + 2}" r="11" fill="${color.cream}" opacity=".18"/><circle cx="${x}" cy="${y}" r="11" fill="${color.shadow}" opacity=".7"/>`;

const rope = (a: Point, b: Point, i: number): string => {
  const d = `M${a.join(' ')}L${b.join(' ')}`;
  return `<path d="${d}" stroke="${color.night}" stroke-width="14"/><path d="${d}" stroke="${paint(i)}" stroke-width="10"/><path d="${d}" stroke="${color.night}" stroke-width="10" stroke-dasharray="2 9" stroke-linecap="butt" opacity=".25"/><path d="${d}" stroke="#fff" stroke-width="2.5" opacity=".4" transform="translate(0 -2.5)"/>`;
};

const peg = ([x, y]: Point, i: number): string =>
  `<circle cx="${x}" cy="${y + 3}" r="12" fill="${paint(i)}"/><circle cx="${x}" cy="${y + 3}" r="12" fill="${color.night}" opacity=".45"/><circle cx="${x}" cy="${y}" r="12" fill="${paint(i)}"/><ellipse cx="${x - 4}" cy="${y - 6}" rx="4" ry="2.4" fill="#fff" opacity=".55"/>`;

const plate = ([x, y]: Point): string =>
  `<rect x="${x - 17}" y="${y - 15}" width="34" height="34" rx="7" fill="#4c344f"/><rect x="${x - 17}" y="${y - 18}" width="34" height="34" rx="7" fill="#8a7089"/>` +
  [-12, 12].map((dx) => `<circle cx="${x + dx}" cy="${y - 13}" r="2.6" fill="${color.cream}"/>`).join('') +
  [-12, 12].map((dx) => `<circle cx="${x + dx}" cy="${y + 11}" r="2.6" fill="${color.cream}"/>`).join('');

const ring = ([x, y]: Point, r: number): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${color.night}" stroke-width="7"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${color.cream}" stroke-width="3.5" stroke-dasharray="9 6"/>`;

const svg = (body: string): string =>
  `<svg viewBox="0 0 260 130" fill="none" stroke-linecap="round" aria-hidden="true">${body}</svg>`;

export const ART = {
  basics: svg(
    rope([35, 30], [200, 100], 0) +
      rope([40, 100], [120, 22], 1) +
      hole([225, 40]) +
      peg([35, 30], 0) +
      peg([200, 100], 0) +
      peg([40, 100], 1) +
      peg([120, 22], 1) +
      `<path d="M140 22Q185 4 213 25m-14-1 14 2 -1-14" stroke="${color.glow}" stroke-width="5"/>`,
  ),
  bolted: svg(rope([60, 65], [200, 65], 3) + plate([60, 65]) + peg([60, 65], 3) + peg([200, 65], 3)),
  rest: svg(
    rope([30, 65], [230, 65], 1) +
      rope([130, 65], [190, 115], 0) +
      peg([30, 65], 1) +
      peg([230, 65], 1) +
      peg([190, 115], 0) +
      peg([130, 65], 0) +
      ring([130, 65], 22),
  ),
  short: svg(
    `<circle cx="80" cy="65" r="62" stroke="${color.cream}" stroke-width="3" stroke-dasharray="8 9" opacity=".5"/>` +
      rope([80, 65], [125, 80], 7) +
      hole([108, 28]) +
      hole([215, 60]) +
      `<circle cx="108" cy="28" r="14" stroke="${color.glow}" stroke-width="4"/>` +
      peg([80, 65], 7) +
      peg([125, 80], 7),
  ),
} as const;
