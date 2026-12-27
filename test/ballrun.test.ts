import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bot } from '../src/games/ballrun/bot.ts';
import { Course } from '../src/games/ballrun/course.ts';
import { HIT, HOLE_GRACE, type Thing } from '../src/games/ballrun/lane.ts';
import {
  AIR_TIME,
  FINGER,
  HIT_LONG,
  KICK,
  PERCEIVE,
  PULL,
  TOP_SPEED,
  blankPlatform,
  reachAcross,
  speedOfLevel,
  type Platform,
} from '../src/games/ballrun/platform.ts';
import { World } from '../src/games/ballrun/rules.ts';
import { rng } from '../src/lib/rng.ts';

const STEP = 1 / 120;
const GRID = Array.from({ length: 281 }, (_, i) => -7 + i * 0.05);

function copy(from: Platform): Platform {
  return {
    ...from,
    main: { ...from.main },
    side: { ...from.side },
    things: from.things.map((thing) => ({ ...thing })),
  };
}

function courseOf(seed: number, count: number): Platform[] {
  const course = new Course();
  course.reset(rng(seed));
  return Array.from({ length: count }, (_, index) => {
    course.reach(index);
    return copy(course.platform(index) ?? blankPlatform());
  });
}

const slabs = (p: Platform) => [p.main, p.side].filter((slab) => slab.half > 0);

const stands = (p: Platform, x: number): boolean =>
  slabs(p).some((slab) => Math.abs(x - slab.x) <= reachAcross(slab, p.slope) - 0.19);

const deadly = (thing: Thing, x: number): boolean =>
  Math.abs(x - thing.x) < thing.half + (thing.kind === 'block' ? HIT : -HOLE_GRACE);

interface Check {
  readonly at: number;
  readonly to: number;
  readonly platform: Platform;
  readonly safe: number[];
}

function checks(p: Platform): Check[] {
  const open = GRID.filter((x) => stands(p, x));
  const rows = [...new Set(p.things.slice(0, p.count).map((thing) => thing.d))];
  const landing = { at: p.start, to: p.start, platform: p, safe: open };
  return [
    landing,
    ...rows.map((d) => ({
      at: d - HIT_LONG,
      to: d + HIT_LONG,
      platform: p,
      safe: open.filter((x) => !p.things.slice(0, p.count).some((thing) => thing.d === d && deadly(thing, x))),
    })),
  ];
}

const far = (list: number[], x: number): number => Math.min(...list.map((y) => Math.abs(y - x)));

function play(seed: number, seconds: number, skill: number, look?: number, finger?: number): World {
  const world = new World();
  const bot = new Bot();
  world.begin(rng(seed));
  bot.reset(world);
  for (let k = 0; k < seconds / STEP && !world.dead; k++) {
    bot.act(world, skill, look, finger);
    world.step(STEP);
  }
  return world;
}

void test('every row and landing can be reached from every safe place before it, at every speed', () => {
  let fastest = 0;
  let steepest = 0;
  for (let seed = 1; seed <= 80; seed++) {
    let last: Check | null = null;
    const course = courseOf(seed, 420);
    for (const p of course) {
      const kicked = (course[p.index - 1]?.gate ?? -1) >= 0;
      const speed = speedOfLevel(p.boosts) * (kicked ? 1 + KICK : 1);
      for (const next of checks(p)) {
        const where = `seed ${seed} platform ${p.index} ${p.group}`;
        assert.ok(next.safe.length > 0, where);
        if (last && p.index > 0) {
          const before: Platform = last.platform;
          const free = (next.at - (before === p ? last.to : Math.min(last.to, before.end))) / speed;
          const reach = (FINGER - PULL * Math.abs(before.slope)) * (free - PERCEIVE);
          for (const x of last.safe) {
            const move = far(next.safe, x);
            assert.ok(move <= reach + 0.06, `${where}: ${move.toFixed(2)} of ${reach.toFixed(2)}`);
          }
        }
        last = next;
      }
      for (const slab of slabs(p)) assert.ok(reachAcross(slab, p.slope) * 2 >= 1.3, `seed ${seed} too narrow`);
      steepest = Math.max(steepest, Math.abs(p.slope));
      fastest = Math.max(fastest, speedOfLevel(p.boosts));
    }
  }
  assert.equal(fastest, TOP_SPEED);
  assert.ok(steepest * PULL < FINGER / 3);
});

