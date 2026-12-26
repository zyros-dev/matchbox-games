import { hapticSwitch } from '../../feel/haptics.ts';
import { PAINT } from './art.ts';
import { cluesOf, heightOf, type Level } from './rules.ts';

export interface Geometry {
  readonly cell: number;
  readonly font: number;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

const BIGGEST = 62;
const SIDE = 8;

const longest = (font: number, rows: number[][], columns: number[][]): { side: number; head: number } => ({
  side: Math.max(Math.max(1, ...rows.map((c) => c.length)) * font * 0.82 + 8, font * 2),
  head: Math.max(Math.max(1, ...columns.map((c) => c.length)) * font * 1.02 + 8, font * 2),
});

export function arrange(width: number, height: number, level: Level): Geometry {
  const h = heightOf(level);
  const clues = cluesOf(level);
  let font = 16;
  let cell = 0;
  for (let pass = 0; pass < 3; pass++) {
    const sides = longest(font, clues.slice(0, h), clues.slice(h));
    cell = Math.floor(
      Math.min((width - sides.side - SIDE * 2) / level.w, (height - sides.head - SIDE * 2) / h, BIGGEST),
    );
    font = Math.round(Math.max(14, Math.min(22, cell * 0.45)));
  }
  const sides = longest(font, clues.slice(0, h), clues.slice(h));
  const left = Math.round((width - sides.side - cell * level.w) / 2 + sides.side);
  const top = Math.round((height - sides.head - cell * h) / 2 + sides.head);
  return { cell, font, left, top, width, height };
}

function clueBand(geo: Geometry, h: number, line: number, clue: readonly number[], long: number): string {
  const { cell, left, top } = geo;
  const row = line < h;
  const style = row
    ? `left:${left - long - 7}px;top:${top + line * cell + 1.5}px;width:${long}px;height:${cell - 3}px`
    : `left:${left + (line - h) * cell + 1.5}px;top:${top - long - 7}px;width:${cell - 3}px;height:${long}px`;
  const numbers = (clue.length ? clue : [0]).map((n) => `<b>${n}</b>`).join('');
  return `<div class="band ${row ? 'across' : 'down'}" data-line="${line}" style="${style}">${numbers}</div>`;
}

export function draw(geo: Geometry, level: Level): string {
  const { cell, left, top, font } = geo;
  const h = heightOf(level);
  const cells = Array.from(level.s, (c, i) => {
    const x = i % level.w;
    const y = Math.floor(i / level.w);
    const paint = PAINT[c] ?? '';
    return `<div class="cell" style="left:${x * cell}px;top:${y * cell}px;--wave:${x + y};--paint:${paint}"><i></i></div>`;
  }).join('');
  const clues = cluesOf(level);
  const sides = longest(font, clues.slice(0, h), clues.slice(h));
  const bands = clues.map((clue, line) => clueBand(geo, h, line, clue, line < h ? sides.side : sides.head)).join('');
  return (
    `<div class="nono" style="--cell:${cell}px;--font:${font}px">${bands}` +
    `<div class="grid" style="left:${left}px;top:${top}px;width:${cell * level.w}px;height:${cell * h}px">${cells}</div></div>` +
    hapticSwitch()
  );
}
