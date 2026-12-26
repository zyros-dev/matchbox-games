import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bot } from '../src/games/snake/bot.ts';
import { CELLS, COLS, ROWS, apart, around, cellAt } from '../src/games/snake/grid.ts';
import { staysOpen } from '../src/games/snake/land.ts';
import { GRACE, World } from '../src/games/snake/rules.ts';
import { rng } from '../src/lib/rng.ts';

const DT = 1 / 120;

const run = (world: World, seconds: number): void => {
  for (let i = 0; i < seconds / DT; i++) world.step(DT);
};

const untilStuck = (world: World): void => {
  while (!world.stuck) world.step(DT);
};

void test('the same seed and play give the same run', () => {
  const play = (): unknown => {
    const world = new World(rng(5));
    const bot = new Bot();
    for (let i = 0; i < 120 / DT && !world.dead; i++) {
      bot.play(world, 0.7);
      world.step(DT);
    }
    return [world.eaten, world.steps, world.body, [...world.stones]];
  };
  assert.deepEqual(play(), play());
});

void test('a wall gives a short grace in which a turn saves', () => {
  const world = new World(rng(1));
  world.food = 0;
  untilStuck(world);
  run(world, GRACE / 2);
  assert.equal(world.dead, false);
  assert.equal(world.turn('down'), false);
  assert.equal(world.turn('left'), true);
  assert.equal(world.stuck, false);
  assert.ok(world.news.some((n) => n.kind === 'saved'));
});

void test('without a turn the wall ends the run', () => {
  const world = new World(rng(1));
  world.food = 0;
  untilStuck(world);
  run(world, GRACE + DT);
  assert.equal(world.dead, true);
});

void test('two turns can wait, never straight back', () => {
  const world = new World(rng(1));
  world.step(DT);
  assert.equal(world.turn('down'), false);
  assert.equal(world.turn('left'), true);
  assert.equal(world.turn('right'), false);
  assert.equal(world.turn('down'), true);
  assert.deepEqual(world.queue, ['left', 'down']);
});

void test('eating a match scores one point and grows the fuse', () => {
  const world = new World(rng(1));
  const length = world.body.length;
  world.food = cellAt(6, 10);
  run(world, 0.6);
  assert.equal(world.eaten, 1);
  assert.equal(world.body.length, length + 1);
  assert.deepEqual(
    world.news.map((n) => ('points' in n ? n.points : 0)),
    [1],
  );
});

void test('stones never close off part of the board', () => {
  assert.equal(staysOpen(new Set([cellAt(1, 0)])), false);
  assert.equal(staysOpen(new Set(Array.from({ length: COLS }, (_, c) => cellAt(c, 8)))), false);
  assert.equal(staysOpen(new Set([cellAt(5, 5)])), true);
  assert.equal(CELLS, COLS * ROWS);
});

void test('a long run keeps the board open and the stones away from the head', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const world = new World(rng(seed));
    const bot = new Bot();
    for (let i = 0; i < 200 / DT && !world.dead; i++) {
      bot.play(world, 1);
      world.step(DT);
      for (const news of world.news) {
        if (news.kind !== 'stone') continue;
        assert.ok(apart(news.at, world.head) > 3);
        assert.ok(staysOpen(world.stones));
      }
      world.news = [];
    }
    for (const at of world.holes ?? []) assert.ok(around(at).every((c) => !world.stones.has(c)));
  }
});

void test('a hole leads to the other hole', () => {
  const world = new World(rng(1));
  world.food = 0;
  const entry = cellAt(6, 9);
  const exit = cellAt(3, 4);
  world.holes = [entry, exit];
  while (world.steps < 2) world.step(DT);
  assert.equal(world.head, exit);
  assert.equal(world.body[0]?.via, entry);
});
