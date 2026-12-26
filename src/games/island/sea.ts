/** The night sea around the island and where the island lies in it. */
import { FOOT, hex, HH, HW, tile } from './art.ts';
import type { Space } from './rules.ts';

/** Scale and shift from island units to pixels. */
export interface View {
  readonly s: number;
  readonly x: number;
  readonly y: number;
}

export type Spots = readonly (readonly [number, number])[];

/** The largest view that shows the whole island in W by H pixels. */
export function fit(spots: Spots, W: number, H: number): View {
  const xs = spots.map((p) => p[0]);
  const ys = spots.map((p) => p[1]);
  const x0 = Math.min(...xs) - HW - 8;
  const x1 = Math.max(...xs) + HW + 8;
  const y0 = Math.min(...ys) - HH - 16;
  const y1 = Math.max(...ys) + HH + FOOT + 8;
  const s = Math.min(W / (x1 - x0), H / (y1 - y0), 1.5);
  return { s, x: W / 2 - ((x0 + x1) / 2) * s, y: H / 2 - ((y0 + y1) / 2) * s };
}

/** Waves, shallows, the tiles, and empty layers for the numbers and for things in the air. */
export function sea(spots: Spots, board: readonly Space[], view: View, W: number, H: number): string {
  let waves = '';
  for (let y = 22, row = 0; y < H - 10; y += 38, row++)
    for (let x = 18 + (row % 2) * 34 + ((row * 23) % 19); x < W - 30; x += 78) {
      const ux = (x - view.x) / view.s;
      const uy = (y - view.y) / view.s;
      if (spots.every(([px, py]) => Math.hypot(px - ux, (py + 8 - uy) * 1.1) > 94))
        waves += `<path d="M${x} ${y}q5-5 10 0q5 5 10 0"/>`;
    }
  const halo = (width: number, color: string): string =>
    spots
      .map(
        ([x, y]) =>
          `<path transform="translate(${x} ${y + FOOT})" d="${hex()}" fill="${color}" stroke="${color}" stroke-width="${width}" stroke-linejoin="round"/>`,
      )
      .join('');
  const land = spots
    .map(
      ([x, y], i) =>
        `<g transform="translate(${x} ${y})"><path d="${hex(1.2)}" fill="#24483f"/><g data-body="${i}">${tile(board[i] ?? '')}</g></g>`,
    )
    .join('');
  return `<g class="waves">${waves}</g><g transform="translate(${view.x} ${view.y}) scale(${view.s})">
    <g>${halo(36, '#14505c')}</g><g>${halo(19, '#1d6b73')}</g><g>${halo(5, '#8fd8d0')}</g>
    <g class="land">${land}</g><g class="island-mark marks"></g><g class="air"></g></g>`;
}
