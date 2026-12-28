import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bot } from '../src/games/jumper/bot.ts';
import { POWERS, holds, type Box, type Power } from '../src/games/jumper/box.ts';
import { Course } from '../src/games/jumper/course.ts';
import {
  FOOT,
  GRAVITY,
  HOP,
  RADIUS,
  UNIT,
  WIDE,
  heightOf,
  landingsAt,
  offset,
  paceOf,
  reach,
} from '../src/games/jumper/physics.ts';
import { World } from '../src/games/jumper/rules.ts';
import { rng } from '../src/lib/rng.ts';

const STEP = 1 / 120;
const FLAWLESS = 2;
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

function rows(seed: number, height = 5500): Box[][] {
  const course = new Course(rng(seed));
  course.fill(height * UNIT);
  const byLayer = new Map<number, Box[]>();
  for (const box of course.boxes) {
    if (box.kind === 'pad') continue;
    byLayer.set(box.layer, [...(byLayer.get(box.layer) ?? []), box]);
  }
  return [...byLayer.values()];
}

interface Climber {
  readonly world: World;
  readonly climb: (seconds: number, until?: () => boolean) => void;
}

function climber(seed: number, skill: number): Climber {
  const world = new World(rng(seed));
  const bot = new Bot();
  bot.begin(seed + 1);
  return {
    world,
    climb: (seconds, until) => {
      for (let i = 0; i < seconds / STEP && !world.dead && !until?.(); i++) {
        bot.act(world, skill);
        world.step(STEP);
        world.happenings.length = 0;
      }
    },
  };
}

function give(world: World, kind: Power): void {
  world.course.items.unshift({ kind, x: world.x, y: world.y });
}

function stand(world: World, box: Box): void {
  world.stood = box;
  world.x = world.xOf(box);
  world.y = box.y + RADIUS + 3;
  world.speed = -100;
  world.floor = box.y - 92;
}

void test('every needed box is in reach of a human finger far up the climb', () => {
  for (const seed of SEEDS) {
    const list = rows(seed);
    for (let i = 1; i < list.length; i++) {
      const needed: Box | undefined = list[i]?.find((box) => box.kind !== 'burn') ?? list[i]?.[0];
      assert.ok(needed);
      for (const from of list[i - 1] ?? []) {
        const apart: number = Math.abs(offset(from.x, needed.x)) + from.swing + needed.swing;
        const edges: number = from.w / 2 - needed.w / 2;
        const most = reach(needed.y - from.y, paceOf(from.y));
        assert.ok(apart + edges <= most, `seed ${seed} at ${heightOf(needed.y)}: ${apart} of ${most}`);
      }
    }
  }
});

void test('each layer is above the last, never high enough to skip or miss', () => {
  const apex = (HOP * HOP) / (2 * GRAVITY);
  for (const seed of SEEDS) {
    const list = rows(seed);
    for (let i = 1; i < list.length; i++) {
      const rise = (list[i]?.[0]?.y ?? 0) - (list[i - 1]?.[0]?.y ?? 0);
      assert.ok(rise < apex - 20 && rise * 2 > apex + 20, `rise ${rise}`);
    }
  }
});

void test('a finger with 0.2 s reaction climbs past 5000, far into the hardest part', () => {
  for (const seed of SEEDS.slice(0, 16)) {
    const { world, climb } = climber(seed, FLAWLESS);
    climb(900, () => world.score >= 5000);
    assert.equal(world.dead, null, `seed ${seed} at ${world.score}`);
    assert.ok(world.score >= 5000, `seed ${seed} only ${world.score}`);
  }
});

void test('every power up ends somewhere safe', () => {
  for (const kind of POWERS)
    for (const seed of SEEDS.slice(0, 12)) {
      const { world, climb } = climber(seed, FLAWLESS);
      for (const wait of [6, 21, 33]) {
        climb(wait);
        give(world, kind);
        climb(25);
        assert.equal(world.dead, null, `${kind} seed ${seed} at ${world.score}`);
      }
    }
});

void test('the rocket carries the ember up and leaves a box under it', () => {
  const { world, climb } = climber(4, FLAWLESS);
  climb(5);
  const before = world.y;
  give(world, 'rocket');
  climb(0.1);
  assert.ok(world.rocketing && world.safe);
  climb(3, () => !world.rocketing);
  assert.ok(world.y > before + 1500);
  assert.ok(world.course.boxes.some((box) => box.kind === 'safe' && box.y < world.y));
});

void test('a new power up replaces the old one', () => {
  const world = new World(rng(2));
  give(world, 'spring');
  world.step(STEP);
  assert.equal(world.gear?.kind, 'spring');
  give(world, 'moth');
  world.step(STEP);
  assert.equal(world.gear.kind, 'moth');
});

