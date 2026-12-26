/** The drawings: glass marbles, stamp signs and the pictures on the rule cards. */
import { color, LIQUIDS } from '../../theme.ts';
import { at, mix } from '../../lib/util.ts';
import { SIGN, type Op } from './rules.ts';

/** Which liquid color the marble in each place wears. Amber stays for picked things. */
const WORN = [0, 1, 3, 6, 7, 4, 5] as const;

export const marbleColor = (id: number): string => at(LIQUIDS, at(WORN, id % WORN.length)).hex;

/** Gradients shared by every marble. Put it in the page once. */
export function glass(): string {
  const balls = WORN.map((_, i) => {
    const hex = marbleColor(i);
    return `<radialGradient id="glass${i}" cx="0.5" cy="0.28" r="0.78">
      <stop offset="0" stop-color="${mix(hex, '#ffffff', 0.38)}"/><stop offset="0.48" stop-color="${hex}"/>
      <stop offset="1" stop-color="${mix(hex, color.shadow, 0.42)}"/></radialGradient>`;
  });
  return `<svg class="defs" width="0" height="0" aria-hidden="true"><defs>${balls.join('')}</defs></svg>`;
}

function marbleParts(id: number, value: number): string {
  const i = id % WORN.length;
  const hex = marbleColor(i);
  const digits = String(value).length;
  const size = digits < 2 ? 54 : digits < 3 ? 48 : digits < 4 ? 36 : 29;
  return `<circle cy="4" r="46" fill="${mix(hex, color.shadow, 0.55)}"/>
    <circle cy="-1" r="46" fill="url(#glass${i})"/>
    <path fill="${mix(hex, '#ffffff', 0.55)}" opacity="0.34" d="M-37 8C-22 34 18 40 37 14C30 34 8 31 -8 24C-20 19 -30 13 -37 8Z"/>
    <path fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.4" d="M-19 36Q0 44 19 36"/>
    <ellipse cx="-19" cy="-29" rx="13" ry="8" fill="#fff" opacity="0.7" transform="rotate(-32 -19 -29)"/>
    <text class="num" y="${size * 0.35}" font-size="${size}" fill="#fff" stroke="${mix(hex, color.shadow, 0.66)}">${value}</text>`;
}

export function marbleArt(id: number, value: number): string {
  return `<svg class="ball" viewBox="-50 -50 100 100" aria-hidden="true">${marbleParts(id, value)}<circle class="ring" cy="-1" r="49"/></svg>`;
}

const GLYPH: Readonly<Record<Op, string>> = {
  '+': 'M0 -9V9M-9 0H9',
  '-': 'M-9 0H9',
  '*': 'M-7 -7L7 7M7 -7L-7 7',
  '/': 'M-9 0H9M0 -8.500v.01M0 8.500v.01',
};

export function signArt(op: Op): string {
  return `<svg class="sign" viewBox="-13 -13 26 26" aria-hidden="true"><path d="${GLYPH[op]}"/></svg>`;
}

/** Two marbles, a stamp and the marble they make. */
export function lessonArt(op: Op, a: number, b: number, made: number): string {
  const marble = (x: number, r: number, id: number, v: number): string =>
    `<g transform="translate(${x} 0) scale(${r / 46})">${marbleParts(id, v)}</g>`;
  return `<svg viewBox="0 -48 320 96" role="img" aria-label="${a} ${SIGN[op]} ${b} = ${made}">
    ${marble(40, 34, 0, a)}
    <g transform="translate(98 0)"><circle cy="3" r="17" fill="${color.glowEdge}"/><circle r="17" fill="${color.glow}"/><path d="${GLYPH[op]}" fill="none" stroke="${color.glowInk}" stroke-width="4.5" stroke-linecap="round"/></g>
    ${marble(156, 34, 1, b)}
    <path d="M208 0H228M220 -8L229 0L220 8" fill="none" stroke="${color.cream}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    ${marble(276, 40, 3, made)}
  </svg>`;
}
