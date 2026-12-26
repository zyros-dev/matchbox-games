import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS } from '../src/games/numbermerge/levels.ts';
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
