import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bot } from '../src/games/ballrun/bot.ts';
import { EDGE_X, HIT, HOLE_GRACE, type Thing } from '../src/games/ballrun/lane.ts';
import { World } from '../src/games/ballrun/rules.ts';
import {
  CALM_ROWS,
  FINGER,
  FIRST_GATE,
  GAPS_FROM,
  HIT_LONG,
  KICK,
  LIP_AT,
  PERCEIVE,
  RAMP_HALF,
  SLIDERS_FROM,
  TOP_SPEED,
  Track,
  asks,
  centreOf,
  peakSpeed,
  speedOfLevel,
  type Row,
} from '../src/games/ballrun/track.ts';
import { rng } from '../src/lib/rng.ts';

const STEP = 1 / 120;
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

const safe = (row: Row): number[] =>
  GRID.filter((x) =>
    row.ramp === null ? !row.things.some((thing) => deadly(thing, x)) : Math.abs(x - row.ramp) <= RAMP_HALF,
  );

const enter = (row: Row): number => centreOf(row.index) - (row.ramp === null ? HIT_LONG : LIP_AT);
const leave = (row: Row): number => centreOf(row.index) + (row.ramp === null ? HIT_LONG : -LIP_AT);

function held(seed: number, x: number): number {
  const world = new World();
  world.begin(rng(seed));
  world.drag(x);
  while (!world.dead && world.time < 30) world.step(STEP);
  return world.time;
}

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

void test('from every safe line the next row can be reached, at every speed, ramps and landings too', () => {
  let fastest = 0;
  for (let seed = 1; seed <= 100; seed++) {
    let last: Row | null = null;
    let from = GRID;
    for (const row of rowsOf(seed, 2000)) {
      if (row.gate) assert.ok(!asks(row));
      if (!asks(row)) continue;
      const speed: number = peakSpeed(row.index);
      const free: number = last ? (enter(row) - leave(last)) / speed : 1;
      const reach = FINGER * (free - PERCEIVE);
      const to = safe(row);
      const where = `seed ${seed} row ${row.index}`;
      assert.ok(free > 0.3 && to.length > 0, where);
      for (const x of from) {
        const move = Math.min(...to.map((y) => Math.abs(y - x)));
        assert.ok(move <= reach, `${where}: ${move.toFixed(2)} of ${reach.toFixed(2)}`);
      }
      if (last && last.ramp !== null)
        assert.ok(centreOf(row.index) > leave(last) + last.flight + 0.4, `${where} lands late`);
      for (const thing of row.things)
        if (thing.kind !== 'none' && thing.from !== thing.x) assert.ok(row.settle / speed > 0.45, where);
      fastest = Math.max(fastest, speed);
      from = to;
      last = row;
    }
  }
  assert.ok(fastest >= TOP_SPEED);
});

void test('no filler: a ramp forces a move and a row stands in the way of the laziest line', () => {
  let rows = 0;
  let ramps = 0;
  let crossed = 0;
  for (let seed = 1; seed <= 100; seed++) {
    let lazy = GRID[GRID.length >> 1] ?? 0;
    let landed = false;
    for (const row of rowsOf(seed, 600)) {
      if (!asks(row)) continue;
      const open = safe(row);
      rows++;
      if (!open.some((x) => Math.abs(x - lazy) < 0.02)) crossed++;
      if (row.ramp !== null) ramps++;
      else assert.ok(row.things[0].kind !== 'none');
      if (!landed && row.ramp !== null) assert.ok(Math.abs(row.ramp) <= EDGE_X);
      lazy = open.reduce((best, x) => (Math.abs(x - lazy) < Math.abs(best - lazy) ? x : best), Infinity);
      landed = row.ramp !== null;
    }
  }
  assert.ok(ramps > rows * 0.06, `${ramps} ramps in ${rows} rows`);
  assert.ok(crossed > rows * 0.75, `${crossed} of ${rows} rows force a move`);
});

void test('a ball that holds any straight line dies within seconds', () => {
  const times: number[] = [];
  for (let seed = 1; seed <= 100; seed++)
    for (let k = 0; k <= 12; k++) times.push(held(seed, -EDGE_X + (k / 6) * EDGE_X));
  times.sort((a, b) => a - b);
  const [middle = 0, most = 0, worst = 0] = [0.5, 0.99, 1].map((part) => times[Math.ceil(part * times.length) - 1]);
  assert.ok(middle < 3.5 && most < 7 && worst < 10, `held lines last ${middle} ${most} ${worst}`);
});

void test('blocks, holes and sliding boxes all come within the first seconds', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const rows = rowsOf(seed, 90);
    const first = (match: (thing: Thing) => boolean): number =>
      rows.find((row) => row.things.some(match))?.index ?? Infinity;
    assert.equal(
      first((t) => t.kind === 'block'),
      CALM_ROWS,
    );
    const gap = Math.min(
      first((t) => t.kind === 'hole'),
      rows.find((row) => row.ramp !== null)?.index ?? Infinity,
    );
    assert.ok(gap >= GAPS_FROM && gap < 45, `seed ${seed} gap ${gap}`);
    const slider = first((t) => t.kind === 'block' && t.from !== t.x);
    assert.ok(slider >= SLIDERS_FROM && slider < 85, `seed ${seed} slider ${slider}`);
  }
});

void test('every full width strip makes the ball faster for good, and a metre worth more', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const world = play(seed, 40, 1);
    assert.equal(world.dead, null);
    assert.ok(world.boosts >= 3);
    assert.ok(Math.abs(world.speed - speedOfLevel(world.boosts)) <= speedOfLevel(world.boosts) * KICK + 0.01);
    assert.ok(world.score > (world.distance / 3) * 2);
  }
  assert.ok((FIRST_GATE * 3) / speedOfLevel(0) < 8);
});

void test('a finger at a sensible speed, seeing half a second ahead, gets through three minutes', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const world = play(seed, 180, 1, 0.5, FINGER);
    assert.equal(world.dead, null, `seed ${seed} died at row ${world.distance / 3}`);
    assert.ok(speedOfLevel(world.boosts) > speedOfLevel(0) * 1.7);
  }
});

void test('a careless player loses in seconds, an average one in half a minute', () => {
  for (let seed = 1; seed <= 40; seed++) assert.ok(play(seed, 12, 0).dead, `seed ${seed}`);
  const times = Array.from({ length: 101 }, (_, seed) => play(seed + 1, 300, 0.5).time).sort((a, b) => a - b);
  const middle = times[50] ?? 0;
  assert.ok(middle > 18 && middle < 45, `middle ${middle.toFixed(0)} s`);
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
