/** The drawings: guests, chairs, cake, punch, candles and the marks on the place cards. */
import { color } from '../../theme.ts';
import { mix } from '../../lib/util.ts';
import type { Mood, Status } from './rules.ts';

const INK = '#2a1018';

interface Look {
  readonly skin: string;
  readonly shirt: string;
  /** Behind the head. */
  readonly back?: string;
  /** Over the head, under the eyes. */
  readonly front: string;
  /** Over the eyes, for glasses. */
  readonly glasses?: string;
  /** Over the mouth. The mouth is then drawn on top of the beard. */
  readonly beard?: string;
}

const circle = (x: number, y: number, r: number, fill: string): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const path = (d: string, fill: string): string => `<path d="${d}" fill="${fill}"/>`;
const line = (d: string, stroke: string, width: number): string =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** A cap of hair over the top of the head. */
const cap = (fill: string): string => path('M9 25C7 0 41 0 39 25C36 16 31 14 24 14S12 16 9 25Z', fill);
const beard = (fill: string): string => path('M10 27C10 49 38 49 38 27C33 33 15 33 10 27Z', fill);

const GUESTS: Readonly<Record<string, Look>> = {
  Dot: {
    skin: '#f7d0b2',
    shirt: '#9447f2',
    back: circle(24, 7, 7, '#e9e4f0'),
    front: cap('#e9e4f0'),
    glasses: line('M14 26a5 5 0 1 0 10 0a5 5 0 1 0-10 0M24 26a5 5 0 1 0 10 0a5 5 0 1 0-10 0', '#6b3fb0', 2.2),
  },
  Otto: {
    skin: '#f3bf98',
    shirt: '#3566f5',
    front:
      path('M9.5 28C7 20 9 15 13 13l1 12ZM38.5 28C41 20 39 15 35 13l-1 12Z', '#7a5338') +
      `<ellipse cx="20" cy="15" rx="4.500" ry="2.500" fill="#fff" opacity=".45"/>`,
    beard: path('M14 32q5-6 10-2q5-4 10 2q-5 4-10 1q-5 3-10-1Z', '#7a5338'),
  },
  Bea: {
    skin: '#b0704a',
    shirt: '#ff8cc0',
    back: circle(9, 17, 8, '#35201a') + circle(39, 17, 8, '#35201a'),
    front:
      path('M9 24C8 2 40 2 39 24C33 15 26 14 24 11C21 18 14 17 9 24Z', '#35201a') +
      [13, 19, 25, 31, 36]
        .map((x, i) => circle(x, [13, 9, 8, 9, 13][i] ?? 9, 3, i % 2 ? '#ffc929' : '#fff3e6'))
        .join(''),
  },
  Hugo: {
    skin: '#dd9d6c',
    shirt: '#12b5a2',
    front: path('M9 24C7 1 41 1 39 24C36 14 30 13 24 15S13 17 9 24Z', '#5a2f18'),
    beard: beard('#5a2f18'),
  },
  Nell: {
    skin: '#f9d9c1',
    shirt: '#12b5a2',
    back: path('M10 24Q7 40 11 43H37Q41 40 38 24Z', '#c4602c'),
    front:
      path('M13 16C12-1 36-1 35 16Z', '#ffd347') +
      `<ellipse cx="24" cy="15" rx="22" ry="5.500" fill="#ffd347"/>` +
      path('M13 12q11 4 22 0v4q-11 4-22 0Z', '#e5304c') +
      circle(33, 8, 3.4, '#e5304c') +
      circle(37, 12, 3.4, '#b81f3a'),
  },
  Sven: {
    skin: '#fcdfc8',
    shirt: '#e5304c',
    front: path('M9 26C4 4 24 2 30 7C42 6 42 18 39 26C36 17 33 15 28 14C22 20 14 17 9 26Z', '#ffd75e'),
  },
  Rosa: {
    skin: '#cf8d5e',
    shirt: '#e5304c',
    back: path('M9 22Q4 42 10 45H38Q44 42 39 22Z', '#3a2019'),
    front:
      path('M9 26C6-1 42-1 39 26C31 24 27 19 26 13C22 21 16 24 9 26Z', '#3a2019') +
      circle(9.5, 32, 3, '#ffc929') +
      circle(38.5, 32, 3, '#ffc929'),
  },
  Pip: {
    skin: '#e3a85e',
    shirt: '#c98243',
    front: '',
  },
  Marge: {
    skin: '#f2c6a3',
    shirt: '#6cc72f',
    back: path('M9 22Q6 37 12 38H36Q42 37 39 22Z', '#aab1bf'),
    front: cap('#aab1bf'),
    glasses: line('M13 22h10l-1 6q-4 3-8 0ZM25 22h10l-1 6q-4 3-8 0ZM23 24h2', '#e5304c', 2.4),
  },
  Theo: {
    skin: '#92592f',
    shirt: '#f5701a',
    front:
      cap('#1f1216') +
      line('M8 26C5 0 43 0 40 26', '#ff5a5f', 3.6) +
      `<rect x="4" y="21" width="8" height="13" rx="4" fill="#ff5a5f"/><rect x="36" y="21" width="8" height="13" rx="4" fill="#ff5a5f"/>`,
  },
  Wren: {
    skin: '#eebd91',
    shirt: '#f5701a',
    back: path('M8 20V35H18V20ZM30 20V35H40V20Z', '#231a2a'),
    front:
      path('M8 27C5-1 43-1 40 27L36 19Q24 15 12 19Z', '#231a2a') +
      `<rect x="15" y="39" width="18" height="9" rx="3" fill="#3b3346"/><circle cx="24" cy="43.500" r="3.400" fill="#9fd4ff" stroke="#fff" stroke-width="1.400"/>`,
  },
  Klaus: {
    skin: '#f5c3a3',
    shirt: '#6cc72f',
    front:
      path('M11 16C10-1 38-1 37 16Z', '#2f8f4e') +
      `<rect x="7" y="13" width="34" height="5" rx="2.500" fill="#1f6a39"/>` +
      path('M32 11q9-4 7-11q-9 2-10 11Z', '#fff3e6'),
    beard: beard('#d9581d'),
  },
  Ines: {
    skin: '#86502f',
    shirt: '#3566f5',
    back: circle(36, 11, 8.5, '#2a1712'),
    front:
      path('M9 26C6 0 42 0 39 26C36 14 28 13 24 14S13 17 9 26Z', '#2a1712') +
      circle(11, 14, 3.4, '#ff8cc0') +
      circle(16, 9.5, 3.4, '#ff8cc0') +
      circle(10.5, 8.5, 3, '#fff3e6'),
  },
  Amos: {
    skin: '#955f3d',
    shirt: '#93583a',
    front: path('M9 18C9 1 38 1 40 18Q28 14 9 18Z', '#a8b065') + path('M8 17q12-4 24 0l-2 3q-11-3-20 0Z', '#79803f'),
    beard: beard('#f4efe8'),
  },
  Lulu: {
    skin: '#754630',
    shirt: '#ffc929',
    back: circle(24, 19, 20, '#24140f'),
    front:
      path('M10 18q14-9 28 0v-5q-14-9-28 0Z', '#ff5c97') + circle(9, 33, 3, '#ffc929') + circle(39, 33, 3, '#ffc929'),
  },
  Vera: {
    skin: '#e2ac80',
    shirt: '#8d2a62',
    back: path('M9 22L8 39H18V22ZM30 22V39H40L39 22Z', '#201a22'),
    front: cap('#201a22') + path('M7 18C5-2 43-2 43 14C33 10 18 11 7 18Z', '#e5304c') + circle(27, 3.5, 2.6, '#b81f3a'),
  },
};

