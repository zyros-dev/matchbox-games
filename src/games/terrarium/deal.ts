import type { Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { glad, isPlant, raysOf, reach, type PlantCode, type Rays } from './rules.ts';

export interface Plan {
  readonly w: number;
  readonly h: number;
  readonly lamps: number;
  readonly dishes: number;
  readonly stones: number;
  readonly plants: number;
  readonly specials: readonly Special[];
  readonly each: number;
}

export type Special = 'm' | 'b' | 'g';

const PLAIN: readonly PlantCode[] = ['f', 'c', 't', 'o', 'p', 's'];
const WANTS: Readonly<Record<string, PlantCode>> = {
  '1,1': 'f',
  '2,0': 'c',
  '0,1': 't',
  '2,1': 'o',
  '2,2': 'p',
  '3,1': 's',
};
const TRIES = 60;

const many = (c: string, n: number): string[] => new Array<string>(n).fill(c);

function scatter(plan: Plan, random: Rng): string[] {
  const things = [
    ...many('#', plan.stones),
    ...many('L', plan.lamps),
    ...many('W', plan.dishes),
    ...plan.specials.flatMap((s) => many(s, plan.each)),
    ...many('f', plan.plants),
  ];
  const size = plan.w * plan.h;
  return random.shuffle(Array.from({ length: size }, (_, i) => things[i] ?? '.'));
}

function name(board: string[], rays: Rays, spots: readonly number[]): void {
  for (let changed = true; changed;) {
    changed = false;
    for (const i of spots) {
      if (board[i] === '.') continue;
      const { l, v } = reach(board, rays, i);
      const kind = WANTS[`${l},${v}`] ?? '.';
      if (kind === board[i]) continue;
      board[i] = kind;
      changed = true;
    }
  }
}

const happy = (board: readonly string[], rays: Rays): boolean =>
  board.every((c, i) => !isPlant(c) || glad(board, rays, i));

function serves(board: readonly string[], rays: Rays): boolean {
  return board.every((c, i) => {
    const light = c === 'L' || c === 'g';
    if (!light && c !== 'W' && c !== 'b') return true;
    const without = board.map((x, j) => (j === i ? (c === 'g' || c === 'b' ? 'f' : '#') : x));
    return board.some((p, j) => {
      if (j === i || !isPlant(p)) return false;
      const before = reach(board, rays, j);
      const after = reach(without, rays, j);
      return light ? before.l > after.l : before.v > after.v;
    });
  });
}

function clearIdleStones(board: string[], rays: Rays): void {
  board.forEach((c, i) => {
    if (c !== '#') return;
    board[i] = '.';
    if (!happy(board, rays)) board[i] = '#';
  });
}

function solved(plan: Plan, rays: Rays, random: Rng): string[] | null {
  const board = scatter(plan, random);
  const plain = board.map((c, i) => (c === 'f' ? i : -1)).filter((i) => i >= 0);
  name(board, rays, plain);
  if (!happy(board, rays) || !serves(board, rays)) return null;
  const left = plain.filter((i) => board[i] !== '.');
  if (left.length < plan.plants * 0.7) return null;
  if (new Set(left.map((i) => at(board, i))).size < Math.min(PLAIN.length - 2, 3)) return null;
  clearIdleStones(board, rays);
  return board;
}

export function deal(plan: Plan, random: Rng): string[] | null {
  const rays = raysOf(plan.w, plan.h);
  for (let k = 0; k < TRIES; k++) {
    const board = solved(plan, rays, random);
    if (board) return board;
  }
  return null;
}
