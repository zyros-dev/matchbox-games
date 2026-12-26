import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chord, spillAngle, surface } from '../src/games/liquid/geometry.ts';
import { arrange } from '../src/games/liquid/layout.ts';
import { build, hiddenOn, isWon, pour, solve, uncover, type Board } from '../src/games/liquid/rules.ts';
import { parse } from '../src/games/liquid/save.ts';
import { at } from '../src/util.ts';

const LEVEL_ONE: Board = [[2, 8, 2, 2], [4, 2, 8, 8], [4, 4, 4, 8], [], []];
const LEVEL_24 = '8782|0097|0912|7589|1184|1205|2559|4744||';

void test('levels never change, because saves point at them', () => {
  assert.deepEqual(LEVEL_ONE, build(1));
  assert.equal(
    build(24)
      .map((t) => t.join(''))
      .join('|'),
    LEVEL_24,
  );
});

void test('every level from 1 to 80 can be finished', () => {
  for (let level = 1; level <= 80; level++) {
    let board = build(level);
    const found = solve(board);
    if (found.kind !== 'solved') assert.fail(`level ${level}`);
    for (const move of found.moves) board = pour(board, move);
    assert.ok(isWon(board), `level ${level}`);
  }
});

void test('hidden layers never cover the top unit', () => {
  for (let level = 1; level <= 60; level++) {
    const board = build(level);
    uncover(board, hiddenOn(level, board)).forEach((h, i) => {
      assert.ok(h === 0 || h < at(board, i).length);
    });
  }
  assert.equal(Math.max(...hiddenOn(7, build(7))), 0);
  assert.equal(Math.max(...hiddenOn(8, build(8))), 3);
});

void test('a save from the first version keeps its place', () => {
  const T: Board = [[1, 1], [2, 2, 2, 2], [1, 1], [], []];
  const old = parse({ level: 9, max: 14, T, hist: [T], extra: false, sym: true, snd: false });
  assert.deepEqual([old.level, old.max, old.sym, old.quiet], [9, 14, true, false]);
  assert.deepEqual(old.T, T);
  assert.equal(old.hist.length, 1);
  assert.deepEqual(old.hid, [0, 0, 0, 0, 0]);
});

void test('a damaged save keeps the level reached', () => {
  const save = parse({ level: 5, max: 12, T: 'broken' });
  assert.deepEqual([save.level, save.max, save.T], [5, 12, build(5)]);
  assert.equal(parse(null).level, 1);
});

void test('liquid settles level and needs more tilt as it runs out', () => {
  assert.ok(Math.abs(surface(0, 4) - 58) < 0.1);
  assert.ok(surface(0, 1) > surface(0, 2));
  const across = chord(0, surface(0, 2));
  assert.ok(across && Math.abs(across.x1 - across.x0 - 63.6) < 0.1);
  for (let v = 0.5; v <= 4; v += 0.5) assert.ok(spillAngle(v - 0.5) > spillAngle(v), `at ${v}`);
});

void test('bottles stay on screen on small and large phones', () => {
  for (const [w, h] of [
    [320, 330],
    [375, 400],
    [390, 560],
    [430, 640],
    [1000, 500],
  ] as const)
    for (let n = 5; n <= 13; n++) {
      const { scale, spots } = arrange(n, w, h);
      assert.equal(spots.length, n);
      for (const s of spots) {
        assert.ok(s.x - 38 * scale >= 4 && s.x + 38 * scale <= w - 4, `${w}x${h} with ${n}`);
        assert.ok(s.y - 165 * scale >= 0 && s.y <= h);
      }
    }
});
