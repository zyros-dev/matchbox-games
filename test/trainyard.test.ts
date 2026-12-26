import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS } from '../src/games/trainyard/levels.ts';
import { arrives, carriages, freshBits, freshOrder, parse } from '../src/games/trainyard/rules.ts';
import { packed, read, type State } from '../src/games/trainyard/save.ts';
import { nearest, swapFor } from '../src/games/trainyard/solver.ts';

void test('every level can be solved by the pure rules', () => {
  assert.equal(LEVELS.length, 48);
  for (let level = 1; level <= LEVELS.length; level++) {
    const yard = parse(level);
    const goal = nearest(yard, freshBits(yard));
    assert.ok(goal, `level ${level}`);
    const order = freshOrder(yard);
    let swap = swapFor(carriages(yard, order), goal.ends);
    while (swap) {
      assert.ok(yard.loose, `level ${level} needs a swap but is coupled`);
      const [a, b] = swap;
      [order[a], order[b]] = [order[b] ?? 0, order[a] ?? 0];
      swap = swapFor(carriages(yard, order), goal.ends);
    }
    assert.ok(arrives(yard, goal.bits, order), `level ${level}`);
    assert.ok(!arrives(yard, freshBits(yard), freshOrder(yard)), `level ${level} is solved from the start`);
  }
});

void test('a position reads back unchanged', () => {
  for (let level = 1; level <= LEVELS.length; level++) {
    const yard = parse(level);
    const state: State = {
      bits: freshBits(yard).map((_, i) => i % 2),
      order: freshOrder(yard).reverse(),
      runs: 3,
      past: [[freshBits(yard), freshOrder(yard)]],
    };
    assert.deepEqual(read(JSON.parse(JSON.stringify(packed(state))), yard), state, `level ${level}`);
  }
});

void test('runs and past may be missing', () => {
  const yard = parse(1);
  const state = { bits: freshBits(yard), order: freshOrder(yard) };
  assert.deepEqual(read(state, yard), { ...state, runs: 0, past: [] });
});

void test('damaged saves give null', () => {
  const yard = parse(12);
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
    assert.equal(read(bad, yard), null, JSON.stringify(bad));
});
