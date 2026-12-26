import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { mess } from './fast.ts';
import { LEVELS } from './levels.ts';
import { readRules, type Book, type Color, type Level, type Shelf } from './rules.ts';

export type Layout = Pick<Level, 'shelves' | 'books'>;

type Special = 'two' | 'chain' | 'only' | 'each';

interface Plan {
  readonly sizes: readonly number[];
  readonly colors: number;
  readonly specials: readonly Special[];
  readonly doubles: number;
  readonly chains: number;
  readonly mix: number;
  readonly stirs: number;
}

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

interface Tier {
  readonly upTo: number;
  readonly sizes: readonly (readonly number[])[];
  readonly doubles: number;
  readonly mix: number;
  readonly chains: number;
  readonly stirs: number;
}

const TIERS: readonly Tier[] = [
  {
    upTo: 3.6,
    sizes: [
      [5, 5],
      [6, 5],
      [5, 4, 4],
    ],
    doubles: 2,
    mix: 5,
    chains: 1,
    stirs: 0,
  },
  {
    upTo: 4.6,
    sizes: [
      [6, 5],
      [5, 5, 5],
      [6, 5, 5],
    ],
    doubles: 2,
    mix: 6,
    chains: 1,
    stirs: 0,
  },
  {
    upTo: 5.9,
    sizes: [
      [5, 5, 5],
      [6, 5, 5],
      [6, 5, 6],
    ],
    doubles: 2,
    mix: 8,
    chains: 1,
    stirs: 10,
  },
  {
    upTo: Infinity,
    sizes: [
      [6, 5, 5],
      [6, 5, 6],
      [6, 6, 6],
    ],
    doubles: 3,
    mix: 10,
    chains: 2,
    stirs: 30,
  },
];

export function planOf(level: number, goal: number): Plan {
  const n = level - LEVELS.length - 1;
  const tier = TIERS.find((t) => goal <= t.upTo) ?? at(TIERS, TIERS.length - 1);
  const mixed = at(MIXES, Math.floor(n / 10) % MIXES.length);
  const hardest = tier.upTo === Infinity;
  const specials = hardest || mixed.length < 2 ? withOne(mixed, mixed.includes('two') ? 'chain' : 'two') : mixed;
  return {
    sizes: at(tier.sizes, n % tier.sizes.length),
    colors: 4 + (n % 2),
    specials,
    doubles: tier.doubles,
    chains: tier.chains + (n % 2),
    mix: tier.mix,
    stirs: tier.stirs,
  };
}

function withOne(mixed: readonly Special[], also: Special): readonly Special[] {
  if (mixed.length > 1 && mixed.includes('two')) return mixed;
  return [...mixed.slice(0, 1), also];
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

function tagsFor(plan: Plan, random: Rng): Tags[] {
  const tags: Tags[] = plan.sizes.map(() => ({}));
  const places = random.shuffle(plan.sizes.map((_, i) => i));
  const has = (s: Special): boolean => plan.specials.includes(s);
  let next = 0;
  const take = (): Tags => at(tags, at(places, next++));
  if (has('only')) take().paint = 'only';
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

function tallness(order: Height | undefined, size: number, random: Rng): number[] {
  const h = heights(size, random);
  if (order === 'up') return h.sort(climb);
  if (order === 'down') return h.sort(climb).reverse();
  if (order !== 'hill' && order !== 'dip') return h;
  const peak = 1 + random.int(size - 2);
  const left = h.slice(0, peak).sort(climb);
  const right = h.slice(peak + 1).sort(climb);
  const top = at(h, peak);
  if (at(left, 0) >= top || at(right, 0) >= top) return tallness(order, size, random);
  const out = [...left, top, ...right.reverse()];
  return order === 'hill' ? out : out.map((x) => 6 - x);
}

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

export function deal(plan: Plan, seed: number): Layout {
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
  return stir({ shelves, books }, free, plan.stirs, random);
}

function stir(layout: Layout, free: readonly number[], times: number, random: Rng): Layout {
  let best = layout;
  let worst = times ? mess({ ...best, swaps: 0, min: 0 }) : 0;
  for (let k = 0; k < times; k++) {
    const a = random.pick(free);
    const b = random.pick(free);
    const books = best.books.map((x) =>
      x.id === a ? { ...at(best.books, b), id: a } : x.id === b ? { ...at(best.books, a), id: b } : x,
    );
    const next = { ...best, books };
    const bad = mess({ ...next, swaps: 0, min: 0 });
    if (bad >= worst) {
      best = next;
      worst = bad;
    }
  }
  return best;
}
