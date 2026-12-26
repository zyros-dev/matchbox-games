/** The island's tiles and little models, as SVG strings. Light comes from above. */
import type { Space } from './rules.ts';

/** Half width, half height and row step of a space, and the height of its foot. */
export const HW = 43.3;
export const HH = 40;
export const ROW = 60;
export const FOOT = 13;

/** Center of the neighbor on each side, from this space. */
export const SIDES: readonly (readonly [number, number])[] = [
  [HW * 2, 0],
  [HW, ROW],
  [-HW, ROW],
  [-HW * 2, 0],
  [-HW, -ROW],
  [HW, -ROW],
];

/** A six sided tile with round corners, `m` smaller than the space. */
export function hex(m = 0, round = 9): string {
  const w = HW - m;
  const h = HH - m;
  const points = [
    [0, -h],
    [w, -h / 2],
    [w, h / 2],
    [0, h],
    [-w, h / 2],
    [-w, -h / 2],
  ] as const;
  const toward = (a: readonly [number, number], b: readonly [number, number]): string => {
    const d = Math.min(0.45, round / Math.hypot(b[0] - a[0], b[1] - a[1]));
    return `${(a[0] + (b[0] - a[0]) * d).toFixed(1)} ${(a[1] + (b[1] - a[1]) * d).toFixed(1)}`;
  };
  const corners = points.map((p, i) => {
    const before = points[(i + 5) % 6] ?? p;
    const after = points[(i + 1) % 6] ?? p;
    return `${i ? 'L' : 'M'}${toward(p, before)}Q${p[0]} ${p[1]} ${toward(p, after)}`;
  });
  return corners.join('') + 'Z';
}

const path = (d: string, fill: string, more = ''): string => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d: string, color: string, width: number, more = ''): string =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const dot = (x: number, y: number, r: number, fill: string, more = ''): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const at = (x: number, y: number, s: number, body: string): string =>
  `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
const shade = (x: number, y: number, rx: number, ry: number): string =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#0a020e" opacity=".28"/>`;
/** A lit window with a warm halo. */
const window_ = (x: number, y: number, w: number, h: number): string =>
  `<rect x="${x - 2.5}" y="${y - 2.5}" width="${w + 5}" height="${h + 5}" rx="4" fill="#ffc34d" opacity=".32"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" fill="#ffdc6e"/>`;

const tree =
  shade(3, 1, 13, 4) +
  path('M-2.5 2L-2-8H2L2.500 2Z', '#7a4a30') +
  dot(0, -15, 12, '#1f6b3a') +
  dot(-2, -17, 10, '#36a048') +
  dot(-5, -21, 4, '#8ad65c');
const pine =
  shade(3, 1, 11, 3.5) +
  path('M-2 2V-5H2V2Z', '#7a4a30') +
  path('M0-34L11-16H6L13-3Q0 3-13-3L-6-16H-11Z', '#17583f') +
  path('M0-34L0 0Q-7 0-13-3L-6-16H-11Z', '#2b8558');

const house = (roof: string, roofLight: string): string =>
  shade(3, 1, 17, 4) +
  path('M-12 0V-14H12V0Q0 3-12 0Z', '#ffe9cf') +
  path('M2-14H12V0L2 1.500Z', '#e0bb98') +
  path('M-16-12L-1-27Q0-28 1-27L16-12Q17-10 14-10H-14Q-17-10-16-12Z', roof) +
  line('M-13-13L0-25', roofLight, 2.5) +
  window_(-8, -8, 6, 6) +
  path('M3 1V-6Q6-9 9-6V1Z', '#7a3b36');

const sheaf =
  shade(2, 2, 9, 3) +
  path('M-7 2Q-2-5-4-9L-10-17Q0-23 10-17L4-9Q2-5 7 2Q0 5-7 2Z', '#ffe38a') +
  path('M1 3Q1-7 3-9L10-17Q6-20 3-20L1-9Z', '#f0bc3c') +
  line('M-4-9H4', '#a5551a', 3);

