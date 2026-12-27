import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bot } from '../src/games/bounce/bot.ts';
import {
  BOOST,
  CYCLE,
  FRAGILE,
  GAP,
  HIDER,
  PART_ANGLE,
  PARTS,
  SOLID,
  SPIKE,
  deal,
  firstFloor,
  liftOf,
  type Floor,
} from '../src/games/bounce/deal.ts';
import { BURNS_AT, DROP, Tower, partAt, touchedAt, type Happening, type Kind } from '../src/games/bounce/rules.ts';
import { rng } from '../src/lib/rng.ts';

const STEP = 1 / 120;

function floors(seed: number, count: number): Floor[] {
  const random = rng(seed);
  const list = [firstFloor()];
  for (let i = 1; i < count; i++) list.push(deal(random, list[i - 1] ?? firstFloor()));
  return list;
}

function run(tower: Tower, seconds: number): Happening[] {
  const seen: Happening[] = [];
  for (let i = 0; i < seconds / STEP; i++) {
    tower.step(STEP);
    seen.push(...tower.happenings.splice(0));
  }
  return seen;
}

function until(tower: Tower, kind: Kind): Happening {
  for (let i = 0; i < 5 / STEP; i++) {
    tower.step(STEP);
    const found = tower.happenings.splice(0).find((h) => h.kind === kind);
    if (found) return found;
  }
  assert.fail(`no ${kind}`);
}

const aim = (tower: Tower, floor: Floor, local: number): void => {
  tower.spin = -local - floor.angle;
};

function paint(tower: Tower, part: number, level = tower.level): Floor {
  const floor = tower.floor(level);
  floor.parts.fill(part);
  return floor;
}

const gapMiddle = (floor: Floor): number => {
  const first = floor.parts.findIndex((p, i) => p === GAP && floor.parts[(i + 1) % PARTS] === GAP);
  return (first + 1) * PART_ANGLE;
};

const harmful = (part: number | undefined): boolean => part === SPIKE || part === HIDER;

void test('every floor has a wide gap, and nothing harmful waits under a gap or a fragile part', () => {
  for (let seed = 1; seed <= 500; seed++) {
    const list = floors(seed, 150);
    for (const [i, floor] of list.entries()) {
      assert.ok(floor.parts.some((p, k) => p === GAP && floor.parts[(k + 1) % PARTS] === GAP));
      const above = list[i - 1];
      if (!above) continue;
      if (above.turn || floor.turn) assert.ok(!floor.parts.some(harmful), `seed ${seed} floor ${i}`);
      for (let p = 0; p < PARTS; p++) {
        if (above.parts[p] !== GAP && above.parts[p] !== FRAGILE) continue;
        for (const side of [p - 1, p, p + 1])
          assert.ok(!harmful(floor.parts[(side + PARTS) % PARTS]), `seed ${seed} floor ${i}`);
      }
    }
  }
});

void test('a ball that follows the gaps gets down every tower', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const tower = new Tower(rng(seed));
    for (let i = 0; i < 60 / STEP && tower.level < 80; i++) {
      const floor = tower.floor(tower.level);
      aim(tower, floor, gapMiddle(floor));
      tower.step(STEP);
      tower.happenings.length = 0;
    }
    assert.ok(!tower.dead, `seed ${seed}`);
    assert.ok(tower.level >= 80, `seed ${seed}`);
  }
});

void test('new things come one after another, early', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const list = floors(seed, 60);
    const first = (wanted: (floor: Floor) => boolean): number => list.findIndex(wanted);
    assert.equal(
      first((f) => f.parts.includes(SPIKE)),
      2,
    );
    assert.equal(
      first((f) => f.parts.includes(FRAGILE)),
      4,
    );
    assert.equal(
      first((f) => f.parts.includes(BOOST)),
      3,
    );
    assert.equal(
      first((f) => f.parts.includes(HIDER)),
      7,
    );
    const turning = first((f) => f.turn !== 0);
    assert.ok(turning >= 10 && turning <= 22, `seed ${seed} turns at ${turning}`);
  }
});

void test('hiding spikes rest, warn and then rise', () => {
  const floor = { ...firstFloor(), phase: 0 };
  assert.deepEqual(
    [0, 1.2, 2, CYCLE].map((time) => liftOf(floor, time)),
    ['down', 'warn', 'up', 'down'],
  );
});

void test('spikes are forgiving at their edges and deadly in the middle', () => {
  const floor = firstFloor();
  floor.parts[8] = SPIKE;
  assert.equal(partAt(floor, touchedAt(floor, 8.5 * PART_ANGLE, 0)), SPIKE);
  assert.equal(partAt(floor, touchedAt(floor, 8 * PART_ANGLE + 0.02, 0)), SOLID);
});

void test('a floor that is bounced on too long burns the ball', () => {
  const tower = new Tower(rng(1));
  tower.level = 1;
  tower.y = -2;
  paint(tower, SOLID);
  const seen = run(tower, 6);
  assert.equal(seen.filter((h) => h.kind === 'land').length, BURNS_AT - 1);
  assert.equal(seen.at(-1)?.kind, 'burn');
  assert.ok(tower.dead);
});

void test('held points stay over the first bounce and are lost on the second', () => {
  const tower = new Tower(rng(1));
  tower.held = 20;
  paint(tower, SOLID);
  until(tower, 'land');
  assert.equal(tower.held, 20);
  assert.equal(until(tower, 'lose').amount, 20);
  assert.equal(tower.held, 0);
});

void test('leaving a floor through a gap after one bounce banks the held points', () => {
  const tower = new Tower(rng(1));
  tower.held = 20;
  paint(tower, SOLID);
  until(tower, 'land');
  paint(tower, GAP);
  assert.equal(until(tower, 'bank').points, 20);
  assert.equal(tower.held, 2);
});

