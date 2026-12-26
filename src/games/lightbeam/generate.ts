/**
 * Lays out a generated cave from its plan and a seed: the light is grown first, in the solved cave, and the mirrors are
 * scrambled after. tools/make-lightbeam.mjs picks the try that fits best. Players have saved positions on these caves,
 * so never change what this returns. Whole numbers only.
 */
import { heat } from '../../lib/endless.ts';
import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { DX, DY, type Color } from './rules.ts';

/** The hand-ordered levels come first. */
export const FIRST = 48;

export type Special = 'rock' | 'cube' | 'color' | 'bat' | 'chain' | 'lamps';

export interface Plan {
  readonly w: number;
  readonly h: number;
  /** At most two. */
  readonly rules: readonly Special[];
  /** Mirrors and cubes that the light uses in the solved cave. */
  readonly used: number;
  /** Mirrors beside the way, there to lead astray. */
  readonly spare: number;
}

export interface Cave {
  readonly rows: readonly string[];
  readonly links: readonly (readonly [number, number])[];
  /** The fewest turns, if the cave has only one solution. */
  readonly least: number;
}

/** Every ten levels bring another two rules. */
const MIXES: readonly (readonly [Special, Special])[] = [
  ['rock', 'cube'],
  ['color', 'bat'],
  ['cube', 'chain'],
  ['lamps', 'rock'],
  ['cube', 'color'],
  ['chain', 'bat'],
  ['cube', 'lamps'],
  ['rock', 'color'],
  ['cube', 'bat'],
  ['lamps', 'chain'],
  ['rock', 'chain'],
  ['color', 'lamps'],
  ['cube', 'rock'],
  ['bat', 'lamps'],
  ['color', 'chain'],
  ['bat', 'rock'],
];

/** Sizes and numbers of mirrors, from the easiest to the hardest. All sizes are among those of the first levels. */
const STEPS = [
  { below: 0.08, w: 5, h: 5, used: 5, spare: 0 },
  { below: 0.2, w: 5, h: 5, used: 5, spare: 1 },
  { below: 0.35, w: 5, h: 6, used: 6, spare: 1 },
  { below: 0.5, w: 5, h: 6, used: 7, spare: 1 },
  { below: 0.65, w: 6, h: 6, used: 8, spare: 1 },
  { below: 0.8, w: 6, h: 7, used: 9, spare: 1 },
  { below: 0.9, w: 6, h: 7, used: 10, spare: 2 },
  { below: 2, w: 7, h: 8, used: 11, spare: 2 },
] as const;

export function planOf(level: number): Plan {
  const hot = heat(level, FIRST);
  const step = STEPS.find((s) => hot < s.below) ?? at(STEPS, STEPS.length - 1);
  const rules = at(MIXES, Math.floor((level - FIRST - 1) / 10) % MIXES.length);
  return { w: step.w, h: step.h, used: step.used, spare: step.spare, rules };
}

interface Beam {
  readonly i: number;
  readonly d: number;
  readonly c: Color;
  readonly lamp: number;
  /** Mirrors and cubes passed, and the last open cell since the latest of them, or -1. */
  readonly bends: number;
  readonly tip: number;
  readonly tipColor: Color;
}

/** Something that stands in the solved cave. `lean` is 0 like /, 1 like \. */
interface Thing {
  readonly t: 'lamp' | 'open' | 'mirror' | 'cube' | 'glass' | 'rock' | 'bat' | 'crystal';
  readonly d?: number;
  lean?: number;
  readonly c?: Color;
}

const tint = (random: Rng): Color => (1 + random.int(3)) as Color;

