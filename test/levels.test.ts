import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readSave } from '../src/components/save.ts';
import { FAR, heat, share } from '../src/levels/difficulty.ts';
import { Procedural, type Generator } from '../src/levels/generator.ts';
import { EndlessLevels } from '../src/levels/supply.ts';

void test('the bar always grows, and early levels already show', () => {
  for (let n = 1; n <= FAR; n++) assert.ok(share(n, FAR) > share(n - 1, FAR));
  assert.equal(share(0, FAR), 0);
  assert.equal(share(FAR, FAR), 1);
  assert.ok(share(10, FAR) > 0.08);
});

void test('difficulty stays within bounds and the peaks rise, and easy levels stay easy', () => {
  const ten = (from: number): number[] => Array.from({ length: 10 }, (_, i) => heat(from + i, 48));
  for (let n = 49; n <= FAR - 10; n += 10) {
    assert.ok(Math.min(...ten(n)) >= 0 && Math.min(...ten(n)) <= 0.1, `an easy level near ${n}`);
    assert.ok(Math.max(...ten(n)) > 0.75 && Math.max(...ten(n)) <= 1, `a hard level near ${n}`);
  }
  let since = 0;
  for (let n = 50; n <= FAR; n++) {
    if (heat(n - 1, 48) > 0.85) assert.ok(heat(n, 48) < 0.4, `a rest at ${n}`);
    since = heat(n, 48) > 0.75 ? 0 : since + 1;
    assert.ok(since < 5, `a hard level is never far away at ${n}`);
  }
});

void test('a player who finished the old last level goes on with the next', () => {
  const save = { level: 48, max: 48, won: [47, 48], state: null };
  assert.equal(readSave(save, FAR).max, 49);
  assert.equal(readSave(save, FAR).level, 49);
  assert.equal(readSave({ ...save, state: [1] }, FAR).level, 48, 'a level being played again stays open');
  assert.equal(readSave({ ...save, level: 5 }, FAR).level, 5);
  assert.equal(readSave(save, 48).level, 48);
  assert.equal(readSave(save, 48).max, 48);
  assert.equal(readSave({ level: 48, max: 48, won: [47] }, FAR).max, 48);
});

/** A generator that counts its work: level 7 is the text "7". */
class Fake implements Generator<string> {
  calls = 0;
  make(level: number): string {
    this.calls++;
    return String(level);
  }
}

void test('fixed levels come first and made ones follow without end', async () => {
  const generator = new Fake();
  const asked: number[] = [];
  const levels = new EndlessLevels(['one', 'two'], generator, {
    make: (level) => {
      asked.push(level);
      return Promise.resolve(`w${level}`);
    },
  });
  assert.equal(levels.count, Infinity);
  assert.ok(levels.ready(2) && !levels.ready(3));
  assert.equal(levels.get(2), 'two');
  await Promise.all([levels.prepare(3), levels.prepare(3)]);
  assert.deepEqual(asked, [3], 'asked for only once');
  assert.ok(levels.ready(3));
  assert.equal(levels.get(3), 'w3');
  assert.equal(generator.calls, 0, 'the page itself did no work');
  for (let n = 4; n < 20; n++) await levels.prepare(n);
  assert.ok(!levels.ready(3) && levels.ready(19), 'old ones are forgotten');
});

void test('without a worker the page makes the level', async () => {
  const levels = new EndlessLevels([], new Fake(), { make: () => Promise.reject(new Error('no worker')) });
  await levels.prepare(5);
  assert.ok(levels.ready(5));
  assert.equal(levels.get(5), '5');
});

void test('the search keeps the level closest to the wanted rating', () => {
  let tries = 0;
  const ratings = [9, 20, 6.2, 8, 7.4];
  const search = new Procedural<number>({
    first: 48,
    tries: 5,
    triesIfFar: 5,
    attempt: () => {
      const rating = ratings[tries++];
      return rating === undefined ? null : { level: rating, rating };
    },
  });
  const goal = search.wanted(51);
  assert.ok(goal > 6 && goal < 7);
  assert.equal(search.make(51), 6.2);
});
