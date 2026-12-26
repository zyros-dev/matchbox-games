import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { COUNT, LEVELS, levelOf } from '../src/games/numbermerge/levels.ts';
import { calc, isWon, level, merge, type Position } from '../src/games/numbermerge/rules.ts';
import { read } from '../src/games/numbermerge/save.ts';
import { solve } from '../src/games/numbermerge/solver.ts';

void test('every level can be solved by the rules', () => {
  assert.equal(LEVELS.length, 60);
  for (let n = 1; n <= LEVELS.length; n++) {
    const start = level(n);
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
      const saved = read(JSON.parse(JSON.stringify({ m, k })), n);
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
  for (const v of bad) assert.equal(read(v, 1), null, JSON.stringify(v));
});

const sorted = (list: readonly (number | string)[]): string => list.map(String).sort().join();
const values = (pos: Position): number[] => pos.marbles.map((m) => m.v);

/** The name of a level with the order of everything taken out. */
function nameOf(n: number): string {
  const { marbles, ops, wanted } = level(n);
  return [sorted(marbles.map((m) => m.v)), sorted(ops), sorted(wanted)].join(';');
}

void test('every generated level is solved by the rules and no two are the same', () => {
  assert.equal(COUNT, 2000);
  const seen = new Set(LEVELS.map((_, i) => nameOf(i + 1)));
  for (let n = LEVELS.length + 1; n <= COUNT; n++) {
    const start = level(n);
    const { marbles, ops, wanted } = start;
    assert.ok(marbles.length >= 4 && marbles.length <= 7, `level ${n} marbles`);
    assert.ok(ops.length <= 5 && wanted.length >= 1 && wanted.length <= 3, `level ${n} shape`);
    assert.equal(marbles.length - ops.length, wanted.length, `level ${n}`);
    assert.ok(new Set(ops.filter((o) => o !== '+')).size <= 2, `level ${n} has too many special stamps`);
    assert.ok(
      marbles.every((m) => m.v >= 2 && m.v <= 23),
      `level ${n} marble sizes`,
    );
    assert.ok(
      wanted.every((w) => w >= 2 && w <= 89 && !marbles.some((m) => m.v === w)),
      `level ${n} wanted`,
    );
    const path = solve(start, wanted);
    assert.ok(path, `level ${n}`);
    let pos: Position = start;
    for (const move of path) {
      const next = merge(pos, move);
      assert.ok(next, `level ${n}`);
      pos = next;
    }
    assert.ok(isWon(pos, wanted), `level ${n}`);
    seen.add(nameOf(n));
  }
  assert.equal(seen.size, COUNT, 'no level appears twice');
});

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

void test('the difficulty is the measure of the first levels', () => {
  const difficulty = (n: number): number => -Math.log2(chance(level(n), level(n).wanted, new Map()));
  LEVELS.forEach((stored, i) => {
    if (i < 40) assert.ok(Math.abs(difficulty(i + 1) - stored[3]) < 0.051, `level ${i + 1}`);
  });
  const rows = readFileSync(new URL('../tools/ratings/numbermerge.txt', import.meta.url), 'utf8').split('\n');
  for (let n = LEVELS.length + 1; n <= COUNT; n += 131) {
    const [measured = 0] = (rows[n - LEVELS.length - 1] ?? '').split(' ').map(Number);
    assert.ok(Math.abs((difficulty(n) * 7) / 12 - measured) < 0.006, `level ${n}`);
  }
});

void test('a save on a generated level reads back', () => {
  for (const n of [LEVELS.length + 1, 1000, COUNT]) {
    const [move] = solve(level(n), level(n).wanted) ?? [];
    assert.ok(move, `level ${n}`);
    const saved = read(JSON.parse(JSON.stringify({ m: [move], k: '' })), n);
    assert.deepEqual(saved?.m, [move], `level ${n}`);
  }
  assert.deepEqual(sorted(values(level(COUNT + 1))), sorted(values(level(LEVELS.length + 1 + 730))));
});

void test('released levels never change', () => {
  const all = Array.from({ length: COUNT }, (_, i) =>
    levelOf(i + 1)
      .slice(0, 3)
      .join('|'),
  ).join('\n');
  // If this fails, players would find other numbers under their saved positions. Do not change a released line.
  assert.equal(createHash('sha1').update(all).digest('hex'), '6bffb37399d4e5b2684468c5f280533760d2ebf1');
});
