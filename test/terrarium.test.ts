import assert from 'node:assert/strict';
import { test } from 'node:test';
import { at } from '../src/lib/util.ts';
import { generator, rate } from '../src/games/terrarium/generate.ts';
import { LEVELS } from '../src/games/terrarium/levels.ts';
import { count, isPlant, kindsOf, move, shelfLeft } from '../src/games/terrarium/rules.ts';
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

const SOME = [...Array.from({ length: 28 }, (_, i) => 49 + i), 777, 2001, 12345];

void test('levels made on the phone are solved by the rules and near the wanted rating', () => {
  const seen = new Set<string>();
  let off = 0;
  for (const n of SOME) {
    const { level, rating } = generator.best(n);
    seen.add(level.b + level.s);
    off += Math.abs(rating - generator.wanted(n)) / SOME.length;
    assert.ok(Math.abs(rating - generator.wanted(n)) < 1.6, `level ${n} is rated ${rating}`);
    assert.ok(level.w <= 5 && level.b.length <= 25 && level.s.length === level.b.length, `level ${n}`);
    const special = new Set(Array.from(level.s).filter((c) => 'mbg'.includes(c)));
    assert.ok(special.size <= 2, `level ${n} has too many special plants`);
    assert.ok(
      Array.from(level.b).every((c, i) => c === '.' || c === level.s[i]),
      `level ${n}`,
    );
    let put = empty(level.b.length);
    let shelf = 0;
    assert.equal(count(level, put).won, false, `level ${n} starts solved`);
    assert.ok(kindsOf(level).length <= 6, `level ${n} does not fit a small screen`);
    Array.from(level.s).forEach((k, to) => {
      if (k === '.' || level.b[to] !== '.') return;
      const next = move(level, put, { k, i: null }, to);
      assert.equal(next.outcome, 'moved');
      put = next.put;
      shelf++;
    });
    assert.ok(shelf >= 5 && Array.from(level.s).some(isPlant), `level ${n} is too small`);
    assert.equal(count(level, put).won, true, `level ${n}`);
    const state = { put: put.map((c, i) => (i === level.b.indexOf('.') ? c : '.')).join(''), past: [] };
    assert.deepEqual(read(JSON.parse(JSON.stringify(state)), level), state, `level ${n}`);
  }
  assert.ok(off < 0.5, `mean distance ${off}`);
  assert.equal(seen.size, SOME.length, 'no level appears twice');
});

void test('the same number always gives the same level', () => {
  for (const n of [49, 60]) assert.deepEqual(generator.make(n), generator.make(n));
});

void test('hints lead to a win on made levels', () => {
  for (const n of [49, 51, 55]) {
    const level = generator.make(n);
    let put = empty(level.b.length);
    for (let k = 0; k < 60 && !count(level, put).won; k++) {
      const h = hint(level, put);
      assert.ok(h);
      put = move(level, put, h.from, h.to).put;
    }
    assert.equal(count(level, put).won, true, `hints on level ${n}`);
  }
});

void test('the rating climbs with the fixed levels', () => {
  const mean = (from: number): number =>
    LEVELS.slice(from, from + 12).reduce((sum, level) => sum + rate(level, 12, 12000) / 12, 0);
  const means = [0, 12, 24, 36].map(mean);
  means.forEach((m, i) => {
    assert.ok(i === 0 || m > at(means, i - 1), means.join());
  });
});
