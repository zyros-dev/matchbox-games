import assert from 'node:assert/strict';
import { test } from 'node:test';
import { level, LEVELS, readLevel } from '../src/games/bookshelf/levels.ts';
import { isWon, readRules, startOrder, swapped, type Swap } from '../src/games/bookshelf/rules.ts';
import { read } from '../src/games/bookshelf/save.ts';
import { best } from '../src/games/bookshelf/solver.ts';

void test('every level can be finished in its fewest swaps, within the swaps allowed', () => {
  assert.equal(LEVELS.length, 48);
  for (let n = 1; n <= LEVELS.length; n++) {
    const l = level(n);
    let order = startOrder(l);
    assert.ok(!isWon(l, order), `level ${n} starts won`);
    assert.equal(best(l, order, l.min)?.cost, l.min, `level ${n} fewest`);
    for (let left = l.min; !isWon(l, order); left--) {
      const swap = best(l, order, left)?.swap;
      assert.ok(swap, `level ${n}`);
      assert.ok(!l.books[order[swap[0]] ?? -1]?.fixed && !l.books[order[swap[1]] ?? -1]?.fixed);
      order = swapped(order, swap);
    }
    assert.ok(l.min <= l.swaps, `level ${n}`);
  }
});

void test('saved positions are read back unchanged', () => {
  for (let n = 1; n <= LEVELS.length; n++) {
    const l = level(n);
    const past: Swap[] = [];
    let order = startOrder(l);
    for (let left = l.min; left > 1; left--) {
      const swap = best(l, order, left)?.swap;
      assert.ok(swap);
      past.push(swap);
      order = swapped(order, swap);
      const state: unknown = JSON.parse(JSON.stringify({ past }));
      assert.deepEqual(read(state, l), { past });
    }
    assert.deepEqual(read({ past: [] }, l), { past: [] });
  }
});

void test('damaged saves give null', () => {
  const l = readLevel('3,1|up=g20 g10 p50 b50*');
  const bad: unknown[] = [
    null,
    7,
    'x',
    [],
    {},
    { past: 1 },
    { past: [1] },
    { past: [[0]] },
    { past: [[0, 9]] },
    { past: [[0, 0]] },
    { past: [[0.5, 1]] },
    { past: [['0', 1]] },
    { past: [[3, 1]] },
    { past: [[0, 1]] },
    {
      past: [
        [0, 2],
        [0, 2],
        [0, 2],
        [0, 2],
      ],
    },
  ];
  for (const v of bad) assert.equal(read(v, l), null, JSON.stringify(v));
});

void test('rules mark the first book that is wrong', () => {
  const [up, hill, only] = readRules('up+hill+only-rb');
  const books = readLevel('1,1|up=r30 b20 g40').books;
  assert.equal(up?.test(books), 1);
  assert.equal(hill?.test(books), 0);
  assert.equal(only?.test(books), 2);
});
