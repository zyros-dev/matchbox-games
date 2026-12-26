/** Working out answers: for hints, for tests and for measuring how hard a night is. */
import { at } from '../../lib/util.ts';
import { type Key, type Night, type Places } from './night.ts';
import { keysOf, placesOf, positions, type Held } from './rules.ts';

/** One way to hand things out, with one bit for each statement that holds. */
export interface Way {
  readonly p: Places;
  readonly m: number;
}

const known = new WeakMap<Night, readonly Way[]>();

export function ways(night: Night): readonly Way[] {
  const done = known.get(night);
  if (done) return done;
  const n = placesOf(night);
  const out: Way[] = [];
  const p = positions(night, {});
  const fill = (r: number, s: number): void => {
    if (r === night.rows.length) {
      let m = 0;
      night.say.forEach((line, i) => {
        if (line[2](p)) m |= 1 << i;
      });
      out.push({ p: { ...p }, m });
      return;
    }
    if (s === n) {
      fill(r + 1, 0);
      return;
    }
    for (const k of at(night.rows, r))
      if (Number.isNaN(p[k])) {
        p[k] = s;
        fill(r, s + 1);
        p[k] = NaN;
      }
  };
  fill(0, 0);
  known.set(night, out);
  return out;
}

export function bits(m: number): number {
  let c = 0;
  for (; m; m &= m - 1) c++;
  return c;
}

const allTrue = (night: Night): number => (1 << night.say.length) - 1;

export const answers = (night: Night): Way[] =>
  ways(night).filter((w) => (night.wrong ? bits(w.m) === night.say.length - 1 : w.m === allTrue(night)));

/** Where everything goes. */
export function answer(night: Night): Held {
  const { p } = at(answers(night), 0);
  const n = placesOf(night);
  return Object.fromEntries(
    keysOf(night)
      .filter((k) => p[k] < n)
      .map((k) => [k, p[k]]),
  );
}

/** The statement that is false on a night with a mistake, or -1. */
export const falseOne = (night: Night): number =>
  night.wrong ? Math.log2(allTrue(night) ^ at(answers(night), 0).m) : -1;

export const listed = (night: Night, set: number): number[] => night.say.map((_, i) => i).filter((i) => (set >> i) & 1);

/** Smallest group of statements that passes `test`. Uses the false statement turned around. */
function smallest<T>(
  night: Night,
  start: readonly Way[],
  test: (left: readonly Way[]) => T | undefined,
): { set: number; got: T } | undefined {
  const flip = night.wrong ? 1 << falseOne(night) : 0;
  const sets = [...Array(1 << night.say.length).keys()].sort((a, b) => bits(a) - bits(b));
  for (const set of sets) {
    const got = test(start.filter((w) => ((w.m ^ flip) & set) === set));
    if (got !== undefined) return { set, got };
  }
  return undefined;
}

/** The next thing that can be known for certain, given what is already in its right place. */
export function nextFact(night: Night, a: Held): { set: number; got: Key } | undefined {
  const keys = keysOf(night);
  const n = placesOf(night);
  const start = ways(night).filter((w) => keys.every((k) => a[k] === undefined || w.p[k] === a[k]));
  return smallest(night, start, (left) => {
    const [first] = left;
    if (!first) return undefined;
    return keys.find((k) => a[k] === undefined && first.p[k] < n && left.every((w) => w.p[k] === first.p[k]));
  });
}

/** The smallest group of statements that says `k` cannot be at `place`. */
export function against(night: Night, k: Key, place: number): number {
  return smallest(night, ways(night), (left) => (left.some((w) => w.p[k] === place) ? undefined : true))?.set ?? 0;
}

/** On a night with a mistake: a small group of statements that cannot all be true. The false one is among them. */
export function clash(night: Night): number {
  const all = ways(night);
  const slip = falseOne(night);
  let best = allTrue(night);
  for (let s = 1; s <= allTrue(night); s++)
    if ((s >> slip) & 1 && bits(s) < bits(best) && !all.some((w) => (w.m & s) === s)) best = s;
  return best;
}

/**
 * Difficulty: for each step, how many statements must be held together (cubed, since joining them is what is hard),
 * plus the size of the search and a charge for finding the false statement.
 */
export function rate(night: Night): { score: number; most: number; steps: number; ways: number } {
  const sol = answer(night);
  const a: Held = {};
  let sum = 0;
  let most = 0;
  let steps = 0;
  for (;;) {
    const f = nextFact(night, a);
    if (!f) break;
    const b = bits(f.set);
    sum += b ** 3;
    most = Math.max(most, b);
    steps++;
    const place = sol[f.got];
    if (place === undefined) break;
    a[f.got] = place;
  }
  const count = ways(night).length;
  return {
    score: Math.round(sum ** 0.5 * 4 + Math.log2(count) * 2 + (night.wrong ? night.say.length * 4 : 0)),
    most,
    steps,
    ways: count,
  };
}
