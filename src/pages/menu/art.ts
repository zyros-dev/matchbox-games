/** Label pictures for the matchboxes, on a 100 x 90 label. Round shapes, a light top edge, no outlines. */
import { mix } from '../../lib/util.ts';

const R = '#e5304c';
const A = '#ffae1a';
const T = '#12b5a2';
const B = '#3566f5';
const V = '#9447f2';
const G = '#5fb82a';
const D = '#4b1c3c';
const W = '#ffffff';
const wood = '#b97d4d';

const dot = (x: number, y: number, r: number, f: string): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
/** A ball with a highlight. */
const ball = (x: number, y: number, r: number, f: string): string =>
  dot(x, y, r, mix(f, '#2a0030', 0.22)) +
  dot(x, y - r * 0.08, r * 0.92, f) +
  `<ellipse cx="${x - r * 0.3}" cy="${y - r * 0.45}" rx="${r * 0.3}" ry="${r * 0.18}" fill="#fff" opacity=".55" transform="rotate(-30 ${x - r * 0.3} ${y - r * 0.45})"/>`;
const flat = (x: number, y: number, w: number, h: number, f: string, r = 4): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
/** A raised block: darker foot, light top edge. */
const block = (x: number, y: number, w: number, h: number, f: string, r = 6): string =>
  flat(x, y, w, h, mix(f, '#2a0030', 0.3), r) +
  flat(x, y, w, h - 4, f, r) +
  flat(x + r, y + 1.6, w - r * 2, 1.8, 'rgba(255,255,255,.5)', 1);