export function lay(plan: Plan, seed: number): Cave | null {
  const random = rng(seed);
  const { w, h } = plan;
  const has = (s: Special): boolean => plan.rules.includes(s);
  const cells: (Thing | undefined)[] = Array.from({ length: w * h }, () => undefined);
  const step = (i: number, d: number): number => {
    const x = (i % w) + at(DX, d);
    const y = Math.floor(i / w) + at(DY, d);
    return x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x;
  };
  const queue: Beam[] = [];
  const lamps = has('lamps') ? 2 : 1;
  for (let k = 0, tries = 0; k < lamps; tries++) {
    if (tries > 40) return null;
    const side = random.int(4);
    // On the edge, looking in.
    const along = random.int(side % 2 ? h : w);
    const i = side === 0 ? along : side === 1 ? along * w + w - 1 : side === 2 ? (h - 1) * w + along : along * w;
    if (cells[i]) continue;
    const d = (side + 2) % 4;
    cells[i] = { t: 'lamp', d };
    queue.push({ i, d, c: 0, lamp: k, bends: 0, tip: -1, tipColor: 0 });
    k++;
  }
  let used = 0;
  let cubes = has('cube') ? 1 + (plan.used > 6 ? random.int(2) : 0) : 0;
  let glass = has('color') ? 1 + (plan.used > 5 ? random.int(2) : 0) : 0;
  /** Cells for crystals: the far end of every way, and any open cell behind a mirror. */
  const tips: (readonly [number, Color])[] = [];
  const passed: (readonly [number, Color])[] = [];
  /** Lamps whose light meets a mirror or cube. */
  const bent = new Set<number>();
  const seen = new Set<number>();
  const push = (beam: Beam): void => {
    const key = beam.i * 16 + beam.d * 4 + beam.c;
    if (seen.has(key)) return;
    seen.add(key);
    queue.push(beam);
  };
  // The queue grows while it is read.
  for (const beam of queue) {
    const { d, c, bends } = beam;
    const j = step(beam.i, d);
    const end = (): void => {
      if (beam.tip >= 0) tips.push([beam.tip, beam.tipColor]);
    };
    if (j < 0) {
      end();
      continue;
    }
    let thing = cells[j];
    if (!thing) {
      const roll = random.int(100);
      const free = [d ^ 1, 3 - d].filter((e) => {
        const k = step(j, e);
        return k >= 0 && !cells[k];
      });
      if (used < plan.used && free.length && roll < 45) {
        used++;
        const out = random.pick(free);
        const cube = cubes > 0 && random.int(plan.used - used + 1) < cubes;
        if (cube) cubes--;
        thing = { t: cube ? 'cube' : 'mirror', lean: out === (d ^ 1) ? 0 : 1 };
      } else if (glass > 0 && !c && roll >= 80) {
        glass--;
        thing = { t: 'glass', c: tint(random) };
      } else thing = { t: 'open' };
      cells[j] = thing;
    }
    switch (thing.t) {
      case 'open': {
        const behind = bends > 0;
        if (behind) passed.push([j, c]);
        push({ ...beam, i: j, tip: behind ? j : beam.tip, tipColor: behind ? c : beam.tipColor });
        break;
      }
      case 'glass':
        if (!c || c === thing.c) push({ ...beam, i: j, c: thing.c ?? 0 });
        else end();
        break;
      case 'mirror':
      case 'cube': {
        bent.add(beam.lamp);
        const next = { i: j, c, lamp: beam.lamp, bends: bends + 1, tip: -1, tipColor: 0 as Color };
        push({ ...next, d: thing.lean ? 3 - d : d ^ 1 });
        if (thing.t === 'cube') push({ ...next, d });
        break;
      }
      case 'lamp':
      case 'rock':
      case 'bat':
      case 'crystal':
        end();
        break;
    }
  }
  if (used < plan.used || bent.size < lamps || (has('cube') && !cells.some((t) => t?.t === 'cube'))) return null;
  if (has('color') && !cells.some((t) => t?.t === 'glass')) return null;

  // Crystals: at the end of every way, then some more.
  let colored = 0;
  let crystals = 0;
  const crystal = ([i, c]: readonly [number, Color]): void => {
    if (cells[i]?.t !== 'open') return;
    const own: Color = has('color') ? c : 0;
    if (own) colored++;
    crystals++;
    cells[i] = { t: 'crystal', c: own };
  };
  tips.forEach(crystal);
  const wanted = 2 + Math.floor(plan.used / 3) + random.int(2);
  const rest = random.shuffle(passed);
  for (const spot of rest) if (crystals < wanted) crystal(spot);
  if (crystals < 2 || crystals > 6 || (has('color') && !colored)) return null;

  const way = new Set(cells.flatMap((t, i) => (t?.t === 'mirror' || t?.t === 'cube' ? [i] : [])));

  // Cells that the light would reach after a wrong turn. Rocks, bats and spare mirrors go there.
  const lures: number[] = [];
  cells.forEach((thing, i) => {
    if (thing?.t !== 'mirror' && thing?.t !== 'cube') return;
    for (let d = 0; d < 4; d++)
      for (let j = step(i, d); j >= 0; j = step(j, d)) {
        const next = cells[j];
        if (!next) lures.push(j);
        else if (next.t !== 'open' && next.t !== 'crystal') break;
      }
  });
  const spots = random.shuffle([...new Set(lures)]);
  const fill = (n: number, make: () => Thing): boolean => {
    for (let k = 0; k < n; k++) {
      const i = spots.pop();
      if (i === undefined) return false;
      cells[i] = make();
    }
    return true;
  };
  if (!fill(plan.spare, () => ({ t: 'mirror', lean: random.int(2) }))) return null;
  if (has('bat') && !fill(plan.used > 6 ? 2 : 1, () => ({ t: 'bat' }))) return null;
  if (has('rock') && !fill(plan.used > 6 ? 2 + random.int(2) : 1 + random.int(2), () => ({ t: 'rock' }))) return null;

  // Chains tie two mirrors together. Then the groups are scrambled.
  const turners = cells.flatMap((t, i) => (t?.t === 'mirror' || t?.t === 'cube' ? [i] : []));
  const links: (readonly [number, number])[] = [];
  if (has('chain')) {
    // One mirror of each pair is on the way.
    const mirrors = turners.filter((i) => cells[i]?.t === 'mirror');
    const tied = random.shuffle(mirrors.filter((i) => way.has(i)));
    const others = random.shuffle(mirrors.filter((i) => !way.has(i)));
    const pairs = plan.used > 8 ? 2 : 1;
    for (let k = 0; k < pairs; k++) {
      const a = tied.pop();
      const b = (random.int(3) ? undefined : others.pop()) ?? tied.pop();
      if (a === undefined || b === undefined) return null;
      links.push([Math.min(a, b), Math.max(a, b)]);
    }
  }
  const groups = turners.filter((i) => !links.some((l) => l[1] === i));
  const order = random.shuffle(groups);
  const count = Math.max(1, Math.floor((order.length * (45 + random.int(35))) / 100));
  const turned = new Set(order.slice(0, count));
  for (const [a, b] of links) if (turned.has(a)) turned.add(b);
  const letters = Array.from({ length: w * h }, (_, i): string => {
    const thing = cells[i];
    const lean = (thing?.lean ?? 0) ^ (turned.has(i) ? 1 : 0);
    switch (thing?.t) {
      case 'lamp':
        return '^>v<'.charAt(thing.d ?? 0);
      case 'mirror':
        return lean ? 'N' : 'Z';
      case 'cube':
        return lean ? 'n' : 'z';
      case 'glass':
        return ' rab'.charAt(thing.c ?? 0);
      case 'crystal':
        return 'CRAB'.charAt(thing.c ?? 0);
      case 'rock':
        return '#';
      case 'bat':
        return 'w';
      case 'open':
      case undefined:
        return '.';
    }
  }).join('');
  const rows = Array.from({ length: h }, (_, y) => letters.slice(y * w, y * w + w));
  // A spare mirror never needs a turn, unless its chain partner is in the light.
  const least = lit(cells, step, turned, groups, links);
  return { rows, links, least };
}

