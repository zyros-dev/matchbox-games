/**
 * The drawings, in a tile of 100 by 100 with the feet near y = 90. Flat tones and one highlight, no gradients, so the
 * same drawing works on the board and on a rule card.
 */
import { color, LIQUIDS } from '../../theme.ts';
import { at } from '../../lib/util.ts';
import type { Item, Kind } from './rules.ts';

const liquid = (name: (typeof LIQUIDS)[number]['name']): string =>
  LIQUIDS.find((l) => l.name === name)?.hex ?? at(LIQUIDS, 0).hex;

const INK = color.night;
const WHITE = '#fff6ee';

const eyes = (x1: number, x2: number, y: number, r: number): string =>
  [x1, x2]
    .map(
      (x) =>
        `<circle cx="${x}" cy="${y}" r="${r}" fill="${WHITE}"/><circle cx="${x + 1}" cy="${y + 1}" r="${r * 0.55}" fill="${INK}"/>`,
    )
    .join('');

/** The colour of each monster's embers. */
export const TINT: Readonly<Record<Kind, string>> = {
  r: liquid('blue'),
  a: liquid('green'),
  b: liquid('purple'),
  t: liquid('teal'),
  s: '#cfd8ee',
  w: liquid('pink'),
};

export const HERO = `<path d="M43 70L37 87M57 70L63 87" stroke="${color.stick}" stroke-width="9" stroke-linecap="round" fill="none"/>
<path d="M57 70L63 87" stroke="${color.stickLow}" stroke-width="9" stroke-linecap="round"/>
<path d="M32 87h10M58 87h10" stroke="${color.stickLow}" stroke-width="7" stroke-linecap="round"/>
<path d="M38 54L27 68" stroke="${color.stick}" stroke-width="8" stroke-linecap="round"/>
<rect x="37" y="48" width="26" height="28" rx="8" fill="${color.stick}"/><path d="M52 48h3q8 0 8 8v12q0 8-8 8h-3z" fill="${color.stickLow}"/>
<path d="M38 66h24" stroke="${color.woodLow}" stroke-width="5"/>
<path d="M75 62L87 28l5-4 1 7-11 34z" fill="#f4f1ff"/><path d="M82 65L93 31l-1-7z" fill="#a9a6c8"/><path d="M70 60l18 7" stroke="${color.glow}" stroke-width="6" stroke-linecap="round"/>
<path d="M62 55L76 66" stroke="${color.stickLow}" stroke-width="8" stroke-linecap="round"/><circle cx="76" cy="66" r="6" fill="${color.stick}"/>
<g class="fire-head"><path d="M52-4C62 8 68 14 64 22 60 30 40 30 36 21 33 14 40 10 41 4c3 3 4 4 6 3 3-3 3-7 5-11z" fill="#ff7a22"/><path d="M51 8c6 7 8 11 6 15-3 5-13 5-15 0-2-6 6-8 9-15z" fill="#ffd257"/></g>
<path d="M29 37C29 22 38 16 50 16s21 6 21 21c0 13-9 19-21 19s-21-6-21-19z" fill="#f0453f"/>
<path d="M33 35c1-11 8-16 16-16-7 4-11 9-12 18z" fill="#ff8a76"/>
${eyes(43, 58, 38, 5.2)}<path d="M45 47q5 4 11 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`;

