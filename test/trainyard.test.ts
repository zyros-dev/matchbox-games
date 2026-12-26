import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Sim } from '../src/games/trainyard/fast.ts';
import { generator } from '../src/games/trainyard/generate.ts';
import { LEVELS } from '../src/games/trainyard/levels.ts';
import {
  arrives,
  carriages,
  freshBits,
  freshOrder,
  parse,
  type Yard,
  packed,
  readState,
  type State,
} from '../src/games/trainyard/rules.ts';
import { nearest, swapFor } from '../src/games/trainyard/solver.ts';
import { at } from '../src/lib/util.ts';

const fixed = (level: number): Yard => parse(at(LEVELS, level - 1));

function solves(yard: Yard, name: string): void {
  const goal = nearest(yard, freshBits(yard));
  assert.ok(goal, name);
  const order = freshOrder(yard);
  let swap = swapFor(carriages(yard, order), goal.ends);
  while (swap) {
    assert.ok(yard.loose, `${name} needs a swap but is coupled`);
    const [a, b] = swap;
    [order[a], order[b]] = [at(order, b), at(order, a)];
    swap = swapFor(carriages(yard, order), goal.ends);
  }
  assert.ok(arrives(yard, goal.bits, order), name);
  assert.ok(!arrives(yard, freshBits(yard), freshOrder(yard)), `${name} is solved from the start`);
}

void test('every level can be solved by the pure rules', () => {
  assert.equal(LEVELS.length, 48);
  LEVELS.forEach((_, i) => {
    solves(fixed(i + 1), `level ${i + 1}`);
  });
});

void test('a position reads back unchanged', () => {
  for (let level = 1; level <= LEVELS.length; level++) {
    const yard = fixed(level);
    const bits = freshBits(yard);
    for (const s of yard.switches) {
      if (s.kind === 'F' || s.kind === 'H' || s.id % 2 === 0) continue;
      bits[s.id] = 1;
      if (s.mate !== null) bits[s.mate] = 1;
    }
    const order = yard.loose ? freshOrder(yard).reverse() : freshOrder(yard);
    const state: State = { bits, order, runs: 3, past: [[freshBits(yard), freshOrder(yard)]] };
    assert.deepEqual(readState(JSON.parse(JSON.stringify(packed(state))), yard), state, `level ${level}`);
  }
});

void test('a position that no tap can reach gives null', () => {
  const bolts = fixed(11);
  assert.equal(readState({ bits: freshBits(bolts).map(() => 1), order: freshOrder(bolts) }, bolts), undefined);
  const coupled = fixed(10);
  assert.equal(readState({ bits: freshBits(coupled), order: freshOrder(coupled).reverse() }, coupled), undefined);
  const joined = fixed(23);
  const one = freshBits(joined);
  one[
    at(
      joined.switches.filter((s) => s.mate !== null),
      0,
    ).id
  ] = 1;
  assert.equal(readState({ bits: one, order: freshOrder(joined) }, joined), undefined);
});

void test('runs and past may be missing', () => {
  const yard = fixed(1);
  const state = { bits: freshBits(yard), order: freshOrder(yard) };
  assert.deepEqual(readState(state, yard), { ...state, runs: 0, past: [] });
});

void test('damaged saves give null', () => {
  const yard = fixed(12);
  const good = { bits: freshBits(yard), order: freshOrder(yard), runs: 0, past: [] };
  for (const bad of [
    null,
    7,
    'x',
    [],
    {},
    { ...good, bits: [0] },
    { ...good, bits: good.bits.map(() => 2) },
    { ...good, order: good.order.map(() => 0) },
    { ...good, order: 'broken' },
    { ...good, runs: -1 },
    { ...good, runs: 'two' },
    { ...good, past: [[good.bits]] },
    { ...good, past: {} },
  ])
    assert.equal(readState(bad, yard), undefined, JSON.stringify(bad));
});

const SOME = [...Array.from({ length: 40 }, (_, i) => 49 + i), 777, 2001, 12345, 1000003];

void test('made levels are solved by the rules, near the wanted rating and no larger than the hardest fixed', () => {
  const seen = new Set<string>();
  let off = 0;
  for (const n of SOME) {
    const { level, rating } = generator.best(n);
    const yard = parse(level);
    seen.add(JSON.stringify(level));
    off += Math.abs(rating - generator.wanted(n)) / SOME.length;
    assert.ok(Math.abs(rating - generator.wanted(n)) < 1, `level ${n} is rated ${rating}`);
    assert.ok(yard.grid.length <= 5 && yard.ends.length <= 5, `level ${n} is too large`);
    assert.ok(yard.switches.length <= 10 && yard.train.length <= 8, `level ${n} has too many pieces`);
    const special = new Set(yard.switches.filter((s) => s.kind !== 'h').map((s) => s.kind));
    assert.ok(special.size + (yard.loose ? 1 : 0) <= 2, `level ${n} has too many special rules`);
    solves(yard, `level ${n}`);
  }
  assert.ok(off < 0.35, `mean distance ${off}`);
  assert.equal(seen.size, SOME.length, 'no level appears twice');
});

void test('the same number always gives the same level', () => {
  for (const n of [49, 60, 2001]) assert.deepEqual(generator.make(n), generator.make(n));
});

void test('the rating climbs with the first levels', () => {
  const ratings = LEVELS.map((_, i) => new Sim(fixed(i + 1)).rate(60, 2));
  const mean = (from: number): number => ratings.slice(from, from + 12).reduce((sum, r) => sum + r / 12, 0);
  const means = [0, 12, 24, 36].map(mean);
  means.forEach((m, i) => {
    assert.ok(i === 0 || m > at(means, i - 1), means.join());
  });
});
