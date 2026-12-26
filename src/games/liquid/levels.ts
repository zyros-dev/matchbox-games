import { at } from '../../lib/util.ts';
import { CAP, solve, type Board, type Recipe, type Setup } from './rules.ts';
import { natural } from '../../engine/read.ts';
import { levelsFrom } from '../../engine/stored.ts';
import seeds from './seeds.json' with { type: 'json' };

export type Twist = 'sizes' | 'locks' | 'mixing' | 'oneway' | 'hidden';

export interface Plan {
  readonly twists: readonly Twist[];
  readonly colors: number;
  readonly luck: number;
}

export interface Level {
  readonly board: Board;
  readonly setup: Setup;
  readonly hidden: readonly number[];
}

export const SEEDS: readonly number[] = levelsFrom(seeds, natural);

const RECIPES: readonly Recipe[] = [
  [1, 2, 3],
  [0, 2, 5],
  [0, 1, 6],
];

const STEPS: readonly { readonly colors: number; readonly luck: number; readonly pair: boolean }[] = [
  { colors: 3, luck: 0.7, pair: false },
  { colors: 4, luck: 0.45, pair: false },
  { colors: 5, luck: 0.25, pair: false },
  { colors: 5, luck: 0.12, pair: false },
  { colors: 4, luck: 0.3, pair: true },
  { colors: 6, luck: 0.08, pair: false },
  { colors: 5, luck: 0.1, pair: true },
  { colors: 6, luck: 0.03, pair: true },
];

const CHAPTERS: readonly (readonly [Twist, Twist])[] = [
  ['sizes', 'hidden'],
  ['locks', 'sizes'],
  ['mixing', 'locks'],
  ['oneway', 'mixing'],
];
const LATER: readonly (readonly [Twist, Twist])[] = [
  ['sizes', 'oneway'],
  ['mixing', 'hidden'],
  ['locks', 'oneway'],
  ['mixing', 'sizes'],
  ['locks', 'hidden'],
  ['oneway', 'hidden'],
];
const OPENING = 5;

export function planOf(level: number): Plan {
  if (level <= OPENING) return { twists: [], colors: at([3, 4, 4, 5, 5], level - 1), luck: 0.5 };
  const n = level - OPENING - 1;
  const chapter = Math.floor(n / STEPS.length);
  const step = at(STEPS, n % STEPS.length);
  const [main, second] =
    chapter < CHAPTERS.length ? at(CHAPTERS, chapter) : at(LATER, (chapter - CHAPTERS.length) % LATER.length);
  const more = chapter < CHAPTERS.length ? 0 : 1 + Math.min(1, Math.floor((chapter - CHAPTERS.length) / LATER.length));
  const twists = step.pair ? [main, second] : [main];
  const extra = twists.includes('mixing') && step.luck < 0.4 ? 1 : 0;
  return { twists, colors: Math.min(8, step.colors + more + extra), luck: step.luck };
}

function randomFrom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(list: readonly T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const held = at(out, i);
    out[i] = at(out, j);
    out[j] = held;
  }
  return out;
}

const repeat = <T>(value: T, count: number): T[] => Array.from({ length: count }, () => value);

export function lay(plan: Plan, seed: number): Level | null {
  const random = randomFrom(seed);
  const has = (t: Twist): boolean => plan.twists.includes(t);
  const { colors } = plan;

  const recipes = has('mixing') ? shuffled(RECIPES, random).slice(0, colors > 5 ? 2 : 1) : [];
  const made = [...new Set(recipes.map((r) => r[2]))];
  const parts = [...new Set(recipes.flatMap((r) => [r[0], r[1]]))];
  const others = shuffled(
    Array.from({ length: 10 }, (_, i) => i).filter((c) => !made.includes(c) && !parts.includes(c)),
    random,
  );
  const kept = colors >= 5 ? shuffled(parts, random).slice(0, colors - made.length) : [];
  const finals = [...made, ...kept, ...others].slice(0, colors);

  const sizes = repeat(CAP, colors);
  if (has('sizes')) {
    const pairs = colors >= 6 ? 2 : 1;
    for (let i = 0; i < pairs; i++) {
      sizes[colors - 1 - i * 2] = 5;
      if (colors - 2 - i * 2 >= made.length) sizes[colors - 2 - i * 2] = i ? 3 : 2;
    }
  }
  const goals = repeat(0, 10);
  finals.forEach((c, i) => (goals[c] = at(sizes, i)));

  const units = finals.flatMap((c, i) => {
    const recipe = recipes.find((r) => r[2] === c);
    if (!recipe) return repeat(c, at(sizes, i));
    const ready = colors >= 5 && random() < 0.5 ? 2 : 0;
    const half = (CAP - ready) / 2;
    return [...repeat(c, ready), ...repeat(recipe[0], half), ...repeat(recipe[1], half)];
  });
  const liquid = shuffled(units, random);
  const caps = shuffled(sizes, random);
  const board: number[][] = caps.map((cap) => liquid.splice(0, cap));

  const locks: (number | null)[] = repeat(null, colors);
  if (has('locks')) {
    const wanted = colors >= 6 ? 2 : 1;
    const spots = shuffled(
      board.map((_, i) => i),
      random,
    ).slice(0, wanted);
    for (const i of spots) {
      const keys = finals.filter((c) => !at(board, i).includes(c) && !locks.includes(c));
      const key = keys[Math.floor(random() * keys.length)];
      if (key === undefined) return null;
      locks[i] = key;
    }
  }
  const covered = has('hidden') ? Math.ceil(colors / 2) : 0;
  const hidden = board.map((t, i) => (i < covered ? t.length - 1 : 0));

  const valves = repeat(false, colors);
  const spare = !has('oneway') ? [false, false] : colors >= 5 && random() < 0.6 ? [true, true] : [false, true];
  for (const valve of spare) {
    board.push([]);
    caps.push(CAP);
    locks.push(null);
    valves.push(valve);
    hidden.push(0);
  }
  if (board.some((t) => t.length > 1 && t.every((c) => c === t[0]))) return null;
  return { board, setup: { caps, locks, valves, recipes, goals }, hidden };
}

export function build(level: number): Level {
  const plan = planOf(level);
  const chosen = SEEDS[level - 1];
  for (let attempt = 0; ; attempt++) {
    const made = lay(plan, chosen !== undefined && attempt === 0 ? chosen : level * 7919 + attempt * 104729);
    if (made && solve(made.setup, made.board).kind === 'solved') return made;
  }
}
