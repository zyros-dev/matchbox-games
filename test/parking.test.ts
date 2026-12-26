import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parkedOf, ratingOf, Walker, wander } from '../src/games/parking/fast.ts';
import { generator } from '../src/games/parking/generate.ts';
import { LEVELS } from '../src/games/parking/levels.ts';
import { fresh, GONE, isWon, parse, slide, readState } from '../src/games/parking/rules.ts';
import { shortest } from '../src/games/parking/solver.ts';
import { rng } from '../src/lib/rng.ts';
import { at } from '../src/lib/util.ts';

void test('every level is solved by the pure rules in exactly its par', () => {
  LEVELS.forEach((layout, n) => {
    const L = parse(layout);
    assert.ok(
      L.cars.every((c) => !c.taxi || c.gate !== null),
      `level ${n + 1} has a taxi without a gate`,
    );
    const path = shortest(L, fresh(L).pos);
    assert.ok(path, `level ${n + 1}`);
    let now = fresh(L);
    for (const [i, p] of path) {
      const next = slide(L, now, i, p);
      assert.ok(next, `level ${n + 1}`);
      assert.equal(next.pos[i], p);
      now = next;
      assert.deepEqual(readState(JSON.parse(JSON.stringify(now)), L), now, `level ${n + 1} reads back`);
    }
    assert.ok(isWon(L, now.pos), `level ${n + 1}`);
    assert.equal(now.hist.length, L.par, `level ${n + 1} par`);
  });
});

void test('a position that sliding can not reach is refused', () => {
  const L = parse({ rows: ['aabb..', '......', '......', '..XX..', '......', '......'], gates: ['R3'], par: 1 });
  assert.ok(readState({ pos: [1, 4, 0], hist: [] }, L));
  assert.equal(readState({ pos: [4, 0, 0], hist: [] }, L), undefined, 'cars passed each other');
  const tree = parse({ rows: ['aa#...', '......', '......', '..XX..', '......', '......'], gates: ['R3'], par: 1 });
  assert.equal(readState({ pos: [3, 0], hist: [] }, tree), undefined, 'a car passed a tree');
});

const SOME = [...Array.from({ length: 36 }, (_, i) => 61 + i), 777, 2001, 12345];

void test('levels made on the phone are solved by the rules in their par and near the wanted rating', () => {
  const seen = new Set<string>();
  const walker = new Walker();
  let off = 0;
  for (const n of SOME) {
    const { level, rating } = generator.best(n);
    seen.add(level.rows.join(''));
    off += Math.abs(rating - generator.wanted(n)) / SOME.length;
    assert.ok(Math.abs(rating - generator.wanted(n)) < 1.2, `level ${n} is rated ${rating}`);
    const L = parse(level);
    assert.ok(L.par >= 5 && L.cars.length <= 14, `level ${n}`);
    assert.ok(
      L.cars.every((c) => !c.taxi || c.gate !== null),
      `level ${n}`,
    );
    const path = shortest(L, fresh(L).pos);
    assert.equal(path?.length, L.par, `level ${n}`);
    let now = fresh(L);
    for (const [i, p] of path) {
      assert.ok(!isWon(L, now.pos), `level ${n} is won too early`);
      const next = slide(L, now, i, p);
      assert.ok(next, `level ${n}`);
      now = next;
      assert.deepEqual(readState(JSON.parse(JSON.stringify(now)), L), now, `level ${n} reads back`);
    }
    assert.ok(isWon(L, now.pos), `level ${n}`);
    const moved = new Set(path.map(([i]) => i));
    const { lot, places } = parkedOf(L);
    lot.cars.forEach((_, i) => {
      if (moved.has(i)) return;
      const without = <T>(list: readonly T[]): T[] => list.filter((_item, k) => k !== i);
      const less = { lot: { cars: without(lot.cars), walls: lot.walls }, places: without(places) };
      assert.notEqual(walker.solve(less)?.par, L.par, `level ${n} car ${i} does nothing`);
    });
  }
  assert.ok(off < 0.35, `mean distance ${off}`);
  assert.equal(seen.size, SOME.length, 'no level appears twice');
});

void test('the same number always gives the same level', () => {
  for (const n of [61, 70, 2001]) assert.deepEqual(generator.make(n), generator.make(n));
});

void test('the rating climbs with the fixed levels, from near 0 to near 7', () => {
  const walker = new Walker();
  const ratings = LEVELS.map((layout) => {
    const L = parse(layout);
    const graph = walker.explore(parkedOf(L), 60000);
    assert.ok(graph);
    assert.equal(graph.far[0], L.par);
    return ratingOf(wander(graph, 0, 24, rng(42)), L.par);
  });
  const mean = (from: number, n: number): number => ratings.slice(from, from + n).reduce((a, b) => a + b, 0) / n;
  const means = [0, 12, 24, 36, 48].map((from) => mean(from, 12));
  means.forEach((m, i) => {
    assert.ok(i === 0 || m > at(means, i - 1), means.join());
  });
  assert.ok(at(ratings, 0) < 0.5 && mean(55, 5) > 6.5, means.join());
});

void test('sliding the same vehicle back takes the move away', () => {
  const L = parse(at(LEVELS, 0));
  const start = fresh(L);
  const i = L.cars.findIndex((c) => !c.taxi);
  const moved = slide(L, start, i, 0) ?? slide(L, start, i, 4);
  assert.ok(moved);
  assert.equal(moved.hist.length, 1);
  assert.deepEqual(slide(L, moved, i, at(start.pos, i)), start);
});

void test('damaged saves give null', () => {
  const L = parse(at(LEVELS, 0));
  const good = fresh(L);
  assert.deepEqual(readState(good, L), good);
  const bad: unknown[] = [
    null,
    7,
    'x',
    {},
    { pos: good.pos },
    { pos: good.pos.slice(1), hist: [] },
    { pos: good.pos.map(() => 9), hist: [] },
    { pos: good.pos.map(() => -1), hist: [] },
    { pos: good.pos.map(() => 0.5), hist: [] },
    { pos: good.pos.map((p, i) => (at(L.cars, i).taxi ? p : GONE)), hist: [] },
    { pos: good.pos, hist: [[9, 0]] },
    { pos: good.pos, hist: [[0]] },
    { pos: good.pos, hist: 'no' },
  ];
  for (const v of bad) assert.equal(readState(v, L), undefined, JSON.stringify(v));
});
