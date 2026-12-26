/**
 * Lays out a generated level from its number and a seed. tools/make-ants.mjs picks the try that fits best and finds the
 * tunnels that use the fewest digs. Players have saved positions on these boards, so never change what this returns.
 * Whole numbers only, so that every phone lays out the same board.
 */
import { heat } from '../../lib/endless.ts';
import { rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';

/** The hand-made levels come first. */
export const FIRST = 48;

export interface Plan {
  readonly cols: number;
  readonly rows: number;
  readonly foods: number;
  readonly stones: number;
  readonly clay: number;
  readonly rivals: number;
  readonly honey: number;
  readonly soldier: boolean;
}

type Special = 'clay' | 'red' | 'honey' | 'soldiers';

/** Which special rules ten levels in a row have: never more than two. Stone is part of the ground, as before. */
const MIXES: readonly (readonly Special[])[] = [
  ['clay'],
  ['red'],
  ['honey'],
  ['red', 'clay'],
  ['red', 'soldiers'],
  ['clay', 'honey'],
  [],
  ['red', 'honey'],
];

/** The board sizes are those of the first levels. */
export function planOf(level: number): Plan {
  const hot = heat(level, FIRST);
  const n = level - FIRST - 1;
  const mix = at(MIXES, Math.floor(n / 10) % MIXES.length);
  const has = (s: Special): boolean => mix.includes(s);
  const big = hot >= 0.2;
  return {
    cols: big ? 7 : 6,
    rows: big ? 8 : 7,
    foods: hot < 0.12 ? 4 : hot < 0.3 ? 5 : hot < 0.55 ? 6 : hot < 0.8 ? 7 : 8,
    stones: 4 + (n % 3),
    clay: has('clay') ? (big ? 7 : 5) + (n % 3) : 0,
    rivals: has('soldiers') ? 2 : has('red') ? 1 + (n % 2) : 0,
    honey: has('honey') ? 1 + (n % 2) : 0,
    soldier: has('soldiers'),
  };
}

/** The rows of a board as in levels.ts, or null if this seed gives none. */
export function lay(plan: Plan, seed: number): string | null {
  const random = rng(seed);
  const { cols, rows } = plan;
  const size = cols * rows;
  const kind = Array.from({ length: size }, () => '.');
  const guard = Array.from({ length: size }, () => false);
  const order = random.shuffle(kind.map((_, i) => i));
  const beside = (a: number, b: number): boolean =>
    Math.abs((a % cols) - (b % cols)) + Math.abs(Math.floor(a / cols) - Math.floor(b / cols)) <= 1;
  const put = (k: string, count: number, fits: (i: number) => boolean): boolean => {
    let left = count;
    for (const i of order) {
      if (!left) break;
      if (at(kind, i) !== '.' || !fits(i)) continue;
      kind[i] = k;
      left--;
    }
    return !left;
  };
  if (!put('N', 1, () => true)) return null;
  const nest = kind.indexOf('N');
  const rivals: number[] = [];
  const far = (i: number): boolean => !kind.some((k, j) => (k === 'N' || k === 'o') && beside(i, j));
  // The red ants stay away from the nest, and from each other.
  if (
    !put('r', plan.rivals, (i) => {
      const fits = !beside(i, nest) && rivals.every((r) => !beside(i, r));
      if (fits) rivals.push(i);
      return fits;
    })
  )
    return null;
  for (let i = 0; i < size; i++) guard[i] = rivals.some((r) => beside(i, r));
  if (guard[nest] === true) return null;
  const open = (i: number): boolean => guard[i] !== true;
  // Food lies apart from the nest and from other food. With soldiers to post, some of it may be guarded.
  if (!put('o', plan.foods, (i) => far(i) && (plan.soldier || open(i)))) return null;
  if (!put('s', plan.soldier ? 1 : 0, (i) => open(i) && !beside(i, nest))) return null;
  if (!put('+', plan.honey, (i) => open(i) && !beside(i, nest))) return null;
  if (!put('#', plan.stones, open) || !put('~', plan.clay, open)) return null;
  return Array.from({ length: rows }, (_, r) => kind.slice(r * cols, (r + 1) * cols).join('')).join('/');
}

/** Six squares in each letter of the stored tunnels. */
export const LETTERS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ+-';

/** True for each square that the stored tunnels go through. */
export const tunnelled = (tunnels: string, i: number): boolean =>
  ((LETTERS.indexOf(tunnels.charAt(Math.floor(i / 6))) >> (i % 6)) & 1) === 1;

/** The digs the stored tunnels cost, less what their honeydew gives back. That is the number allowed. */
export function digsFor(rows: string, tunnels: string): number {
  let digs = 0;
  Array.from(rows.replaceAll('/', '')).forEach((k, i) => {
    if (tunnelled(tunnels, i)) digs += k === 'N' ? 0 : k === '~' ? 2 : k === '+' ? 1 - 3 : 1;
  });
  return digs;
}