const line = (d: string, s: string, w = 5): string =>
  `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d: string, f: string): string => `<path d="${d}" fill="${f}"/>`;
const letter = (x: number, y: number, s: string, f: string, size = 26): string =>
  `<text x="${x}" y="${y}" font-family="Nunito" font-weight="900" font-size="${size}" fill="${f}" text-anchor="middle">${s}</text>`;
const turn = (angle: number, x: number, y: number, inner: string): string =>
  `<g transform="rotate(${angle} ${x} ${y})">${inner}</g>`;

function flask(x: number, colors: readonly string[]): string {
  const high = 52 / 4;
  const layers = colors
    .map((c, i) => {
      const y = 74 - (i + 1) * high;
      const foot = i === 0 ? `V68q0 6-6 6h-8q-6 0-6-6z` : `v${high + 1}h-20z`;
      return shape(`M${x + 2} ${y}h20${foot}`, c) + flat(x + 2, y, 20, 1.6, 'rgba(255,255,255,.35)', 0);
    })
    .join('');
  return (
    shape(`M${x + 7} 11v7q0 4-4 6-3 2-3 7v37q0 8 8 8h8q8 0 8-8V31q0-5-3-7-4-2-4-6v-7z`, 'rgba(255,255,255,.75)') +
    layers +
    line(`M${x + 7} 11v7q0 4-4 6-3 2-3 7v37q0 8 8 8h8q8 0 8-8V31q0-5-3-7-4-2-4-6v-7`, D, 2.6) +
    flat(x + 4, 8, 16, 5, D, 2.5) +
    line(`M${x + 5.5} 34v26`, 'rgba(255,255,255,.7)', 2.6)
  );
}

export const ART = {
  liquid: flask(9, [B, R, A]) + flask(38, [T, T, V, R]) + flask(67, [A, G]),
  bookshelf:
    block(14, 24, 15, 50, R, 4) +
    block(30, 32, 12, 42, A, 4) +
    block(43, 18, 16, 56, B, 4) +
    turn(13, 70, 74, block(63, 27, 13, 47, T, 4)) +
    flat(18, 34, 7, 3, 'rgba(255,255,255,.7)', 1.5) +
    flat(47, 28, 8, 3, 'rgba(255,255,255,.7)', 1.5) +
    block(7, 73, 86, 10, wood, 4),
  parking:
    block(12, 13, 44, 23, A, 9) +
    flat(24, 17, 19, 12, '#7a4a10', 5) +
    block(63, 11, 24, 48, B, 9) +
    flat(67, 24, 16, 13, '#152a78', 5) +
    block(12, 52, 44, 24, R, 9) +
    flat(24, 56, 19, 13, '#6d1226', 5) +
    line('M66 70h20M79 63l8 7-8 7', D, 5),
  knots:
    line('M14 70C46 74 84 62 74 36S32 12 28 36s24 38 56 36', mix(V, '#2a0030', 0.3), 15) +
    line('M14 68C46 72 84 60 74 34S32 10 28 34s24 38 56 36', V, 13) +
    line('M27 41c1-8 5-14 12-17M55 20c8 2 14 7 16 14', 'rgba(255,255,255,.5)', 3) +
    line('M36 56c6 6 14 11 24 13', mix(V, '#2a0030', 0.3), 15) +
    line('M35 53c6 7 15 12 27 14', V, 13) +
    ball(12, 68, 8, A) +
    ball(88, 70, 8, A),
  trainyard:
    block(16, 38, 50, 28, R, 7) +
    block(56, 16, 28, 50, T, 7) +
    flat(62, 23, 16, 15, '#fff3e6', 4) +
    block(23, 20, 13, 19, D, 4) +
    ball(29, 68, 10, D) +
    ball(50, 68, 10, D) +
    ball(73, 68, 10, D) +
    [29, 50, 73].map((x) => dot(x, 67, 3.4, A)).join('') +
    line('M8 81h84', wood, 4),
  lightbeam:
    line('M7 24L48 60L88 24', 'rgba(255,174,26,.35)', 13) +
    line('M7 24L48 60L88 24', A, 5) +
    block(28, 63, 40, 12, B, 6) +
    ball(12, 26, 11, R) +
    shape('M84 8l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z', A),
  nighttrain:
    ball(76, 21, 11, A) +
    block(4, 38, 78, 32, D, 9) +
    shape('M74 38q18 2 20 20 0 12-8 12H74z', D) +
    [12, 31, 50].map((x) => flat(x, 46, 13, 12, '#ffd257', 4)).join('') +
    shape('M71 46h6q7 3 8 12H71z', '#ffd257') +
    flat(4, 62, 86, 3, V, 1.5) +
    dot(20, 73, 5, V) +
    dot(66, 73, 5, V) +
    line('M8 82h84', wood, 4) +
    dot(20, 18, 2, V) +
    dot(44, 24, 2, V),
  suitcase:
    line('M37 28v-9q0-6 6-6h14q6 0 6 6v9', D, 6) +
    block(12, 27, 76, 50, R, 11) +
    flat(26, 27, 8, 46, '#a81a36', 0) +
    flat(66, 27, 8, 46, '#a81a36', 0) +
    block(40, 40, 20, 17, A, 5) +
    dot(50, 47, 3.2, D),
  terrarium:
    shape('M27 22h46q18 16 16 36-2 22-22 22H33q-20 0-22-22-2-20 16-36z', 'rgba(255,255,255,.8)') +
    shape('M12 61q38-13 76 0-3 19-21 19H33q-18 0-21-19z', wood) +
    shape('M14 68q36-10 72 0-6 12-19 12H33q-13 0-19-12z', '#8a5636') +
    line('M50 62V40', G, 5) +
    shape('M50 48Q28 48 27 30q21 0 23 18z', G) +
    shape('M50 42q2-18 23-18-1 18-23 18z', '#7fd145') +
    line('M27 22h46q18 16 16 36-2 22-22 22H33q-20 0-22-22-2-20 16-36z', D, 2.6) +
    block(24, 11, 52, 11, D, 5) +
    line('M19 44q2-7 7-12', 'rgba(255,255,255,.9)', 3.5),
  seating:
    [0, 60, 120, 180, 240, 300]
      .map((a, i) => {
        const at = (a * Math.PI) / 180;
        return ball(
          Number((50 + 34 * Math.cos(at)).toFixed(1)),
          Number((45 + 32 * Math.sin(at)).toFixed(1)),
          9.5,
          [R, A, T][i % 3] ?? R,
        );
      })
      .join('') +
    ball(50, 46, 21, wood) +
    dot(50, 44, 14, '#fff3e6') +
    dot(50, 44, 8, '#ffd9c0'),
  wordladder:
    line('M30 82L35 8M70 82L65 8', '#8a5636', 7) +
    [18, 40, 62].map((y, i) => block(24, y, 52, 18, [A, T, V][i] ?? A, 6)).join('') +
    letter(38, 32, 'C', D, 15) +
    letter(50, 32, 'A', D, 15) +
    letter(62, 32, 'T', D, 15) +
    letter(38, 54, 'C', W, 15) +
    letter(50, 54, 'O', W, 15) +
    letter(62, 54, 'T', W, 15) +
    letter(38, 76, 'D', W, 15) +
    letter(50, 76, 'O', W, 15) +
    letter(62, 76, 'T', W, 15),
  lettergarden:
    line('M50 50v33', G, 6) +
    shape('M50 76q2-16 22-17 0 17-22 17z', G) +
    [0, 72, 144, 216, 288]
      .map((a) => {
        const at = (a * Math.PI) / 180;
        return ball(
          Number((50 + 19 * Math.sin(at)).toFixed(1)),
          Number((34 - 19 * Math.cos(at)).toFixed(1)),
          13,
          '#ff7fb6',
        );
      })
      .join('') +
    ball(50, 35, 14, A) +
    letter(50, 43, 'B', D, 22),
  numbermerge:
    block(9, 38, 34, 34, B, 9) +
    letter(26, 63, '2', W) +
    block(57, 38, 34, 34, B, 9) +
    letter(74, 63, '2', W) +
    block(30, 10, 40, 40, A, 10) +
    letter(50, 39, '4', D, 31),
  dungeon:
    shape('M17 81V44a33 33 0 0166 0v37z', '#8c6b80') +
    shape('M26 81V45a24 24 0 0148 0v36z', D) +
    shape('M50 16l8 9v32H42V25z', '#eef3ff') +
    shape('M50 16l8 9v32h-8z', '#b9c6ee') +
    block(33, 56, 34, 9, A, 4) +
    block(45, 63, 10, 16, wood, 4),
  island:
    shape('M4 66q46-30 92 0-8 14-46 14T4 66z', '#ffd98a') +
    shape('M4 66q46 14 92 0-8 14-46 14T4 66z', B) +
    line('M12 72q8-4 16 0M66 74q8-4 16 0', 'rgba(255,255,255,.7)', 2.5) +
    shape('M14 58l16-34q2-3 4 0l16 34q-18 6-36 0z', G) +
    shape('M32 22q1 0 2 2l16 34q-9 3-18 3z', '#4a9820') +
    block(59, 42, 22, 19, '#fff3e6', 3) +
    shape('M54 44l14-15q2-2 4 0l14 15q0 2-2 2H56q-2 0-2-2z', R) +
    flat(67, 50, 7, 10, D, 2),
  ants:
    line('M40 52l-10 20M50 54v20M58 50l11 20M42 40L30 26M52 40l2-18M60 38l8-14M80 34l5-13M84 37l11-8', D, 4) +
    ball(27, 52, 15, D) +
    ball(50, 47, 10, D) +
    ball(73, 41, 13, D) +
    dot(78, 38, 3, W) +
    shape('M70 66q14-14 24-6 2 14-16 18-8-2-8-12z', G) +
    line('M74 72q8-4 14-9', '#7fd145', 2.5),
} as const;

export type GameId = keyof typeof ART;
