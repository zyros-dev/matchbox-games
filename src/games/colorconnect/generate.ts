import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { Partition } from './partition.ts';
import { effort, ratingOf } from './rate.ts';
import { write, type Level } from './rules.ts';
import { Solver } from './solver.ts';

export const FIRST_WALLS = 21;

const FIRST = 40;
const TRIES = 50;
const FEW_WALLS = 2;
const MOST_WALLS = 7;

interface Plan {
  readonly size: number;
  readonly least: number;
  readonly most: number;
  readonly walls: boolean;
}

export const walledLevel = (level: number): boolean =>
  level >= FIRST_WALLS && Math.floor((level - FIRST_WALLS) / 10) % 2 === 0;

const COLORS: Readonly<Record<number, readonly [number, number]>> = {
  4: [3, 4],
  5: [4, 5],
  6: [4, 7],
  7: [5, 9],
  8: [6, 10],
};

function sizeFor(goal: number, random: Rng): number {
  if (goal < 1.35) return 4;
  if (goal < 2) return 5;
  if (goal < 2.8) return 5 + random.int(2);
  if (goal < 3.6) return 6 + random.int(2);
  if (goal < 4.6) return 7 + random.int(2);
  return 8;
}

function planOf({ level, goal }: Ask, random: Rng): Plan {
  const size = level <= 3 ? 4 : sizeFor(goal, random);
  const [least, most] = COLORS[size] ?? [3, 4];
  return { size, least, most, walls: walledLevel(level) };
}

const inner = (size: number): [number, number][] =>
  Array.from({ length: size * size }, (_, c) => c).flatMap((c) => {
    const out: [number, number][] = [];
    if (c % size < size - 1) out.push([c, c + 1]);
    if (c + size < size * size) out.push([c, c + size]);
    return out;
  });

const steps = (lines: readonly (readonly number[])[]): Set<string> =>
  new Set(lines.flatMap((l) => l.slice(1).map((c, i) => [c, at(l, i)].sort((a, b) => a - b).join('-'))));

class Search {
  private readonly plan: Plan;
  private readonly random: Rng;
  private readonly partition: Partition;
  private walls: [number, number][] = [];

  constructor(plan: Plan, random: Rng) {
    this.plan = plan;
    this.random = random;
    this.partition = new Partition(plan.size, random);
    this.partition.stir(plan.size * plan.size * 3, plan.least, plan.most);
  }

  unique(): { level: Level; answer: Uint8Array } | null {
    if (this.plan.walls) this.scatter();
    for (let k = 0; k < TRIES; k++) {
      const level = this.level();
      const solver = new Solver(level);
      const { count, sure, found } = solver.count();
      const [first, second] = found;
      if (first && count === 1 && sure) return { level, answer: first };
      const differ = first && second ? solver.edges.filter((_, e) => first[e] !== second[e]) : [];
      if (!this.block(differ)) this.change(differ.flatMap(({ a, b }) => [a, b]));
    }
    return null;
  }

  private level(): Level {
    const dots = this.partition.lines.map((l): [number, number] => [at(l, 0), at(l, l.length - 1)]);
    return { size: this.plan.size, dots, walls: this.walls };
  }

  private scatter(): void {
    const used = steps(this.partition.lines);
    const free = inner(this.plan.size).filter(([a, b]) => !used.has(`${a}-${b}`));
    this.walls = this.random.shuffle(free).slice(0, FEW_WALLS + this.random.int(3));
  }

  private block(differ: readonly { a: number; b: number }[]): boolean {
    if (!this.plan.walls || this.walls.length >= MOST_WALLS) return false;
    const used = steps(this.partition.lines);
    const spare = differ.filter(({ a, b }) => !used.has(`${a}-${b}`));
    if (!spare.length) return false;
    const { a, b } = this.random.pick(spare);
    this.walls = [...this.walls, [a, b]];
    return true;
  }

  private change(near: readonly number[]): void {
    this.partition.stir(2, this.plan.least, this.plan.most, near);
    if (!this.plan.walls) return;
    const used = steps(this.partition.lines);
    this.walls = this.walls.filter(([a, b]) => !used.has(`${a}-${b}`));
  }
}

class ConnectRecipe implements Recipe<string> {
  readonly first = FIRST;
  readonly tries = 24;
  readonly triesIfFar = 60;

  attempt(ask: Ask): Rated<string> | null {
    const random = rng(ask.seed);
    const plan = planOf(ask, random);
    const made = new Search(plan, random).unique();
    if (!made) return null;
    const { level, answer } = made;
    if (plan.walls && level.walls.length < FEW_WALLS) return null;
    const lines = this.shuffled(level, random);
    return { level: write(lines), rating: ratingOf(level, effort(level, answer)) };
  }

  private shuffled(level: Level, random: Rng): Level {
    return { ...level, dots: random.shuffle(level.dots) };
  }
}

export const generator = new Procedural(new ConnectRecipe());
