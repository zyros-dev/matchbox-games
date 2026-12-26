/** The light on the squares a held thing would fill, or a red mark where it may not go. */
import { color, LIQUIDS } from '../../theme.ts';
import type { View } from './layout.ts';
import type { Cell } from './rules.ts';

const RED = LIQUIDS[0].hex;

export function glow(g: Element, v: View, cells: readonly Cell[], legal: boolean): void {
  const key = `${cells.join(' ')} ${legal}`;
  if (g.getAttribute('data-at') === key) return;
  g.setAttribute('data-at', key);
  g.classList.toggle('no', !legal);
  g.innerHTML = cells
    .map(([a, b]) => {
      const s = `x="${v.gx + a * v.c + 1}" y="${v.gy + b * v.c + 1}" width="${v.c - 2}" height="${v.c - 2}" rx="${v.c * 0.22}"`;
      return legal
        ? `<rect ${s} fill="${color.glow}" fill-opacity="0.75" stroke="${color.glowTop}" stroke-width="3"/>`
        : `<rect ${s} fill="${RED}" fill-opacity="0.5" stroke="${color.cream}" stroke-width="3" stroke-dasharray="6 5"/>`;
    })
    .join('');
}
