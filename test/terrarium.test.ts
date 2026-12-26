import assert from 'node:assert/strict';
import { test } from 'node:test';
import { at } from '../src/lib/util.ts';
import { LEVELS } from '../src/games/terrarium/levels.ts';
import { count, kindsOf, move, shelfLeft } from '../src/games/terrarium/rules.ts';
import { read } from '../src/games/terrarium/save.ts';
import { hint, solveBoard } from '../src/games/terrarium/solver.ts';

const empty = (n: number): string[] => Array.from({ length: n }, () => '.');

void test('every level can be finished by moves the rules allow', () => {
  LEVELS.forEach((level, n) => {
    let put = empty(level.b.length);
    assert.equal(count(level, put).won, false, `level ${n + 1} starts unsolved`);
    Array.from(level.s).forEach((k, to) => {
      if (k === '.' || level.b[to] !== '.') return;
      const next = move(level, put, { k, i: null }, to);
      assert.equal(next.outcome, 'moved');
      put = next.put;
    });
    assert.equal(count(level, put).won, true, `level ${n + 1}`);
  });
});

void test('the solver finds an answer for every level and hints lead to a win', () => {
  LEVELS.forEach((level, n) => {
    const shelf = [...shelfLeft(level, empty(level.b.length))].flatMap(([k, m]) => Array.from({ length: m }, () => k));
    assert.equal(solveBoard(level.b, level.w, shelf, 1, 2e7).out.length, 1, `level ${n + 1}`);
  });
  for (const n of [1, 10, 25, 40]) {
    const level = at(LEVELS, n - 1);
    let put = empty(level.b.length);
    for (let k = 0; k < 40 && !count(level, put).won; k++) {
      const h = hint(level, put);
      assert.ok(h);
      put = move(level, put, h.from, h.to).put;
    }
    assert.equal(count(level, put).won, true, `hints on level ${n}`);
  }
});

void test('rooted spaces and the shelf', () => {
  const level = at(LEVELS, 0);
  const rooted = level.b.indexOf('f');
  assert.equal(move(level, empty(9), { k: 'L', i: null }, rooted).outcome, 'fixed');
  assert.equal(move(level, empty(9), { k: 'L', i: null }, null).outcome, 'same');
  assert.deepEqual(kindsOf(level), ['L', 'W']);
});

void test('saved positions are read back unchanged, damaged ones give null', () => {
  const level = at(LEVELS, 0);
  const good = { put: '...L.....', past: ['.........'] };
  assert.deepEqual(read(good, level), good);
  for (const bad of [
    null,
    7,
    'x',
    [],
    {},
    { put: '...L....', past: [] },
    { put: '....L....', past: [] },
    { put: '...LL....', past: [] },
    { put: '...s.....', past: [] },
    { put: '...L.....', past: [7] },
    { put: '...L.....', past: 'x' },
  ])
    assert.equal(read(bad, level), null, JSON.stringify(bad));
});
