import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { FAMILIAR, KNOWN, rater, type Steps } from './fast.ts';
import { LEVELS, type Level } from './levels.ts';
import { change, changed, common, familiar, matching } from './rules.ts';

const FIRST = LEVELS.length;
const LONGEST = 11;
const SHORTEST = 3;
const CLOSE = 0.3;
const NESTED = 12;
const EASIER = 3;
const EASY = 3.5;

const MIXES = [
  { letters: 4, nests: 0 },
  { letters: 5, nests: 1 },
  { letters: 4, nests: 2 },
  { letters: 5, nests: 0 },
  { letters: 4, nests: 1 },
  { letters: 5, nests: 2 },
] as const;

interface Plan {
  readonly letters: number;
  readonly nests: number;
}

function planOf(level: number, goal: number): Plan {
  const mix = at(MIXES, Math.floor((level - FIRST - 1) / 10) % MIXES.length);
  const short = mix.letters === 4 && !mix.nests && goal < EASY && level % 2 === 0;
  if (short) return { letters: 3, nests: 0 };
  return goal < EASY + 1 ? { letters: mix.letters, nests: Math.min(1, mix.nests) } : mix;
}

const ENDS = [...familiar].filter((w) => common.has(w) && !/[^s]s$/.test(w)).sort();
const endsOf = (letters: number): readonly string[] => ENDS.filter((w) => w.length === letters);
const BY_LENGTH: ReadonlyMap<number, readonly string[]> = new Map([3, 4, 5].map((n) => [n, endsOf(n)]));

function fewest(start: string, plain: Steps, all: Steps): number | null {
  const steps = plain.get(start);
  return steps !== undefined && steps === all.get(start) && steps >= SHORTEST && steps <= LONGEST ? steps : null;
}

function ladder(puzzle: Level, steps: Steps, random: Rng): string[] {
  const rungs = [puzzle.first];
  for (let word = puzzle.first; word !== puzzle.target; rungs.push(word)) {
    const away = steps.get(word) ?? 0;
    word = random.pick(FAMILIAR.next(word).filter((o) => steps.get(o) === away - 1 && !puzzle.nests.includes(o)));
  }
  return rungs;
}

function climbs(puzzle: Level, way: readonly string[]): boolean {
  let rungs: readonly string[] = [puzzle.first];
  return way.slice(1).every((word) => {
    const top = at(rungs, rungs.length - 1);
    const i = changed(top, word);
    const made = change(puzzle, rungs, i, word.charAt(i));
    if (made.kind !== 'up') return false;
    rungs = made.rungs;
    return made.won === (word === puzzle.target);
  });
}

function allBlock(puzzle: Level, best: number): boolean {
  return puzzle.nests.every((nest) => {
    const others = puzzle.nests.filter((n) => n !== nest);
    return (KNOWN.steps(puzzle.target, others, puzzle.first).get(puzzle.first) ?? best) < best;
  });
}

function rungsOf(puzzle: Level, steps: Steps): string[][] {
  const rungs: string[][] = [];
  let words = [puzzle.first];
  for (let away = (steps.get(puzzle.first) ?? 0) - 1; away > 0; away--) {
    const up = words.flatMap((w) => FAMILIAR.next(w).filter((o) => steps.get(o) === away));
    words = [...new Set(up)].filter((w) => !puzzle.nests.includes(w));
    rungs.push(words);
  }
  return rungs;
}

function withNests(first: string, target: string, count: number, random: Rng): Level | null {
  let puzzle: Level = { first, target, nests: [] };
  let steps = FAMILIAR.steps(target, [], first);
  let best = steps.get(first) ?? 0;
  while (puzzle.nests.length < count) {
    const left = count - puzzle.nests.length;
    const narrow = rungsOf(puzzle, steps).filter((words) => words.length <= left);
    if (!narrow.length) break;
    puzzle = { ...puzzle, nests: [...puzzle.nests, ...random.pick(narrow)] };
    steps = FAMILIAR.steps(target, puzzle.nests, first);
    const longer = fewest(first, steps, KNOWN.steps(target, puzzle.nests, first));
    if (longer === null || longer <= best) return null;
    best = longer;
  }
  return puzzle.nests.length && allBlock(puzzle, best) ? puzzle : null;
}

class WordLadderRecipe implements Recipe<Level> {
  readonly first = FIRST;
  readonly tries = 12;
  readonly triesIfFar = 80;

  attempt({ level, goal, seed, within }: Ask): Rated<Level> | null {
    const random = rng(seed);
    const plan = planOf(level, goal);
    const ends = BY_LENGTH.get(plan.letters) ?? [];
    const target = random.pick(ends);
    const plain = FAMILIAR.steps(target);
    const all = KNOWN.steps(target);
    const starts = ends.filter((w) => fewest(w, plain, all) !== null && matching(w, target) < plan.letters - 1);
    const found = plan.nests
      ? this.nested(starts, target, plan.nests, goal, random)
      : this.open(starts, target, goal, random);
    if (!found || Math.abs(found.rating - goal) >= within) return null;
    const steps = FAMILIAR.steps(target, found.level.nests);
    return climbs(found.level, ladder(found.level, steps, random)) ? found : null;
  }

  private open(starts: readonly string[], target: string, goal: number, random: Rng): Rated<Level> | null {
    const rate = rater(target);
    const rated = starts.map((first) => ({ level: { first, target, nests: [] }, rating: rate(first) }));
    const off = (r: Rated<Level>): number => Math.abs(r.rating - goal);
    const near = rated.filter((r) => off(r) <= CLOSE);
    if (near.length) return random.pick(near);
    return rated.reduce<Rated<Level> | null>((best, r) => (!best || off(r) < off(best) ? r : best), null);
  }

  private nested(
    starts: readonly string[],
    target: string,
    count: number,
    goal: number,
    random: Rng,
  ): Rated<Level> | null {
    const rate = rater(target);
    const pool = starts.filter((w) => rate(w) <= goal && rate(w) >= goal - EASIER);
    let best: Rated<Level> | null = null;
    for (const first of random.shuffle(pool).slice(0, NESTED)) {
      const level = withNests(first, target, count, random);
      if (!level) continue;
      const rating = rater(target, level.nests)(first);
      if (!best || Math.abs(rating - goal) < Math.abs(best.rating - goal)) best = { level, rating };
      if (Math.abs(rating - goal) <= CLOSE) break;
    }
    return best;
  }
}

export const generator = new Procedural(new WordLadderRecipe());
