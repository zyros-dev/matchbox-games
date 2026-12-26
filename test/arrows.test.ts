import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generator } from '../src/games/arrows/generate.ts';
import { distance, gridOf, nearest } from '../src/games/arrows/geometry.ts';
import { Play } from '../src/games/arrows/play.ts';
import { blocker, freeArrows, isFree, ray, solveOrder, type Board } from '../src/games/arrows/rules.ts';
import { fresh, read } from '../src/games/arrows/save.ts';
import { at } from '../src/lib/util.ts';

const pair: Board = {
  w: 3,
  h: 2,
  arrows: [
    [0, 1],
    [5, 2],
  ],
};

const near = (board: Board, a: number, b: number): boolean =>
  Math.abs((a % board.w) - (b % board.w)) + Math.abs(Math.floor(a / board.w) - Math.floor(b / board.w)) === 1;

void test('an arrow is blocked by what lies ahead of its head', () => {
  assert.deepEqual(ray(pair, at(pair.arrows, 0)), [2]);
  assert.deepEqual(blocker(pair, new Set(), 0), { by: 1, clear: 0 });
  assert.deepEqual(freeArrows(pair, new Set()), [1]);
  assert.ok(isFree(pair, new Set([1]), 0));
});

void test('a bump costs one match, only the first time, and three lose', () => {
  const play = new Play(pair, fresh());
  assert.deepEqual(play.fire(0), { kind: 'bumped', block: { by: 1, clear: 0 }, cost: true, lost: false });
  assert.equal(play.fire(0).kind, 'bumped');
  assert.equal(play.matches, 2);
  assert.deepEqual(play.fire(1), { kind: 'left', won: false });
  assert.deepEqual(play.fire(0), { kind: 'left', won: true });
  const poor = new Play(pair, { gone: [], marked: [], matches: 1 });
  const last = poor.fire(0);
  assert.ok(last.kind === 'bumped' && last.lost);
});

void test('200 levels are sound, solvable, large enough and quick to make', () => {
  const start = performance.now();
  for (let level = 1; level <= 200; level++) {
    const board = generator.make(level);
    assert.ok(board.w <= 8 && board.h <= 10, `level ${level} is too large`);
    const used = board.arrows.flat();
    assert.equal(new Set(used).size, used.length, `level ${level} overlaps`);
    assert.ok(used.length >= board.w * board.h * 0.85, `level ${level} is sparse`);
    for (const arrow of board.arrows) {
      assert.ok(arrow.length >= 2);
      arrow.forEach((cell, i) => {
        if (i) assert.ok(near(board, cell, at(arrow, i - 1)), `level ${level} has a broken arrow`);
      });
      assert.ok(!ray(board, arrow).some((c) => arrow.includes(c)), `level ${level}: an arrow blocks itself`);
    }
    assert.ok(solveOrder(board), `level ${level} cannot be solved`);
  }
  assert.ok((performance.now() - start) / 200 < 300);
});

void test('the same number gives the same level', () => {
  assert.deepEqual(generator.make(33), generator.make(33));
});

void test('later levels have more arrows and few free ones', () => {
  const first = generator.make(1);
  const later = generator.make(40);
  assert.ok(first.arrows.length <= 6);
  assert.ok(later.arrows.length >= 18);
  assert.ok(freeArrows(later, new Set()).length <= 6);
});

void test('a tap on or near an arrow finds it, turned or not', () => {
  for (const turned of [false, true]) {
    const grid = gridOf(generator.make(20), turned);
    grid.lines.forEach((line, id) => {
      for (const [x, y] of line.points) {
        assert.equal(distance(line, [x, y]), 0);
        assert.equal(
          nearest(grid, [x + 8, y + 8], new Set(), () => false),
          id,
        );
      }
    });
    assert.equal(
      nearest(grid, [-500, -500], new Set(), () => false),
      null,
    );
  }
});

void test('saves read back, and damaged ones give null', () => {
  const state = { gone: [1], marked: [0], matches: 2 };
  assert.deepEqual(read(JSON.parse(JSON.stringify(state)), pair), state);
  const bad: unknown[] = [
    null,
    3,
    [],
    {},
    { gone: [0], marked: [], matches: 3 },
    { gone: [1, 1], marked: [], matches: 3 },
    { gone: [], marked: [9], matches: 3 },
    { gone: [], marked: [], matches: 0 },
    { gone: [1, 0], marked: [], matches: 3 },
  ];
  for (const v of bad) assert.equal(read(v, pair), null);
});