void test('a fall without landing keeps adding to the held points', () => {
  const tower = new Tower(rng(1));
  paint(tower, GAP);
  paint(tower, GAP, 1);
  paint(tower, SOLID, 2);
  const seen = run(tower, 0.7);
  assert.equal(
    seen.filter((h) => h.kind === 'pass').reduce((sum, h) => sum + h.points, 0),
    2,
  );
  assert.equal(tower.held, 6);
  assert.ok(seen.every((h) => h.kind !== 'bank'));
});

void test('a multiplier part doubles the held points and the points after it', () => {
  const tower = new Tower(rng(1));
  tower.held = 10;
  paint(tower, BOOST);
  until(tower, 'boost');
  assert.equal(tower.held, 20);
  assert.equal(tower.boost, 2);
  paint(tower, GAP);
  const passed = until(tower, 'pass');
  assert.equal(passed.points, 2);
  paint(tower, SOLID);
  for (let i = 0; i < 7 / STEP; i++) {
    tower.bounces = 0;
    tower.step(STEP);
  }
  assert.equal(tower.boost, 1);
});

void test('a fragile part breaks on the first landing', () => {
  const tower = new Tower(rng(1));
  paint(tower, FRAGILE);
  until(tower, 'crack');
  until(tower, 'pass');
  assert.equal(tower.level, 1);
});

void test('three floors in one fall ignite the ball and burn through spikes', () => {
  const tower = new Tower(rng(1));
  for (let level = 0; level < 3; level++) paint(tower, GAP, level);
  paint(tower, SPIKE, 3);
  paint(tower, SPIKE, 4);
  assert.equal(until(tower, 'ignite').amount, 2);
  const held = 2 + 4 + 6;
  until(tower, 'smash');
  assert.equal(tower.held, held * 2 + 8);
  assert.equal(tower.level, 4);
  until(tower, 'land');
  assert.ok(!tower.dead);
});

void test('longer falls multiply more', () => {
  const tower = new Tower(rng(1));
  const power = [3, 4, 5, 6, 7].map((streak) => {
    tower.streak = streak;
    return tower.power;
  });
  assert.deepEqual(power, [2, 2, 3, 3, 4]);
});

const THUMB = 3.4;

function gapCentre(floor: Floor): number {
  let wide = 0;
  while (wide < PARTS && floor.parts[(floor.gapAt + wide) % PARTS] === GAP) wide++;
  return (floor.gapAt + wide / 2) * PART_ANGLE;
}

function toward(tower: Tower, floor: Floor): number {
  const spin = -gapCentre(floor) - floor.angle;
  return Math.atan2(Math.sin(spin - tower.spin), Math.cos(spin - tower.spin));
}

const runStarts = (list: readonly Floor[]): number[] =>
  list.flatMap((floor, level) => (floor.left > 0 && list[level - 1]?.left === 0 ? [level] : []));

function follows(tower: Tower, start: number): boolean {
  tower.level = start;
  tower.y = -start * DROP + 1.2;
  tower.vy = tower.streak = tower.bounces = 0;
  tower.turn(toward(tower, tower.floor(start)));
  for (let i = 0; i < 4 / STEP && !tower.dead; i++) {
    const need = toward(tower, tower.floor(tower.level));
    if (tower.streak > 0) tower.turn(Math.max(-THUMB * STEP, Math.min(THUMB * STEP, need)));
    else tower.turn(need);
    tower.step(STEP);
    const seen = tower.happenings.splice(0);
    if (seen.some((h) => h.kind === 'ignite')) return true;
    if (tower.level > start && seen.some((h) => h.kind === 'land')) return false;
  }
  return false;
}

void test('a run that a thumb can follow comes early and keeps coming', () => {
  const APART = 17;
  for (let seed = 1; seed <= 200; seed++) {
    const tower = new Tower(rng(seed));
    let last = 0;
    for (const level of runStarts(floors(seed, 200))) {
      assert.ok(level - last <= (last ? APART : 5), `seed ${seed} has no run before floor ${level}`);
      assert.ok(follows(tower, level), `seed ${seed} cannot follow the run at floor ${level}`);
      last = level;
    }
    assert.ok(200 - last <= APART, `seed ${seed} runs out after floor ${last}`);
  }
});

function botRun(seed: number, skill: number, seconds: number): [score: number, time: number, floors: number] {
  const tower = new Tower(rng(seed));
  const bot = new Bot();
  bot.begin(seed * 7);
  let score = 0;
  for (let i = 0; i < seconds / STEP && !tower.dead; i++) {
    bot.act(tower, skill, STEP);
    tower.step(STEP);
    for (const h of tower.happenings.splice(0)) score += h.points;
  }
  return [score, tower.time, tower.level];
}

void test('the same seed gives the same run, and better players last and score more', () => {
  assert.deepEqual(botRun(5, 1, 120), botRun(5, 1, 120));
  const middle = (skill: number, pick: 0 | 1): number => {
    const runs = Array.from({ length: 41 }, (_, i) => botRun(i + 1, skill, 300)[pick]);
    return runs.sort((a, b) => a - b)[20] ?? 0;
  };
  assert.ok(middle(0, 1) < 15);
  assert.ok(middle(0.5, 1) > 20 && middle(0.5, 1) < 45);
  assert.ok(middle(1, 1) > 100);
  assert.ok(middle(1, 0) > middle(0.5, 0) * 5);
});

void test('multiplier tiles come at least every eighth floor on average', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const list = floors(seed, 200);
    const count = list.filter((f) => f.parts.includes(BOOST)).length;
    assert.ok(count >= 25, `seed ${seed} has ${count} in 200 floors`);
  }
});
