import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FIRST_BUSES, FIRST_PLANTERS, generator } from '../src/games/busgo/generate.ts';
import {
  blocker,
  capacityOf,
  cellsOf,
  fresh,
  isLost,
  isWon,
  parseLevel,
  sendVehicle,
  writeLevel,
  type Level,
} from '../src/games/busgo/rules.ts';
import { read } from '../src/games/busgo/save.ts';
import { replay, solve } from '../src/games/busgo/solver.ts';
import { at } from '../src/lib/util.ts';

const SAMPLE: Level = {
  w: 4,
  h: 4,
  bays: 2,
  walls: [],
  vehicles: [
    { id: 0, x: 0, y: 0, len: 2, dir: 'E', color: 0 },
    { id: 1, x: 2, y: 0, len: 2, dir: 'E', color: 1 },
    { id: 2, x: 0, y: 2, len: 1, dir: 'N', color: 1 },
    { id: 3, x: 2, y: 2, len: 1, dir: 'S', color: 0 },
  ],
  queue: [1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0],
};

void test('parseLevel and writeLevel round-trip cleanly', () => {
  const raw = writeLevel(SAMPLE);
  assert.deepEqual(parseLevel(raw), SAMPLE);
});

void test('blocker detects cars and planters ahead along direction', () => {
  const withWall: Level = { ...SAMPLE, walls: [14] };
  assert.deepEqual(blocker(withWall, new Set(), 0), { kind: 'car', id: 1, cell: 2 });
  assert.equal(blocker(withWall, new Set(), 1), null);
  assert.equal(blocker(withWall, new Set([1]), 0), null);
  assert.deepEqual(blocker(withWall, new Set(), 3), { kind: 'wall', cell: 14 });
});

void test('boarding drains matching passengers and frees bays when full', () => {
  const r1 = sendVehicle(SAMPLE, fresh(), 1);
  assert.ok(r1);
  assert.equal(r1.bay, 0);
  assert.equal(r1.events.length, 4);
  assert.equal(r1.events.at(-1)?.departed, true);
  assert.equal(r1.snapshot.bays.length, 0);
  assert.equal(r1.snapshot.next, 4);
  assert.equal(r1.won, false);
  assert.equal(r1.lost, false);

  const r2 = sendVehicle(SAMPLE, r1.snapshot, 0);
  assert.ok(r2);
  assert.equal(r2.events.length, 4);
  assert.equal(r2.snapshot.next, 8);

  const r3 = sendVehicle(SAMPLE, r2.snapshot, 2);
  assert.ok(r3);
  assert.equal(r3.events.length, 2);

  const r4 = sendVehicle(SAMPLE, r3.snapshot, 3);
  assert.ok(r4);
  assert.equal(r4.won, true);
  assert.equal(isWon(SAMPLE, r4.snapshot), true);
});

void test('loss triggers when all bays fill and nobody can board', () => {
  const tight: Level = {
    w: 4,
    h: 4,
    bays: 2,
    walls: [],
    vehicles: [
      { id: 0, x: 0, y: 0, len: 1, dir: 'N', color: 0 },
      { id: 1, x: 1, y: 0, len: 1, dir: 'N', color: 1 },
      { id: 2, x: 2, y: 0, len: 1, dir: 'N', color: 2 },
    ],
    queue: [2, 2, 0, 0, 1, 1],
  };
  const r1 = sendVehicle(tight, fresh(), 0);
  assert.ok(r1);
  assert.equal(r1.lost, false);
  const r2 = sendVehicle(tight, r1.snapshot, 1);
  assert.ok(r2);
  assert.equal(r2.lost, true);
  assert.equal(isLost(tight, r2.snapshot), true);
});

void test('save validation accepts valid state and rejects bad saves', () => {
  const r1 = sendVehicle(SAMPLE, fresh(), 3);
  assert.ok(r1);
  assert.equal(r1.snapshot.bays.length, 1);
  const valid = { snap: r1.snapshot, past: [fresh()] };
  assert.deepEqual(read(SAMPLE, valid), valid);
  for (const bad of [
    null,
    {},
    { snap: { gone: [99], bays: [], next: 0 }, past: [] },
    { snap: { gone: [0], bays: [{ id: 0, bay: 0, color: 1, cap: 4, filled: 0 }], next: 0 }, past: [] },
    { snap: { gone: [3], bays: [{ id: 3, bay: 0, color: 0, cap: 2, filled: 2 }], next: 0 }, past: [] },
    { snap: { gone: [3], bays: [{ id: 3, bay: 5, color: 0, cap: 2, filled: 0 }], next: 0 }, past: [] },
    { snap: { gone: [], bays: [], next: 999 }, past: [] },
    { snap: fresh(), past: ['bad'] },
  ]) {
    assert.equal(read(SAMPLE, bad), null);
  }
});

void test('generated levels are valid, non-overlapping, solvable, and deterministic', () => {
  const levels = [1, 2, 3, 4, 5, 6, 8, 12, 15, 20, 25, 35, 50, 120];
  const seen = new Set<string>();
  for (const n of levels) {
    const raw = generator.make(n);
    assert.equal(raw, generator.make(n), `level ${n} must be deterministic`);
    seen.add(raw);
    const L = parseLevel(raw);
    const wallSet = new Set(L.walls);
    const used = new Set<number>();
    const seatCounts = new Map<number, number>();
    const queueCounts = new Map<number, number>();
    for (const v of L.vehicles) {
      for (const c of cellsOf(L, v)) {
        assert.ok(!wallSet.has(c), `level ${n} overlaps wall`);
        assert.ok(!used.has(c), `level ${n} overlaps vehicle`);
        used.add(c);
      }
      seatCounts.set(v.color, (seatCounts.get(v.color) ?? 0) + capacityOf(v.len));
    }
    for (const q of L.queue) queueCounts.set(q, (queueCounts.get(q) ?? 0) + 1);
    for (const [color, seats] of seatCounts) {
      assert.equal(queueCounts.get(color) ?? 0, seats, `level ${n} color ${color} seat/queue mismatch`);
    }
    if (n >= FIRST_BUSES)
      assert.ok(
        L.vehicles.some((v) => v.len === 3),
        `level ${n} should include a bus`,
      );
    if (n >= FIRST_PLANTERS) assert.ok(L.walls.length > 0, `level ${n} should include planters`);
    const plan = solve(L);
    assert.ok(plan !== null && replay(L, plan), `level ${n} must be solvable`);
    assert.equal(at(plan, 0) >= 0, true);
  }
  assert.equal(seen.size, levels.length);
});
