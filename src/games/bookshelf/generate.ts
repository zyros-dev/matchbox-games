/**
 * Lays out a generated level from its number and a seed: shelves that satisfy their tags, then shuffled.
 * tools/make-bookshelf.mjs picks the try that fits best and finds the solution. Players have saved positions on these
 * shelves, so never change what this returns. Whole numbers only, so that every phone lays out the same books.
 */
import { heat } from '../../lib/endless.ts';
import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { readRules, type Book, type Color, type Level, type Shelf } from './rules.ts';

export type Layout = Pick<Level, 'shelves' | 'books'>;

/** The hand-ordered levels come first. */
export const FIRST = 48;

/** The special rules. A level has at most two of them. */
export type Special = 'two' | 'chain' | 'only' | 'each';

export interface Plan {
  /** Books on each shelf, from the top. */
  readonly sizes: readonly number[];
  readonly colors: number;
  readonly specials: readonly Special[];
  /** Shelves with two tags, if `two` is one of the specials. */
  readonly doubles: number;
  readonly chains: number;
  /** Swaps used to shuffle the shelves. The level may need fewer. */
  readonly mix: number;
}

/** Another pair of special rules every ten levels. */
const MIXES: readonly (readonly Special[])[] = [
  ['two'],
  ['chain', 'two'],
  ['only'],
  ['each', 'chain'],
  ['two', 'only'],
  ['chain'],
  ['each', 'two'],
  ['only', 'chain'],
];

/** Shelf sizes the first levels use, from the roomiest to the fullest. */
const SIZES: readonly (readonly (readonly number[])[])[] = [
  [
    [5, 4],
    [4, 5],
  ],
  [
    [5, 5],
    [5, 4],
    [6, 5],
  ],
  [
    [5, 5],
    [6, 5],
    [5, 4, 4],
  ],
  [
    [5, 5, 5],
    [6, 5, 5],
    [6, 5],
  ],
  [
    [6, 5, 5],
    [6, 5, 6],
    [5, 5, 5],
  ],
  [
    [6, 6, 6],
    [6, 5, 6],
    [6, 5, 5],
  ],
];

export function planOf(level: number): Plan {
  const hot = heat(level, FIRST);
  const n = level - FIRST - 1;
  const tier = hot < 0.12 ? 0 : hot < 0.32 ? 1 : hot < 0.5 ? 2 : hot < 0.68 ? 3 : hot < 0.85 ? 4 : 5;
  const mixed = at(MIXES, Math.floor(n / 10) % MIXES.length);
  // Hard ones need two tags somewhere to be hard enough.
  const specials: readonly Special[] = tier < 2 || mixed.includes('two') ? mixed : [...mixed.slice(0, 1), 'two'];
  return {
    sizes: at(at(SIZES, tier), n % at(SIZES, tier).length),
    colors: tier < 2 ? 4 : 4 + (n % 2),
    specials,
    doubles: tier < 2 ? 1 : tier < 5 ? 2 : 3,
    chains: tier < 3 ? 1 : 1 + (n % 2),
    mix: tier < 4 ? 3 + tier : 5 + tier,
  };
}

type Height = 'up' | 'down' | 'hill' | 'dip' | 'num';
type Paint = 'tog' | 'apart' | 'ends' | 'each' | 'only';

const ORDERS: readonly Height[] = ['up', 'down', 'hill', 'dip', 'num'];
const PAINTS: readonly Paint[] = ['tog', 'apart', 'ends'];
const COLORS: readonly Color[] = ['r', 'b', 'g', 'p', 'i'];

interface Tags {
  order?: Height;
  paint?: Paint;
}

/** Which tags hang under each shelf. */
function tagsFor(plan: Plan, random: Rng): Tags[] {
  const tags: Tags[] = plan.sizes.map(() => ({}));
  const places = random.shuffle(plan.sizes.map((_, i) => i));
  const has = (s: Special): boolean => plan.specials.includes(s);
  let next = 0;
  const take = (): Tags => at(tags, at(places, next++));
  if (has('only')) take().paint = 'only';
  // Six books cannot all differ: there are five colors at most.
  if (has('each')) {
    const free = places.find((i) => at(plan.sizes, i) <= plan.colors && !at(tags, i).paint);
    if (free !== undefined) at(tags, free).paint = 'each';
  }
  if (has('two')) {
    let left = plan.doubles;
    for (const i of places) {
      const t = at(tags, i);
      if (!left) break;
      t.paint ??= random.pick(PAINTS);
      t.order = random.pick(ORDERS);
      left--;
    }
  }
  for (const t of tags)
    if (!t.order && !t.paint) {
      if (random.int(8) < 5) t.order = random.pick(ORDERS);
      else t.paint = random.pick(PAINTS);
    }
  return tags;
}

