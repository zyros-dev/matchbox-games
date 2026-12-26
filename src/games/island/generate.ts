import { heat } from '../../levels/difficulty.ts';
import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { ratingOf, Table, type Sample } from './fast.ts';
import { drawMap } from './layout.ts';
import { LEVELS, type Level } from './levels.ts';
import { allowed, boardOf, parts, readMap, scoreOf, type Island, type Kind } from './rules.ts';

const FIRST = LEVELS.length;
const SPECIALS: readonly (readonly [Kind, Kind])[] = [
  ['H', 'L'],
  ['Q', 'P'],
  ['M', 'K'],
  ['H', 'Q'],
  ['P', 'M'],
  ['K', 'L'],
  ['Q', 'K'],
  ['H', 'P'],
  ['M', 'Q'],
  ['K', 'H'],
  ['L', 'P'],
  ['M', 'H'],
];
const BASIC: readonly Kind[] = ['F', 'V', 'G', 'F', 'V'];
const TURNS = 1500;
const LEAST = 2000;
const MOST = 30000;
const HITS = 6;

interface Plan {
  readonly tiles: number;
  readonly spare: number;
  readonly specials: readonly Kind[];
}

function planOf(level: number, random: Rng): Plan {
  const hot = heat(level, FIRST);
  const pair = at(SPECIALS, Math.floor((level - FIRST - 1) / 10) % SPECIALS.length);
  return {
    tiles: (hot < 0.2 ? 9 : hot < 0.45 ? 10 : hot < 0.7 ? 11 : 12) + random.int(3),
    spare: 2 + random.int(3),
    specials: pair,
  };
}

function lay({ tiles, spare, specials }: Plan, random: Rng): { map: string; queue: Kind[] } {
  const rocks = specials.includes('Q') ? 1 + random.int(2) : 0;
  const map = drawMap(Math.min(19, tiles + spare + rocks), rocks, random);
  const extra = specials.flatMap((k) => Array.from({ length: 2 + random.int(2) }, () => k));
  const basic = Array.from({ length: tiles - extra.length }, () => random.pick(BASIC));
  return { map, queue: random.shuffle([...basic, ...extra]) };
}

function pickTarget(sample: Sample, games: number, goal: number): { target: number; rating: number } | null {
  let found: { target: number; rating: number } | null = null;
  for (let target = 1; target <= sample.top; target++) {
    const share = sample.shares(target);
    if (share * games < 3) break;
    const rating = ratingOf(share);
    if (!found || Math.abs(rating - goal) < Math.abs(found.rating - goal)) found = { target, rating };
  }
  return found;
}

export function idle(m: Island, tiles: readonly Kind[], spots: readonly number[]): number {
  const used = new Set<number>();
  spots.forEach((i, k) => {
    const tile = at(tiles, k);
    for (const { side, n } of parts(m, boardOf(m, tiles, spots.slice(0, k)), i, tile)) {
      if (n <= 0) continue;
      used.add(k);
      const j = m.cells[i]?.around[side];
      if (j !== undefined) used.add(spots.indexOf(j));
    }
  });
  return tiles.filter((_, k) => !used.has(k)).length;
}

function proved(m: Island, tiles: readonly Kind[], level: Level): Level | null {
  const legal = level.solution.every((i, k) =>
    allowed(m, boardOf(m, tiles, level.solution.slice(0, k)), i, at(tiles, k)),
  );
  const score = scoreOf(m, tiles, level.solution);
  return legal && score >= level.target && score <= level.best ? level : null;
}

class IslandRecipe implements Recipe<Level> {
  readonly first = FIRST;
  readonly tries = 12;
  readonly triesIfFar = 40;

  attempt({ level, goal, seed, within }: Ask): Rated<Level> | null {
    const random = rng(seed);
    const { map, queue } = lay(planOf(level, random), random);
    const m = readMap(map);
    const table = new Table(m, queue);
    const games = Math.min(MOST, Math.max(LEAST, Math.round(HITS * 4 ** Math.round(goal))));
    const quick = pickTarget(table.sample(LEAST, random), LEAST, goal);
    if (!quick || quick.rating < goal - within - 1.5) return null;
    const sample = table.sample(games, random);
    const found = pickTarget(sample, games, goal);
    if (!found || Math.abs(found.rating - goal) >= within) return null;
    const { spots, score } = table.improve(sample.arrangement, TURNS, random);
    const solution = [spots, sample.arrangement].find((way) => !idle(m, queue, way));
    if (!solution) return null;
    const made = { map, tiles: queue.join(''), target: found.target, best: score, solution };
    const proven = proved(m, queue, made);
    return proven && { level: proven, rating: found.rating };
  }
}

export const generator = new Procedural(new IslandRecipe());
