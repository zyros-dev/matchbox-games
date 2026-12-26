import { color } from '../../theme.ts';
import { at } from '../../lib/util.ts';
import { along, CELL, PAD, pathOf, type Grid, type Line } from './geometry.ts';

const HEAD = '#f0384f';
const HEAD_DARK = '#8e1530';
const HEAD_LIGHT = '#ff9a8e';
const WOODS = ['#efc08a', '#e6ad72', '#f6d2a4'] as const;

export function headArt(): string {
  return (
    `<circle class="halo" r="44" fill="url(#arrow-glow)"/>` +
    `<path class="rim" d="M36 0C22 6 10 25-8 23C-24 21-27 10-27 0S-24-21-8-23C10-25 22-6 36 0Z" fill="${HEAD_DARK}"/>` +
    `<path class="bulb" d="M33-2C20 3 9 19-8 17C-20 16-23 8-23-1S-20-18-8-19C9-21 20-6 33-2Z" fill="${HEAD}"/>` +
    `<ellipse cx="-7" cy="-9" rx="9" ry="5" fill="${HEAD_LIGHT}"/>`
  );
}

export const angle = ({ toward: [dx, dy] }: Line): number => (Math.atan2(dy, dx) * 180) / Math.PI;

function arrowArt(line: Line, id: number): string {
  const d = pathOf(line.points);
  const [x, y] = line.head;
  return (
    `<g class="arrow" data-a="${id}" style="--wood-tone:${at(WOODS, id % WOODS.length)}"><g class="body">` +
    `<path class="arrow-glow" d="${d}"/><path class="arrow-foot" d="${d}"/><path class="arrow-wood" d="${d}"/><path class="arrow-shine" d="${d}"/>` +
    `<g class="head" transform="translate(${x} ${y}) rotate(${angle(line)})">${headArt()}</g></g></g>`
  );
}

const dots = (grid: Grid): string =>
  Array.from({ length: grid.cols * grid.rows }, (_, i) => {
    const x = ((i % grid.cols) + 0.5) * CELL;
    const y = (Math.floor(i / grid.cols) + 0.5) * CELL;
    return `<circle cx="${x}" cy="${y}" r="5" fill="${color.shadow}" opacity=".45"/>`;
  }).join('');

export function boardArt(grid: Grid, gone: ReadonlySet<number>): string {
  const w = grid.cols * CELL + PAD * 2;
  const h = grid.rows * CELL + PAD * 2;
  const tray = (y: number, fill: string): string =>
    `<rect x="${-PAD}" y="${y}" width="${w}" height="${h}" rx="40" fill="${fill}"/>`;
  const arrows = grid.lines.map((line, id) => (gone.has(id) ? '' : arrowArt(line, id))).join('');
  return (
    `<svg viewBox="${-PAD} ${-PAD} ${w} ${h + 8}" aria-hidden="true"><defs>` +
    `<radialGradient id="arrow-glow"><stop offset="0" stop-color="${HEAD}" stop-opacity=".8"/>` +
    `<stop offset="1" stop-color="${HEAD}" stop-opacity="0"/></radialGradient>` +
    `<clipPath id="arrow-tray"><rect x="${-PAD}" y="${-PAD}" width="${w}" height="${h}" rx="40"/></clipPath></defs>` +
    tray(-PAD + 8, color.plumEdge) +
    tray(-PAD, color.plumLow) +
    dots(grid) +
    `<g clip-path="url(#arrow-tray)"><g class="sight"></g>${arrows}</g></svg>`
  );
}

export function sightArt(line: Line, kind: 'held' | 'hint'): string {
  const [x1, y1] = along(line.head, line.toward, CELL * 0.45);
  const [x2, y2] = along(line.head, line.toward, line.ahead + CELL);
  return `<path class="ahead ${kind}" d="M${x1} ${y1}L${x2} ${y2}"/>`;
}

export function matchesArt(left: number, most: number): string {
  return Array.from({ length: most }, (_, i) => {
    const lit = i < left;
    const tip = lit
      ? `<ellipse cx="10" cy="9" rx="6" ry="8" fill="${HEAD}"/><ellipse cx="8" cy="6" rx="2" ry="3" fill="${HEAD_LIGHT}"/>`
      : `<ellipse cx="10" cy="10" rx="5" ry="6" fill="${color.hidden}"/>`;
    return (
      `<svg class="match-left${lit ? '' : ' spent'}" viewBox="0 0 20 40" aria-hidden="true">` +
      `<rect x="7.5" y="10" width="5" height="29" rx="2" fill="${lit ? color.stick : color.woodLow}"/>${tip}</svg>`
    );
  }).join('');
}
