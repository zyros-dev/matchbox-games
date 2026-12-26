import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Sim } from '../src/games/seating/fast.ts';
import { generator } from '../src/games/seating/generate.ts';
import { COUNT, level } from '../src/games/seating/levels.ts';
import { GUEST } from '../src/games/seating/notes.ts';
import { fresh, isWon, rulesOf, sit, status } from '../src/games/seating/rules.ts';
import { read } from '../src/games/seating/save.ts';
import { solve, target } from '../src/games/seating/solver.ts';
import { rng } from '../src/lib/rng.ts';
import { at } from '../src/lib/util.ts';

void test('every level can be solved by seating one guest after another', () => {
  for (let n = 1; n <= COUNT; n++) {
    const l = level(n);
    assert.equal(l.g.length, l.sol.length);
    assert.equal(new Set(l.sol).size, l.sol.length);
    for (const r of l.r) assert.equal(status(l, r, l.sol), 'ok', `level ${n} ${r.g}${r.k}`);
    let seats = fresh(l);
    l.sol.forEach((s, g) => {
      if (g >= l.fix && at(seats, g) !== s) seats = sit(l, seats, g, s) ?? seats;
    });
    assert.ok(isWon(l, seats), `level ${n}`);
    const found = solve(l);
    assert.ok(found && isWon(l, found), `solver, level ${n}`);
    for (const name of l.g) assert.ok(GUEST[name], name);
    for (const s of target(l, fresh(l))) assert.ok(s >= 0 && s < 2 * l.c);
  }
});

void test('a saved position reads back unchanged', () => {
  for (let n = 1; n <= COUNT; n++) {
    const l = level(n);
    const half = l.sol.map((s, g) => (g < l.fix || g % 2 === 0 ? s : -1));
    const state = { at: half, hist: [fresh(l)] };
    assert.deepEqual(read(JSON.parse(JSON.stringify(state)), l), state);
  }
});

void test('a damaged save gives null, and broken undo steps are dropped', () => {
  const l = level(COUNT - 8);
  const good = fresh(level(1));
  const one = level(1);
  for (const bad of [
    null,
    3,
    'x',
    [],
    {},
    { at: 'no' },
    { at: [] },
    { at: [0, 0, 1] },
    { at: [9, -1, -1] },
    { at: [0.5, -1, -1] },
    { at: ['0', -1, -1] },
  ])
    assert.equal(read(bad, one), null, JSON.stringify(bad));
  assert.deepEqual(read({ at: good, hist: [[7, 7, 7], good, null] }, one), { at: good, hist: [good] });
  assert.deepEqual(read({ at: good }, one), { at: good, hist: [] });
  const fixedMoved = fresh(l).map(() => -1);
  if (l.fix) assert.equal(read({ at: fixedMoved }, l), null);
});

void test('a guest seated by the couple stays', () => {
  for (let n = 1; n <= COUNT; n++) {
    const l = level(n);
    if (!l.fix) continue;
    const seats = fresh(l);
    assert.equal(sit(l, seats, 0, (at(l.sol, 0) + 1) % (2 * l.c)), null);
    assert.equal(sit(l, seats, l.fix, at(l.sol, 0)), null);
  }
});

const SOME = [...Array.from({ length: 40 }, (_, i) => COUNT + 1 + i), 777, 2001, 12345, 1000003];

void test('made levels have one solution, near the wanted rating, and are no larger than the fullest fixed', () => {
  const seen = new Set<string>();
  let off = 0;
  for (const n of SOME) {
    const { level: l, rating } = generator.best(n);
    seen.add(JSON.stringify(l));
    off += Math.abs(rating - generator.wanted(n)) / SOME.length;
    assert.ok(Math.abs(rating - generator.wanted(n)) < 1, `level ${n} is rated ${rating}`);
    assert.ok(l.c <= 5 && l.g.length <= 10 && l.g.length <= 2 * l.c, `level ${n} is too large`);
    assert.ok(l.r.length <= 13 && l.g.every((_, g) => rulesOf(l, g).length <= 2), `level ${n} asks too much`);
    const special = [l.fix > 0, l.r.some((r) => r.k === 'b'), l.r.some((r) => r.k === 'v')].filter(Boolean);
    assert.ok(special.length <= 2, `level ${n} has too many special rules`);
    let seats = fresh(l);
    l.sol.forEach((s, g) => {
      if (g >= l.fix && at(seats, g) !== s) seats = sit(l, seats, g, s) ?? seats;
    });
    assert.ok(isWon(l, seats), `level ${n}`);
    assert.equal(new Sim(l).other(), null, `level ${n} has another solution`);
    for (const wish of l.r) assert.notEqual(new Sim({ ...l, r: l.r.filter((r) => r !== wish) }).other(), null);
    const state = { at: l.sol.map((s, g) => (g < l.fix || g % 2 === 0 ? s : -1)), hist: [fresh(l)] };
    assert.deepEqual(read(JSON.parse(JSON.stringify(state)), l), state);
  }
  assert.ok(off < 0.3, `mean distance ${off}`);
  assert.equal(seen.size, SOME.length, 'no level appears twice');
});

void test('the same number always gives the same level', () => {
  for (const n of [43, 60, 2001]) assert.deepEqual(generator.make(n), generator.make(n));
});

void test('the rating climbs with the first levels', () => {
  const ratings = Array.from({ length: COUNT }, (_, i) => new Sim(level(i + 1)).rate(60, rng(1)));
  const mean = (from: number, to: number): number =>
    ratings.slice(from, to).reduce((sum, r) => sum + r / (to - from), 0);
  assert.ok(mean(0, 5) < 0.6, 'the first are near 0');
  assert.ok(mean(COUNT - 5, COUNT) > 5.5, 'the last five are near 7');
  assert.ok(mean(0, 14) < mean(14, 28) && mean(14, 28) < mean(28, COUNT));
});
