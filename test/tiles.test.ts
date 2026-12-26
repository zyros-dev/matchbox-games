import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bot } from '../src/games/tiles/bot.ts';
import { LANES, LONG_AT, MOVE_AT, PAIR_AT, World, type Tile } from '../src/games/tiles/rules.ts';
import { freqOf, TUNES } from '../src/games/tiles/tunes.ts';
import { rng } from '../src/lib/rng.ts';
import { at } from '../src/lib/util.ts';

const middle = (world: World, tile: Tile): number => world.bottom(tile) - tile.length / 2;

const tapNext = (world: World): void => {
  const tile = at(world.front(), 0);
  world.tap(Math.round(world.laneOf(tile)), middle(world, tile), 1);
};

const play = (seed: number, skill: number, seconds: number): World => {
  const world = new World(rng(seed));
  const bot = new Bot(world);
  for (let i = 0; i < seconds * 120 && !world.crash; i++) {
    bot.play(world, skill);
    world.step(1 / 120);
  }
  return world;
};

const perfect = (seed: number, count: number): Tile[] => {
  const world = new World(rng(seed));
  const found: Tile[] = [];
  while (found.length < count) {
    const tile = at(world.front(), 0);
    found.push(tile);
    tapNext(world);
    while (world.bottom(at(world.front(), 0)) < 600) world.step(1 / 120);
  }
  return found;
};

void test('notes and tunes', () => {
  assert.equal(freqOf('A4'), 440);
  assert.equal(Math.round(freqOf('C4')), 262);
  assert.throws(() => freqOf('H4'));
  assert.ok(TUNES.every((tune) => tune.notes.every((note) => note.beats > 0 && note.freq > 100)));
});

void test('the first tile starts the run and is forgiving before that', () => {
  const world = new World(rng(1));
  const tile = at(world.front(), 0);
  world.tap((tile.lane + 1) % LANES, 500, 1);
  assert.equal(world.crash, null);
  world.step(1);
  assert.equal(world.distance, 0);
  tapNext(world);
  assert.ok(world.started);
  assert.notEqual(tile.title, null);
});

void test('a tap a bit below the tile counts, an empty place ends the run', () => {
  const world = new World(rng(1));
  tapNext(world);
  const tile = at(world.front(), 0);
  assert.ok(world.tap(tile.lane, world.bottom(tile) + 100, 1));
  const next = at(world.front(), 0);
  world.tap((next.lane + 2) % LANES, 900, 1);
  assert.equal(at([world.crash], 0)?.kind, 'empty');
});

void test('a tile that passes ends the run', () => {
  const world = new World(rng(1));
  tapNext(world);
  for (let i = 0; i < 1200 && !world.crash; i++) world.step(1 / 120);
  assert.equal(at([world.crash], 0)?.kind, 'missed');
});

void test('new things come one at a time and tiles never overlap in a lane', () => {
  const tiles = perfect(5, 260);
  const first = (match: (tile: Tile, i: number) => boolean): number => tiles.findIndex(match);
  const long = first((t) => t.kind === 'long');
  const pair = first((t, i) => tiles[i + 1]?.start === t.start);
  const move = first((t) => t.kind === 'move');
  assert.ok(long >= LONG_AT && long < pair);
  assert.ok(pair >= PAIR_AT && pair < move);
  assert.ok(move >= MOVE_AT);
  tiles.slice(1).forEach((t, i) => {
    const before = at(tiles, i);
    if (t.start !== before.start) assert.ok(t.start >= before.start + before.length);
    else assert.notEqual(t.lane, before.lane);
    assert.ok(Math.abs(t.from - t.lane) <= 1 && t.from >= 0 && t.from < LANES);
  });
});

void test('holding a long tile gives extra points and letting go early is fine', () => {
  const world = new World(rng(2));
  tapNext(world);
  let points = 0;
  let held = false;
  for (let i = 0; i < 12000 && !held; i++) {
    const [tile] = world.front();
    if (tile && world.bottom(tile) >= 700) {
      tapNext(world);
      held = tile.kind === 'long';
    }
    points += world.step(1 / 120);
  }
  assert.ok(held);
  for (let i = 0; i < 30; i++) points += world.step(1 / 120);
  world.lift(1);
  assert.ok(points > 0);
  assert.equal(world.step(1 / 120), 0);
  assert.equal(world.crash, null);
});

void test('the same seed gives the same run', () => {
  const a = play(9, 0.5, 60);
  const b = play(9, 0.5, 60);
  assert.deepEqual([a.time, a.distance, a.tiles], [b.time, b.distance, b.tiles]);
});

void test('a good player lasts, a careless one does not', () => {
  assert.equal(play(3, 1, 120).crash, null);
  assert.ok(play(3, 0, 120).crash);
});

void test('a key plays the lowest tile of its lane and a wrong key ends the run', () => {
  const world = new World(rng(4));
  const first = at(world.front(), 0);
  assert.equal(world.strike(first.lane, 1)?.tile, first);
  const wrong = new World(rng(4));
  wrong.strike(first.lane, 1);
  while (wrong.bottom(at(wrong.front(), 0)) < 50) wrong.step(1 / 120);
  const lane = at(wrong.front(), 0).lane;
  const empty = [0, 1, 2, 3].find((n) => n !== lane && n !== first.lane) ?? 0;
  assert.equal(wrong.strike(empty, 1), null);
  assert.equal(wrong.crash?.kind, 'empty');
});
