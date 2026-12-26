import type { Rng } from '../../lib/rng.ts';

const WIDE = 5;
const TALL = 5;

const beside = (k: number): number[] => {
  const c = k % WIDE;
  const r = Math.floor(k / WIDE);
  const s = r & 1;
  return [
    [1, 0],
    [s, 1],
    [s - 1, 1],
    [-1, 0],
    [s - 1, -1],
    [s, -1],
  ].flatMap(([x = 0, y = 0]) =>
    c + x >= 0 && c + x < WIDE && r + y >= 0 && r + y < TALL ? [(r + y) * WIDE + c + x] : [],
  );
};

function grow(cells: number, random: Rng): Set<number> {
  const land = new Set([2 * WIDE + 2]);
  while (land.size < cells) {
    const edge = [...land].flatMap(beside).filter((k) => !land.has(k));
    land.add(random.pick(edge));
  }
  return land;
}

export function drawMap(cells: number, rocks: number, random: Rng): string {
  const land = grow(cells, random);
  const mountains = new Set(random.shuffle([...land]).slice(0, rocks));
  const rows = Array.from({ length: TALL }, (_, r) =>
    Array.from({ length: WIDE }, (_c, c) => {
      const k = r * WIDE + c;
      if (mountains.has(k)) return '^';
      return land.has(k) ? 'o' : '.';
    }).join(''),
  );
  const empty = (row: string): boolean => /^\.*$/.test(row);
  while (rows.length > 1 && empty(rows[0] ?? '') && empty(rows[1] ?? '')) rows.splice(0, 2);
  while (empty(rows[rows.length - 1] ?? '')) rows.pop();
  const columns = [...Array(WIDE).keys()].filter((c) => rows.some((row) => row.charAt(c) !== '.'));
  const from = Math.min(...columns);
  const to = Math.max(...columns) + 1;
  return rows.map((row) => row.slice(from, to)).join('/');
}