function eyes(m: Mood): string {
  if (m === 'good') return line('M15 27q3.5-5 7 0M26 27q3.5-5 7 0', INK, 2.8);
  const dots = circle(18.5, 26, 2.6, INK) + circle(29.5, 26, 2.6, INK);
  if (m === 'calm') return dots + circle(19.4, 25, 0.9, '#fff') + circle(30.4, 25, 0.9, '#fff');
  return dots + line('M14.500 20l8 3M33.500 20l-8 3', INK, 2.4);
}

function mouth(m: Mood, on: string): string {
  if (m === 'good')
    return (
      path('M17.500 31.500h13q-1 8-6.500 8t-6.500-8Z', '#8a1c33') + path('M21 37q3-2.500 6 0q-3 3-6 0Z', '#ff8c9c')
    );
  return line(m === 'bad' ? 'M19.500 37q4.500-5 9 0' : 'M20 33q4 3.500 8 0', on, 2.6);
}

const cheeks = (m: Mood): string =>
  m === 'good' ? circle(13, 31, 3, '#ff6b7d" opacity=".55') + circle(35, 31, 3, '#ff6b7d" opacity=".55') : '';

function dog(m: Mood): string {
  return (
    path('M10 48q0-13 14-13t14 13Z', '#c98243') +
    path('M13 20Q1 14 7 1q10 1 14 11ZM35 20Q47 14 41 1q-10 1-14 11Z', '#8d4f26') +
    `<ellipse cx="24" cy="25" rx="15" ry="14.500" fill="#e8ad64"/>` +
    path('M21.500 11h5q0 10 6 15q3 13-8.500 13t-8.500-13q6-5 6-15Z', '#fff3e0') +
    eyes(m) +
    path('M20 30h8q0 4.500-4 4.500t-4-4.500Z', INK) +
    (m === 'good'
      ? path('M21 36h6v4q-3 4-6 0Z', '#ff6b86')
      : m === 'bad'
        ? line('M19.500 39q4.500-4 9 0', INK, 2.2)
        : '') +
    path('M24 43l-10-5v10ZM24 43l10-5v10Z', '#3566f5') +
    circle(24, 43, 3, '#ffc929')
  );
}

