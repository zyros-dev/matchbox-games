import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS } from '../src/games/parking/levels.ts';
import { fresh, GONE, isWon, parse, slide } from '../src/games/parking/rules.ts';
import { read } from '../src/games/parking/save.ts';
import { shortest } from '../src/games/parking/solver.ts';
import { at } from '../src/lib/util.ts';

void test('every level is solved by the pure rules in exactly its par', () => {
  LEVELS.forEach((text, n) => {
    const L = parse(text);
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
      assert.deepEqual(read(JSON.parse(JSON.stringify(now)), n + 1), now, `level ${n + 1} reads back`);
    }
    assert.ok(isWon(L, now.pos), `level ${n + 1}`);
    assert.equal(now.hist.length, L.par, `level ${n + 1} par`);
  });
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
  assert.deepEqual(read(good, 1), good);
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
  for (const v of bad) assert.equal(read(v, 1), null, JSON.stringify(v));
});
