import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS as SHELVES } from '../src/games/bookshelf/levels.ts';
import { readLevel } from '../src/games/bookshelf/rules.ts';
import { Play as Bookshelf } from '../src/games/bookshelf/play.ts';
import { LEVELS as ROPES } from '../src/games/knots/levels.ts';
import { Play as Knots } from '../src/games/knots/play.ts';

const copy = (v: unknown): unknown => JSON.parse(JSON.stringify(v));

void test('Knots: hints win, undo goes all the way back, and a save carries on in the same place', () => {
  for (const level of ROPES) {
    const play = new Knots(level, null);
    const start = [...play.pos];
    while (play.crossings) {
      play.move(...play.next());
      assert.ok(play.moves <= level.m);
      if (play.crossings) assert.deepEqual(new Knots(level, copy(play.state)).state, play.state);
    }
    while (play.moves) play.undo();
    assert.deepEqual(play.pos, start);
    assert.equal(play.undo(), null);
  }
});

void test('Bookshelf: hints win, undo goes all the way back, and a save carries on in the same place', () => {
  for (const layout of SHELVES) {
    const level = readLevel(layout);
    const play = new Bookshelf(level, null);
    const start = play.order;
    while (!play.lit.every(Boolean)) {
      const swap = play.next();
      assert.ok(swap);
      play.swap(swap);
      assert.equal(play.left, level.swaps - play.moves);
      if (!play.lit.every(Boolean)) assert.deepEqual(new Bookshelf(level, copy(play.state)).order, play.order);
    }
    assert.equal(play.moves, level.min);
    while (play.moves) play.undo();
    assert.deepEqual(play.order, start);
    assert.equal(play.undo(), null);
  }
});
