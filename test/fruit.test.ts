import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bot } from '../src/games/fruit/bot.ts';
import { Crate, DOOM, FLOOR, LAST, LINE, RADII, WIDTH, pointsFor, readState } from '../src/games/fruit/rules.ts';
import { rng } from '../src/lib/rng.ts';

const DT = 1 / 120;

const fresh = (seed = 1): Crate => {
  const crate = new Crate();
  crate.begin(rng(seed), null);
  return crate;
};

const wait = (crate: Crate, seconds: number): void => {
  for (let t = 0; t < seconds; t += DT) crate.step(DT);
};

const overlap = (crate: Crate): number => {
  let worst = 0;
  crate.fruits.forEach((a, i) => {
    for (const b of crate.fruits.slice(i + 1)) worst = Math.max(worst, a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y));
  });
  return worst;
};

const sixty = (): Crate => {
  const crate = fresh();
  for (let i = 0; i < 60; i++) {
    const kind = i % 5;
    crate.add(kind, 30 + ((i * 67) % 250), 430 - Math.floor(i / 6) * 40);
  }
  return crate;
};

void test('two equal fruits become the next one and score', () => {
  const crate = fresh();
  crate.add(0, 100, FLOOR - 13);
  crate.add(0, 124, FLOOR - 13);
  wait(crate, 1);
  assert.deepEqual(
    crate.fruits.map((f) => [f.kind, f.r]),
    [[1, RADII[1]]],
  );
  assert.equal(crate.gained, 1);
});

void test('points are triangular numbers and two watermelons vanish', () => {
  assert.deepEqual([1, 2, 3, 10].map(pointsFor), [1, 3, 6, 55]);
  const crate = fresh();
  crate.add(LAST, 80, FLOOR - 80);
  crate.add(LAST, 230, FLOOR - 80);
  wait(crate, 0.5);
  assert.equal(crate.fruits.length, 0);
  assert.equal(crate.gained, pointsFor(LAST + 1));
});

void test('a pile of sixty comes to rest inside the crate without visible overlap', () => {
  const crate = sixty();
  wait(crate, 8);
  const before = crate.fruits.map((f) => [f.x, f.y]);
  wait(crate, 1);
  crate.fruits.forEach((f, i) => {
    const [x = 0, y = 0] = before[i] ?? [];
    assert.ok(Math.hypot(f.x - x, f.y - y) < 4, 'still moving');
    assert.ok(f.x >= f.r - 0.01 && f.x <= WIDTH - f.r + 0.01 && f.y <= FLOOR - f.r + 0.01);
  });
  assert.ok(overlap(crate) < 1.5, `overlap ${overlap(crate)}`);
});

void test('the same seed and play give the same run', () => {
  const play = (): unknown => {
    const crate = fresh(9);
    const bot = new Bot();
    bot.begin(9);
    for (let t = 0; t < 40; t += DT) {
      bot.act(crate, 1, DT);
      crate.step(DT);
    }
    return crate.keep();
  };
  assert.deepEqual(play(), play());
});

void test('fruit resting above the line ends the run after a warning', () => {
  const crate = fresh();
  for (let i = 0; i < 12; i++) crate.add(i % 2 ? 7 : 6, WIDTH / 2, FLOOR - 40 - i * 90).vy = 0;
  let warned = 0;
  for (let t = 0; t < 20 && !crate.lost; t += DT) {
    crate.step(DT);
    if (crate.danger > 0.2) warned += DT;
  }
  assert.ok(crate.lost);
  assert.ok(warned > DOOM / 2);
  assert.ok(crate.fruits.some((f) => f.y - f.r < LINE));
});

void test('a kept crate comes back with the same fruit in hand', () => {
  const crate = fresh(5);
  for (let i = 0; i < 9; i++) {
    crate.point(30 + i * 30);
    crate.drop();
    wait(crate, 0.6);
  }
  const back = new Crate();
  back.begin(rng(5), JSON.parse(JSON.stringify(crate.keep())));
  assert.deepEqual([back.drops, back.hand, back.next], [crate.drops, crate.hand, crate.next]);
  assert.equal(back.fruits.length, crate.fruits.length);
});

void test('fruit kept in the older, bigger crate moves inside', () => {
  const crate = new Crate();
  crate.begin(rng(5), { drops: 1, aim: 350, fruits: [[3, 330, 474, 0, 0, 0, 0, 2, 0]] });
  const [kept] = crate.fruits;
  assert.ok(kept && kept.x <= WIDTH - kept.r && kept.y <= FLOOR - kept.r);
});

void test('a broken save is refused', () => {
  const good = { drops: 1, aim: 100, fruits: [[0, 50, 400, 0, 0, 0, 0, 2, 0]] };
  assert.notEqual(readState(good), null);
  for (const bad of [
    null,
    {},
    { ...good, drops: -1 },
    { ...good, aim: 'left' },
    { ...good, fruits: [[11, 50, 400, 0, 0, 0, 0, 2, 0]] },
    { ...good, fruits: [[0, 900, 400, 0, 0, 0, 0, 2, 0]] },
    { ...good, fruits: [[0, 50, 400]] },
  ])
    assert.equal(readState(bad), null);
});
