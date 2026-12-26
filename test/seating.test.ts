import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COUNT, level } from '../src/games/seating/levels.ts';
import { GUEST } from '../src/games/seating/notes.ts';
import { fresh, isWon, sit, status } from '../src/games/seating/rules.ts';
import { read } from '../src/games/seating/save.ts';
import { solve, target } from '../src/games/seating/solver.ts';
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
