import { triesToWin } from '../../engine/odds.ts';
import { heat } from '../../levels/difficulty.ts';
import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { LEVELS, type Level } from './levels.ts';
import { cleared, makeRoom, moveName, play, type Room } from './rules.ts';
import { search } from './solver.ts';

const FIRST = LEVELS.length;
const WIDTH = 5;
const MOST = 4;
const HOLES = 3;
const MOST_TURNS = 9;
const FEWEST_BEST = 3;
const MOST_BEST = 8;
const SPARE = 4;
const STEPS = 60;
const CLOSE = 0.35;
const PATIENCE = 24;
const FAR = 1.5;

const MIXES = [
  'ab', 'bt', 'sk', 'an', 'bh', 'st', 'at', 'bn', 'aw', 'tn', 'as', 'wt', 'ah', 'sc', 'bc', 'sh',
  'ac', 'bw', 'tk', 'ws', 'th', 'wn', 'tc', 'nh',
] as const; // prettier-ignore

interface Plan {
  readonly rows: number;
  readonly special: readonly string[];
  readonly items: string;
  readonly monsters: number;
}

function planOf(level: number): Plan {
  const hot = heat(level, FIRST);
  const n = level - FIRST - 1;
  const mix = at(MIXES, Math.floor(n / 10) % MIXES.length).split('');
  return {
    rows: hot < 0.25 && n % 3 === 0 ? 5 : 6,
    special: mix.filter((c) => 'asbtw'.includes(c)),
    items: mix
      .filter((c) => 'knhc'.includes(c))
      .map((c) => `${c === 'c' ? 's' : c}1`)
      .join(''),
    monsters: hot < 0.2 ? 2 : hot < 0.7 ? 3 : 4,
  };
}

type Tiles = readonly string[];

const isMonster = (c: string): boolean => 'rasbtw'.includes(c);

function near(tiles: Tiles, i: number): boolean {
  const hero = tiles.indexOf('@');
  const dx = Math.abs((i % WIDTH) - (hero % WIDTH));
  const dy = Math.abs(Math.floor(i / WIDTH) - Math.floor(hero / WIDTH));
  return dx < 2 && dy < 2;
}

function emptyTile(tiles: Tiles, random: Rng): number {
  let i = random.int(tiles.length);
  while (tiles[i] !== '.') i = random.int(tiles.length);
  return i;
}

const fair = (tiles: Tiles): boolean => tiles.every((c, i) => !isMonster(c) || !near(tiles, i));

function lay(plan: Plan, random: Rng): Tiles {
  const tiles = Array.from({ length: WIDTH * plan.rows }, () => '.');
  tiles[random.int(tiles.length)] = '@';
  const count = Math.max(plan.special.length, Math.min(MOST, plan.monsters + random.int(2)));
  for (let m = 0; m < count; m++) {
    let i = emptyTile(tiles, random);
    while (near(tiles, i)) i = emptyTile(tiles, random);
    tiles[i] = plan.special[m] ?? random.pick(['r', 'r', ...plan.special]);
  }
  const pits = plan.special.includes('s') ? 1 + random.int(HOLES) : random.int(HOLES + 1);
  for (let k = 0; k < pits; k++) tiles[emptyTile(tiles, random)] = 'o';
  for (let k = random.int(HOLES + 1); k > 0; k--) tiles[emptyTile(tiles, random)] = '#';
  return tiles;
}

function allowed(plan: Plan, tiles: Tiles): boolean {
  const count = (test: (c: string) => boolean): number => tiles.filter(test).length;
  const monsters = count(isMonster);
  return (
    monsters >= plan.monsters &&
    monsters <= MOST &&
    plan.special.every((s) => tiles.includes(s)) &&
    count((c) => c === 'o') <= HOLES &&
    count((c) => c === '#') <= HOLES &&
    fair(tiles)
  );
}

function change(tiles: Tiles, random: Rng): Tiles {
  const next = [...tiles];
  const things = tiles.map((_, i) => i).filter((i) => tiles[i] !== '.');
  const thing = random.pick(things);
  const free = emptyTile(tiles, random);
  const kind = random.int(8);
  if (kind === 0) next[free] = random.pick(['o', '#', 'r']);
  else if (kind === 1 && next[thing] !== '@') next[thing] = '.';
  else {
    next[free] = at(next, thing);
    next[thing] = '.';
  }
  return next;
}

const mapOf = (tiles: Tiles): string[] =>
  Array.from({ length: tiles.length / WIDTH }, (_, y) => tiles.slice(y * WIDTH, (y + 1) * WIDTH).join(''));

interface Pick {
  readonly level: Level;
  readonly rating: number;
  readonly solution: readonly number[];
}

export const scale = (raw: number): number => ((raw - 3) * 7) / 9.7;

export function judge(map: readonly string[], items: string, goal: number): Pick | null {
  const found = search(makeRoom(map, items), MOST_TURNS);
  if (!found || found.best < FEWEST_BEST || found.best > MOST_BEST) return null;
  const ratings = triesToWin(found.graph, MOST_TURNS);
  let pick: Pick | null = null;
  for (let turns = Math.max(4, found.best); turns <= Math.min(MOST_TURNS, found.best + SPARE); turns++) {
    const raw = ratings[turns];
    if (raw === null || raw === undefined) continue;
    const rating = scale(raw);
    if (pick && Math.abs(rating - goal) >= Math.abs(pick.rating - goal)) continue;
    pick = { level: { map: [...map], items, turns, best: found.best }, rating, solution: found.solution };
  }
  return pick;
}

function allMatter({ map, items, best }: Level): boolean {
  const fewest = (m: readonly string[], i: string): number => search(makeRoom(m, i), best, undefined, true)?.best ?? 0;
  for (let j = 0; j < items.length; j += 2) {
    const without = fewest(map, items.slice(0, j) + items.slice(j + 2));
    if (without && without <= best) return false;
  }
  const monsters = map.join('').split('').filter(isMonster).length;
  return Array.from({ length: monsters }, (_, m) => {
    let k = 0;
    const without = map.map((row) => row.replace(/[rasbtw]/g, (c) => (k++ === m ? '.' : c)));
    return fewest(without, items);
  }).every((without) => without !== best);
}

function proved({ map, items, turns }: Level, solution: readonly number[]): boolean {
  const room: Room = makeRoom(map, items);
  let now = room.start;
  for (const a of solution) now = play(room, now, moveName(a));
  return cleared(now) && solution.length <= turns;
}

class DungeonRecipe implements Recipe<Level> {
  readonly first = FIRST;
  readonly tries = 6;
  readonly triesIfFar = 30;

  attempt({ level, goal, seed, within }: Ask): Rated<Level> | null {
    const plan = planOf(level);
    const random = rng(seed);
    let tiles = lay(plan, random);
    let off = Infinity;
    let best: Pick | null = null;
    for (let step = 0; step < STEPS && off > CLOSE; step++) {
      if (step === PATIENCE && off > FAR) break;
      const changed = step ? change(tiles, random) : tiles;
      if (step && !allowed(plan, changed)) continue;
      const found = judge(mapOf(changed), plan.items, goal);
      if (!found) continue;
      const now = Math.abs(found.rating - goal);
      if (now > off) continue;
      tiles = changed;
      if (now === off) continue;
      off = now;
      if (now < within && allMatter(found.level)) best = found;
    }
    return best && proved(best.level, best.solution) ? { level: best.level, rating: best.rating } : null;
  }
}

export const generator = new Procedural(new DungeonRecipe());