const heights = (size: number, random: Rng): number[] => Array.from({ length: size }, () => 1 + random.int(5));
const climb = (a: number, b: number): number => a - b;

/** Heights for one shelf, in an order its tag accepts. */
function tallness(order: Height | undefined, size: number, random: Rng): number[] {
  const h = heights(size, random);
  if (order === 'up') return h.sort(climb);
  if (order === 'down') return h.sort(climb).reverse();
  if (order !== 'hill' && order !== 'dip') return h;
  // Climb, then drop. A dip is the same shelf upside down.
  const peak = 1 + random.int(size - 2);
  const left = h.slice(0, peak).sort(climb);
  const right = h.slice(peak + 1).sort(climb);
  const top = at(h, peak);
  if (at(left, 0) >= top || at(right, 0) >= top) return tallness(order, size, random);
  const out = [...left, top, ...right.reverse()];
  return order === 'hill' ? out : out.map((x) => 6 - x);
}

/** Colors for one shelf that its tag accepts. */
function paint(
  rule: Paint | undefined,
  size: number,
  palette: readonly Color[],
  only: readonly Color[],
  random: Rng,
): Color[] {
  if (rule === 'each') return random.shuffle(palette).slice(0, size);
  if (rule === 'only') {
    const out = Array.from({ length: size }, () => random.pick(only));
    return new Set(out).size === 2 ? out : paint(rule, size, palette, only, random);
  }
  if (rule === 'tog') {
    const blocks = random.shuffle(palette).slice(0, 2 + random.int(2));
    const cuts = random
      .shuffle(Array.from({ length: size - 1 }, (_, i) => i + 1))
      .slice(0, blocks.length - 1)
      .sort(climb);
    let b = 0;
    return Array.from({ length: size }, (_, i) => {
      if (cuts[b] === i) b++;
      return at(blocks, b);
    });
  }
  const out: Color[] = [];
  for (let i = 0; i < size; i++) {
    const others = rule === 'apart' ? palette.filter((c) => c !== out[i - 1]) : palette;
    out.push(random.pick(others));
  }
  if (rule === 'ends') out[size - 1] = at(out, 0);
  return out;
}

/** The shelves of a level. Each book's id is the place where it starts. */
export function lay(plan: Plan, seed: number): Layout {
  const random = rng(seed);
  const palette = random.shuffle(COLORS).slice(0, plan.colors);
  const only = palette.slice(0, 2).sort((a, b) => COLORS.indexOf(a) - COLORS.indexOf(b));
  const tags = tagsFor(plan, random);
  const numbered = tags.some((t) => t.order === 'num');
  const made: { c: Color; h: number; n: number }[] = [];
  const shelves: Shelf[] = [];
  for (const [i, size] of plan.sizes.entries()) {
    const t = at(tags, i);
    const h = tallness(t.order, size, random);
    const c = paint(t.paint, size, palette, only, random);
    const n = Array.from({ length: size }, () => (numbered ? 1 + random.int(9) : 0));
    if (t.order === 'num') n.sort(climb);
    const names = [t.order, t.paint === 'only' ? `only-${only.join('')}` : t.paint].filter((x) => x !== undefined);
    shelves.push({ rules: readRules(names.join('+')), at: made.length, size });
    h.forEach((x, j) => made.push({ c: at(c, j), h: x, n: at(n, j) }));
  }

  const chained = new Set(
    plan.specials.includes('chain') ? random.shuffle(made.map((_, i) => i)).slice(0, plan.chains) : [],
  );
  const free = made.map((_, i) => i).filter((i) => !chained.has(i));
  const alike = (a: number, b: number): boolean => {
    const x = at(made, a);
    const y = at(made, b);
    return x.c === y.c && x.h === y.h && x.n === y.n;
  };
  for (let done = 0, tries = 0; done < plan.mix && tries < 60; tries++) {
    const a = random.pick(free);
    const b = random.pick(free);
    if (alike(a, b)) continue;
    const x = at(made, a);
    made[a] = at(made, b);
    made[b] = x;
    done++;
  }
  const books = made.map(({ c, h, n }, id): Book => ({ id, c, h, n, fixed: chained.has(id) }));
  return { shelves, books };
}
