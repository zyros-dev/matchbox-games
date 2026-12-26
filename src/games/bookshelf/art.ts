/** The drawings: books, brass tags, the lamp and the cat, as SVG strings. */
import { LIQUIDS, color, type Mark } from '../../theme.ts';
import { at, mix } from '../../lib/util.ts';
import type { Book, Color, RuleId } from './rules.ts';

/** Which of the ten shared colors each saved letter is. */
const LOOK: Readonly<Record<Color, number>> = { r: 0, b: 1, g: 3, p: 6, i: 9 };

/** The same shapes as on Liquid sort's colors, drawn in a 20 unit box. */
const SHAPE: Readonly<Record<Mark, string>> = {
  circle: 'M10 4a6 6 0 100 12 6 6 0 000-12z',
  triangle: 'M10 3.500L17 16H3z',
  square: 'M4.500 4.500h11v11h-11z',
  diamond: 'M10 2.500L16.500 10 10 17.500 3.500 10z',
  star: 'M10 2.500l2.300 4.900 5.300.6-3.900 3.700 1 5.300-4.700-2.600L5.300 17l1-5.300L2.400 8l5.300-.6z',
  cross: 'M7.500 3.500h5v4h4v5h-4v4h-5v-4h-4v-5h4z',
  ring: 'M10 3a7 7 0 100 14 7 7 0 000-14zM10 7a3 3 0 110 6 3 3 0 010-6z',
  bar: 'M3 7.500h14v5H3z',
  moon: 'M12 3a7 7 0 100 14A9 9 0 0112 3z',
  drop: 'M10 2.500c3 4 5 6.300 5 9a5 5 0 01-10 0c0-2.700 2-5 5-9z',
};

const paint = (c: Color): (typeof LIQUIDS)[number] => at(LIQUIDS, LOOK[c]);
/** What is printed on the spine: cream on the dark books, ink on the pale one. */
const ink = (c: Color): string => (c === 'i' ? color.glowInk : color.cream);

const shape = (c: Color, x: number, y: number, size: number, fill: string): string =>
  `<path transform="translate(${x} ${y}) scale(${size / 20})" d="${SHAPE[paint(c).mark]}" fill="${fill}" fill-rule="evenodd"/>`;

/** Height 1 to 5 as a part of the tallest book. */
const share = (h: number): number => 0.52 + 0.12 * (h - 1);

const bookTop = (book: Book, room: number, tall: number): number => room - Math.round(tall * share(book.h));

let drawn = 0;

