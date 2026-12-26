import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { Sim } from './fast.ts';
import { COUNT, level as fixedLevel } from './levels.ts';
import { GUEST } from './notes.ts';
import { RULE, isWon, rulesOf, status, words, type Kind, type Level, type Rule } from './rules.ts';

const NAMES = Object.keys(GUEST);
const WISHES = 13;
const EACH = 2;

type Special = 'b' | 'v' | 'fix';
const MIXES: readonly (readonly Special[])[] = [['b'], ['fix'], ['v'], ['b', 'fix'], ['b', 'v'], ['v', 'fix']];

const PLAIN: ReadonlySet<Kind> = new Set(['n', 'a', 'c', 'p']);
const PLACES: readonly Kind[] = ['c', 'C', 'p', 'P', 's', 'u', 'e'];
const PAIRS: readonly Kind[] = ['n', 'N', 'a', 'A', 'o', 'O'];

const SIZES: readonly (readonly (readonly [number, number])[])[] = [
  [
    [4, 7],
    [4, 8],
  ],
  [
    [4, 8],
    [5, 9],
  ],
  [
    [5, 9],
    [5, 10],
  ],
  [[5, 10]],
];

interface Plan {
  readonly c: number;
  readonly guests: number;
  readonly fix: number;
  readonly mix: readonly Special[];
  readonly plain: number;
}

function planOf(random: Rng, level: number, goal: number): Plan {
  const mix = at(MIXES, Math.floor((level - COUNT - 1) / 10) % MIXES.length);
  const fix = mix.includes('fix') ? 1 : 0;
  const step = Math.min(SIZES.length - 1, (goal < 3.8 ? 0 : goal < 4.8 ? 1 : goal < 5.8 ? 2 : 3) + fix);
  const [c, guests] = random.pick(at(SIZES, step));
  return {
    c,
    guests: mix.includes('v') ? Math.min(guests, 2 * c - 1) : guests,
    fix,
    mix,
    plain: goal < 3.8 ? 16 : goal < 4.8 ? 6 : goal < 5.8 ? 2 : 1,
  };
}

function table(random: Rng, plan: Plan): Level {
  const chairs = Array.from({ length: 2 * plan.c }, (_, s) => s);
  return {
    c: plan.c,
    g: random.shuffle(NAMES).slice(0, plan.guests),
    sol: random.shuffle(chairs).slice(0, plan.guests),
    fix: plan.fix,
    r: [],
  };
}

function truths(level: Level, mix: readonly Special[]): Rule[] {
  const out: Rule[] = [];
  const add = (g: number, k: Kind, x = -1, y = -1): void => {
    const rule = { g, k, x, y };
    if (status(level, rule, level.sol) === 'ok') out.push(rule);
  };
  const guests = level.g.map((_, g) => g);
  for (const g of guests.slice(level.fix)) {
    for (const k of PLACES) add(g, k);
    if (mix.includes('v')) add(g, 'v');
    for (const x of guests) {
      if (x === g) continue;
      for (const k of PAIRS) add(g, k, x);
      if (mix.includes('b')) for (const y of guests) if (y > x && y !== g) add(g, 'b', x, y);
    }
  }
  return out;
}

const names = (rule: Rule, g: number): boolean => rule.x === g || rule.y === g;

const asked = (rules: readonly Rule[], g: number): number => rules.filter((r) => r.g === g).length;

function draw(random: Rng, plan: Plan, from: readonly Rule[], chosen: readonly Rule[]): Rule {
  const fresh = from.filter((r) => !asked(chosen, r.g));
  const pool = fresh.length && random() < 0.8 ? fresh : from;
  const kinds = [...new Set(pool.map((r) => r.k))];
  const weighted = kinds.flatMap((k) => Array.from({ length: PLAIN.has(k) ? plan.plain : 4 }, () => k));
  const kind = random.pick(weighted);
  return random.pick(pool.filter((r) => r.k === kind));
}

