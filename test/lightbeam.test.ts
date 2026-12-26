import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS } from '../src/games/lightbeam/levels.ts';
import { distance, nextTurn, parse, solutions, trace } from '../src/games/lightbeam/rules.ts';
import { read } from '../src/games/lightbeam/save.ts';
import { at } from '../src/lib/util.ts';

const zeros = (n: number): number[] => Array.from({ length: n }, () => 0);

void test('every level can be won, in the fewest turns it says, by following the hints', () => {
  assert.equal(LEVELS.length, 48);
  LEVELS.forEach(([least, , rows, links], k) => {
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
  const [, , rows, links] = at(LEVELS, 28);
  const board = parse(rows, links);
  const [a, b] = at(board.links, 0);
  const one = at(board.cells, a);
  const two = at(board.cells, b);
  assert.ok('g' in one && 'g' in two && one.g === two.g);
});

void test('positions read back unchanged', () => {
  for (const [, , rows, links] of LEVELS) {
    const board = parse(rows, links);
    const state = { turned: zeros(board.groups), past: [0, 0] };
    state.turned[board.groups - 1] = 1;
    assert.deepEqual(read(JSON.parse(JSON.stringify(state)), board), state);
  }
});

void test('damaged saves give null', () => {
  const [, , rows] = at(LEVELS, 4);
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
  for (const v of bad) assert.equal(read(v, board), null, JSON.stringify(v));
});
