import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS } from '../src/games/knots/levels.ts';
import { makeBoard } from '../src/games/knots/rules.ts';
import { read } from '../src/games/knots/save.ts';
import { route, search } from '../src/games/knots/solver.ts';
import { at } from '../src/lib/util.ts';

void test('every level starts tangled and its stored solution clears it by the rules', () => {
  assert.equal(LEVELS.length, 48);
  LEVELS.forEach((level, i) => {
    const board = makeBoard(level);
    const p = board.start.slice();
    assert.ok(board.measure(p).pairs > 0, `level ${i + 1} starts tangled`);
    assert.equal(level.s.length, level.m);
    for (const [end, to] of level.s) {
      assert.ok(!board.bolted.has(end), `level ${i + 1} moves a bolted end`);
      assert.ok(!p.includes(to) && board.reaches(p, end, to), `level ${i + 1} move to ${to}`);
      p[end] = to;
    }
    assert.equal(board.measure(p).pairs, 0, `level ${i + 1}`);
    assert.ok(board.free(p).every(Boolean));
  });
});

void test('a half played level reads back unchanged and can still be finished', () => {
  LEVELS.forEach((level, i) => {
    const board = makeBoard(level);
    const move = at(board.moves(board.start), 0);
    const p = board.start.slice();
    p[move[0]] = move[1];
    if (!board.measure(p).pairs) return;
    const state = { p, h: [[move[0], at(board.start, move[0])] as const] };
    assert.deepEqual(read(JSON.parse(JSON.stringify(state)), i + 1), state, `level ${i + 1}`);
    for (const [end, to] of route(board, p, state.h)) {
      assert.ok(!p.includes(to) && board.reaches(p, end, to));
      p[end] = to;
      if (!board.measure(p).pairs) break;
    }
    assert.equal(board.measure(p).pairs, 0, `level ${i + 1}`);
  });
});

void test('the search finds the fewest moves on the early levels', () => {
  for (const level of LEVELS.slice(0, 12)) {
    const board = makeBoard(level);
    assert.equal(search(board, board.start, 1, 100000)?.length, level.m);
  }
});

void test('a damaged save gives null', () => {
  const start = makeBoard(at(LEVELS, 4)).start;
  assert.ok(read({ p: start }, 5), 'an old save without history');
  const solved = makeBoard(at(LEVELS, 4));
  const won = solved.start.slice();
  for (const [end, to] of solved.level.s) won[end] = to;
  const swapped = start.slice();
  swapped[0] = at(start, 1);
  swapped[1] = at(start, 0);
  for (const bad of [
    null,
    7,
    'x',
    {},
    { p: 'no' },
    { p: [1, 2] },
    { p: start.map(() => 0) },
    { p: start.map((c, i) => (i ? c : 99)) },
    { p: won, h: [] },
    { p: swapped, h: [] },
    { p: start, h: 'x' },
    { p: start, h: [[0]] },
    { p: start, h: [[99, 0]] },
  ])
    assert.equal(read(bad, 5), null, JSON.stringify(bad));
  assert.equal(read({ p: start }, 99), null);
});
