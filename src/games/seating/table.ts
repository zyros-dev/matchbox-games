/** Where everything goes, and the drawing under the chairs: the sunny and shady sides, the table, cake and punch. */
import { color } from '../../theme.ts';
import { CAKE, LEAF, PUNCH, SUN } from './art.ts';

export interface Geo {
  /** Size of a chair. */
  readonly A: number;
  readonly cell: number;
  /** Width of the table's part of the stage. */
  readonly tw: number;
  readonly x0: number;
  /** Top of the far chairs' cell, the table and the near chairs' cell. */
  readonly far: number;
  readonly table: number;
  readonly tableH: number;
  readonly near: number;
  readonly top: number;
  readonly height: number;
}

export const TAG = 19;
const BAND = 16;

const middle = (A: number): number => Math.max(46, Math.min(92, A * 1.2));
const block = (A: number): number => 2 * BAND + 2 * (A + TAG) + middle(A) - 4;

/** The smallest chairs, when that lets every card fit, and when the cards scroll anyway. */
const SMALL = 34;
const PLAIN = 42;

/** Room for the cards: all of them if small chairs allow it, else as many as fit. */
export function roomFor(need: number, H: number): number {
  // On a very short screen the table needs its place more than the cards.
  if (H < 330) return Math.min(need, Math.max(64, H * 0.34)) + 6;
  return need + 6 <= H - block(SMALL) ? need + 6 : H - block(H < 420 ? SMALL : PLAIN);
}

/** The largest chairs that fit `c` across `tw` and leave `rest` pixels below. */
export function measure(tw: number, H: number, c: number, rest: number, wide: boolean): Geo {
  const cell = Math.min(tw >= 600 ? 124 : 100, (tw - 8) / c);
  let A = Math.min(Math.floor(cell - 5), tw >= 600 && H > 420 ? 96 : 74);
  const room = H - rest;
  while (A > SMALL && block(A) > room) A--;
  const height = block(A);
  const spare = Math.max(0, H - height - (wide ? 0 : rest));
  const top = wide ? spare / 2 : Math.min(spare * 0.45, 40);
  const far = top + BAND;
  const table = far + TAG + A - 4;
  const tableH = middle(A);
  return { A, cell, tw, x0: (tw - cell * c) / 2, far, table, tableH, near: table + tableH - 4, top, height };
}

const rect = (x: number, y: number, w: number, h: number, r: number, fill: string, more = ''): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${more}/>`;

const badge = (cx: number, y: number, icon: string, word: string): string =>
  `<svg x="${cx - 31}" y="${y}" width="16" height="16" viewBox="0 0 20 20">${icon}</svg><text x="${cx - 11}" y="${y + 13}" fill="${color.cream}" font-size="14" font-weight="900">${word}</text>`;

export function scenery(g: Geo, c: number): string {
  const { A, cell, tw, x0, table, tableH, top, height } = g;
  const w = cell * c;
  const left = Math.max(2, x0 - 6);
  const wide = Math.min(tw - 2 * left, w + 12);
  const half = table + tableH / 2;
  let out = '';
  // The far side is in the shade of a leafy arbor, the near side in the last of the sun.
  out += rect(left, top, wide, table - top + 14, 22, color.shadow, ' opacity=".45"');
  out += rect(
    left,
    table + tableH - 14,
    wide,
    top + height - table - tableH + 14,
    22,
    color.woodLight,
    ' opacity=".22"',
  );
  for (let i = 0; i < 4; i++) {
    const leaf = (x: number, y: number, turn: number): string =>
      `<path d="M0 0q11-10 24 0q-13 10-24 0Z" fill="${i % 2 ? '#3f8a3a' : '#5aa844'}" transform="translate(${x} ${y}) rotate(${turn})"/>`;
    out += leaf(left + 6 + i * 13, top + 5 + (i % 2) * 5, 20 + i * 24);
    out += leaf(left + wide - 6 - i * 13, top + 5 + (i % 2) * 5, 160 - i * 24);
  }
  out += badge(tw / 2, top + 1, LEAF, 'Shade');
  out += badge(tw / 2 + 6, top + height - 18, SUN, 'Sun');
  // The table: one long board with a light edge and a dark foot.
  out += rect(left, table + 7, wide, tableH, 18, color.shadow, ' opacity=".5"');
  out += rect(left, table + 4, wide, tableH, 18, color.woodLow);
  out += rect(left, table, wide, tableH - 2, 18, color.wood);
  out += rect(left + 14, table + 3, wide - 28, 2.5, 1.25, color.woodLight, ' opacity=".8"');
  // Two seams between the planks.
  for (const at of [0.27, 0.73])
    out += rect(left + 6, table + tableH * at, wide - 12, 2, 1, color.woodLow, ' opacity=".4"');
  // A cream runner down the middle.
  out += rect(x0 + 4, half - 7, w - 8, 14, 5, color.label, ' opacity=".2"');
  const size = Math.min(tableH * 0.78, cell * 0.66, 62);
  const art = (inner: string, x: number): string =>
    `<svg x="${x}" y="${half - size / 2 - 1}" width="${size}" height="${size}" viewBox="0 0 40 40">${inner}</svg>`;
  const lean = Math.max(0, (cell - size) / 2 - 1);
  out += art(CAKE, x0 + cell / 2 - size / 2 - lean);
  out += art(PUNCH, x0 + w - cell / 2 - size / 2 + lean);
  return `<g data-a="${A}">${out}</g>`;
}
