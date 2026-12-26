import { heat } from '../../levels/difficulty.ts';
import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { Sim } from './fast.ts';
import { LEVELS, type Stored } from './levels.ts';
import { arrives, carriages, freshOrder, parse, simulate, type Yard } from './rules.ts';
import { swapFor } from './solver.ts';

const FIRST = LEVELS.length;
const IN_ROW = 4;
const COLORS = ['r', 'g', 'b', 'y', 'k'];

interface Plan {
  readonly lanes: number;
  readonly depth: number;
  readonly switches: number;
  readonly train: number;
  readonly joined: number;
  readonly bolted: number;
  readonly still: number;
  readonly loose: boolean;
}

const SIZES = [
  [4, 3, 4, 4],
  [4, 3, 5, 5],
  [5, 4, 6, 5],
  [5, 4, 6, 6],
  [5, 4, 7, 6],
  [5, 4, 8, 7],
  [5, 5, 9, 8],
  [5, 5, 10, 8],
] as const;

function planOf(level: number): Plan {
  const hot = heat(level, FIRST);
  const n = level - FIRST - 1;
  const mix = Math.floor(n / 10) % 4;
  const step = Math.floor(hot * 7.4) + (mix === 2 ? 1 : 0);
  const [lanes, depth, switches, train] = at(SIZES, Math.min(step, SIZES.length - 1));
  return {
    lanes,
    depth,
    switches,
    train,
    joined: mix === 0 ? (switches > 6 && n % 3 ? 2 : 1) : 0,
    bolted: mix === 1 ? (switches > 5 && n % 2 ? 2 : 1) : 0,
    still: switches < 6 ? 0 : hot < 0.75 && !(mix === 0 && switches > 6 && n % 3) ? n % 3 : n % 2,
    loose: mix === 2,
  };
}

interface Spot {
  readonly lane: number;
  readonly to: readonly number[];
  kind: string;
}

const isSwitch = (s: Spot): boolean => s.to.length > 1;

function row(random: Rng, lanes: number, from: readonly number[]): Spot[] {
  let lowest = 0;
  return from.map((lane) => {
    const free = [lane - 1, lane, lane + 1].filter((to) => to >= lowest && to < lanes);
    let to: number[];
    if (free.length > 1 && random.int(100) < 62) {
      const drop = free.length > 2 ? (random.int(6) ? 2 * random.int(2) : 1) : -1;
      to = random.shuffle(free.filter((_, i) => i !== drop));
    } else to = [random.pick(free)];
    lowest = Math.max(...to);
    return { lane, to, kind: '' };
  });
}

interface Tracks {
  readonly rows: readonly Spot[][];
  readonly reached: readonly number[];
}

function tracks(random: Rng, plan: Plan, start: number): Tracks | null {
  const rows: Spot[][] = [];
  let reached = [start];
  for (let r = 0; r < plan.depth; r++) {
    const spots = row(random, plan.lanes, reached);
    if (spots.filter(isSwitch).length > IN_ROW) return null;
    rows.push(spots);
    reached = [...new Set(spots.flatMap((s) => s.to))].sort((a, b) => a - b);
  }
  return rows.flat().filter(isSwitch).length === plan.switches && reached.length > 1 ? { rows, reached } : null;
}

function join(random: Rng, rows: readonly Spot[][], count: number): boolean {
  const near = rows.map((spots) =>
    spots.flatMap((a, i): [Spot, Spot][] => {
      const b = spots[i + 1];
      return b && isSwitch(a) && isSwitch(b) && b.lane - a.lane <= 2 ? [[a, b]] : [];
    }),
  );
  const chosen = random.shuffle(near.filter((p) => p.length)).slice(0, count);
  for (const pairs of chosen) {
    const [a, b] = random.pick(pairs);
    a.kind = b.kind = 'j';
  }
  return chosen.length === count;
}

function kinds(random: Rng, rows: readonly Spot[][], plan: Plan): boolean {
  if (!join(random, rows, plan.joined)) return false;
  const rest = random.shuffle(
    rows
      .flat()
      .filter(isSwitch)
      .filter((s) => !s.kind),
  );
  rest.forEach((s, i) => {
    s.kind = i < plan.bolted ? 'F' : i < plan.bolted + plan.still ? 'h' : 'f';
  });
  return true;
}

const arrow = (from: number, to: number): string => (to < from ? '<' : to > from ? '>' : '|');

function written(plan: Plan, rows: readonly Spot[][]): string[] {
  return rows.map((spots) =>
    Array.from({ length: plan.lanes }, (_, lane) => {
      const s = spots.find((x) => x.lane === lane);
      return s ? s.kind + s.to.map((to) => arrow(lane, to)).join('') : '';
    }).join(','),
  );
}

function lay(plan: Plan, seed: number): Stored | null {
  const random = rng(seed);
  const start = 1 + random.int(plan.lanes - 2);
  const found = tracks(random, plan, start);
  if (!found || !kinds(random, found.rows, plan)) return null;
  const colors = random.shuffle(COLORS);
  const ends = Array.from({ length: plan.lanes }, (_, lane) => {
    const i = found.reached.indexOf(lane);
    return i < 0 ? '.' : at(colors, i);
  }).join('');
  const head = { entry: start, rows: written(plan, found.rows), stations: ends };
  const yard = parse({ ...head, train: 'r'.repeat(plan.train), loose: false });
  const bits = yard.switches.map(() => 0);
  for (const s of yard.switches) {
    if (s.kind === 'F' || (s.mate !== null && s.mate < s.id)) continue;
    bits[s.id] = random.int(2);
    if (s.mate !== null) bits[s.mate] = at(bits, s.id);
  }
  const train = simulate(yard, bits, plan.train).map((r) => r.end);
  const order = plan.loose ? random.shuffle(train) : train;
  return { ...head, train: order.join(''), loose: plan.loose };
}

function proved(yard: Yard, mask: number): boolean {
  const bits = yard.switches.map((s) => (mask >> s.id) & 1);
  const ends = simulate(yard, bits, yard.train.length)
    .map((r) => r.end)
    .join('');
  const order = freshOrder(yard);
  let swap = yard.loose ? swapFor(yard.train, ends) : null;
  while (swap) {
    const [a, b] = swap;
    [order[a], order[b]] = [at(order, b), at(order, a)];
    swap = swapFor(carriages(yard, order), ends);
  }
  return arrives(yard, bits, order);
}

const HOPELESS = 0.6;

class TrainyardRecipe implements Recipe<Stored> {
  readonly first = FIRST;
  readonly tries = 400;
  readonly triesIfFar = 3000;

  attempt({ level, goal, seed, within }: Ask): Rated<Stored> | null {
    const layout = lay(planOf(level), seed);
    if (layout === null) return null;
    const yard = parse(layout);
    const sim = new Sim(yard);
    const bits = sim.judge();
    if (bits === null) return null;
    if (Math.abs(sim.rate(16, 1) - goal) > within + HOPELESS) return null;
    const rating = sim.rate(100, 2);
    return Math.abs(rating - goal) < within && proved(yard, bits) ? { level: layout, rating } : null;
  }
}

export const generator = new Procedural(new TrainyardRecipe());