const sheep =
  shade(1, 1, 11, 3) +
  line('M-5-3V1M4-3V1', '#3a2030', 3) +
  dot(-5, -8, 6, '#fff6ec') +
  dot(2, -10, 7, '#fff6ec') +
  dot(3, -6, 6, '#fff6ec') +
  dot(-2, -5, 6, '#e9d8d2') +
  `<ellipse cx="10" cy="-10" rx="5" ry="6" fill="#3a2030"/>` +
  dot(11, -12, 1.3, '#fff') +
  line('M6-15L3-14', '#3a2030', 3);

const stall = (stripe: string): string =>
  shade(3, 2, 17, 4) +
  line('M-13 0V-16M13 0V-16', '#6b3a28', 3) +
  path('M-14-7H14V1Q0 4-14 1Z', '#b9713f') +
  dot(-8, -9, 4, '#ff8a1f') +
  dot(0, -9, 4, '#e5304c') +
  dot(8, -9, 4, '#8fd13f') +
  path(
    'M-12-27H12L17-15Q14.200-11 11.300-15Q8.500-11 5.700-15Q2.800-11 0-15Q-2.800-11-5.700-15Q-8.500-11-11.300-15Q-14.200-11-17-15Z',
    '#fff0e0',
  ) +
  path('M-12-27H-6L-5.700-15Q-8.500-11-11.300-15ZM0-27H6L11.300-15Q8.500-11 5.700-15Z', stripe);

const block =
  shade(5, 4, 11, 3) +
  path('M-9-7L2-3V7L-9 3Z', '#d9d2e2') +
  path('M2-3L11-8V2L2 7Z', '#8d84a0') +
  path('M-9-7L0-12L11-8L2-3Z', '#f6f1fa');

/** Ground color, then the darker foot. */
const GROUND: Readonly<Record<Space, readonly [string, string]>> = {
  '': ['#4f7f68', '#24483f'],
  G: ['#5cae4e', '#2a5c33'],
  F: ['#f0ac2c', '#a8621a'],
  V: ['#d99a6c', '#8c4f3a'],
  M: ['#8cc454', '#4a7a32'],
  H: ['#2ea6c4', '#15617c'],
  Q: ['#a79bb4', '#635775'],
  P: ['#a0d653', '#59892c'],
  L: ['#7488b0', '#3f4c72'],
  K: ['#eec08e', '#a06a45'],
  '^': ['#857897', '#4b4060'],
};

