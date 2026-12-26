import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generator } from '../src/games/numbermerge/generate.ts';
import { FIXED, LEVELS } from '../src/games/numbermerge/levels.ts';
import { calc, isWon, merge, type Level, type Position } from '../src/games/numbermerge/rules.ts';
import { read } from '../src/games/numbermerge/save.ts';
import { solve } from '../src/games/numbermerge/solver.ts';
import { at } from '../src/lib/util.ts';

void test('every level can be solved by the rules', () => {
  assert.equal(LEVELS.length, 60);
  for (let n = 1; n <= LEVELS.length; n++) {
    const start = at(FIXED, n - 1);
    assert.equal(start.marbles.length - start.ops.length, start.wanted.length, `level ${n}`);
    const path = solve(start, start.wanted);
    assert.ok(path, `level ${n}`);
    let pos: Position = start;
    path.forEach((move, i) => {
      const next = merge(pos, move);
      assert.ok(next, `level ${n}`);
      pos = next;
      const m = path.slice(0, i + 1);
      const k = pos.ops[0] ?? '';
      const saved = read(JSON.parse(JSON.stringify({ m, k })), start);
      assert.ok(saved, `level ${n} read back`);
      assert.deepEqual({ m: saved.m, k: saved.k }, { m, k });
      assert.deepEqual(saved.position.marbles, pos.marbles);
    });
    assert.ok(isWon(pos, start.wanted), `level ${n}`);
  }
});

void test('minus and divide work from the larger number', () => {
  assert.equal(calc('-', 2, 9), 7);
  assert.equal(calc('/', 3, 12), 4);
  assert.equal(calc('/', 2, 9), 0);
  assert.equal(calc('-', 4, 4), 0);
});

void test('damaged saves give null', () => {
  const bad: unknown[] = [
    null,
    7,
    'x',
    [],
    {},
    { m: 'x', k: '+' },
    { m: [[0, 0, '+']], k: '' },
    { m: [[0, 9, '+']], k: '' },
    { m: [[0, 1, '*']], k: '' },
    { m: [[0, 1]], k: '' },
    { m: [['0', 1, '+']], k: '' },
    {
      m: [
        [0, 1, '+'],
        [0, 1, '+'],
      ],
      k: '',
    },
    { m: [], k: 5 },
  ];
  for (const v of bad) assert.equal(read(v, at(FIXED, 0)), null, JSON.stringify(v));
});

const sorted = (list: readonly (number | string)[]): string => list.map(String).sort().join();
const values = (pos: Position): number[] => pos.marbles.map((m) => m.v);

/** The name of a level with the order of everything taken out. */
function nameOf({ marbles, ops, wanted }: Level): string {
  return [sorted(marbles.map((m) => m.v)), sorted(ops), sorted(wanted)].join(';');
}

/** The chance that random legal play lights every tag: any stamp in hand on any two marbles it fits, all alike. */
function chance(pos: Position, wanted: readonly number[], known: Map<string, number>): number {
  if (!pos.ops.length) return isWon(pos, wanted) ? 1 : 0;
  const key = `${sorted(values(pos))};${sorted(pos.ops)}`;
  const found = known.get(key);
  if (found !== undefined) return found;
  let sum = 0;
  let moves = 0;
  for (const op of new Set(pos.ops))
    pos.marbles.forEach((a, i) => {
      for (const b of pos.marbles.slice(i + 1)) {
        const next = merge(pos, [a.id, b.id, op]);
        if (!next) continue;
        moves++;
        sum += chance(next, wanted, known);
      }
    });
  const p = moves ? sum / moves : 0;
  known.set(key, p);
  return p;
}

const difficulty = (level: Level): number => -Math.log2(chance(level, level.wanted, new Map()));

void test('the stored difficulty of the first levels is the measure', () => {
  LEVELS.forEach((stored, i) => {
    if (i < 40) assert.ok(Math.abs(difficulty(at(FIXED, i)) - stored[3]) < 0.051, `level ${i + 1}`);
  });
});

/** Levels 61 to 160, and some from far beyond. */
const SOME = [...Array.from({ length: 100 }, (_, i) => 61 + i), 777, 2001, 12345, 1000003];

void test('levels made on the phone are solved by the rules, rated right and all different', () => {
  const seen = new Set(FIXED.map(nameOf));
  for (const n of SOME) {
    const { level, rating } = generator.best(n);
    const { marbles, ops, wanted } = level;
    assert.ok(marbles.length >= 4 && marbles.length <= 7, `level ${n} marbles`);
    assert.ok(ops.length <= 5 && wanted.length >= 1 && wanted.length <= 3, `level ${n} shape`);
    assert.equal(marbles.length - ops.length, wanted.length, `level ${n}`);
    assert.ok(new Set(ops.filter((o) => o !== '+')).size <= 2, `level ${n} has too many special stamps`);
    const small = marbles.every((m) => m.v >= 2 && m.v <= 23);
    assert.ok(small, `level ${n} marble sizes`);
    const fair = wanted.every((w) => w >= 2 && w <= 89 && !marbles.some((m) => m.v === w));
    assert.ok(fair, `level ${n} wanted`);
    assert.ok(Math.abs(rating - generator.wanted(n)) < 0.7, `level ${n} is rated ${rating}`);
    if (n % 5 === 0) assert.ok(Math.abs((difficulty(level) * 7) / 12 - rating) < 0.002, `level ${n}`);
    let pos: Position = level;
    const path = solve(level, wanted);
    assert.ok(path, `level ${n}`);
    for (const move of path) {
      const next = merge(pos, move);
      assert.ok(next, `level ${n}`);
      pos = next;
    }
    assert.ok(isWon(pos, wanted), `level ${n}`);
    seen.add(nameOf(level));
    const [m] = path;
    assert.deepEqual(read(JSON.parse(JSON.stringify({ m: [m], k: '' })), level)?.m, [m], `level ${n} read back`);
  }
  assert.equal(seen.size, FIXED.length + SOME.length, 'no level appears twice');
  assert.deepEqual(generator.make(777), generator.make(777));
});