void test('gaps are flown in the same time at every speed, and a thumb can cross them', () => {
  for (let seed = 1; seed <= 80; seed++) {
    const course = courseOf(seed, 200);
    course.slice(1).forEach((p, i) => {
      const before = course[i] ?? p;
      const seconds = (p.start - before.end) / speedOfLevel(p.boosts);
      assert.ok(seconds > AIR_TIME - 0.01 && seconds < AIR_TIME * 1.2 + 0.01);
      const jump = Math.min(
        ...GRID.filter((x) => stands(p, x)).map((x) =>
          far(
            GRID.filter((y) => stands(before, y)),
            x,
          ),
        ),
      );
      assert.ok(jump <= FINGER * seconds * 0.75, `seed ${seed} platform ${p.index}: ${jump.toFixed(2)}`);
    });
  }
});

void test('no platform asks for more than two things at once', () => {
  for (let seed = 1; seed <= 80; seed++)
    for (const p of courseOf(seed, 300)) {
      const things = p.things.slice(0, p.count);
      const asked = [
        Math.abs(p.slope) >= 0.19,
        p.main.half < 1.2,
        p.side.half > 0,
        things.some((thing) => thing.kind === 'block' && thing.from === thing.x),
        things.some((thing) => thing.kind === 'hole'),
        things.some((thing) => thing.from !== thing.x),
      ].filter(Boolean).length;
      assert.ok(asked <= 2, `seed ${seed} platform ${p.index} ${p.group}`);
      if (p.gate >= 0) assert.ok(p.main.half >= 2.3 && p.slope === 0 && p.count === 0);
    }
});

void test('every kind of platform comes early, and no group comes twice in a row', () => {
  for (let seed = 1; seed <= 80; seed++) {
    const course = courseOf(seed, 200);
    const early = new Set(course.filter((p) => p.start < 30 * 20).map((p) => p.group));
    for (const group of ['stairs', 'holes', 'corkscrew', 'sliders', 'split', 'bridge'] as const)
      assert.ok(early.has(group), `seed ${seed} ${group}`);
    assert.equal(course[0]?.rails, true);
    assert.ok(course.slice(1).every((p) => !p.rails));
    assert.ok((course[1]?.gate ?? 0) / speedOfLevel(0) < 8);
  }
});

void test('a ball that never steers dies within a few seconds', () => {
  for (let seed = 1; seed <= 100; seed++)
    for (const x of [-1.6, -0.8, 0, 0.8, 1.6]) {
      const world = new World();
      world.begin(rng(seed));
      world.drag(x);
      while (!world.dead && world.time < 30) world.step(STEP);
      assert.ok(world.time < (x === 0 ? 3 : 14), `seed ${seed} line ${x}: ${world.time}`);
    }
});

void test('a thumb that sees half a second ahead gets through three minutes', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const world = play(seed, 180, 1, 0.5, FINGER);
    assert.equal(
      world.dead,
      null,
      `seed ${seed} died on platform ${world.at} ${world.course.platform(world.at)?.group}`,
    );
    assert.ok(world.boosts > 8 && world.lands > 60);
  }
});

void test('a careless player loses in seconds, an average one in half a minute', () => {
  for (let seed = 1; seed <= 40; seed++) assert.ok(play(seed, 12, 0).dead);
  const times = Array.from({ length: 101 }, (_, seed) => play(seed + 1, 300, 0.5).time).sort((a, b) => a - b);
  const middle = times[50] ?? 0;
  assert.ok(middle > 20 && middle < 40, `middle ${middle.toFixed(0)} s`);
});

void test('the same seed and play give the same run', () => {
  const [a, b] = [play(42, 60, 0.5), play(42, 60, 0.5)];
  assert.deepEqual([a.score, a.distance, a.x, a.dead], [b.score, b.distance, b.x, b.dead]);
});

void test('a tilted platform pulls the ball to its low side and off the edge', () => {
  const world = new World();
  const bot = new Bot();
  world.begin(rng(3));
  bot.reset(world);
  while (world.at < 2 || world.air) {
    bot.act(world, 1);
    world.step(STEP);
  }
  const slope = world.course.platform(world.at)?.slope ?? 0;
  assert.ok(Math.abs(slope) > 0.1);
  const before = world.x;
  world.step(STEP);
  assert.ok((world.x - before) * slope < 0);
  while (!world.dead) world.step(STEP);
  assert.equal(world.dead, 'fall');
});
