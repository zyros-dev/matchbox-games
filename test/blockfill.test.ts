import assert from 'node:assert/strict';
import test from 'node:test';
import { stroke } from '../src/games/blockfill/drag.ts';
import { generator, hasCandle } from '../src/games/blockfill/generate.ts';
import { hint, solution } from '../src/games/blockfill/hint.ts';
import { read } from '../src/games/blockfill/save.ts';
import { isLine, startOf, tap, won, type Level } from '../src/games/blockfill/rules.ts';
import { rng } from '../src/lib/rng.ts';

const open: Level = { w: 3, h: 3, b: '.........', path: [0, 1, 2, 5, 4, 3, 6, 7, 8], candle: false };

void test('taps grow straight, cut back and refuse', () => {
  assert.deepEqual(tap(open, [0], 2).line, [0, 1, 2]);
  assert.deepEqual(tap(open, [0, 1, 2], 0).line, [0]);
  assert.equal(tap(open, [0], 4).outcome, 'far');
  assert.equal(tap({ ...open, candle: true }, [0, 1, 2, 5], 8).outcome, 'candle');
});

void test('a drag fills skipped squares and ignores slips', () => {
  assert.deepEqual(stroke(open, [0], 2, true), [0, 1, 2]);
  assert.deepEqual(stroke(open, [0], 4, true), [0, 1, 4]);
  assert.deepEqual(stroke(open, [0], 4, false), [0, 3, 4]);
  assert.deepEqual(stroke(open, [0, 1, 2], 1, true), [0, 1]);
  assert.deepEqual(stroke(open, [0, 1, 2, 5, 4, 3], 0, true), [0, 1, 2, 5, 4, 3]);
});

void test('saved lines are checked', () => {
  assert.ok(read({ line: [0, 1], past: [[0]] }, open));
  assert.equal(read({ line: [0, 4], past: [] }, open), null);
  assert.equal(read({ line: [1], past: [] }, open), null);
  assert.equal(read({ line: [0, 1], past: [[0, 1, 0]] }, open), null);
  assert.equal(read(null, open), null);
});

void test('200 levels are fair and the same every time', () => {
  const seen = new Set<string>();
  for (let n = 1; n <= 200; n++) {
    const level = generator.make(n);
    assert.ok(isLine(level, level.path), `level ${n}`);
    assert.ok(won(level, level.path));
    assert.equal(level.path.length, level.b.split('.').length - 1);
    assert.equal(level.candle, hasCandle(n));
    assert.ok(level.w <= 7 && level.h <= 8);
    seen.add(level.b + level.path.join());
    if (n % 20 === 0) assert.deepEqual(generator.make(n), level);
  }
  assert.ok(seen.size > 196);
});

void test('the hint always leads to the end from any line', () => {
  for (let n = 1; n <= 200; n += 3) {
    const level = generator.make(n);
    const random = rng(n);
    let line: readonly number[] = [startOf(level)];
    for (let k = 0; k < 120; k++) {
      const cell = random.int(level.w * level.h);
      if (level.b[cell] === '.') line = stroke(level, line, cell, true);
    }
    for (let k = 0; k < 80 && !won(level, line); k++) {
      const found = hint(level, line);
      assert.ok(found.next.length > 0, `level ${n}`);
      line = [...found.line, ...found.next];
      assert.ok(isLine(level, line), `level ${n}`);
    }
    assert.ok(won(level, line), `level ${n}`);
    assert.ok(solution(level, line));
  }
});