const MODEL: Readonly<Record<Space, () => string>> = {
  '': () =>
    path(hex(9, 8), '#0a020e', 'opacity=".2"') +
    line('M-20 12l2-6 3 6M15-10l3-6 2 6M14 18l2-4 2 4', '#8fbd8f', 3, 'opacity=".65"'),
  G: () => at(-16, -3, 0.95, tree) + at(13, -9, 1, pine) + at(-2, 26, 1.05, tree) + at(23, 16, 0.8, pine),
  F: () =>
    line('M-34-6L-6-28M-36 9L18-30M-30 20L32-22M-16 27L36-8M4 30L34 10', '#ffd45a', 4.5) +
    at(-15, 4, 1.05, sheaf) +
    at(15, -6, 0.95, sheaf) +
    at(7, 26, 1.1, sheaf),
  V: () =>
    path('M-30 16Q0 0 26-14L32-8Q6 8-20 22Z', '#f0c597') +
    at(-15, -3, 0.95, house('#c8324c', '#ff7a80')) +
    at(17, 3, 0.85, house('#2f62c4', '#7fa8ff')) +
    at(-4, 27, 1.1, house('#d9481f', '#ff9a5c')),
  M: () =>
    shade(5, 24, 21, 6) +
    path('M-15 22L-10-19H10L15 22Q0 29-15 22Z', '#fff0e0') +
    path('M3 25V-19H10L15 22Q10 25 3 25Z', '#d6b7ae') +
    window_(-5, -2, 7, 8) +
    path('M-5 25V17Q0 11 5 17V25Z', '#7a3b36') +
    path('M-14-18Q-11-37 0-37T14-18Q0-12-14-18Z', '#c8324c') +
    line('M-9-24Q-7-32-1-33', '#ff7a80', 3) +
    `<g transform="translate(0 -20)"><g class="sails">${[38, 128, 218, 308]
      .map(
        (a) =>
          `<g transform="rotate(${a})">${line('M0 0H31', '#6b3a28', 3.5)}${path('M9 2H31V13H11Z', '#fff6e6', 'stroke="#6b3a28" stroke-width="2" stroke-linejoin="round"')}</g>`,
      )
      .join('')}</g>${dot(0, 0, 4.5, '#6b3a28')}</g>`,
  H: () =>
    line('M-32 26q6 5 12 0M12 28q6 5 12 0M22-4q5 4 10 0', '#a5e6f0', 3, 'opacity=".8"') +
    path('M-38-19L0-37L38-19V-7Q20-14 6-12L-38 2Z', '#d99a6c') +
    at(-16, -10, 0.82, house('#c8324c', '#ff7a80')) +
    path('M6-14L18-16L22 13L10 15Z', '#c98a50') +
    line('M8-6L19-8M9 2L20 0M10 9L21 7', '#8a5230', 2) +
    line('M11 15V21M21 13V19', '#6b3a28', 3.5) +
    line('M29-9V-25', '#3a2030', 3) +
    dot(29, -27, 8, '#ffc34d', 'opacity=".35"') +
    dot(29, -27, 4, '#ffdc6e') +
    line('M-12 15V-13', '#6b3a28', 3) +
    path('M-10-13Q9-1 9 11H-10Z', '#fff6e6') +
    path('M-14-8L-26 11H-14Z', '#ffc9bd') +
    path('M-30 14H12Q8 28-4 28H-18Q-27 26-30 14Z', '#e5304c') +
    line('M-28 17H9', '#ffd9c2', 3),
  Q: () =>
    path('M-36-12L-20-30L-6-24L8-33L33-17L22-4L-4-10L-24 0Z', '#6d6184') +
    path('M-36-12L-20-30L-24 0ZM-6-24L8-33L-4-10Z', '#cfc6dc') +
    line('M-23 14L-9-31L5 14M-9-31L20-24', '#8a4a2c', 4.5) +
    line('M20-24V-8', '#3a2030', 2) +
    at(20, -3, 0.72, block) +
    at(-19, 17, 1, block) +
    at(12, 19, 1.15, block),
  P: () =>
    line('M-35-10L-2-29L35-10M-35-18L-2-37L35-18', '#c98a50', 3.5) +
    line('M-35-6V-22M-18-15V-31M-2-25V-41M17-15V-31M35-6V-22', '#8a5230', 4.5) +
    line('M-28 12l2-6 3 6M26 5l2-6 3 6', '#5f9a2c', 3) +
    at(-13, 6, 1.1, sheep) +
    at(16, 14, 0.95, `<g transform="scale(-1 1)">${sheep}</g>`) +
    at(-3, 28, 0.95, sheep),
  L: () =>
    shade(8, 24, 24, 7) +
    path('M-31 22L-22 8L-8 5L18 6L30 14L33 23L18 32H-18Z', '#4d4a70') +
    path('M-31 22L-22 8L-8 5L-4 18L-12 31H-18Z', '#aab2d0') +
    path('M0-36L-38-48V-24ZM0-36L38-48V-24Z', '#ffdc6e', 'opacity=".26"') +
    path('M-13 20L-8-27H8L13 20Q0 27-13 20Z', '#fff0e0') +
    path('M-10-6L-9-16H9L10-6Q0-2-10-6ZM-12 12L-11 3Q0 7 11 3L12 12Q0 17-12 12Z', '#e5304c') +
    path('M3 23V-27H8L13 20Q9 23 3 23Z', '#2c0f30', 'opacity=".2"') +
    line('M-12-27H12', '#3a2030', 4.5) +
    dot(0, -36, 15, '#ffc34d', 'opacity=".3"') +
    `<rect x="-7" y="-42" width="14" height="13" rx="2" fill="#ffe680"/>` +
    line('M0-42V-29', '#d9881f', 2) +
    path('M-11-41Q0-59 11-41Z', '#c8324c'),
  K: () =>
    line('M-30-14Q0 2 30-18', '#6b3a28', 1.5) +
    at(-17, -3, 0.95, stall('#e5304c')) +
    at(18, -6, 0.9, stall('#2f8fd0')) +
    at(0, 27, 1.1, stall('#9447f2')) +
    [
      [-4, -5],
      [8, -9],
    ]
      .map(([x = 0, y = 0]) => dot(x, y, 6, '#ffc34d', 'opacity=".35"') + dot(x, y, 3, '#ffdc6e'))
      .join(''),
  '^': () =>
    shade(9, 20, 33, 9) +
    path('M-36 18L-20-12L-13-7L0-44Q2-47 4-43L13-22L19-27L36 14Q20 27 0 28Q-22 27-36 18Z', '#6a5c86') +
    path('M-36 18L-20-12L-13-7L0-44L2-18L-6 27Q-24 26-36 18Z', '#b3a6c9') +
    path('M-10-18L0-44Q2-47 4-43L12-24L6-27L2-18L-3-25Z', '#fff8f4') +
    path('M13-21L19-27L25-13L18-17L15-10Z', '#e6dcee'),
};

