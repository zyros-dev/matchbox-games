import assert from 'node:assert/strict';
import test from 'node:test';
import { stroke } from '../src/games/blockfill/drag.ts';
import { turnOf } from '../src/games/blockfill/families.ts';
import { LARGE_FIGURES } from '../src/games/blockfill/figures-large.ts';
import { MIDDLE_FIGURES } from '../src/games/blockfill/figures-middle.ts';
import { SMALL_FIGURES } from '../src/games/blockfill/figures-small.ts';
import { generator, hasCandle } from '../src/games/blockfill/generate.ts';
import { hint, solution } from '../src/games/blockfill/hint.ts';
import { KNOTTED_LAYOUTS, OPEN_LAYOUTS } from '../src/games/blockfill/layouts.ts';
import { outline } from '../src/games/blockfill/outline.ts';
import { findPath } from '../src/games/blockfill/path.ts';
import { read } from '../src/games/blockfill/save.ts';
import { ACROSS, DOWN, flip, fromMask, openCells, walkable, type Shape } from '../src/games/blockfill/shape.ts';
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

const silhouettes = ({ w, h, b }: Shape): string[] => [
  `${String(w)} ${b}`,
  `${String(w)} ${flip({ w, h, b }, true, false).b}`,
];

void test('200 levels are fair and the same every time', () => {
  for (let n = 1; n <= 200; n++) {
    const level = generator.make(n);
    assert.ok(isLine(level, level.path), `level ${String(n)}`);
    assert.ok(won(level, level.path));
    assert.equal(level.path.length, level.b.split('.').length - 1);
    assert.equal(level.candle, hasCandle(n));
    assert.ok(level.w <= ACROSS && level.h <= DOWN, `level ${String(n)}`);
    assert.ok(walkable(level), `level ${String(n)}`);
    if (n % 20 === 0) assert.deepEqual(generator.make(n), level);
  }
});

void test('no plain rectangles after the lessons and no shape comes back soon', () => {
  const recent: string[] = [];
  for (let n = 1; n <= 400; n++) {
    const level = generator.make(n);
    if (n > 3) assert.ok(level.b.includes('#'), `level ${String(n)}`);
    const [shape = '', mirrored = ''] = silhouettes(level);
    assert.ok(!recent.includes(shape) && !recent.includes(mirrored), `level ${String(n)}`);
    recent.push(shape);
    if (recent.length > 15) recent.shift();
  }
});

void test('the families take turns', () => {
  const seen = Array.from({ length: 10 }, (_, i) => turnOf(i + 4).family);
  assert.equal(new Set(seen).size, 4);
  assert.ok(seen.every((family, i) => family !== seen[i + 1]));
});

void test('every drawn figure and layout has a full path', () => {
  const lists = [SMALL_FIGURES, MIDDLE_FIGURES, LARGE_FIGURES, OPEN_LAYOUTS, KNOTTED_LAYOUTS];
  const masks = lists.flatMap((list) => Object.entries(list));
  assert.ok(Object.keys({ ...SMALL_FIGURES, ...MIDDLE_FIGURES, ...LARGE_FIGURES }).length >= 30);
  for (const [name, mask] of masks) {
    const shape = fromMask(mask);
    assert.ok(shape.w <= ACROSS && shape.h <= DOWN, name);
    assert.ok(walkable(shape), name);
    assert.ok(findPath(shape, rng(1)) ?? findPath(shape, rng(2)), name);
  }
});

void test('levels 1 to 10 are easy and later ones are harder', () => {
  const mean = (from: number): number => {
    let sum = 0;
    for (let n = from; n < from + 10; n++) sum += generator.best(n).rating;
    return sum / 10;
  };
  assert.ok(mean(1) < 2);
  assert.ok(mean(31) > 4);
});

void test('the outline goes round the shape and round each hole', () => {
  const ring = fromMask('###\n#.#\n###');
  const cells = openCells(ring).map((i) => [i % ring.w, Math.floor(i / ring.w)] as const);
  const loops = outline(cells);
  assert.deepEqual(loops.map((loop) => [loop.corners.length, loop.hole]).sort(), [
    [4, false],
    [4, true],
  ]);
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
