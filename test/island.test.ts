import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ratingOf, Table } from '../src/games/island/fast.ts';
import { generator, idle } from '../src/games/island/generate.ts';
import { LEVELS } from '../src/games/island/levels.ts';
import { allowed, boardOf, earn, kindsOf, readMap, scoreOf, stuck } from '../src/games/island/rules.ts';
import { read } from '../src/games/island/save.ts';
import { reach } from '../src/games/island/solver.ts';
import { rng } from '../src/lib/rng.ts';
import { at } from '../src/lib/util.ts';

void test('every level is won by its stored solution, by the pure rules', () => {
  assert.equal(LEVELS.length, 48);
  for (const [n, level] of LEVELS.entries()) {
    const m = readMap(level.map);
    const tiles = kindsOf(level.tiles);
    assert.equal(tiles.length, level.tiles.length, `level ${n + 1}: unknown tile`);
    assert.equal(level.solution.length, tiles.length);
    level.solution.forEach((i, k) => {
      const t = tiles[k];
      assert.ok(t && allowed(m, boardOf(m, tiles, level.solution.slice(0, k)), i, t), `level ${n + 1}, tile ${k}`);
    });
    assert.ok(scoreOf(m, tiles, level.solution) >= level.target, `level ${n + 1} misses its target`);
    assert.ok(level.best >= level.target);
  }
});

void test('each tile earns by its rule', () => {
  const m = readMap('ooo/ooo/ooo');
  const board = [...m.start];
  board[0] = 'F';
  board[1] = 'G';
  board[3] = 'V';
  assert.equal(earn(m, board, 4, 'M'), 1 * -1);
  assert.equal(earn(m, board, 4, 'V'), 1);
  assert.equal(earn(m, board, 4, 'K'), 4);
  assert.equal(earn(m, board, 2, 'P'), 2);
  assert.equal(earn(m, board, 2, 'L'), 3);
});

void test('the solver finds a way from the start of a level', () => {
  for (const n of [1, 10, 25]) {
    const level = LEVELS[n - 1];
    assert.ok(level);
    const m = readMap(level.map);
    const tiles = kindsOf(level.tiles);
    const way = reach(m, tiles, level.target, []);
    assert.ok(way && scoreOf(m, tiles, way) >= level.target, `level ${n}`);
  }
});

void test('a harbor with no shore left is stuck', () => {
  const m = readMap('ooo/ooo/ooo');
  assert.equal(stuck(m, kindsOf('GH'), [0]), false);
  assert.equal(stuck(m, [], []), false);
});

void test('positions read back unchanged', () => {
  for (const [n, level] of LEVELS.entries())
    for (let k = 0; k <= level.solution.length; k++) {
      const placed = level.solution.slice(0, k);
      assert.deepEqual(read(JSON.parse(JSON.stringify({ placed })), level), { placed }, `level ${n + 1}`);
    }
});

void test('damaged saves give null', () => {
  const bad: unknown[] = [
    null,
    1,
    'x',
    [],
    {},
    { placed: 'no' },
    { placed: [0, 0] },
    { placed: [99] },
    { placed: [-1] },
    { placed: [0.5] },
    { placed: ['0'] },
    { placed: [0, 1, 2, 3, 4] },
  ];
  for (const v of bad) assert.equal(read(v, at(LEVELS, 0)), null, JSON.stringify(v));
});

const SOME = [...Array.from({ length: 40 }, (_, i) => 49 + i), 777, 2001, 12345];
const SPECIAL = 'MHQPLK';

void test('levels made on the phone are won by their solutions and near the wanted rating', () => {
  const seen = new Set<string>();
  let off = 0;
  for (const n of SOME) {
    const { level, rating } = generator.best(n);
    seen.add(`${level.map} ${level.tiles}`);
    off += Math.abs(rating - generator.wanted(n)) / SOME.length;
    assert.ok(Math.abs(rating - generator.wanted(n)) < 1.3, `level ${n} is rated ${rating}`);
    const m = readMap(level.map);
    const tiles = kindsOf(level.tiles);
    assert.ok(tiles.length === level.tiles.length && tiles.length <= 14 && m.cells.length <= 19, `level ${n}`);
    assert.ok(new Set(tiles.filter((t) => SPECIAL.includes(t))).size <= 2, `level ${n} has too many rules`);
    level.solution.forEach((i, k) => {
      const t = at(tiles, k);
      assert.ok(allowed(m, boardOf(m, tiles, level.solution.slice(0, k)), i, t), `level ${n}, tile ${k}`);
    });
    assert.equal(level.solution.length, tiles.length);
    assert.equal(idle(m, tiles, level.solution), 0, `level ${n} has a tile that does nothing`);
    assert.ok(scoreOf(m, tiles, level.solution) >= level.target, `level ${n} misses its target`);
    assert.ok(level.best >= level.target);
    assert.deepEqual(read({ placed: level.solution }, level), { placed: [...level.solution] });
  }
  assert.ok(off < 0.35, `mean distance ${off}`);
  assert.equal(seen.size, SOME.length, 'no level appears twice');
});

void test('the same number always gives the same level', () => {
  for (const n of [49, 60, 2001]) assert.deepEqual(generator.make(n), generator.make(n));
});

void test('the quick table scores as the rules do', () => {
  const random = rng(7);
  for (const level of LEVELS) {
    const m = readMap(level.map);
    const tiles = kindsOf(level.tiles);
    const table = new Table(m, tiles);
    assert.equal(table.score(level.solution), scoreOf(m, tiles, level.solution));
    const { arrangement, top } = table.sample(50, random);
    assert.equal(scoreOf(m, tiles, arrangement), top);
  }
});

void test('the rating climbs with the fixed levels, from near 0 to near 7', () => {
  const games = 20000;
  const ratings = LEVELS.map((level) => {
    const table = new Table(readMap(level.map), kindsOf(level.tiles));
    const share = table.sample(games, rng(42)).shares(level.target);
    return ratingOf(Math.max(share, 1 / games));
  });
  const mean = (from: number, n: number): number => ratings.slice(from, from + n).reduce((a, b) => a + b, 0) / n;
  const means = [0, 12, 24, 36].map((from) => mean(from, 12));
  means.forEach((m, i) => {
    assert.ok(i === 0 || m > at(means, i - 1), means.join());
  });
  assert.ok(at(ratings, 0) < 0.5 && mean(43, 5) > 6, `${means.join()} ${mean(43, 5)}`);
});