/** How many turned groups the light meets in the solved cave. */
function lit(
  cells: readonly (Thing | undefined)[],
  step: (i: number, d: number) => number,
  turned: ReadonlySet<number>,
  groups: readonly number[],
  links: readonly (readonly [number, number])[],
): number {
  const met = new Set<number>();
  const seen = new Set<number>();
  const queue: (readonly [number, number, number])[] = cells.flatMap((t, i) =>
    t?.t === 'lamp' ? [[i, t.d ?? 0, 0] as const] : [],
  );
  for (const [i, d, c] of queue) {
    const j = step(i, d);
    if (j < 0) continue;
    const thing = cells[j];
    const next: (readonly [number, number, number])[] = [];
    if (thing?.t === 'mirror' || thing?.t === 'cube') {
      met.add(links.find((l) => l[1] === j)?.[0] ?? j);
      next.push([j, thing.lean ? 3 - d : d ^ 1, c]);
      if (thing.t === 'cube') next.push([j, d, c]);
    } else if (thing?.t === 'glass') {
      if (!c || c === thing.c) next.push([j, d, thing.c ?? 0]);
    } else if (thing?.t !== 'lamp' && thing?.t !== 'rock' && thing?.t !== 'bat') next.push([j, d, c]);
    for (const n of next) {
      const key = n[0] * 16 + n[1] * 4 + n[2];
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push(n);
    }
  }
  return groups.filter((g) => turned.has(g) && met.has(g)).length;
}