export const MONSTER: Readonly<Record<Kind, string>> = {
  // A low, round blue rat with big pink ears and a long tail.
  r: `<path d="M22 76C2 82 2 56 17 52" fill="none" stroke="#ff9fb4" stroke-width="6" stroke-linecap="round"/>
<path d="M14 82C10 52 30 40 46 40c22 0 30 14 46 28 4 6-2 11-9 11L70 87H24z" fill="${liquid('blue')}"/>
<path d="M19 66c4-17 18-23 30-21 8 1 14 5 18 9-22-4-38 0-48 12z" fill="#6f95ff"/>
<circle cx="42" cy="36" r="15" fill="${liquid('blue')}"/><circle cx="42" cy="36" r="8" fill="#ff9fb4"/>
<circle cx="68" cy="37" r="14" fill="#6f95ff"/><circle cx="68" cy="37" r="7.5" fill="#ff9fb4"/>
${eyes(60, 75, 58, 6)}<circle cx="91" cy="70" r="5" fill="#ff9fb4"/><path d="M76 77h10l-2 9h-6z" fill="${WHITE}"/>
<path d="M28 87h13M56 87h13" stroke="#ff9fb4" stroke-width="7" stroke-linecap="round"/>`,
  // A tall, pointed green hood with a bow.
  a: `<path d="M36 88h9M56 88h9" stroke="${color.stickLow}" stroke-width="8" stroke-linecap="round"/>
<path d="M24 86q2-30 14-42h22q12 12 14 42z" fill="${liquid('green')}"/><path d="M24 86q2-30 14-42h9q-12 16-9 42z" fill="#97e257"/>
<path d="M26 45Q28 20 56 1q-2 12 6 20 10 8 8 25L60 56H36z" fill="${liquid('green')}"/><path d="M26 45Q28 20 56 1 40 22 38 48z" fill="#97e257"/>
<ellipse cx="49" cy="37" rx="16" ry="15" fill="${INK}"/><circle cx="43" cy="36" r="4.5" fill="#ffe36a"/><circle cx="56" cy="36" r="4.5" fill="#ffe36a"/>
<path d="M73 30q27 27 0 56" fill="none" stroke="${color.stick}" stroke-width="7" stroke-linecap="round"/><path d="M73 30v56" stroke="${WHITE}" stroke-width="3"/>
<path d="M46 61h43" stroke="${color.woodLight}" stroke-width="5" stroke-linecap="round"/><path d="M85 52l13 9-13 9z" fill="${WHITE}"/><circle cx="70" cy="62" r="6" fill="#d9f7b8"/>`,
  // Wide purple wings.
  b: `<path d="M42 47Q26 16 1 26q11 9 6 30 10-6 15 7 9-9 21 3zM58 47q16-31 41-21-11 9-6 30-10-6-15 7-9-9-21 3z" fill="#7a2fd6"/>
<path d="M42 47Q26 16 1 26q21 0 39 29zM58 47q16-31 41-21-21 0-39 29z" fill="#b07cff"/>
<path d="M31 33l1-21 14 15h8L68 12l1 21z" fill="${liquid('purple')}"/><ellipse cx="50" cy="49" rx="23" ry="24" fill="${liquid('purple')}"/>
<path d="M30 49c0-14 9-21 19-22-9 7-13 15-12 26z" fill="#b07cff"/>
${eyes(42, 59, 44, 7.5)}<path d="M38 58q12 9 24 0l-4 11-4-6h-8l-4 6z" fill="${WHITE}"/>`,
  // A broad teal brute with a wooden club.
  t: `<path d="M28 88h15M58 88h15" stroke="#0b7d70" stroke-width="11" stroke-linecap="round"/>
<path d="M8 80q-4-40 24-46h34q28 6 24 46-42 14-82 0z" fill="${liquid('teal')}"/><path d="M8 80q-4-40 24-46h14Q24 48 25 84z" fill="#3fd8c4"/>
<path d="M12 74q38 12 76 0l-3 11q-35 10-70 0z" fill="${color.wood}"/>
<path d="M27 33C27 12 37 7 49 7s22 5 22 26c0 17-10 23-22 23s-22-6-22-23z" fill="#22c2ae"/><path d="M31 30c1-13 8-18 16-19-7 5-9 11-9 20z" fill="#5fe3d1"/>
<path d="M29 24L14 19l12 17zM69 24l15-5-12 17z" fill="#22c2ae"/><path d="M34 23l12 4M64 23l-12 4" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
${eyes(41, 57, 32, 4.6)}<path d="M36 45h26" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M36 46l3-12 6 12zM53 46l6-12 3 12z" fill="${WHITE}"/>
<path d="M76 76L72 28q1-19 15-17t12 20L87 76z" fill="${color.wood}"/><path d="M76 76L72 28q1-18 14-17l-4 65z" fill="${color.woodLight}"/>
<path d="M72 30l-7-3M97 34l5 1M74 48l-7 1" stroke="${WHITE}" stroke-width="5" stroke-linecap="round"/><circle cx="81" cy="70" r="9" fill="#3fd8c4"/>`,
  // Empty steel armor: square shoulders, a dark visor and a red plume.
  s: `<path d="M38 76l-3 12M62 76l3 12" stroke="#8d97bb" stroke-width="13" stroke-linecap="round"/>
<path d="M27 50h46l-5 30H32z" fill="#aab4d6"/><path d="M27 50h23v30H32z" fill="#dfe6fa"/>
<path d="M11 61q-1-17 20-15l4 17-19 6zM89 61q1-17-20-15l-4 17 19 6z" fill="#aab4d6"/><path d="M11 61q-1-17 20-15l1 6q-14-1-18 12z" fill="#f4f7ff"/>
<path d="M48 14q2-18 26-12-10 3-12 14z" fill="${liquid('red')}"/>
<path d="M29 45V30q1-18 21-19 20 1 21 19v15l-8 7H37z" fill="#aab4d6"/><path d="M29 45V30q1-18 21-19-11 8-9 21v20h-4z" fill="#f4f7ff"/>
<path d="M34 28h32v10l-6 8H40l-6-8z" fill="${INK}"/><path d="M40 33l8 3-8 2zM60 33l-8 3 8 2z" fill="#8cf6ff"/>
<circle cx="18" cy="70" r="7" fill="#8d97bb"/><circle cx="82" cy="70" r="7" fill="#8d97bb"/>`,
  // A pink witch with a tall bent hat and a flame in her hand.
  w: `<path d="M20 90q4-36 20-44h20q14 8 20 44z" fill="${liquid('pink')}"/><path d="M20 90q4-36 20-44h9q-15 16-12 44z" fill="#ffb8d8"/>
<path d="M32 34h36v10q-7 14-18 14T32 44z" fill="#d9f29a"/>${eyes(43, 58, 41, 5)}<path d="M43 51q7 4 13 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M11 35q39-15 78 0-39 9-78 0z" fill="#b83d80"/><path d="M29 31Q38 12 28 0q28 1 43 31-21-6-42 0z" fill="#d94f98"/><path d="M29 31Q38 12 28 0q18 8 17 28z" fill="#f47ab8"/>
<path d="M31 27q19-5 36 0l3 6q-21-4-41 0z" fill="${color.glow}"/>
<path d="M62 63l18 10" stroke="#ffb8d8" stroke-width="10" stroke-linecap="round"/><path d="M85 70q-18-8-6-28 2 6 6-7 15 14 10 25-3 10-10 10z" fill="#ff7a22"/><path d="M85 69q-10-6 0-18 10 11 0 18z" fill="#ffd257"/><circle cx="82" cy="74" r="6" fill="#d9f29a"/>`,
};

