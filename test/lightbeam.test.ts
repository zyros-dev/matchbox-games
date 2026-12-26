import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Lights, rate } from '../src/games/lightbeam/fast.ts';
import { generator } from '../src/games/lightbeam/generate.ts';
import { LEVELS } from '../src/games/lightbeam/levels.ts';
import { distance, nextTurn, parse, solutions, trace, readState } from '../src/games/lightbeam/rules.ts';
import { at } from '../src/lib/util.ts';

const zeros = (n: number): number[] => Array.from({ length: n }, () => 0);

void test('every level can be won, in the fewest turns it says, by following the hints', () => {
  assert.equal(LEVELS.length, 48);
  LEVELS.forEach(({ mirrors: least, rows, bolted: links }, k) => {
    const board = parse(rows, links);
    const found = solutions(board);
    assert.ok(found.length, `level ${k + 1} has no solution`);
    const turned = zeros(board.groups);
    assert.ok(!trace(board, turned).won, `level ${k + 1} starts won`);
    assert.equal(Math.min(...found.map((s) => distance(s, turned))), least, `level ${k + 1}`);
    for (let step = 0; !trace(board, turned).won; step++) {
      assert.ok(step < 40, `hints go round on level ${k + 1}`);
      const g = nextTurn(board, found, turned);
      if (g === undefined) assert.fail(`no hint on level ${k + 1}`);
      turned[g] = at(turned, g) ^ 1;
    }
  });
});

void test('chained mirrors share a group', () => {
  const { rows, bolted: links } = at(LEVELS, 28);
  const board = parse(rows, links);
  const [a, b] = at(board.links, 0);
  const one = at(board.cells, a);
  const two = at(board.cells, b);
  assert.ok('g' in one && 'g' in two && one.g === two.g);
});

void test('positions read back unchanged', () => {
  for (const { rows, bolted: links } of LEVELS) {
    const board = parse(rows, links);
    const state = { turned: zeros(board.groups), past: [0, 0] };
    state.turned[board.groups - 1] = 1;
    assert.deepEqual(readState(JSON.parse(JSON.stringify(state)), board), state);
  }
});

void test('damaged saves give null', () => {
  const { rows } = at(LEVELS, 4);
  const board = parse(rows);
  const good = zeros(board.groups);
  const bad: unknown[] = [
    null,
    7,
    'x',
    [],
    {},
    { turned: good },
    { turned: [...good, 0], past: [] },
    { turned: good.map(() => 2), past: [] },
    { turned: good, past: [board.groups] },
    { turned: good, past: [-1] },
    { turned: good, past: ['0'] },
    { turned: 'no', past: [] },
  ];
  for (const v of bad) assert.equal(readState(v, board), undefined, JSON.stringify(v));
});

const SOME = [...Array.from({ length: 40 }, (_, i) => 49 + i), 777, 2001, 12345, 1000003];

void test('levels made on the phone have one solution, are near the wanted rating and all differ', () => {
  const seen = new Set<string>();
  let off = 0;
  for (const n of SOME) {
    const { level, rating } = generator.best(n);
    const { mirrors: least, rows, bolted: links } = level;
    seen.add(rows.join('/'));
    off += Math.abs(rating - generator.wanted(n)) / SOME.length;
    assert.ok(Math.abs(rating - generator.wanted(n)) < 1, `level ${n} is rated ${rating}`);
    const board = parse(rows, links);
    const found = solutions(board);
    assert.equal(found.length, 1, `level ${n}`);
    const turned = zeros(board.groups);
    assert.equal(trace(board, turned).lit.size, 0, `level ${n} starts dark`);
    assert.ok(least >= 2, `level ${n} takes some thought`);
    assert.equal(distance(at(found, 0), turned), least, `level ${n}`);
    for (let step = 0; !trace(board, turned).won; step++) {
      assert.ok(step < 40, `hints go round on level ${n}`);
      const g = nextTurn(board, found, turned);
      if (g === undefined) assert.fail(`no hint on level ${n}`);
      turned[g] = at(turned, g) ^ 1;
    }
    assert.deepEqual(readState({ turned, past: [0] }, board), { turned, past: [0] });
  }
  assert.ok(off < 0.3, `mean distance ${off}`);
  assert.equal(seen.size, SOME.length, 'no level appears twice');
});

void test('the same number always gives the same level', () => {
  for (const n of [49, 60, 2001]) assert.deepEqual(generator.make(n), generator.make(n));
});

void test('the quick light follows the rules, and the rating climbs with the first levels', () => {
  const ratings = LEVELS.map(({ rows, bolted: links }, k) => {
    const board = parse(rows, links);
    const lights = new Lights(board);
    for (const mask of [0, 1, 5, 2 ** board.groups - 1]) {
      const turned = Array.from({ length: board.groups }, (_, g) => (mask >> g) & 1);
      const slow = trace(board, turned);
      const quick = lights.look(mask);
      assert.deepEqual(
        [quick.lit, quick.bats, quick.won],
        [slow.lit.size, slow.bats.size, slow.won],
        `level ${k + 1}, turns ${mask}`,
      );
    }
    return rate(lights, 40);
  });
  const mean = (from: number, count: number): number =>
    ratings.slice(from, from + count).reduce((sum, r) => sum + r / count, 0);
  const means = [0, 12, 24, 36].map((from) => mean(from, 12));
  assert.ok(
    means.every((m, i) => i === 0 || m > at(means, i - 1)),
    means.join(),
  );
  assert.ok(at(ratings, 0) < 0.5 && Math.abs(mean(43, 5) - 7) < 0.6, `${at(ratings, 0)} ${mean(43, 5)}`);
});
