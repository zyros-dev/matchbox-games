/**
 * Lays out a generated yard from its level number and a seed, written the same way as the levels made by hand.
 * tools/make-trainyard.mjs picks the try that fits best and finds the setting that solves it. Players have saved
 * positions on these yards, so never change what this returns. Whole numbers only.
 */
import { heat } from '../../lib/endless.ts';
import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { parseYard, simulate } from './rules.ts';

/** The hand-ordered levels come first. */
export const FIRST = 48;
/** The yards made by hand never have more switches than this in one row. */
const IN_ROW = 4;
const COLORS = ['r', 'g', 'b', 'y', 'k'];

export interface Plan {
  readonly lanes: number;
  readonly depth: number;
  readonly switches: number;
  readonly train: number;
  /** Pairs of switches joined by a rod, bolted switches, and switches that stay as they are set. */
  readonly joined: number;
  readonly bolted: number;
  readonly still: number;
  readonly loose: boolean;
}

/** How large a yard is, from easy to hard: lanes, rows, switches, carriages. */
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

/**
 * Round switches are everywhere. Every ten levels bring what goes with them: rods, bolts, a loose train or nothing
 * more. So no yard has more than two special rules.
 */
export function planOf(level: number): Plan {
  const hot = heat(level, FIRST);
  const n = level - FIRST - 1;
  const mix = Math.floor(n / 10) % 4;
  // A loose train is easier at the same size, so it gets a larger one.
  const step = Math.floor(hot * 7.4) + (mix === 2 ? 1 : 0);
  const [lanes, depth, switches, train] = at(SIZES, Math.min(step, SIZES.length - 1));
  return {
    lanes,
    depth,
    switches,
    train,
    joined: mix === 0 ? (switches > 6 && n % 3 ? 2 : 1) : 0,
    bolted: mix === 1 ? (switches > 5 && n % 2 ? 2 : 1) : 0,
    // A small yard needs all its switches to do something by themselves.
    still: switches < 6 ? 0 : hot < 0.75 && !(mix === 0 && switches > 6 && n % 3) ? n % 3 : n % 2,
    loose: mix === 2,
  };
}

/** A switch or a piece of plain track, before it is written down. */
interface Spot {
  readonly lane: number;
  readonly to: readonly number[];
  kind: string;
}

/** One row: a cell for every lane that a track leads into. Tracks may meet, but never cross. */
function row(random: Rng, lanes: number, from: readonly number[]): Spot[] {
  let lowest = 0;
  return from.map((lane) => {
    const free = [lane - 1, lane, lane + 1].filter((to) => to >= lowest && to < lanes);
    let to: number[];
    if (free.length > 1 && random.int(100) < 62) {
      // Mostly two neighbors, now and then left or right.
      const drop = free.length > 2 ? (random.int(6) ? 2 * random.int(2) : 1) : -1;
      to = random.shuffle(free.filter((_, i) => i !== drop));
    } else to = [random.pick(free)];
    lowest = Math.max(...to);
    return { lane, to, kind: '' };
  });
}

const arrow = (from: number, to: number): string => (to < from ? '<' : to > from ? '>' : '|');

/** The yard in the form of `LEVELS`, or null when this seed gives no yard of the planned shape. */
export function lay(plan: Plan, seed: number): string | null {
  const random = rng(seed);
  const start = 1 + random.int(plan.lanes - 2);
  const rows: Spot[][] = [];
  let reached = [start];
  for (let r = 0; r < plan.depth; r++) {
    const spots = row(random, plan.lanes, reached);
    if (spots.filter((s) => s.to.length > 1).length > IN_ROW) return null;
    rows.push(spots);
    reached = [...new Set(spots.flatMap((s) => s.to))].sort((a, b) => a - b);
  }
  const switches = rows.flat().filter((s) => s.to.length > 1);
  if (switches.length !== plan.switches || reached.length < 2) return null;

  // A rod goes between two switches side by side in a row, with nothing in between. One rod to a row.
  const near = rows.map((spots) =>
    spots.flatMap((a, i): [Spot, Spot][] => {
      const b = spots[i + 1];
      return b && a.to.length > 1 && b.to.length > 1 && b.lane - a.lane <= 2 ? [[a, b]] : [];
    }),
  );
  let rods = 0;
  for (const pairs of random.shuffle(near.filter((p) => p.length))) {
    if (rods === plan.joined) break;
    const [a, b] = random.pick(pairs);
    a.kind = b.kind = 'j';
    rods++;
  }
  if (rods < plan.joined) return null;
  const rest = random.shuffle(switches.filter((s) => !s.kind));
  rest.forEach((s, i) => {
    s.kind = i < plan.bolted ? 'F' : i < plan.bolted + plan.still ? 'h' : 'f';
  });

  const grid = rows
    .map((spots) =>
      Array.from({ length: plan.lanes }, (_, lane) => {
        const s = spots.find((x) => x.lane === lane);
        return s ? s.kind + s.to.map((to) => arrow(lane, to)).join('') : '';
      }).join(','),
    )
    .join('/');
  const colors = random.shuffle(COLORS);
  const ends = Array.from({ length: plan.lanes }, (_, lane) => {
    const i = reached.indexOf(lane);
    return i < 0 ? '.' : at(colors, i);
  }).join('');

  // Built backwards: set the switches, send a train, and give each carriage the color of where it arrived.
  const yard = parseYard(`${start} ${grid} ${ends} ${'r'.repeat(plan.train)}`);
  const bits = yard.switches.map(() => 0);
  for (const s of yard.switches) {
    if (s.kind === 'F' || (s.mate !== null && s.mate < s.id)) continue;
    bits[s.id] = random.int(2);
    if (s.mate !== null) bits[s.mate] = at(bits, s.id);
  }
  const train = simulate(yard, bits, plan.train).map((r) => r.end);
  const order = plan.loose ? random.shuffle(train) : train;
  return `${start} ${grid} ${ends} ${order.join('')}${plan.loose ? ' loose' : ''}`;
}