export const ITEM_ART: Readonly<Record<Item, string>> = {
  k: `<path d="M9 6h16v14q2 4 8 5 7 2 7 9v2H9z" fill="${color.stickLow}"/><path d="M9 6h7v30H9z" fill="${color.stick}"/><path d="M8 33h33v5H8z" fill="${color.woodLight}"/><rect x="7" y="3" width="20" height="8" rx="3" fill="${color.stick}"/>`,
  n: `<path d="M37 2L16 22l6 6q14-10 15-26z" fill="#f4f1ff"/><path d="M37 2L19 25l3 3q14-10 15-26z" fill="#a9a6c8"/><path d="M12 19l13 13" stroke="${color.glow}" stroke-width="6" stroke-linecap="round"/><path d="M14 28l-8 8" stroke="${color.stickLow}" stroke-width="8" stroke-linecap="round"/>`,
  h: `<path d="M31 3c7 9-4 10-9 12" fill="none" stroke="${color.stick}" stroke-width="5" stroke-linecap="round"/><path d="M22 14v12q0 10-10 10T3 26l-2 1 4-10 8 8-4 1q0 5 4 5t4-6V14z" fill="#cfd8ee"/><circle cx="21" cy="11" r="5" fill="none" stroke="#cfd8ee" stroke-width="4"/>`,
  s: `<path d="M9 7h23v26H9z" fill="${color.label}"/><rect x="4" y="3" width="32" height="8" rx="4" fill="${color.stickLow}"/><rect x="4" y="29" width="32" height="8" rx="4" fill="${color.stickLow}"/><path d="M13 17h13m-5-4l5 4-5 4M28 24H15m5-4l-5 4 5 4" fill="none" stroke="#3566f5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
};

/** The white sign on a marked tile, so an attack can be read without colour. */
export const GLYPH: Readonly<Record<Kind, string>> = {
  r: '<path d="M2 3h20l-4 13-4-9h-4L6 16z"/>',
  b: '<path d="M2 3h20l-4 13-4-9h-4L6 16z"/>',
  s: '<path d="M2 3h20l-4 13-4-9h-4L6 16z"/>',
  a: '<path d="M2 9h11V3l9 9-9 9v-6H2z"/>',
  t: '<path d="M3 18L13 8l-1-4 6-3 5 5-3 6-4-1L6 21z"/>',
  w: '<path d="M12 23Q2 19 6 9q2 3 3 1 0-6 5-9 0 6 4 9 4 9-6 13z"/>',
};

/** A small picture for a rule card: one thing on a floor stone. */
export function card(art: string, box = '-6 -14 112 116'): string {
  return `<svg viewBox="${box}" aria-hidden="true">${art}</svg>`;
}