void test('the lantern takes one drop and one fall, then shatters', () => {
  const world = new World(rng(2));
  give(world, 'lantern');
  world.step(STEP);
  world.course.drops.unshift({ x: world.x, y: world.y });
  world.step(STEP);
  assert.equal(world.dead, null);
  assert.equal(world.gear, null);
  const fallen = new World(rng(2));
  give(fallen, 'lantern');
  fallen.step(STEP);
  fallen.y = fallen.floor - 40;
  fallen.speed = -500;
  fallen.step(STEP);
  assert.equal(fallen.dead, null);
  assert.equal(fallen.gear, null);
  assert.ok(fallen.speed > 900);
});

void test('an ember that is never steered is lost within seconds', () => {
  for (const seed of SEEDS) {
    const world = new World(rng(seed));
    let steps = 0;
    for (; !world.dead && steps < 1200; steps++) world.step(STEP);
    assert.equal(world.dead, 'fell');
    assert.ok(steps * STEP < 8);
  }
});

void test('standing still on any box ends the run', () => {
  for (const seed of SEEDS.slice(0, 6)) {
    const count = new World(rng(seed)).course.boxes.length;
    for (let i = 0; i < count; i++) {
      const world = new World(rng(seed));
      const box = world.course.boxes[i];
      assert.ok(box);
      stand(world, box);
      for (let steps = 0; !world.dead && steps < 120 / STEP; steps++) world.step(STEP);
      assert.ok(world.dead, `seed ${seed} box ${i} ${box.kind}`);
    }
  }
});

void test('boxes wear out, sooner the higher they are', () => {
  assert.equal(landingsAt(0), 20);
  assert.equal(landingsAt(100000 * UNIT), 5);
  for (let height = 100; height < 6000; height += 100)
    assert.ok(landingsAt(height * UNIT) <= landingsAt((height - 100) * UNIT));
  const world = new World(rng(5));
  const box = world.stood;
  for (let i = 0; i < box.strength; i++) {
    assert.ok(holds(box, box.x, 0));
    stand(world, box);
    for (let steps = 0; steps < 12; steps++) world.step(STEP);
  }
  assert.ok(!holds(box, box.x, 0));
  assert.equal(world.streak, 0);
});

void test('a burnt tray holds one landing and is back after a fall below it', () => {
  const world = new World(rng(3));
  const tray = world.course.boxes.find((box) => box.kind === 'burn');
  assert.ok(tray);
  stand(world, tray);
  for (let i = 0; i < 6; i++) world.step(STEP);
  assert.equal(world.lands, 1);
  assert.ok(!holds(tray, tray.x, world.clock));
  const lower = world.course.boxes.find((box) => box.kind === 'plain' && box.y < tray.y && box.y > tray.y - 200);
  assert.ok(lower);
  stand(world, lower);
  for (let i = 0; i < 6; i++) world.step(STEP);
  assert.ok(holds(tray, tray.x, world.clock));
});

void test('the score is the height and nothing else', () => {
  const { world, climb } = climber(8, FLAWLESS);
  let top = 0;
  climb(60, () => {
    top = Math.max(top, world.y);
    return false;
  });
  assert.ok(Math.abs(world.score - (top - RADIUS - 30) / UNIT) < 2);
});

void test('the same seed and play give the same run', () => {
  const play = (): string => {
    const { world, climb } = climber(42, 0.6);
    climb(90);
    return JSON.stringify([world.x, world.y, world.score, world.dead]);
  };
  assert.equal(play(), play());
});

void test('leaving one side comes in on the other', () => {
  const world = new World(rng(1));
  world.x = 5;
  world.drag(-12);
  assert.equal(world.x, WIDE - 7);
  world.drag(10);
  assert.equal(world.x, 3);
  assert.ok(holds({ ...world.stood, x: WIDE - 4 }, 8, 0));
});

void test('a box counts when the ember falls onto it, even by its edge', () => {
  const world = new World(rng(1));
  const box = world.stood;
  world.x = box.x + box.w / 2 + FOOT - 1;
  world.y = box.y - 20;
  world.speed = 500;
  for (let i = 0; i < 12; i++) world.step(STEP);
  assert.equal(world.lands, 0);
  while (!world.happenings.length && world.clock < 2) world.step(STEP);
  assert.equal(world.lands, 1);
});

void test('something new comes often, every power up early, no group twice in a row', () => {
  for (const seed of SEEDS) {
    const course = new Course(rng(seed));
    course.fill(4600);
    assert.deepEqual(
      course.items.slice(0, 4).map((item) => item.kind),
      POWERS,
    );
    assert.ok((course.items[0]?.y ?? Infinity) < 900);
    for (const kind of ['burn', 'move', 'pad']) assert.ok(course.boxes.some((box) => box.kind === kind));
    course.fill(4000 * UNIT);
    course.groups.forEach((group, i) => {
      assert.notEqual(group, course.groups[i - 1]);
    });
    const news = [
      ...course.drops.map((drop) => drop.y),
      ...course.items.map((item) => item.y),
      ...course.boxes.filter((box) => box.kind !== 'plain').map((box) => box.y),
    ].sort((a, b) => a - b);
    news.forEach((y, i) => {
      assert.ok(y - (news[i - 1] ?? 0) < 700, `seed ${seed}: dull for ${y - (news[i - 1] ?? 0)} at ${y}`);
    });
  }
});