function narrowed(random: Rng, plan: Plan, level: Level, all: readonly Rule[]): Rule[] | null {
  const chosen = [...level.r];
  const must: ((r: Rule) => boolean)[] = plan.mix.filter((k) => k !== 'fix').map((k) => (r: Rule) => r.k === k);
  for (let g = 0; g < level.fix; g++) must.push((r) => names(r, g));
  for (const wanted of must) {
    if (chosen.some(wanted)) continue;
    const some = all.filter((r) => wanted(r) && !asked(chosen, r.g));
    if (!some.length) return null;
    chosen.push(draw(random, plan, some, chosen));
  }
  while (chosen.length <= WISHES + 4) {
    const other = new Sim({ ...level, r: chosen }).other();
    if (other === null) return chosen;
    if (other === undefined) {
      const open = all.filter((r) => !chosen.includes(r) && asked(chosen, r.g) < EACH);
      if (!open.length) return null;
      chosen.push(draw(random, plan, open, chosen));
      continue;
    }
    const against = all.filter((r) => asked(chosen, r.g) < EACH && status(level, r, other) !== 'ok');
    if (!against.length) return null;
    chosen.push(draw(random, plan, against, chosen));
  }
  return null;
}

function needed(random: Rng, plan: Plan, level: Level, rules: readonly Rule[]): Rule[] {
  let out = [...rules];
  const hard = plan.plain <= 2;
  const first = (r: Rule): number => (PLAIN.has(r.k) === hard ? 0 : 1);
  for (const rule of random.shuffle(rules).sort((a, b) => first(a) - first(b))) {
    const without = out.filter((r) => r !== rule);
    if (new Sim({ ...level, r: without }).other() === null) out = without;
  }
  return out;
}

const LINE = 17;

const lines = (level: Level, g: number): number =>
  Math.max(
    1,
    rulesOf(level, g).reduce((sum, r) => sum + (words(level, RULE[r.k], r).length > LINE ? 2 : 1), 0),
  );

function height(level: Level): number {
  let out = 0;
  for (let g = 0; g < level.g.length; g += 2)
    out += 2 + Math.max(lines(level, g), g + 1 < level.g.length ? lines(level, g + 1) : 0);
  return out;
}

const HIGHEST = Math.max(...Array.from({ length: COUNT }, (_, i) => height(fixedLevel(i + 1))));

function complete(plan: Plan, level: Level): boolean {
  const special = plan.mix.every((k) => k === 'fix' || level.r.some((r) => r.k === k));
  const fixed = level.g.slice(0, level.fix).every((_, g) => level.r.some((r) => names(r, g)));
  return special && fixed && level.r.length <= WISHES && height(level) <= HIGHEST;
}

const proved = (level: Level): boolean =>
  isWon(level, level.sol) && level.r.every((r) => status(level, r, level.sol) === 'ok');

const CLOSE = 0.3;
const CHANGES = 32;

class Search {
  private readonly random: Rng;
  private readonly plan: Plan;
  private readonly bare: Level;
  private readonly all: readonly Rule[];
  private readonly seed: number;

  constructor(plan: Plan, random: Rng, seed: number) {
    this.random = random;
    this.plan = plan;
    this.seed = seed;
    this.bare = table(random, plan);
    this.all = truths(this.bare, plan.mix);
  }

  from(kept: readonly Rule[]): Rated<Level> | null {
    const { random, plan, bare, all } = this;
    const wishes = narrowed(random, plan, { ...bare, r: kept }, all);
    if (!wishes) return null;
    const rules = needed(random, plan, bare, wishes).sort((a, b) => a.g - b.g);
    const level = { ...bare, r: rules };
    return complete(plan, level) ? { level, rating: new Sim(level).rate(40, rng(this.seed)) } : null;
  }

  near(goal: number): Rated<Level> | null {
    let best = this.from([]);
    const off = (r: Rated<Level>): number => Math.abs(r.rating - goal);
    for (let k = 0; k < CHANGES && best && off(best) > CLOSE; k++) {
      const next = this.from(this.random.shuffle(best.level.r).slice(1 + this.random.int(3)));
      if (next && off(next) < off(best)) best = next;
    }
    return best;
  }
}

class SeatingRecipe implements Recipe<Level> {
  readonly first = COUNT;
  readonly tries = 6;
  readonly triesIfFar = 30;

  attempt({ level, goal, seed, within }: Ask): Rated<Level> | null {
    const random = rng(seed);
    const found = new Search(planOf(random, level, goal), random, seed + 1).near(goal);
    return found && Math.abs(found.rating - goal) < within && proved(found.level) ? found : null;
  }
}

export const generator = new Procedural(new SeatingRecipe());
