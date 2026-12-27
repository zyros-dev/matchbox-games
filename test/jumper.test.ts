import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bot } from '../src/games/jumper/bot.ts';
import { holds, type Box } from '../src/games/jumper/box.ts';
import { Course } from '../src/games/jumper/course.ts';
import {
  BLAST,
  FINGER,
  FOOT,
  GRAVITY,
  HOP,
  RADIUS,
  REACT,
  WIDE,
  flight,
  offset,
  paceOf,
  reach,
} from '../src/games/jumper/physics.ts';
import { World } from '../src/games/jumper/rules.ts';
import { rng } from '../src/lib/rng.ts';

const STEP = 1 / 120;
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);

function rows(seed: number): Box[][] {
  const course = new Course(rng(seed));
  course.fill(30000);
  const byLayer = new Map<number, Box[]>();
  for (const box of course.boxes) byLayer.set(box.layer, [...(byLayer.get(box.layer) ?? []), box]);
  return [...byLayer.values()];
}

function run(seed: number, skill: number, seconds: number): World {
  const world = new World(rng(seed));
  const bot = new Bot();
  bot.begin(seed + 1);
  for (let i = 0; i < seconds / STEP && !world.dead; i++) {
    bot.act(world, skill);
    world.step(STEP);
    world.happenings.length = 0;
  }
  return world;
}

function allowed(from: Box, to: Box): number {
  const rise = to.y - from.y;
  if (from.kind !== 'flare') return reach(rise, paceOf(from.zone));
  return FINGER * (flight(rise, BLAST) / paceOf(from.zone + 1) - REACT);
}

void test('every needed box is in reach of a human finger, at every speed', () => {
  const paces = new Set<number>();
  for (const seed of SEEDS) {
    const list = rows(seed);
    for (let i = 1; i < list.length; i++) {
      const needed = list[i]?.find((box) => box.kind !== 'burn') ?? list[i]?.[0];
      assert.ok(needed);
      for (const from of list[i - 1] ?? []) {
        const apart: number = Math.abs(offset(from.x, needed.x)) + from.swing + needed.swing;
        const edges: number = from.w / 2 - needed.w / 2;
        assert.ok(apart + edges <= allowed(from, needed), `seed ${seed} layer ${needed.layer} ${apart}`);
        paces.add(paceOf(from.zone));
      }
    }
  }
  assert.ok(paces.has(paceOf(9)));
});

void test('each layer is above the last, never high enough to skip or miss', () => {
  const apex = (HOP * HOP) / (2 * GRAVITY);
  for (const seed of SEEDS) {
    const list = rows(seed);
    for (let i = 1; i < list.length; i++) {
      const from = list[i - 1]?.[0];
      const to = list[i]?.[0];
      assert.ok(from && to);
      if (from.kind === 'flare') continue;
      const rise = to.y - from.y;
      assert.ok(rise < apex - 20 && rise * 2 > apex + 20, `rise ${rise}`);
      const still = to.kind === 'plain' || to.kind === 'burn';
      if (still && from.kind !== 'catch') assert.ok(Math.abs(offset(from.x, to.x)) >= 48, `seed ${seed} ${to.layer}`);
    }
  }
});

void test('a finger with 0.2 s reaction climbs for minutes on many seeds, drops, movers and fires included', () => {
  for (const seed of SEEDS.slice(0, 30)) {
    const world = run(seed, 1, 180);
    assert.equal(world.dead, null, `seed ${seed} zone ${world.zone} ${world.dead}`);
    assert.ok(world.zone >= 8);
  }
});

void test('an ember that is never steered is lost within seconds', () => {
  for (const seed of SEEDS) {
    const world = new World(rng(seed));
    let steps = 0;
    for (; !world.dead && steps < 1200; steps++) world.step(STEP);
    assert.equal(world.dead, 'fell');
    assert.ok(steps * STEP < 4);
  }
});

void test('the same seed and play give the same run', () => {
  const play = (): string => {
    const world = run(42, 0.6, 90);
    return JSON.stringify([world.x, world.y, world.score, world.zone, world.dead]);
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
  const box = world.stood;
  assert.ok(holds({ ...box, x: WIDE - 4 }, 8, 0));
  assert.equal(offset(WIDE - 10, 10), 20);
});

void test('a box only counts when the ember is falling onto it', () => {
  const world = new World(rng(1));
  const box = world.stood;
  world.x = box.x + box.w / 2 + FOOT - 1;
  world.y = box.y - 20;
  world.speed = 500;
  for (let i = 0; i < 12; i++) world.step(STEP);
  assert.ok(world.y - RADIUS > box.y);
  assert.equal(world.lands, 0);
  while (!world.happenings.length && world.clock < 2) world.step(STEP);
  assert.equal(world.lands, 1);
  assert.ok(world.speed > 0);
});

void test('a burning box holds one landing', () => {
  const course = new Course(rng(3));
  course.fill(3000);
  const burning = course.boxes.filter((box) => box.kind === 'burn');
  assert.ok(burning.length > 0);
  assert.ok(burning.every((box) => box.lives === 1));
  const world = new World(rng(3));
  const box = world.course.boxes.find((other) => other.kind === 'burn');
  assert.ok(box);
  world.x = box.x;
  world.y = box.y + RADIUS + 4;
  world.speed = -200;
  for (let i = 0; i < 6; i++) world.step(STEP);
  assert.equal(world.lands, 1);
  assert.ok(!holds(box, box.x, world.clock));
});

void test('every special thing shows early and no group comes twice in a row', () => {
  for (const seed of SEEDS) {
    const course = new Course(rng(seed));
    course.fill(2600);
    for (const kind of ['burn', 'move', 'flare', 'catch']) assert.ok(course.boxes.some((box) => box.kind === kind));
    assert.ok(course.drops.length > 0);
    course.fill(30000);
    course.groups.forEach((group, i) => {
      assert.notEqual(group, course.groups[i - 1]);
    });
  }
});
