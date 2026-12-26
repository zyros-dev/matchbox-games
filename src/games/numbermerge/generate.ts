/**
 * Makes the levels after the first ones. Draws marbles and stamps from a seed, works out the exact chance of every board
 * that random legal play can end on, and asks for one of those boards whose chance fits the wanted difficulty.
 */
import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { FIXED } from './levels.ts';
import { calc, levelFrom, OPS, type Level, type Op } from './rules.ts';

const FIRST = FIXED.length;
/** Difficulty is log2(1/p). The last five first levels average 12, and that is a rating of 7. */
const SCALE = 7 / 12;
const CLOSE = 0.1;
/** Wanted numbers stay in the range of the first levels, and mostly in the lower part of it. */
const HIGH = 89;
const USUAL = 50;
/** Some way to win never makes a number above this. */
const BIG = 150;

/** Every ten levels bring another mix of stamps, with at most two of take away, multiply and divide. */
const MIXES: readonly (readonly Op[])[] = [
  ['+', '-', '*'],
  ['+', '-', '/'],
  ['+', '*', '/'],
  ['+', '*'],
  ['+', '-', '*'],
  ['+', '-'],
  ['+', '*', '/'],
  ['+', '-', '/'],
];

/** How many marbles and stamps, as on the first levels. */
type Shape = readonly [marbles: number, stamps: number];
function shapes(goal: number): readonly Shape[] {
  // prettier-ignore
  if (goal < 3.8) return [[5, 3], [5, 4], [5, 4], [6, 4]];
  // prettier-ignore
  if (goal < 5) return [[5, 4], [6, 4], [6, 4], [7, 4]];
  // prettier-ignore
  if (goal < 6) return [[6, 4], [6, 5], [7, 4], [6, 5]];
  // prettier-ignore
  return [[6, 5], [7, 5], [7, 5], [7, 4]];
}

const byNumber = (a: number, b: number): number => a - b;
const sorted = (list: readonly number[]): number[] => [...list].sort(byNumber);
const nameOf = (marbles: readonly number[], ops: readonly Op[], wanted: readonly number[]): string =>
  [sorted(marbles), [...ops].sort(), sorted(wanted)].join(';');
const taken = new Set(
  FIXED.map((l) =>
    nameOf(
      l.marbles.map((m) => m.v),
      l.ops,
      l.wanted,
    ),
  ),
);

interface Ending {
  /** From small to large. */
  readonly list: readonly number[];
  /** Stamps left, in the order of OPS. */
  readonly left: readonly number[];
  p: number;
}

/** Every board that uses all the stamps, with the chance that random legal play ends on it. */
function endings(marbles: readonly number[], stamps: readonly Op[]): Ending[] {
  const left = OPS.map((op) => stamps.filter((s) => s === op).length);
  let layer = new Map<string, Ending>([['', { list: sorted(marbles), left, p: 1 }]]);
  stamps.forEach(() => {
    const next = new Map<string, Ending>();
    for (const { list, left: have, p } of layer.values()) {
      const moves: (readonly [stamp: number, i: number, j: number, v: number])[] = [];
      OPS.forEach((op, o) => {
        if (!at(have, o)) return;
        for (let i = 1; i < list.length; i++)
          for (let j = 0; j < i; j++) {
            const v = calc(op, at(list, i), at(list, j));
            if (v) moves.push([o, i, j, v]);
          }
      });
      for (const [o, i, j, v] of moves) {
        const made = list.filter((_, z) => z !== i && z !== j);
        const place = made.findIndex((u) => u >= v);
        made.splice(place < 0 ? made.length : place, 0, v);
        const rest = have.map((n, z) => (z === o ? n - 1 : n));
        const key = `${made.join()}|${rest.join('')}`;
        const seen = next.get(key);
        if (seen) seen.p += p / moves.length;
        else next.set(key, { list: made, left: rest, p: p / moves.length });
      }
    }
    layer = next;
  });
  return [...layer.values()];
}

/** Whether the board can be reached without any big number on the way. */
function gently(marbles: readonly number[], stamps: readonly Op[], wanted: readonly number[]): boolean {
  const target = sorted(wanted).join();
  const dead = new Set<string>();
  const walk = (list: readonly number[], left: readonly Op[]): boolean => {
    if (!left.length) return sorted(list).join() === target;
    const key = `${sorted(list).join()}|${left.join('')}`;
    if (dead.has(key)) return false;
    dead.add(key);
    return left.some((op, q) => {
      const rest = left.filter((_, z) => z !== q);
      return list.some((a, i) =>
        list.some((b, j) => {
          if (j >= i) return false;
          const v = calc(op, a, b);
          return v > 0 && v <= BIG && walk([...list.filter((_, z) => z !== i && z !== j), v], rest);
        }),
      );
    });
  };
  return walk(marbles, stamps);
}

/** One of each stamp of the mix, then more of them, in the order + - * /. */
function stampsFor(random: Rng, mix: readonly Op[], count: number): Op[] {
  const out = random.shuffle(mix).slice(0, count);
  while (out.length < count) out.push(random() < 0.4 ? '+' : random.pick(mix));
  return out.sort((a, b) => OPS.indexOf(a) - OPS.indexOf(b));
}

/** Numbers from 2 up, at most one of them twice. */
function marblesFor(random: Rng, count: number, top: number): number[] {
  const out: number[] = [];
  while (out.length < count) {
    const v = 2 + random.int(top - 1);
    if (!out.includes(v) || new Set(out).size === out.length) out.push(v);
  }
  return out;
}

class NumberMergeRecipe implements Recipe<Level> {
  readonly first = FIRST;
  readonly tries = 20;
  readonly triesIfFar = 80;

  attempt({ level, goal, seed, within }: Ask): Rated<Level> | null {
    const random = rng(seed);
    const [count, used] = random.pick(shapes(goal));
    const stamps = stampsFor(random, at(MIXES, Math.floor((level - FIRST - 1) / 10) % MIXES.length), used);
    const marbles = marblesFor(random, count, 9 + random.int(goal < 5 ? 7 : 12));
    const boards = endings(marbles, stamps)
      .filter(({ list }) => list.every((v) => v > 1 && v <= HIGH && !marbles.includes(v)))
      .filter(({ list }) => new Set(list).size === list.length)
      .map(({ list, p }) => {
        // Rounded, because phones can differ in the last digits of a logarithm.
        const rating = Math.round(-Math.log2(p) * SCALE * 1000) / 1000;
        return { list, rating, off: Math.abs(rating - goal) };
      })
      .filter(({ off }) => off < within);
    const near = boards.filter((b) => b.off <= CLOSE);
    const small = near.filter((b) => b.list.every((v) => v <= USUAL));
    const order = near.length
      ? random.shuffle(small.length && random() < 0.85 ? small : near)
      : boards.sort((a, b) => a.off - b.off);
    const found = order.find(({ list }) => !taken.has(nameOf(marbles, stamps, list)) && gently(marbles, stamps, list));
    return found ? { level: levelFrom(marbles, stamps, random.shuffle(found.list)), rating: found.rating } : null;
  }
}

export const generator = new Procedural(new NumberMergeRecipe());
