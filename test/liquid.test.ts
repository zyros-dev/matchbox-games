import assert from 'node:assert/strict';
import { test } from 'node:test';
import { glassFor } from '../src/games/liquid/geometry.ts';
import { arrange } from '../src/games/liquid/layout.ts';
import { build, planOf } from '../src/games/liquid/levels.ts';
import {
  flow,
  isDone,
  isOpen,
  isWon,
  plainSetup,
  pour,
  solve,
  uncover,
  type Board,
  type Setup,
} from '../src/games/liquid/rules.ts';
import { parse } from '../src/games/liquid/save.ts';
import { SEEDS } from '../src/games/liquid/seeds.ts';
import { at } from '../src/lib/util.ts';

const setup = (n: number, more: Partial<Setup> = {}): Setup => ({ ...plainSetup(n), ...more });

void test('every chosen level can be finished, and has two special rules at most', () => {
  for (let level = 1; level <= SEEDS.length + 5; level++) {
    const { board: start, setup: rules, hidden } = build(level);
    let board = start;
    const units = board.flat().length;
    const found = solve(rules, board);
    if (found.kind !== 'solved') assert.fail(`level ${level}`);
    for (const move of found.moves) board = pour(rules, board, move);
    assert.ok(isWon(rules, board), `level ${level}`);
    assert.equal(board.flat().length, units, 'mixing keeps the amount');
    const twists = [
      new Set(rules.caps).size > 1,
      rules.locks.some((l) => l !== null),
      rules.recipes.length > 0,
      rules.valves.includes(true),
      hidden.some((h) => h > 0),
    ].filter(Boolean).length;
    assert.equal(twists, planOf(level).twists.length, `level ${level}`);
    assert.ok(twists <= 2);
    uncover(rules, start, hidden).forEach((h, i) => {
      assert.ok(h === 0 || h < at(start, i).length);
    });
  }
});

void test('mixing turns pairs into the new color', () => {
  const s = setup(3, { recipes: [[1, 2, 3]] });
  const T: Board = [[0, 1, 1, 1], [2, 2], []];
  assert.deepEqual(flow(s, T, [0, 1]), { amount: 2, made: 3 });
  assert.deepEqual(pour(s, T, [0, 1]), [[0, 1], [3, 3, 3, 3], []]);
  assert.deepEqual(pour(s, [[1], [0, 2, 2], []], [0, 1]), [[], [0, 2, 3, 3], []]);
  assert.equal(flow(s, [[1], [0], []], [0, 1]), null);
  assert.equal(flow(s, [[1], [2, 2, 2, 2], []], [0, 1]), null, 'no room');
});

void test('a locked bottle opens when its color is finished', () => {
  const s = setup(4, { locks: [2, null, null, null] });
  const T: Board = [[1, 1], [2, 2, 2], [2], [1, 1]];
  assert.equal(isOpen(s, T, 0), false);
  assert.equal(flow(s, T, [0, 3]), null);
  assert.equal(flow(s, T, [3, 0]), null);
  const after = pour(s, T, [2, 1]);
  assert.ok(isOpen(s, after, 0));
  assert.ok(flow(s, after, [0, 3]));
});

void test('nothing leaves a one-way bottle', () => {
  const s = setup(3, { valves: [true, false, false] });
  assert.equal(flow(s, [[1], [], [1]], [0, 1]), null);
  assert.ok(flow(s, [[1], [], [1]], [2, 0]));
});

void test('a bottle is finished only when it holds all of its color', () => {
  const s = setup(3, { caps: [4, 5, 4], goals: [5, 4, 4, 4, 4, 4, 4, 4, 4, 4] });
  assert.equal(isDone(s, [[0, 0, 0, 0], [0], []], 0), false);
  assert.ok(isDone(s, [[], [0, 0, 0, 0, 0], []], 1));
});

void test('a level in progress survives saving', () => {
  for (const level of [8, 20, 28, 36]) {
    const save = parse({ level, max: level });
    assert.deepEqual(parse(JSON.parse(JSON.stringify(save))), save);
  }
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
  assert.deepEqual([save.level, save.max, save.T], [5, 12, build(5).board]);
  assert.equal(parse(null).level, 1);
});

void test('liquid settles level and needs more tilt as it runs out', () => {
  for (const cap of [2, 3, 4, 5]) {
    const glass = glassFor(cap);
    assert.ok(Math.abs(glass.surface(0, cap) - 58) < 0.2, `size ${cap}`);
    assert.ok(glass.surface(0, 1) > glass.surface(0, 2));
    const across = glass.chord(0, glass.surface(0, cap - 0.5));
    assert.ok(across && Math.abs(across.x1 - across.x0 - 63.6) < 0.1);
    for (let v = 0.5; v <= cap; v += 0.5) assert.ok(glass.spillAngle(v - 0.5) > glass.spillAngle(v), `at ${v}`);
  }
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
      const caps = Array.from({ length: n }, (_, i) => (i === 1 ? 5 : 4));
      const { scale, spots } = arrange(caps, w, h);
      assert.equal(spots.length, n);
      for (const s of spots) {
        assert.ok(s.x - 38 * scale >= 4 && s.x + 38 * scale <= w - 4, `${w}x${h} with ${n}`);
        assert.ok(s.y - 190 * scale >= 0 && s.y <= h);
      }
    }
});
