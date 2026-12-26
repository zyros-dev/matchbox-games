/** The bed above the flower: a wooden planter shaped like the crossword, soil squares and the letters grown in them. */
import { rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import * as art from './art.ts';
import type { Layout } from './layout.ts';
import type { Puzzle, State } from './rules.ts';

export function squareAt(box: Layout, key: string): [number, number] {
  const [r = 0, c = 0] = key.split(',').map(Number);
  return [box.x + (c + 0.5) * box.c, box.y + (r + 0.5) * box.c];
}

/** The square under a point of the stage, whether the bed has one there or not. */
export function squareUnder(box: Layout, x: number, y: number): string {
  return `${Math.floor((y - box.y) / box.c)},${Math.floor((x - box.x) / box.c)}`;
}

/** The shape of the bed: a rounded patch under each square, joined where squares touch. */
function patch(p: Puzzle, box: Layout, grow: number, dy: number, look: string): string {
  const c = box.c;
  const side = c + grow * 2;
  const out = [...p.cells.keys()].map((k) => {
    const [x, y] = squareAt(box, k);
    const [r = 0, q = 0] = k.split(',').map(Number);
    const across = p.cells.has(`${r},${q + 1}`)
      ? `<rect x="${x}" y="${y - side / 2 + dy}" width="${c}" height="${side}"/>`
      : '';
    const down = p.cells.has(`${r + 1},${q}`)
      ? `<rect x="${x - side / 2}" y="${y + dy}" width="${side}" height="${c}"/>`
      : '';
    return `<rect x="${x - side / 2}" y="${y - side / 2 + dy}" width="${side}" height="${side}" rx="${c * 0.34}"/>${across}${down}`;
  });
  return `<g class="${look}">${out.join('')}</g>`;
}

/** Leaves at the corners of the bed and a few fireflies in the empty night. */
function sprigs(p: Puzzle, box: Layout, level: number): string {
  const keys = [...p.cells.keys()].map((k) => squareAt(box, k));
  const c = box.c;
  const far = (fx: number, fy: number): [number, number] =>
    keys.reduce((a, b) => (b[0] * fx + b[1] * fy > a[0] * fx + a[1] * fy ? b : a));
  const leaves = (
    [
      [-1, -1, 205],
      [1, -1, -55],
      [-1, 1, 150],
      [1, 1, 25],
    ] as const
  ).map(([fx, fy, turn]) => {
    const [x, y] = far(fx, fy);
    return (
      art.leaf(x + fx * c * 0.35, y + fy * c * 0.35, turn - 18, c * 0.7) +
      art.leaf(x + fx * c * 0.35, y + fy * c * 0.35, turn + 26, c * 0.55)
    );
  });
  const random = rng(level + 900);
  const flies = Array.from({ length: 22 }, () => [random() * box.W, random() * (box.cy - box.S / 2)] as const)
    .filter(([x, y]) => keys.every(([a, b]) => Math.hypot(a - x, b - y) > c * 1.2))
    .slice(0, 8)
    .map(
      ([x, y], i) =>
        `<g class="firefly"><circle cx="${x}" cy="${y}" r="${i % 3 ? 1.8 : 2.6}"/><circle cx="${x}" cy="${y}" r="7" opacity="0.12"/></g>`,
    );
  return flies.join('') + leaves.join('');
}

export function bedArt(p: Puzzle, s: State, box: Layout, target: string | null, level: number): string {
  const c = box.c;
  const squares = [...p.cells].map(([k, ch]) => {
    const [x, y] = squareAt(box, k);
    const found = s.found.some((i) => at(p.words, i).keys.includes(k));
    const grown = found ? art.tile(c, ch) : s.open.includes(k) ? art.sprout(c, ch) : '';
    return `<g transform="translate(${x} ${y})" data-k="${k}">${art.soil(c)}<g class="grown">${grown}</g>${k === target ? art.chosen(c) : ''}</g>`;
  });
  const rim = Math.min(8, c * 0.2);
  return (
    sprigs(p, box, level) +
    patch(p, box, rim, rim * 0.8, 'bed-foot') +
    patch(p, box, rim, 0, 'bed-rim') +
    patch(p, box, rim * 0.45, 0, 'bed-earth') +
    squares.join('')
  );
}
