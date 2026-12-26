import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bot } from '../src/games/ballrun/bot.ts';
import { World } from '../src/games/ballrun/rules.ts';
import {
  BOOST,
  BOOSTS_FROM,
  CALM_ROWS,
  GAPS_FROM,
  JUMP_TIME,
  LANES,
  ROW,
  SLIDERS_FROM,
  Track,
  has,
  speedOfRow,
  type Row,
} from '../src/games/ballrun/track.ts';
import { rng } from '../src/lib/rng.ts';

const STEP = 1 / 120;
const FULL = (1 << LANES) - 1;

function rowsOf(seed: number, count: number): Row[] {
  const track = new Track();
  track.reset(rng(seed));
  return Array.from({ length: count }, (_, index) => {
    track.reach(index);
    const row = track.row(index);
    assert.ok(row);
    return { ...row };
  });
}

function play(seed: number, seconds: number, skill: number, look?: number): World {
  const world = new World();
  const bot = new Bot();
  world.begin(rng(seed));
  bot.reset(world.track);
  for (let k = 0; k < seconds / STEP && !world.dead; k++) {
    bot.act(world, skill, look);
    world.step(STEP);
  }
  return world;
}

void test('every row has a way through, with time to see it even at boosted speed', () => {
  for (let seed = 1; seed <= 300; seed++) {
    let last: Row | null = null;
    let boostedUntil = 0;
    for (const row of rowsOf(seed, 700)) {
      if (row.boost) boostedUntil = row.index + 12;
      if (!row.block && !row.hole) continue;
      assert.ok(row.hole === FULL ? row.block === 0 : (row.block | row.hole) !== FULL, `seed ${seed} row ${row.index}`);
      if (last) {
        const speed: number = speedOfRow(row.index) * (row.index <= boostedUntil ? BOOST : 1);
        const seconds: number = ((row.index - last.index) * ROW) / speed;
        const needed: number = 0.45 + (last.hole === FULL ? JUMP_TIME : 0);
        assert.ok(seconds >= needed, `seed ${seed} row ${row.index}: ${seconds.toFixed(2)} s`);
      }
      if (row.slideTo >= 0) {
        assert.ok(has(row.block, row.slideTo) && !has(row.block, row.slideFrom));
        assert.ok(row.settle / (speedOfRow(row.index) * BOOST) > 0.45);
      }
      last = row;
    }
  }
});

void test('new things arrive one at a time', () => {
  for (let seed = 1; seed <= 100; seed++)
    for (const row of rowsOf(seed, 300)) {
      if (row.index < CALM_ROWS) assert.equal(row.block | row.hole, 0);
      if (row.index < GAPS_FROM) assert.equal(row.hole, 0);
      if (row.index < BOOSTS_FROM) assert.equal(row.boost, 0);
      if (row.index < SLIDERS_FROM) assert.equal(row.slideTo, -1);
    }
});

void test('a player who sees only half a second ahead gets through three minutes', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const world = play(seed, 180, 1, 0.5);
    assert.equal(world.dead, null, `seed ${seed} died at ${world.distance / ROW}`);
    assert.ok(world.score > 500);
  }
});

void test('a careless player loses soon', () => {
  for (let seed = 1; seed <= 20; seed++) assert.ok(play(seed, 60, 0).dead);
});

void test('the same seed and play give the same run', () => {
  const [a, b] = [play(42, 60, 0.5), play(42, 60, 0.5)];
  assert.deepEqual([a.score, a.distance, a.dead], [b.score, b.distance, b.dead]);
});

void test('a second swipe is queued while the first lane change still runs', () => {
  const world = new World();
  world.begin(rng(1));
  world.steer(-1);
  world.step(STEP);
  world.steer(1);
  world.steer(1);
  assert.equal(world.lane, 2);
  for (let k = 0; k < 40; k++) world.step(STEP);
  assert.equal(world.x, 2);
});
