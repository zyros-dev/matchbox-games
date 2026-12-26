import { heat } from '../../levels/difficulty.ts';
import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { effort, greedy } from './player.ts';
import { LEVELS, type Stored } from './levels.ts';
import { canDig, fresh, isWon, posted, readLevel, route, step, type Level } from './rules.ts';
import { finish, solve, type Plan as Way } from './solver.ts';

const FIRST = LEVELS.length;

interface Plan {
  readonly cols: number;
  readonly rows: number;
  readonly foods: number;
  readonly stones: number;
  readonly clay: number;
  readonly rivals: number;
  readonly honey: number;
  readonly soldier: boolean;
}

type Special = 'clay' | 'red' | 'honey' | 'soldiers';

const MIXES: readonly (readonly Special[])[] = [
  ['clay'],
  ['red'],
  ['honey'],
  ['red', 'clay'],
  ['red', 'soldiers'],
  ['clay', 'honey'],
  [],
  ['red', 'honey'],
];

function planOf(level: number): Plan {
  const hot = heat(level, FIRST);
  const n = level - FIRST - 1;
  const mix = at(MIXES, Math.floor(n / 10) % MIXES.length);
  const has = (s: Special): boolean => mix.includes(s);
  const big = hot >= 0.2;
  return {
    cols: big ? 7 : 6,
    rows: big ? 8 : 7,
    foods: hot < 0.12 ? 4 : hot < 0.3 ? 5 : hot < 0.55 ? 6 : hot < 0.8 ? 7 : 8,
    stones: 4 + (n % 3),
    clay: has('clay') ? (big ? 6 : 4) + (n % 3) : 0,
    rivals: has('soldiers') ? 2 : has('red') ? 1 + (n % 2) : 0,
    honey: has('honey') ? 1 + (n % 2) : 0,
    soldier: has('soldiers'),
  };
}

function lay(plan: Plan, seed: number): string[] | null {
  const random = rng(seed);
  const { cols, rows } = plan;
  const kind = Array.from({ length: cols * rows }, () => '.');
  const order = random.shuffle(kind.map((_, i) => i));
  const beside = (a: number, b: number): boolean =>
    Math.abs((a % cols) - (b % cols)) + Math.abs(Math.floor(a / cols) - Math.floor(b / cols)) <= 1;
  const next = (i: number, k: string): boolean => kind.some((other, j) => other === k && beside(i, j));
  const put = (k: string, count: number, fits: (i: number) => boolean): boolean => {
    let left = count;
    for (const i of order) {
      if (left === 0) break;
      if (kind[i] !== '.' || !fits(i)) continue;
      kind[i] = k;
      left--;
    }
    return left === 0;
  };
  const open = (i: number): boolean => !next(i, 'r');
  const clear = (i: number): boolean => open(i) && !next(i, 'N');
  const placed =
    put('N', 1, () => true) &&
    put('r', plan.rivals, (i) => !next(i, 'N') && !next(i, 'r')) &&
    put('o', plan.foods, (i) => !next(i, 'N') && !next(i, 'o') && (plan.soldier || open(i))) &&
    put('s', plan.soldier ? 1 : 0, clear) &&
    put('+', plan.honey, clear) &&
    put('#', plan.stones, open) &&
    put('~', plan.clay, open);
  if (!placed) return null;
  return Array.from({ length: rows }, (_, r) => kind.slice(r * cols, (r + 1) * cols).join(''));
}

function matters(L: Level, best: Way, plan: Plan): boolean {
  if (plan.honey > 0 && !L.honey.some((i) => best.cells[i])) return false;
  if (plan.clay > 0) {
    const soft = solve({ ...L, cost: L.cost.map((c) => Math.min(c, 1)) });
    if (soft && soft.cost >= best.cost) return false;
  }
  if (plan.rivals > 0 && !plan.soldier) {
    const calm = solve({ ...L, guard: L.guard.map(() => false) });
    if (!calm || calm.cost >= best.cost) return false;
  }
  return true;
}

function proved(L: Level, cells: readonly boolean[]): boolean {
  let par = fresh(L);
  for (let grew = true; grew;) {
    grew = false;
    for (let c = 0; c < L.n; c++) {
      if (!cells[c] || (par[c] ?? -1) >= 0 || !canDig(L, c, posted(L, par))) continue;
      const pen = at(L.nb, c).find((i) => (par[i] ?? -1) >= 0);
      if (pen === undefined) continue;
      const made = step(L, par, pen, c);
      if (made.kind !== 'dug') continue;
      par = made.par;
      grew = true;
    }
  }
  return isWon(L, par);
}

function hinted(L: Level): boolean {
  const dug = fresh(L).map((p) => p >= 0);
  const plan = finish(L, dug);
  return plan?.cost === L.digs && route(L, dug, plan.cells) !== null;
}

const EASY = 3.6;
export const SCALE = 0.98;
const GAMES = 40;
const LOOK = 8;
const HOPELESS = 0.7;

class AntsRecipe implements Recipe<Stored> {
  readonly first = FIRST;
  readonly tries = 60;
  readonly triesIfFar = 300;

  attempt({ level, goal, seed, within }: Ask): Rated<Stored> | null {
    const plan = planOf(level);
    const rows = lay(plan, seed);
    if (rows === null) return null;
    const board = readLevel({ digs: 0, rows });
    const best = solve(board);
    if (!best || (goal >= EASY && greedy(board, best.cost))) return null;
    const played = effort(board, best.cost);
    const rate = (games: number): number => played(games) * SCALE;
    if (within < Infinity && Math.abs(rate(LOOK) - goal) > Math.max(within, HOPELESS)) return null;
    const rating = rate(GAMES);
    if (Math.abs(rating - goal) >= within || !matters(board, best, plan)) return null;
    const L = { ...board, digs: best.cost };
    return proved(L, best.cells) && hinted(L) ? { level: { digs: best.cost, rows }, rating } : null;
  }
}

export const generator = new Procedural(new AntsRecipe());