/** A whole tile: foot, face, light edge and what stands on it. */
export function tile(kind: Space): string {
  const [face, foot] = GROUND[kind];
  return (
    `<g transform="translate(0 ${FOOT})">${path(hex(1.2), foot)}</g>` +
    path(hex(1.2), face) +
    line(`M${-HW + 5} ${-HH / 2 + 2}L0 ${-HH + 5}L${HW - 5} ${-HH / 2 + 2}`, '#fff', 3, 'opacity=".38"') +
    MODEL[kind]()
  );
}

/** A tile on its own, for the tray and the rule cards. */
export function tileIcon(kind: Space): string {
  return `<svg viewBox="-46 -58 92 114" aria-hidden="true">${tile(kind)}</svg>`;
}

export const signed = (n: number): string => (n > 0 ? `+${n}` : String(n));

/** The number on a space: what the tile would earn there. */
export function badge(n: number): string {
  if (n === 0) return `<text class="zero" y="9">0</text>`;
  return `<g class="badge${n < 0 ? ' minus' : ''}"><rect x="-23" y="-17" width="46" height="34" rx="17"/><text y="10">${signed(n)}</text></g>`;
}

/** The hint's mark on a space. */
export const flag =
  `<path class="ring" d="${hex(3)}"/>` +
  line('M0 12V-34', '#4a1a10', 5) +
  path('M2-35L30-25Q31-24 30-23L2-13Z', '#ffae1a', 'stroke="#4a1a10" stroke-width="2.500" stroke-linejoin="round"');

/** Little picture for a rule card: the new tile between the things it cares about. */
export function lessonArt(kind: Space, near: readonly Space[], n: number): string {
  const [left = '', right] = near;
  const spot = (x: number, y: number, k: Space): string => `<g transform="translate(${x} ${y})">${tile(k)}</g>`;
  return `<svg viewBox="-132 -66 264 138" aria-hidden="true">${spot(-HW * 2, 0, left)}${spot(0, 0, kind)}${right === undefined ? '' : spot(HW * 2, 0, right)}<g class="island-mark" transform="translate(0 46)">${badge(n)}</g></svg>`;
}
