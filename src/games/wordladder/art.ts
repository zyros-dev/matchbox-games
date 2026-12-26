/** The drawings, as SVG strings. */
import { flame } from '../../components/flame.ts';
import { color, LIQUIDS } from '../../theme.ts';

const red = LIQUIDS[0].hex;

/** A matchstick person: wooden body and limbs, a red match head with a small flame. */
export function climber(): string {
  const limb = (d: string): string =>
    `<path d="${d}" fill="none" stroke="${color.stickLow}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${color.stick}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg viewBox="0 0 40 64" aria-hidden="true">
    ${limb('M19 46L13 61M21 46L28 61')}
    ${limb('M19 30L7 37L5 30M21 30L33 24L35 14')}
    <rect x="15.5" y="20" width="9" height="29" rx="4" fill="${color.stick}"/><rect x="21" y="20" width="3.5" height="29" rx="1.7" fill="${color.stickLow}"/>
    <ellipse cx="20" cy="17" rx="11.5" ry="12.5" fill="${red}"/><ellipse cx="15.5" cy="12" rx="3.6" ry="2.6" fill="#fff" opacity="0.45" transform="rotate(-35 15.5 12)"/>
    <circle cx="16" cy="18" r="2" fill="${color.glowInk}"/><circle cx="25" cy="18" r="2" fill="${color.glowInk}"/><path d="M17 23q3.500 3 7 0" fill="none" stroke="${color.glowInk}" stroke-width="2" stroke-linecap="round"/>
  </svg><span class="wl-fire">${flame()}</span>`;
}

/** A paper wasp nest, for blocked words. */
export function nest(): string {
  return `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 2C5 3 3 12 4 18c1 5 5 8 10 8s9-3 10-8c1-6-1-15-10-16z" fill="${color.stickLow}"/><path d="M6 9q8-4 16 0M4.5 15q9.500-4 19 0M5.500 21q8.500-3.500 17 0" fill="none" stroke="${color.stick}" stroke-width="3" stroke-linecap="round"/><ellipse cx="14" cy="21" rx="3.500" ry="3" fill="${color.woodLow}"/></svg>`;
}

const tile = (x: number, y: number, letter: string, lit = false): string =>
  `<rect x="${x}" y="${y}" width="38" height="40" rx="9" fill="${lit ? color.glowLow : color.stickLow}"/><rect x="${x}" y="${y}" width="38" height="35" rx="9" fill="${lit ? color.glowTop : color.label}"/><text x="${x + 19}" y="${y + 27}" text-anchor="middle" font-size="27" font-weight="900" fill="${color.glowInk}">${letter}</text>`;

/** The basic rule: one letter changes on each rung. */
export function climbArt(): string {
  const rung = (y: number): string => `<rect x="44" y="${y}" width="172" height="8" rx="4" fill="${color.wood}"/>`;
  return `<svg viewBox="0 0 260 124" aria-hidden="true"><path d="M52 2L40 122M208 2L220 122" stroke="${color.wood}" stroke-width="10" stroke-linecap="round"/>
    ${rung(52)}${rung(108)}
    ${['B', 'A', 'T'].map((c, i) => tile(68 + i * 42, 68, c)).join('')}
    ${['C', 'A', 'T'].map((c, i) => tile(68 + i * 42, 12, c, i === 0)).join('')}
  </svg>`;
}

/** A nest keeps a word off the ladder. */
export function nestArt(): string {
  return `<svg viewBox="0 0 260 90" aria-hidden="true"><g transform="translate(20 14) scale(2.200)">${nest().replace(/<\/?svg[^>]*>/g, '')}</g>
    ${['W', 'I', 'G'].map((c, i) => tile(106 + i * 42, 24, c)).join('')}
    <path d="M100 68L232 20" stroke="${red}" stroke-width="8" stroke-linecap="round"/></svg>`;
}
