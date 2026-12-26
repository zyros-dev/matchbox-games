import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bot } from '../src/games/bounce/bot.ts';
import { GAP, PARTS, PART_ANGLE, SOLID, SPIKE, deal, firstFloor, type Floor } from '../src/games/bounce/deal.ts';
import { Tower, touched } from '../src/games/bounce/rules.ts';
import { rng } from '../src/lib/rng.ts';

const STEP = 1 / 120;

function floors(seed: number, count: number): Floor[] {
  const random = rng(seed);
  const list = [firstFloor()];
  for (let i = 1; i < count; i++) list.push(deal(random, list[i - 1] ?? firstFloor()));
  return list;
}

function run(tower: Tower, seconds: number): void {
  for (let i = 0; i < seconds / STEP; i++) tower.step(STEP);
}

void test('every floor has a gap and a place to bounce, and falling straight down never meets spikes', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const list = floors(seed, 120);
    for (const [i, floor] of list.entries()) {
      assert.ok(floor.parts.includes(GAP));
      assert.ok(floor.parts.filter((p) => p === SOLID).length >= 4);
      const above = list[i - 1];
      if (!above) continue;
      const spiky = floor.parts.includes(SPIKE);
      if (above.turn || above.crumbles || floor.turn) assert.ok(!spiky);
      for (let p = 0; p < PARTS; p++)
        if (above.parts[p] === GAP) assert.notEqual(floor.parts[p], SPIKE, `seed ${seed} floor ${i}`);
    }
  }
});

void test('new things wait for their depth', () => {
  const list = floors(3, 80);
  assert.ok(list.slice(0, 4).every((f) => !f.parts.includes(SPIKE)));
  assert.ok(list.slice(0, 22).every((f) => !f.turn && !f.crumbles));
  assert.ok(list.some((f) => f.turn) && list.some((f) => f.crumbles));
});

void test('a ball that is left alone keeps bouncing on the first floor', () => {
  const tower = new Tower(rng(1));
  run(tower, 20);
  assert.equal(tower.level, 0);
  assert.ok(!tower.dead);
});

void test('turning the gap under the ball drops it and scores one', () => {
  const tower = new Tower(rng(1));
  tower.turn(-4.5 * PART_ANGLE);
  run(tower, 0.4);
  const passed = tower.happenings.find((h) => h.kind === 'pass');
  assert.equal(passed?.points, 1);
});

void test('spikes are forgiving at their edges and deadly in the middle', () => {
  const floor = { ...firstFloor(), parts: firstFloor().parts.map((p, i) => (i === 8 ? SPIKE : p)) };
  assert.equal(touched(floor, 8.5 * PART_ANGLE), SPIKE);
  assert.equal(touched(floor, 8 * PART_ANGLE + 0.02), SOLID);
});

void test('the same seed and play give the same run, and a good bot goes deep', () => {
  const play = (seed: number): [number, number, boolean] => {
    const tower = new Tower(rng(seed));
    const bot = new Bot();
    bot.begin(seed);
    let score = 0;
    for (let i = 0; i < 120 / STEP && !tower.dead; i++) {
      bot.act(tower, 1, STEP);
      tower.step(STEP);
      for (const h of tower.happenings) score += h.points;
      tower.happenings.length = 0;
    }
    return [score, tower.level, tower.dead];
  };
  assert.deepEqual(play(5), play(5));
  assert.ok(play(5)[1] > 40);
});

void test('three floors in one fall burn through the next one', () => {
  const tower = new Tower(rng(1));
  tower.streak = 3;
  run(tower, 0.4);
  assert.equal(tower.happenings[0]?.kind, 'smash');
  assert.equal(tower.level, 1);
  assert.ok(!tower.dead);
});
