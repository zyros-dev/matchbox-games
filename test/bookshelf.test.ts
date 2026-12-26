import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mess, Player } from '../src/games/bookshelf/fast.ts';
import { generator, rate } from '../src/games/bookshelf/generate.ts';
import { level, LEVELS, readLevel, writeLevel } from '../src/games/bookshelf/levels.ts';
import { isWon, readRules, startOrder, swapped, type Level, type Swap } from '../src/games/bookshelf/rules.ts';
import { read } from '../src/games/bookshelf/save.ts';
import { best } from '../src/games/bookshelf/solver.ts';
import { rng } from '../src/lib/rng.ts';
import { at } from '../src/lib/util.ts';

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

const SOME = [...Array.from({ length: 30 }, (_, i) => 49 + i), 777, 2001, 12345];

function finish(l: Level): number {
  let order = startOrder(l);
  for (let k = 0; k <= l.swaps; k++) {
    if (isWon(l, order)) return k;
    const swap = best(l, order, l.min - k)?.swap;
    assert.ok(swap);
    assert.ok(swap.every((p) => !at(l.books, at(order, p)).fixed));
    order = swapped(order, swap);
  }
  return Infinity;
}

void test('levels made on the phone are finished in their fewest swaps and mostly near the wanted rating', () => {
  const seen = new Set<string>();
  let off = 0;
  for (const n of SOME) {
    const { level: text, rating } = generator.best(n);
    const l = readLevel(text);
    seen.add(text);
    off += Math.abs(rating - generator.wanted(n)) / SOME.length;
    assert.ok(Math.abs(rating - generator.wanted(n)) < 3.2, `level ${n} is rated ${rating}`);
    assert.ok(l.min >= 3 && l.min <= 7 && l.swaps === l.min + 1, `level ${n}`);
    assert.ok(!isWon(l, startOrder(l)), `level ${n} starts won`);
    assert.equal(best(l, startOrder(l), l.min - 1), null, `level ${n} has a shorter way`);
    assert.equal(finish(l), l.min, `level ${n}`);
    const state = { past: [best(l, startOrder(l), l.min)?.swap] };
    assert.deepEqual(read(JSON.parse(JSON.stringify(state)), l), state, `level ${n}`);
  }
  assert.ok(off < 0.9, `mean distance ${off}`);
  assert.equal(seen.size, SOME.length, 'no level appears twice');
});

void test('the same number always gives the same level', () => {
  for (const n of [49, 60]) assert.equal(generator.make(n), generator.make(n));
});

void test('a level written as text reads back the same', () => {
  for (const text of LEVELS) assert.equal(writeLevel(readLevel(text)), text);
});

void test('the quick count of wrong places agrees with the rules', () => {
  const random = rng(5);
  for (let n = 1; n <= LEVELS.length; n++) {
    const l = level(n);
    let order = startOrder(l);
    for (let k = 0; k < 60; k++) {
      order = swapped(order, [random.int(l.books.length), random.int(l.books.length)]);
      const books = order.map((id, place) => ({ ...at(l.books, id), id: place }));
      assert.equal(mess({ ...l, books }) === 0, isWon(l, order), `level ${n}`);
    }
    const way = best(l, startOrder(l), l.min);
    assert.ok(way?.swap);
  }
});

void test('the rating climbs with the fixed levels', () => {
  const mean = (from: number): number =>
    LEVELS.slice(from, from + 12).reduce((sum, _, i) => sum + rate(new Player(level(from + i + 1)), 12, 4000) / 12, 0);
  const means = [0, 12, 24, 36].map(mean);
  means.forEach((m, i) => {
    assert.ok(i === 0 || m > at(means, i - 1), means.join());
  });
});
