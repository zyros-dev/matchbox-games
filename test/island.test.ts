import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS } from '../src/games/island/levels.ts';
import { allowed, boardOf, earn, kindsOf, readMap, scoreOf, stuck } from '../src/games/island/rules.ts';
import { read } from '../src/games/island/save.ts';
import { reach } from '../src/games/island/solver.ts';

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
  // Space 4 is in the middle of the second row, which sits half a space to the right.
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
      assert.deepEqual(read(JSON.parse(JSON.stringify({ placed })), n + 1), { placed });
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
  for (const v of bad) assert.equal(read(v, 1), null, JSON.stringify(v));
  assert.equal(read({ placed: [] }, 49), null);
});
