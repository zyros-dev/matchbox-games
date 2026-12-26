import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bot } from '../src/games/ballrun/bot.ts';
import { EDGE_X, HIT, HOLE_GRACE, type Thing } from '../src/games/ballrun/lane.ts';
import { World } from '../src/games/ballrun/rules.ts';
import {
  BOOST,
  BOOSTS_FROM,
  CALM_ROWS,
  GAPS_FROM,
  HIT_LONG,
  ROW,
  SLIDERS_FROM,
  TOP_SPEED,
  Track,
  solid,
  speedOfRow,
  type Row,
} from '../src/games/ballrun/track.ts';
import { rng } from '../src/lib/rng.ts';

const STEP = 1 / 120;
const FINGER_SPEED = 6;
const SEEING = 0.2;
const GRID = Array.from({ length: 147 }, (_, i) => -EDGE_X + (i / 146) * 2 * EDGE_X);

function rowsOf(seed: number, count: number): Row[] {
  const track = new Track();
  track.reset(rng(seed));
  return Array.from({ length: count }, (_, index) => {
    track.reach(index);
    const row = track.row(index);
    assert.ok(row);
    const [a, b] = row.things;
    return { ...row, things: [{ ...a }, { ...b }] as const };
  });
}

const deadly = (thing: Thing, x: number): boolean =>
  thing.kind !== 'none' && Math.abs(x - thing.x) < thing.half + (thing.kind === 'block' ? HIT : -HOLE_GRACE);

const safe = (row: Row): number[] => GRID.filter((x) => !row.things.some((thing) => deadly(thing, x)));

function play(seed: number, seconds: number, skill: number, look?: number, finger?: number): World {
  const world = new World();
  const bot = new Bot();
  world.begin(rng(seed));
  bot.reset(world.track);
  for (let k = 0; k < seconds / STEP && !world.dead; k++) {
    bot.act(world, skill, look, finger);
    world.step(STEP);
  }
  return world;
}

void test('from every safe line the next row can be reached, at top and boosted speed', () => {
  let fastest = 0;
  for (let seed = 1; seed <= 200; seed++) {
    let last: Row | null = null;
    let from = GRID;
    let boostedUntil = 0;
    for (const row of rowsOf(seed, 800)) {
      if (row.boost !== null) boostedUntil = row.index + 13;
      if (row.leap) from = GRID;
      if (!solid(row) && !row.leap) continue;
      const speed: number = speedOfRow(row.index) * (row.index <= boostedUntil ? BOOST : 1);
      const free: number = last ? ((row.index - last.index) * ROW - 2 * HIT_LONG) / speed : 1;
      const reach = FINGER_SPEED * (free - SEEING);
      const to = safe(row);
      const where = `seed ${seed} row ${row.index}`;
      assert.ok(free > 0.3 && to.length > 0, where);
      for (const x of from) {
        const move = Math.min(...to.map((y) => Math.abs(y - x)));
        assert.ok(move <= reach, `${where}: ${move.toFixed(2)} of ${reach.toFixed(2)}`);
      }
      for (const thing of row.things)
        if (thing.kind !== 'none' && thing.from !== thing.x) assert.ok(row.settle / speed > 0.45, where);
      fastest = Math.max(fastest, speed);
      from = to;
      last = row;
    }
  }
  assert.equal(fastest, TOP_SPEED * BOOST);
});

void test('new things arrive one at a time', () => {
  for (let seed = 1; seed <= 100; seed++)
    for (const row of rowsOf(seed, 300)) {
      if (row.index < CALM_ROWS) assert.ok(!solid(row));
      if (row.index < GAPS_FROM) assert.ok(!row.leap && row.things.every((thing) => thing.kind !== 'hole'));
      if (row.index < BOOSTS_FROM) assert.equal(row.boost, null);
      if (row.index < SLIDERS_FROM) assert.ok(row.things.every((t) => t.kind === 'none' || t.from === t.x));
    }
});

void test('a finger at a sensible speed, seeing half a second ahead, gets through three minutes', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const world = play(seed, 180, 1, 0.5, FINGER_SPEED);
    assert.equal(world.dead, null, `seed ${seed} died at row ${world.distance / ROW}`);
    assert.ok(world.score > 500);
  }
});

void test('the first ten seconds are gentle and a careless player loses soon', () => {
  let early = 0;
  for (let seed = 1; seed <= 200; seed++) if (play(seed, 10, 0.5).dead) early++;
  assert.ok(early <= 4, `${early} of 200 died early`);
  for (let seed = 1; seed <= 20; seed++) assert.ok(play(seed, 60, 0).dead);
});

void test('the same seed and play give the same run', () => {
  const [a, b] = [play(42, 60, 0.5), play(42, 60, 0.5)];
  assert.deepEqual([a.score, a.distance, a.x, a.dead], [b.score, b.distance, b.x, b.dead]);
});

void test('the ball moves as far as it is dragged and stops at the rails', () => {
  const world = new World();
  world.begin(rng(1));
  world.drag(0.7);
  assert.equal(world.x, 0.7);
  world.step(STEP);
  assert.equal(world.x, 0.7);
  world.drag(9);
  assert.equal(world.x, EDGE_X);
  world.drag(-0.5);
  assert.equal(world.x, EDGE_X - 0.5);
});
