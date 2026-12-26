import assert from 'node:assert/strict';
import { test } from 'node:test';
import { triesToWin } from '../src/engine/odds.ts';
import { generator, scale } from '../src/games/dungeon/generate.ts';
import { LEVELS, type Level } from '../src/games/dungeon/levels.ts';
import { cleared, makeRoom, moveName, play, begin, readState } from '../src/games/dungeon/rules.ts';
import { LIMIT, nextMove, search, solveRoom } from '../src/games/dungeon/solver.ts';
import { at } from '../src/lib/util.ts';

function solution(level: Level, name: string): string[] {
  const { room, turns, best } = begin(level);
  const solved = solveRoom(room, room.start, turns);
  if (!solved) assert.fail(`${name}: too large to search`);
  const moves: string[] = [];
  let now = room.start;
  while (!cleared(now)) {
    const a = nextMove(solved, now, turns - moves.length);
    if (a === null) assert.fail(`${name}: no way to win`);
    moves.push(a);
    now = play(room, now, a);
  }
  assert.equal(moves.length, best, `${name}: fewest turns`);
  return moves;
}

void test('every level can be cleared in the fewest turns it states', () => {
  assert.equal(LEVELS.length, 48);
  LEVELS.forEach((level, i) => solution(level, `level ${i + 1}`));
});

void test('a saved position reads back unchanged', () => {
  LEVELS.forEach((level, i) => {
    const m = solution(level, `level ${i + 1}`);
    const half = { m: m.slice(0, Math.ceil(m.length / 2)) };
    const position = readState(JSON.parse(JSON.stringify(half)), level);
    assert.deepEqual(position?.moves, half.m, `level ${i + 1}`);
    assert.equal(position.past.length, half.m.length + 1);
  });
  assert.deepEqual(readState({ m: [] }, at(LEVELS, 0))?.moves, []);
});

void test('damaged saves give null', () => {
  const one = at(LEVELS, 0);
  const { turns } = begin(one);
  const bad: unknown[] = [null, 3, 'w', [], {}, { m: 'w' }, { m: [1] }, { m: ['x'] }, { m: ['g9'] }, { m: ['n0'] }];
  bad.push({ m: Array.from({ length: turns + 1 }, () => 'w') });
  for (const v of bad) assert.equal(readState(v, one), undefined, JSON.stringify(v));
  assert.equal(at(begin(one).past, 0).down, false);
});

const SOME = [...Array.from({ length: 40 }, (_, i) => 49 + i), 777, 2001, 12345];

void test('levels made on the phone are solved by the rules and near the wanted rating', () => {
  const seen = new Set<string>();
  let off = 0;
  for (const n of SOME) {
    const { level, rating } = generator.best(n);
    const distance = Math.abs(rating - generator.wanted(n));
    seen.add(JSON.stringify(level.map));
    off += distance / SOME.length;
    assert.ok(distance < 1, `level ${n} is rated ${rating}`);
    assert.ok(level.best >= 3, `level ${n} takes some thought`);
    const { room, turns, best, past } = begin(level);
    const found = search(room, turns);
    assert.equal(found?.best, best, `level ${n}: fewest turns`);
    assert.ok(best <= turns, `level ${n}: enough light`);
    const end = found.solution.reduce((now, a) => play(room, now, moveName(a)), at(past, 0));
    assert.ok(cleared(end), `level ${n} is not cleared`);
  }
  for (const n of [49, 777, 12345]) solution(generator.make(n), `level ${n}`);
  assert.ok(off < 0.3, `mean distance ${off}`);
  assert.equal(seen.size, SOME.length, 'no level appears twice');
});

void test('the same number always gives the same level', () => {
  for (const n of [49, 60, 2001]) assert.deepEqual(generator.make(n), generator.make(n));
});

function ratingOf({ map, items, turns, best }: Level): number {
  const found = search(makeRoom(map, items), turns, LIMIT * 2);
  assert.equal(found?.best, best, map.join());
  return scale(triesToWin(found.graph, turns)[turns] ?? Number.NaN);
}

void test('the quick search agrees with the hints, and the rating climbs with the first levels', () => {
  const ratings = LEVELS.map(ratingOf);
  const mean = (from: number, many: number): number =>
    ratings.slice(from, from + many).reduce((sum, r) => sum + r / many, 0);
  const means = [0, 12, 24, 36].map((from) => mean(from, 12));
  means.forEach((m, i) => {
    assert.ok(i === 0 || m > at(means, i - 1), means.join());
  });
  assert.ok(at(ratings, 0) < 0.5 && mean(43, 5) > 6, means.join());
});
