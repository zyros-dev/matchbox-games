import assert from 'node:assert/strict';
import { test } from 'node:test';
import { level, LEVELS, TRIPS } from '../src/games/suitcase/levels.ts';
import { blocked, fill, load, makeCase, type Pos } from '../src/games/suitcase/rules.ts';
import { read } from '../src/games/suitcase/save.ts';
import { hint, search } from '../src/games/suitcase/solver.ts';
import { at } from '../src/lib/util.ts';

function open(n: number): { box: ReturnType<typeof makeCase>; ids: string[]; known: Pos[]; loose: Pos[] } {
  const { rows, hinge, things } = level(n);
  return {
    box: makeCase(rows, hinge, n),
    ids: things.map((t) => t.id),
    known: things.map((t): Pos => [t.r, t.x, t.y]),
    loose: things.map((t): Pos => [t.r0, -1, -1]),
  };
}

void test('every level is filled by its own solution and by the solver', () => {
  assert.equal(TRIPS.length, LEVELS.length);
  for (let n = 1; n <= LEVELS.length; n++) {
    const { box, ids, known, loose } = open(n);
    for (const [i, [r, x, y]] of known.entries()) {
      assert.equal(blocked(box, ids, i, r, x, y), '', `level ${n}`);
      fill(box, at(ids, i), r, x, y, i);
    }
    assert.ok(!box.grid.includes(-1), `level ${n}`);
    assert.ok(load(box, ids, loose));
    assert.ok(
      search(
        box,
        ids,
        ids.map(() => false),
      ),
      `level ${n}`,
    );
  }
});

void test('hints alone finish a level, even from a wrong start', () => {
  for (const n of [1, 12, 30]) {
    const { box, ids, known, loose } = open(n);
    const now = [...loose];
    // a first thing put somewhere legal but perhaps wrong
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
    assert.ok(!box.grid.includes(-1), `level ${n}`);
  }
});

void test('positions read back unchanged', () => {
  for (let n = 1; n <= LEVELS.length; n++) {
    const { known, loose } = open(n);
    const half = known.map((p, i): Pos => (i % 2 ? p : at(loose, i)));
    const state = { now: half, past: [loose, half] };
    assert.deepEqual(read(JSON.parse(JSON.stringify(state)), n), state);
    assert.deepEqual(read({ now: half }, n), { now: half, past: [] });
  }
});

void test('damaged saves give null', () => {
  const { known } = open(3);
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
  for (const v of bad) assert.equal(read(v, 3), null, JSON.stringify(v));
});
