import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readSave } from '../src/components/save.ts';
import { again, ENDLESS, heat, share } from '../src/lib/endless.ts';

void test('the bar always grows, and early levels already show', () => {
  for (let n = 1; n <= ENDLESS; n++) assert.ok(share(n, ENDLESS) > share(n - 1, ENDLESS));
  assert.equal(share(0, ENDLESS), 0);
  assert.equal(share(ENDLESS, ENDLESS), 1);
  assert.ok(share(10, ENDLESS) > 0.08);
});

void test('difficulty stays within bounds and the peaks rise, and easy levels stay easy', () => {
  const ten = (from: number): number[] => Array.from({ length: 10 }, (_, i) => heat(from + i, 48));
  for (let n = 49; n <= ENDLESS - 10; n += 10) {
    assert.ok(Math.min(...ten(n)) >= 0 && Math.min(...ten(n)) <= 0.1, `an easy level near ${n}`);
    assert.ok(Math.max(...ten(n)) > 0.75 && Math.max(...ten(n)) <= 1, `a hard level near ${n}`);
  }
  let since = 0;
  for (let n = 50; n <= ENDLESS; n++) {
    if (heat(n - 1, 48) > 0.85) assert.ok(heat(n, 48) < 0.4, `a rest at ${n}`);
    since = heat(n, 48) > 0.75 ? 0 : since + 1;
    assert.ok(since < 5, `a hard level is never far away at ${n}`);
  }
});

void test('a player who finished the old last level goes on with the next', () => {
  const save = { level: 48, max: 48, won: [47, 48], state: null };
  assert.equal(readSave(save, ENDLESS).max, 49);
  assert.equal(readSave(save, ENDLESS).level, 49);
  assert.equal(readSave({ ...save, state: [1] }, ENDLESS).level, 48, 'a level being played again stays open');
  assert.equal(readSave({ ...save, level: 5 }, ENDLESS).level, 5);
  assert.equal(readSave(save, 48).level, 48);
  assert.equal(readSave(save, 48).max, 48);
  assert.equal(readSave({ level: 48, max: 48, won: [47] }, ENDLESS).max, 48);
});

void test('after the checked levels every one of them comes back, turned another way', () => {
  for (const level of [1, 48, 49, 2000]) assert.deepEqual(again(level, 48, 1952), { from: level, round: 0 });
  const second = Array.from({ length: 1952 }, (_, i) => again(2001 + i, 48, 1952));
  assert.ok(second.every((x) => x.round === 1 && x.from > 48 && x.from <= 2000));
  assert.equal(new Set(second.map((x) => x.from)).size, 1952);
  assert.equal(again(2001 + 1952, 48, 1952).round, 2);
});