/** A guest's head and shoulders in a 48 unit square. */
export function face(name: string, m: Mood = 'calm'): string {
  const look = GUESTS[name];
  let body = '';
  if (name === 'Pip') body = dog(m);
  else if (look)
    body =
      (look.back ?? '') +
      path('M7 48q0-12 12-12h10q12 0 12 12Z', look.shirt) +
      path('M31 36q10 1 10 12h-8q1-7-2-12Z', mix(look.shirt, color.shadow, 0.28)) +
      circle(24, 25, 15.5, look.skin) +
      cheeks(m) +
      look.front +
      eyes(m) +
      (look.glasses ?? '') +
      // Beards are drawn under the mouth, which turns light on a dark beard.
      (look.beard ?? '') +
      mouth(m, look.beard !== undefined && name !== 'Otto' && name !== 'Amos' ? '#fff3e6' : INK);
  return `<svg viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
}

/** Chair cushions. Pink is by the cake and orange is by the punch. */
export const CUSHION = { cake: '#ff8cc0', punch: '#f5701a', plain: '#a2566a' } as const;

/** A chair seen from above. The back is at the top for the far side of the table, at the bottom for the near side. */
export function chair(cushion: string, far: boolean): string {
  const dark = mix(cushion, color.shadow, 0.4);
  const arm = (x: number): string =>
    `<rect x="${x}" y="12" width="7" height="28" rx="3.500" fill="#9c5450"/><rect x="${x + 1.5}" y="14" width="4" height="20" rx="2" fill="${color.woodLight}" opacity=".75"/>`;
  const seat = `<rect x="6" y="9" width="36" height="37" rx="11" fill="${dark}"/><rect x="6" y="6" width="36" height="36" rx="11" fill="${cushion}"/><rect x="11" y="11" width="26" height="26" rx="8" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2"/>`;
  const back =
    `<rect x="2" y="1" width="44" height="12" rx="6" fill="#7a3a42"/><rect x="2" y="0" width="44" height="10" rx="5" fill="#b86a5c"/><rect x="7" y="2" width="34" height="2.500" rx="1.250" fill="${color.woodLight}"/>` +
    `<circle cx="13" cy="6.500" r="1.600" fill="#7a3a42"/><circle cx="24" cy="6.500" r="1.600" fill="#7a3a42"/><circle cx="35" cy="6.500" r="1.600" fill="#7a3a42"/>`;
  const flip = far ? '' : ' transform="matrix(1 0 0 -1 0 48)"';
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><g${flip}>${arm(0)}${arm(41)}${seat}${back}</g></svg>`;
}

/** Three tiers, pink icing and cherries, in a 40 unit square. */
export const CAKE =
  `<ellipse cx="20" cy="35" rx="19" ry="4.500" fill="${color.stickLow}"/><ellipse cx="20" cy="33.500" rx="19" ry="4.500" fill="${color.stick}"/>` +
  `<rect x="5" y="23" width="30" height="11" rx="3" fill="#fff3e6"/><rect x="10" y="14" width="20" height="10" rx="3" fill="#fff3e6"/><rect x="14.500" y="7" width="11" height="8" rx="3" fill="#fff3e6"/>` +
  path('M5 24h30v3q-3 4-6 0q-3 5-6 0q-3 4-6 0q-3 5-6 0q-3 4-6 0Z', '#ff6fae') +
  path('M10 15h20v3q-2.500 4-5 0q-2.500 4-5 0q-2.500 4-5 0q-2.500 4-5 0Z', '#ff6fae') +
  path('M14.500 8h11v2.500q-2 3.500-3.700 0q-1.800 3.500-3.600 0q-1.700 3-3.700 0Z', '#ff6fae') +
  circle(20, 5.5, 3.6, '#e5304c') +
  circle(19, 4.4, 1, '#fff') +
  circle(12, 30, 1.8, '#e5304c') +
  circle(20, 30, 1.8, '#e5304c') +
  circle(28, 30, 1.8, '#e5304c');

/** A glass bowl of punch with a ladle. */
export const PUNCH =
  `<ellipse cx="19" cy="36" rx="11" ry="3.500" fill="#bcd3ee"/>` +
  path('M2 15q0 21 17 21t17-21Z', '#cfe4ff') +
  path('M5 19q2 14 14 14t14-14Z', '#ff8a1f') +
  `<ellipse cx="19" cy="17" rx="17" ry="5" fill="#cfe4ff"/><ellipse cx="19" cy="17.500" rx="14.500" ry="3.600" fill="#ffc259"/>` +
  circle(12, 17.5, 3, '#ffdf4d') +
  circle(22, 18.5, 2.6, '#e5304c') +
  line('M24 17L35 3q4-1 4 3', '#fbe9d6', 3.2) +
  line('M7 22q1 6 5 9', '#fff', 2.4);

export const picture = (inner: string): string => `<svg viewBox="0 0 40 40" aria-hidden="true">${inner}</svg>`;

/** A candle in a brass dish. The flame and its glow show only when the holder has the class `lit`. */
export const CANDLE =
  `<svg viewBox="0 0 24 40" aria-hidden="true">` +
  `<g class="glow"><circle cx="12" cy="9" r="17" fill="url(#halo)"/></g>` +
  `<ellipse cx="12" cy="36" rx="10" ry="4" fill="${color.stickLow}"/><ellipse cx="12" cy="34.500" rx="10" ry="3.500" fill="${color.stick}"/>` +
  `<rect x="7" y="17" width="10" height="18" rx="3" fill="#fbe9d6"/><rect x="13" y="18" width="4" height="16" rx="2" fill="#d9bfae"/>` +
  line('M12 17v-4', INK, 2) +
  `<g class="fl">${path('M12.500 0C19 7 19 9 18 12q-1.500 4-6 4t-6-4c-1-5 4-6 6.500-12Z', '#ff7a22')}${path('M12 7q4 4 3 6.500q-1 2-3 2t-3-2q0-3 3-6.500Z', '#ffd257')}</g></svg>`;

/** Glow behind a flame. Put it in the page once. */
export const HALO = `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs><radialGradient id="halo"><stop offset="0" stop-color="#ffb23c" stop-opacity=".75"/><stop offset="1" stop-color="#ff8a2e" stop-opacity="0"/></radialGradient></defs></svg>`;

const STROKES: Readonly<Record<Status | 'lock', string>> = {
  ok: line('M3 8.500l3.500 3.500L13 4.500', 'currentColor', 3.2),
  bad: line('M4 4l8 8M12 4l-8 8', 'currentColor', 3.2),
  wait: `<circle cx="8" cy="8" r="4.800" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2.300"/>`,
  lock: `${line('M5 8V5.500a3 3 0 016 0V8', 'currentColor', 2.2)}<rect x="2.500" y="7" width="11" height="8" rx="2" fill="currentColor"/>`,
};

export const mark = (name: Status | 'lock'): string =>
  `<svg viewBox="0 0 16 16" aria-hidden="true">${STROKES[name]}</svg>`;

export const SUN =
  `<svg viewBox="0 0 20 20" aria-hidden="true">${circle(10, 10, 4.5, '#ffd257')}` +
  line(
    'M10 1.500v2M10 16.500v2M1.500 10h2M16.500 10h2M4 4l1.500 1.500M14.500 14.500L16 16M16 4l-1.500 1.500M5.500 14.500L4 16',
    '#ffd257',
    2,
  ) +
  `</svg>`;

export const LEAF = `<svg viewBox="0 0 20 20" aria-hidden="true">${path('M2 18C0 6 8 1 19 2c0 12-6 19-17 16Z', '#6cc72f')}${line('M3 17L13 7', '#3d7d1c', 2)}</svg>`;
