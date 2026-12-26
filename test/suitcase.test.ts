import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allBite, generator, planOf } from '../src/games/suitcase/generate.ts';
import { LEVELS, trip, TRIPS, type Level } from '../src/games/suitcase/levels.ts';
import { blocked, fill, load, makeCase, type Pos } from '../src/games/suitcase/rules.ts';
import { read } from '../src/games/suitcase/save.ts';
import { hint, search } from '../src/games/suitcase/solver.ts';
import { DRY, UPRIGHT, WET } from '../src/games/suitcase/things.ts';
import { at } from '../src/lib/util.ts';

function open(level: Level): { box: ReturnType<typeof makeCase>; ids: string[]; known: Pos[]; loose: Pos[] } {
  return {
    box: makeCase(level),
    ids: level.things.map((t) => t.id),
    known: level.things.map((t): Pos => [t.r, t.x, t.y]),
    loose: level.things.map((t): Pos => [t.r0, -1, -1]),
  };
}

function filled(level: Level, about: string): void {
  const { box, ids, known, loose } = open(level);
  for (const [i, [r, x, y]] of known.entries()) {
    assert.equal(blocked(box, ids, i, r, x, y), '', about);
    fill(box, at(ids, i), r, x, y, i);
  }
  assert.ok(!box.grid.includes(-1), about);
  assert.ok(load(box, ids, loose));
  assert.ok(
    search(
      box,
      ids,
      ids.map(() => false),
    ),
    about,
  );
}

function kept(level: Level): void {
  const { known, loose } = open(level);
  const half = known.map((p, i): Pos => (i % 2 ? p : at(loose, i)));
  const state = { now: half, past: [loose, half] };
  assert.deepEqual(read(JSON.parse(JSON.stringify(state)), level), state);
  assert.deepEqual(read({ now: half }, level), { now: half, past: [] });
}

void test('every first level is filled and its positions read back', () => {
  assert.equal(TRIPS.length, LEVELS.length);
  LEVELS.forEach((level, i) => {
    filled(level, `level ${i + 1}`);
    kept(level);
  });
});

void test('the trips come round again', () => {
  assert.deepEqual(trip(LEVELS.length + 1), trip(1));
});

const FIRST = LEVELS.length;
const NUMBERS = [...Array.from({ length: 40 }, (_, i) => FIRST + 1 + i), 777, 2001, 12345];

void test('made levels are solvable, near the wanted difficulty, different and always the same', () => {
  const seen = new Set<string>();
  const sizes = LEVELS.map((l) => l.rows.join('').length);
  let off = 0;
  for (const n of NUMBERS) {
    const { level, rating } = generator.best(n);
    const about = `level ${n}`;
    filled(level, about);
    kept(level);
    off += Math.abs(rating - generator.wanted(n));
    seen.add(JSON.stringify(level));
    const plan = planOf(n);
    const rules = (['hinge', 'upright', 'wet'] as const).filter((r) => plan[r]);
    assert.ok([plan.pockets, plan.hinge, plan.upright, plan.wet].filter(Boolean).length <= 2, about);
    assert.ok(allBite(level, rules), about);
    assert.equal(level.rows.join('').includes('#'), plan.pockets, about);
    const ids = level.things.map((t) => t.id);
    assert.equal(
      ids.some((id) => UPRIGHT.includes(id)),
      plan.upright,
      about,
    );
    assert.equal(
      ids.some((id) => WET.includes(id) || DRY.includes(id)),
      plan.wet,
      about,
    );
    assert.equal(new Set(ids).size, ids.length, about);
    assert.ok(level.rows.join('').length <= Math.max(...sizes), about);
    assert.ok(ids.length >= 5 && ids.length <= Math.max(...LEVELS.map((l) => l.things.length)), about);
  }
  assert.equal(seen.size, NUMBERS.length);
  assert.ok(off / NUMBERS.length < 0.5, `off by ${off / NUMBERS.length}`);
  for (const n of [FIRST + 1, 2001]) assert.deepEqual(generator.make(n), generator.make(n));
});

void test('hints alone finish a level, even from a wrong start', () => {
  for (const level of [1, 12, 30].map((n) => at(LEVELS, n - 1)).concat([51, 62, 777].map((n) => generator.make(n)))) {
    const { box, ids, known, loose } = open(level);
    const now = [...loose];
    outer: for (let y = 0; y < box.h; y++)
      for (let x = 0; x < box.w; x++)
        if (!blocked(box, ids, 0, at(known, 0)[0], x, y)) {
          now[0] = [at(known, 0)[0], x, y];
          break outer;
        }
    for (let step = 0; step < 40; step++) {
      load(box, ids, now);
      if (!box.grid.includes(-1)) break;
      const h = hint(box, ids, now, known);
      if (!h) break;
      now[h.i] = h.kind === 'put' ? [h.r, h.x, h.y] : [at(now, h.i)[0], -1, -1];
    }
    assert.ok(load(box, ids, now));
    assert.ok(!box.grid.includes(-1));
  }
});

void test('damaged saves give null', () => {
  const level = at(LEVELS, 2);
  const { known } = open(level);
  const bad: unknown[] = [
    null,
    'x',
    {},
    { now: [] },
    { now: known.slice(1) },
    { now: known.map(() => [0, 0, 0]) },
    { now: known.map(() => [4, -1, -1]) },
    { now: known.map(() => [0, 99, 0]) },
    { now: known.map(() => [0, 0.5, 0]) },
    { now: known, past: 'no' },
    { now: known, past: [[1]] },
  ];
  for (const v of bad) assert.equal(read(v, level), null, JSON.stringify(v));
});
