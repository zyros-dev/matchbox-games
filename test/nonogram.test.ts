import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generator, pictures } from '../src/games/nonogram/generate.ts';
import { PICTURES } from '../src/games/nonogram/pictures.ts';
import {
  CROSS,
  EMPTY,
  FILL,
  autoCrossed,
  cluesOf,
  dimmed,
  heightOf,
  isWon,
  paintStroke,
  set,
  strokeAt,
  type Level,
} from '../src/games/nonogram/rules.ts';
import { read } from '../src/games/nonogram/save.ts';
import { hint, rate, trace } from '../src/games/nonogram/solver.ts';

const answer = (level: Level): string => Array.from(level.s, (c) => (c === '.' ? EMPTY : FILL)).join('');
const blank = (level: Level): string => EMPTY.repeat(level.s.length);
const small: Level = { w: 4, s: 'gg.g....gggg.g..', name: '' };

const levels = Array.from({ length: 220 }, (_, i) => generator.best(i + 1));

void test('every picture has equal rows and is solved line by line', () => {
  for (const picture of PICTURES) {
    const w = picture.rows[0]?.length ?? 0;
    assert.ok(
      picture.rows.every((r) => r.length === w),
      picture.name,
    );
    assert.ok(w >= 4 && w <= 8 && picture.rows.length >= 4 && picture.rows.length <= 8, picture.name);
    assert.ok(trace({ w, s: picture.rows.join(''), name: '' }).solved, picture.name);
  }
  assert.ok(pictures().length > 100);
});

void test('levels are solvable without guessing and rise in difficulty', () => {
  levels.forEach(({ level, rating }, i) => {
    assert.ok(trace(level).solved, `level ${i + 1}`);
    assert.ok(level.w <= 8 && heightOf(level) <= 8, `level ${i + 1}`);
    assert.equal(rate(level), rating);
    assert.ok(isWon(level, answer(level)));
  });
  const mean = (from: number, to: number): number =>
    levels.slice(from, to).reduce((a, b) => a + b.rating, 0) / (to - from);
  assert.ok(mean(0, 3) < 1.6);
  assert.ok(mean(30, 40) > 4.5);
});

void test('a line solved level has no second solution', () => {
  for (const { level } of levels.filter((l) => l.level.s.length <= 20).slice(0, 6)) {
    const wanted = JSON.stringify(cluesOf(level));
    let found = 0;
    for (let mask = 0; mask < 2 ** level.s.length; mask++) {
      const s = Array.from(level.s, (_, i) => ((mask >> i) & 1 ? 'r' : '.')).join('');
      if (JSON.stringify(cluesOf({ ...level, s })) === wanted) found++;
    }
    assert.equal(found, 1);
  }
});

void test('the same number gives the same level', () => {
  for (const n of [1, 7, 52, 130]) assert.deepEqual(generator.make(n), levels[n - 1]?.level);
});

void test('hints alone finish a level, also after mistakes', () => {
  for (const { level } of levels.slice(0, 60)) {
    let now = blank(level);
    const bad = level.s.indexOf('.');
    if (bad >= 0) now = set(now, bad, FILL);
    for (let k = 0; k < 200 && !isWon(level, now); k++) {
      const h = hint(level, now);
      assert.ok(h);
      assert.notEqual(now[h.cell], h.to);
      now = set(now, h.cell, h.to);
    }
    assert.ok(isWon(level, now));
  }
});

void test('a stroke only does what its first square did', () => {
  const start = set(blank(small), 2, CROSS);
  const fill = strokeAt(start, 0, false);
  assert.equal(paintStroke(small, start, fill, 3).slice(0, 4), '##x#');
  const clear = strokeAt('#.#.' + start.slice(4), 0, false);
  assert.equal(paintStroke(small, '#.#.' + start.slice(4), clear, 3).slice(0, 4), '....');
  const cross = strokeAt(start, 0, true);
  assert.equal(paintStroke(small, start, cross, 8), 'x.x.....x.......');
});

void test('finished lines are crossed and finished numbers dim', () => {
  const now = set(set(blank(small), 0, FILL), 1, FILL);
  assert.deepEqual(dimmed(small, now, 0), [false, false]);
  assert.deepEqual(dimmed(small, set(now, 2, CROSS), 0), [true, false]);
  const full = set(now, 3, FILL);
  assert.ok(autoCrossed(small, full).has(2));
  assert.deepEqual(dimmed(small, full, 0), [true, true]);
});

void test('saves are checked strictly', () => {
  const now = blank(small);
  assert.ok(read({ now, past: [now] }, small));
  assert.equal(read({ now: now.slice(1), past: [] }, small), null);
  assert.equal(read({ now, past: ['?'.repeat(16)] }, small), null);
  assert.equal(read(null, small), null);
});
