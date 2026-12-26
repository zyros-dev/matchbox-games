import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bot } from '../src/games/tower/bot.ts';
import { BASE, GROWTH, REACH, Tower } from '../src/games/tower/rules.ts';
import { rng } from '../src/lib/rng.ts';

const STEP = 1 / 120;

function dropAt(tower: Tower, offset: number): ReturnType<Tower['drop']> {
  if (!tower.mover) tower.step(STEP);
  const m = tower.mover;
  assert.ok(m);
  m[m.axis] = tower.top[m.axis] + offset;
  return tower.drop();
}

void test('what hangs over is cut off', () => {
  const tower = new Tower(rng(1));
  const drop = dropAt(tower, 30);
  assert.ok(drop?.kind === 'cut');
  assert.equal(tower.top.w, BASE - 30);
  assert.equal(tower.top.x, 15);
  assert.equal(drop.cut.w, 30);
  assert.equal(drop.cut.x, 65);
});

void test('a near drop snaps and counts a streak', () => {
  const tower = new Tower(rng(1));
  assert.deepEqual(dropAt(tower, 6), { kind: 'perfect', streak: 1, grew: false });
  assert.equal(tower.top.x, 0);
  assert.equal(tower.top.w, BASE);
});

void test('the third perfect drop grows the box back', () => {
  const tower = new Tower(rng(1));
  dropAt(tower, 40);
  dropAt(tower, 0);
  dropAt(tower, 0);
  const small = tower.top.w;
  const drop = dropAt(tower, 0);
  assert.deepEqual(drop, { kind: 'perfect', streak: 3, grew: true });
  assert.equal(tower.top.w, small + GROWTH);
});

void test('a full miss ends the tower', () => {
  const tower = new Tower(rng(1));
  assert.equal(dropAt(tower, -BASE)?.kind, 'miss');
  assert.ok(tower.over);
  assert.equal(tower.count, 0);
  assert.equal(tower.drop(), null);
});

void test('the sliding box stays in reach and passes the middle', () => {
  const tower = new Tower(rng(2));
  let nearest = Infinity;
  for (let i = 0; i < 900; i++) {
    tower.step(STEP);
    const along = tower.mover?.along ?? 0;
    assert.ok(Math.abs(along) <= REACH);
    nearest = Math.min(nearest, Math.abs(along));
  }
  assert.ok(nearest < 2);
});

void test('the same seed and play give the same tower', () => {
  const play = (): string => {
    const tower = new Tower(rng(9));
    const bot = new Bot();
    for (let i = 0; i < 12000 && !tower.over; i++) {
      if (bot.wants(tower, 0.5)) tower.drop();
      tower.step(STEP);
    }
    return JSON.stringify(tower.boxes);
  };
  assert.equal(play(), play());
});
