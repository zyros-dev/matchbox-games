/**
 * Lays out a generated room from its level number and a seed. tools/make-dungeon.mjs picks the try that fits best, with
 * its turns of torchlight and a shortest solution. Players have saved moves in these rooms, so never change what this
 * returns. Whole numbers only.
 */
import { heat } from '../../lib/endless.ts';
import { rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import type { Item, Kind } from './rules.ts';

/** The hand-ordered levels come first. */
export const FIRST = 48;

const WIDTH = 5;
/** No room has more monsters than the hardest of the first levels. */
const MOST = 4;

export type Monster = Exclude<Kind, 'r'>;

export interface Plan {
  /** Rows of a room five tiles wide. */
  readonly rows: number;
  /** The special monsters and items: one or two together. Every other monster is a rat. */
  readonly special: readonly Monster[];
  readonly items: readonly Item[];
  /** The fewest monsters. A try may bring one more, up to four. */
  readonly monsters: number;
}

export interface Layout {
  readonly map: string;
  readonly items: string;
}

/** Every ten levels take the next one. Two letters: monsters a s b t w, items k n h and the scroll c. Armor only
 * comes with something that can fell it: an archer, a troll, a witch, the boot, the hook or the scroll. */
const MIXES = [
  'ab', 'bt', 'sk', 'an', 'bh', 'st', 'at', 'bn', 'aw', 'tn', 'as', 'wt', 'ah', 'sc', 'bc', 'sh',
  'ac', 'bw', 'tk', 'ws', 'th', 'wn', 'tc', 'nh',
] as const; // prettier-ignore

const isMonster = (c: string): c is Monster => 'asbtw'.includes(c);
const itemOf = (c: string): Item => (c === 'c' ? 's' : (c as Item));

export function planOf(level: number): Plan {
  const hot = heat(level, FIRST);
  const n = level - FIRST - 1;
  const mix = at(MIXES, Math.floor(n / 10) % MIXES.length).split('');
  return {
    rows: hot < 0.25 && n % 3 === 0 ? 5 : 6,
    special: mix.filter(isMonster),
    items: mix.filter((c) => !isMonster(c)).map(itemOf),
    monsters: hot < 0.2 ? 2 : hot < 0.7 ? 3 : 4,
  };
}

export function lay(plan: Plan, seed: number): Layout {
  const random = rng(seed);
  const cells = Array.from({ length: WIDTH * plan.rows }, () => '.');
  const hero = random.int(cells.length);
  cells[hero] = '@';
  const near = (i: number): boolean =>
    Math.abs((i % WIDTH) - (hero % WIDTH)) < 2 && Math.abs(Math.floor(i / WIDTH) - Math.floor(hero / WIDTH)) < 2;
  const put = (c: string, away: boolean): void => {
    let i = random.int(cells.length);
    while (at(cells, i) !== '.' || (away && near(i))) i = random.int(cells.length);
    cells[i] = c;
  };
  const count = Math.max(plan.special.length, Math.min(MOST, plan.monsters + random.int(2)));
  const others = ['r', 'r', ...plan.special];
  for (let m = 0; m < count; m++) put(plan.special[m] ?? random.pick(others), true);
  // Armor only falls to a pit or to another monster.
  const pits = plan.special.includes('s') ? 1 + random.int(3) : random.int(4);
  for (let k = 0; k < pits; k++) put('o', false);
  for (let k = random.int(4); k > 0; k--) put('#', false);
  const rows = Array.from({ length: plan.rows }, (_, y) => cells.slice(y * WIDTH, (y + 1) * WIDTH).join(''));
  return { map: rows.join('/'), items: plan.items.map((k) => `${k}1`).join('') };
}
