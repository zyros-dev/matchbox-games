import { color, LIQUIDS, type Mark } from '../../theme.ts';
import { at, mix } from '../../lib/util.ts';
import type { Level } from './rules.ts';

export const CELL = 100;
const BEND = 34;
const SHADE = '#2a0030';
const WALL = color.woodLight;
const WALL_FOOT = color.woodLow;

const MARKS: Record<Mark, string> = {
  circle: 'M10 4a6 6 0 100 12 6 6 0 000-12z',
  triangle: 'M10 3.5L17 16H3z',
  square: 'M4.5 4.5h11v11h-11z',
  diamond: 'M10 2.5L16.5 10 10 17.5 3.5 10z',
  star: 'M10 2.5l2.3 4.9 5.3.6-3.9 3.7 1 5.3-4.7-2.6L5.3 17l1-5.3L2.4 8l5.3-.6z',
  cross: 'M7.5 3.5h5v4h4v5h-4v4h-5v-4h-4v-5h4z',
  ring: 'M10 3a7 7 0 100 14 7 7 0 000-14zM10 7a3 3 0 110 6 3 3 0 010-6z',
  bar: 'M3 7.5h14v5H3z',
  moon: 'M12 3a7 7 0 100 14A9 9 0 0112 3z',
  drop: 'M10 2.5c3 4 5 6.3 5 9a5 5 0 01-10 0c0-2.7 2-5 5-9z',
};

export const hexOf = (c: number): string => at(LIQUIDS, c).hex;
export const nameOf = (c: number): string => at(LIQUIDS, c).name;

export const centre = (size: number, cell: number): [number, number] => [
  (cell % size) * CELL + CELL / 2,
  Math.floor(cell / size) * CELL + CELL / 2,
];

export function knobShape(size: number, path: readonly number[]): string {
  const head = path.at(-1);
  return path.length < 2 || head === undefined ? '' : `M${centre(size, head).join(' ')}h.01`;
}

export function lineShape(size: number, path: readonly number[]): string {
  if (path.length < 2) return '';
  const points = path.map((c) => centre(size, c));
  let d = `M${at(points, 0).join(' ')}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = at(points, i);
    const [ax, ay] = at(points, i - 1);
    const [bx, by] = at(points, i + 1);
    if (ax === bx || ay === by) continue;
    const near = (tx: number, ty: number): string => `${x + Math.sign(tx - x) * BEND} ${y + Math.sign(ty - y) * BEND}`;
    d += `L${near(ax, ay)}Q${x} ${y} ${near(bx, by)}`;
  }
  return `${d}L${at(points, points.length - 1).join(' ')}`;
}

function cells(L: Level): string {
  return Array.from({ length: L.size * L.size }, (_, c) => {
    const [x, y] = centre(L.size, c);
    return (
      `<g class="cc-cell" data-c="${c}">` +
      `<rect class="cc-sunk" x="${x - 46}" y="${y - 46}" width="92" height="92" rx="22"/>` +
      `<rect class="cc-tint" x="${x - 46}" y="${y - 46}" width="92" height="92" rx="22"/></g>`
    );
  }).join('');
}

function walls(L: Level): string {
  return L.walls
    .map(([a, b]) => {
      const [ax, ay] = centre(L.size, a);
      const [bx, by] = centre(L.size, b);
      const [x, y] = [(ax + bx) / 2, (ay + by) / 2];
      const [w, h] = ax === bx ? [108, 22] : [22, 108];
      const bar = (dy: number, fill: string): string =>
        `<rect x="${x - w / 2}" y="${y - h / 2 + dy}" width="${w}" height="${h}" rx="9" fill="${fill}"/>`;
      const shine = `<rect x="${x - w / 2 + 6}" y="${y - h / 2 + 4}" width="${w > h ? w - 12 : 5}" height="${w > h ? 5 : h - 12}" rx="2.5" fill="#fff" opacity=".45"/>`;
      return bar(8, WALL_FOOT) + bar(0, WALL) + shine;
    })
    .join('');
}

function lines(L: Level): string {
  return L.dots
    .map((_, c) => {
      const hex = hexOf(c);
      return (
        `<g class="cc-line" data-k="${c}">` +
        `<path class="cc-foot" stroke="${mix(hex, SHADE, 0.45)}"/>` +
        `<path class="cc-body" stroke="${hex}"/>` +
        `<path class="cc-gloss" stroke="${mix(hex, '#ffffff', 0.6)}"/>` +
        `<path class="cc-knob" stroke="${mix(hex, '#ffffff', 0.35)}"/></g>`
      );
    })
    .join('');
}

export function dotArt(x: number, y: number, c: number): string {
  const { hex, mark } = at(LIQUIDS, c);
  return (
    `<circle cx="${x}" cy="${y + 6}" r="35" fill="${mix(hex, SHADE, 0.5)}"/>` +
    `<circle cx="${x}" cy="${y}" r="35" fill="${hex}"/>` +
    `<ellipse cx="${x - 13}" cy="${y - 20}" rx="12" ry="7" fill="#fff" opacity=".5" transform="rotate(-32 ${x - 13} ${y - 20})"/>` +
    `<path transform="translate(${x - 23} ${y - 21}) scale(2.3)" d="${MARKS[mark]}" fill="#fff" fill-rule="evenodd" stroke="rgba(30,8,28,.6)" stroke-width="1.6" paint-order="stroke"/>`
  );
}

function dots(L: Level): string {
  return L.dots
    .flatMap((pair, c) =>
      pair.map((cell) => {
        const [x, y] = centre(L.size, cell);
        return `<g class="cc-dot" data-k="${c}" data-at="${cell}">${dotArt(x, y, c)}</g>`;
      }),
    )
    .join('');
}

export function boardArt(L: Level): string {
  const side = L.size * CELL;
  return (
    `<svg viewBox="0 0 ${side} ${side}" aria-hidden="true">${cells(L)}${lines(L)}${walls(L)}` +
    `<circle class="cc-finger" r="62"/>${dots(L)}</svg>`
  );
}

export function lessonArt(walled: boolean): string {
  const wall = walled
    ? `<rect x="141" y="82" width="18" height="66" rx="9" fill="${WALL}"/>`
    : `<path d="M50 50H250" stroke="${hexOf(0)}" stroke-width="34" stroke-linecap="round" fill="none"/>`;
  const bent = `<path d="M50 150H250" stroke="${hexOf(1)}" stroke-width="34" stroke-linecap="round" fill="none"/>`;
  const round = walled
    ? `<path d="M50 100V50H250V100" stroke="${hexOf(0)}" stroke-width="34" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
    : '';
  const first = walled ? dotArt(50, 100, 0) + dotArt(250, 100, 0) : dotArt(50, 50, 0) + dotArt(250, 50, 0);
  const second = walled ? '' : bent + dotArt(50, 150, 1) + dotArt(250, 150, 1);
  return `<svg viewBox="0 0 300 195" width="180" aria-hidden="true">${round}${wall}${first}${second}</svg>`;
}