/** A book standing on the bottom edge of a box `w` wide and `room` high. */
export function bookArt(book: Book, w: number, room: number, tall: number): string {
  const { hex } = paint(book.c);
  const foil = ink(book.c);
  const id = `spine${(drawn += 1)}`;
  const y = bookTop(book, room, tall);
  const h = room - y;
  const x = 1.5;
  const wide = w - 3;
  const r = Math.min(10, wide * 0.22, h * 0.2);
  const foot = h > 60 ? 6 : 4;
  const face = h - foot;
  const stripe = Math.max(3, Math.min(5, face * 0.045));
  const bands = face > 58;
  // A chained book keeps its spine clear of the padlock.
  const lock = book.fixed && face > 40 ? 8 : 0;
  const inner = (bands ? face - 2 * (stripe + 7) : face - 6) - lock;
  const top = y + (bands ? stripe + 7 : 3) + lock;

  // The number sits on a paper label. A book too short to stack them puts them side by side.
  const label = book.n ? Math.min(28, Math.max(17, face * 0.3), wide - 6) : 0;
  const flat = book.n > 0 && inner < label + 17;
  const size = flat
    ? Math.min(wide * 0.38, inner * 0.6, 18)
    : Math.min(wide * 0.62, inner - (label ? label + 5 : 0), 30);
  const half = w / 2;
  const nw = flat ? Math.max(15, wide * 0.46) : Math.min(wide - 7, 34);
  const nh = flat ? Math.min(label, face - 6) : label;
  const nx = flat ? w - x - nw - 3 : half - nw / 2;
  const ny = flat ? y + lock + (face - lock - nh) / 2 : top + inner - nh;
  const sx = flat ? x + (nx - x - size) / 2 : half - size / 2;
  const sy = flat ? y + lock + (face - lock - size) / 2 : top + (inner - (label ? label + 5 : 0) - size) / 2;
  const number = book.n
    ? `<rect x="${nx}" y="${ny}" width="${nw}" height="${nh}" rx="5" fill="${color.label}"/>` +
      `<text x="${nx + nw / 2}" y="${ny + nh / 2 + 0.5}" font-size="${Math.max(13, nh * 0.82)}" font-weight="900" ` +
      `text-anchor="middle" dominant-baseline="central" fill="${color.glowInk}">${book.n}</text>`
    : '';

  const body = (from: number, to: number): string =>
    `M${x} ${from + r}q0 ${-r} ${r} ${-r}h${wide - 2 * r}q${r} 0 ${r} ${r}V${to - r}q0 ${r} ${-r} ${r}h${2 * r - wide}q${-r} 0 ${-r} ${-r}z`;

  let chain = '';
  if (book.fixed) {
    for (let cy = y - 6, i = 0; cy > 2; cy -= 8, i++)
      chain +=
        i % 2
          ? `<path d="M${half} ${cy + 4}v-8" stroke="${color.dim}" stroke-width="4" stroke-linecap="round"/>`
          : `<ellipse cx="${half}" cy="${cy}" rx="4" ry="6" fill="none" stroke="${color.cream}" stroke-width="3"/>`;
    chain +=
      `<path d="M${half - 4} ${y - 1}v-3a4 4 0 018 0v3" fill="none" stroke="${color.cream}" stroke-width="3"/>` +
      `<rect x="${half - 8}" y="${y - 3}" width="16" height="12" rx="4" fill="${color.stick}" stroke="${color.glowInk}" stroke-width="1.500"/>` +
      `<circle cx="${half}" cy="${y + 3}" r="2" fill="${color.glowInk}"/>`;
  }

  return (
    `<svg width="${w}" height="${room}" viewBox="0 0 ${w} ${room}" aria-hidden="true">` +
    `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(hex, '#ffffff', 0.2)}"/>` +
    `<stop offset="0.45" stop-color="${hex}"/><stop offset="1" stop-color="${mix(hex, color.deep, 0.14)}"/></linearGradient></defs>` +
    `<path d="${body(y, room)}" fill="${mix(hex, color.deep, 0.45)}"/>` +
    `<path d="${body(y, room - foot)}" fill="url(#${id})"/>` +
    `<path d="M${x + wide * 0.82} ${y + 1}q${wide * 0.18} 0 ${wide * 0.18} ${r}V${room - foot - r}q0 ${r} ${-wide * 0.18} ${r}z" fill="${color.shadow}" opacity="0.16"/>` +
    `<path d="M${x + r} ${y + 2}h${wide - 2 * r}" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.6"/>` +
    `<rect x="${x + 4}" y="${y + r}" width="${Math.max(2.5, wide * 0.08)}" height="${Math.max(0, face - 2 * r)}" rx="2" fill="#ffffff" opacity="0.2"/>` +
    (bands
      ? `<path d="M${x} ${y + 8 + stripe / 2}h${wide}M${x} ${room - foot - 8 - stripe / 2}h${wide}" stroke="${foil}" stroke-width="${stripe}" opacity="0.8"/>`
      : '') +
    shape(book.c, sx, sy, size, foil) +
    number +
    chain +
    `<path class="rim" d="${body(y - 1, room)}" fill="none"/></svg>`
  );
}

/** The little book on an "Only" tag. */
export const chip = (c: Color): string =>
  `<svg class="chip" viewBox="0 0 20 24"><rect x="0.500" y="0.500" width="19" height="23" rx="4" fill="${paint(c).hex}" stroke="${color.glowInk}"/>${shape(c, 2, 4, 16, ink(c))}</svg>`;

/** A small picture of each rule about shapes and colors, so a tag can be read at a glance. */
const PICTURE: Readonly<Record<Exclude<RuleId, 'only' | 'num'>, string>> = {
  up: 'M2 21v-6h4v6zM8 21V11h4v10zM14 21V7h4v14zM20 21V3h3v18z',
  down: 'M2 21V3h4v18zM8 21V7h4v14zM14 21V11h4v10zM20 21v-6h3v6z',
  hill: 'M2 21v-6h4v6zM8 21V4h4v17zM14 21V9h4v12zM20 21v-6h3v6z',
  dip: 'M2 21V3h4v18zM8 21v-6h4v6zM14 21V10h4v11zM20 21V4h3v17z',
  tog: 'M1 21V5h5v16zM7 21V5h5v16zM15 21V5h8v16zm2 -13v10h4V8z',
  apart: 'M1 21V5h6v16zM9 21V5h6v16zm2 -13v10h2V8zM17 21V5h6v16z',
  ends: 'M1 21V4h6v17zM17 21V4h6v17zM9 21v-4h2.500v4zM12.500 21v-4H15v4z',
  each: 'M1 21V5h6v16zM9 21V5h6v16zm2 -13v10h2V8zM17 21V5h6v16zm2 -13v3h2V8zm0 7v3h2v-3z',
};

export const picture = (id: Exclude<RuleId, 'only' | 'num'>): string =>
  `<svg class="sign" viewBox="0 0 24 24"><path d="${PICTURE[id]}" fill="${color.glowInk}" fill-rule="evenodd"/></svg>`;

/** A dot that becomes a check mark. */
export const state = (): string =>
  `<svg class="state" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/><path d="M5.500 10.500l3 3 6-6.500"/></svg>`;

/** A brass shade with its bulb, hanging from the top of a shelf. */
export const lamp = (): string =>
  `<svg viewBox="0 0 48 18"><path d="M22 0h4v4h-4z" fill="${color.stickLow}"/><ellipse class="bulb" cx="24" cy="13" rx="8" ry="4.500"/>` +
  `<path d="M8 13q2-10 16-10t16 10z" fill="${color.stickLow}"/><path d="M11 11q3-7 13-7t13 7z" fill="${color.stick}"/></svg>`;

/** The cat asleep on top of the bookcase. It opens its eyes when every lamp is on. */
export const cat = (): string =>
  `<svg viewBox="0 0 130 60" aria-hidden="true">` +
  `<path class="tail" d="M100 52c18 4 28-4 23-16" fill="none" stroke="${color.label}" stroke-width="10" stroke-linecap="round"/>` +
  `<path d="M14 60c-4-22 14-38 44-38 32 0 50 16 48 38z" fill="${color.label}"/>` +
  `<path d="M62 22c28 1 45 16 44 38H86c3-18-6-32-24-38z" fill="${color.stick}"/>` +
  `<path d="M4 34l1-21 12 8h10l12-8 1 21c3 14-7 24-18 24S1 48 4 34z" fill="${color.label}"/>` +
  `<path d="M7 18l7 5-7 4zM37 18l-7 5 7 4z" fill="${color.woodLight}"/>` +
  `<path d="M19 43h6l-3 3.500z" fill="${color.wood}"/>` +
  `<path class="asleep" d="M10 37q4 4 8 0M26 37q4 4 8 0" fill="none" stroke="${color.glowInk}" stroke-width="2.500" stroke-linecap="round"/>` +
  `<g class="awake"><circle cx="14" cy="36" r="4.500" fill="${color.glow}"/><circle cx="30" cy="36" r="4.500" fill="${color.glow}"/>` +
  `<path d="M14 33v6M30 33v6" stroke="${color.glowInk}" stroke-width="2.500" stroke-linecap="round"/></g></svg>`;
