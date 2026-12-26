import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nightOf, NIGHTS } from '../src/games/nighttrain/levels.ts';
import { falseLines, isWon, keysOf, put, type Held } from '../src/games/nighttrain/rules.ts';
import { read, type State } from '../src/games/nighttrain/save.ts';
import { answer, answers, falseOne, nextFact } from '../src/games/nighttrain/solver.ts';

void test('there are forty nights and each has exactly one answer', () => {
  assert.equal(NIGHTS.length, 40);
  NIGHTS.forEach((night, i) => {
    assert.equal(answers(night).length, 1, `night ${i + 1}`);
  });
});

void test('every night can be won by handing things out one at a time', () => {
  NIGHTS.forEach((night, i) => {
    let a: Held = {};
    const goal = answer(night);
    for (const k of keysOf(night)) {
      const place = goal[k];
      if (place !== undefined) a = put(night, a, k, place);
    }
    assert.ok(isWon(night, a), `night ${i + 1}`);
    assert.deepEqual(falseLines(night, a), night.wrong ? [falseOne(night)] : [], `night ${i + 1}`);
  });
});

void test('hints lead to the answer without guessing', () => {
  NIGHTS.forEach((night, i) => {
    const goal = answer(night);
    const a: Held = {};
    for (let f = nextFact(night, a); f; f = nextFact(night, a)) {
      const place = goal[f.got];
      assert.ok(place !== undefined);
      a[f.got] = place;
    }
    assert.ok(isWon(night, a), `night ${i + 1}`);
  });
});

void test('putting something on a taken place swaps or sends back', () => {
  const night = nightOf(1);
  const one = put(night, {}, 'tea', 0);
  assert.deepEqual(put(night, one, 'milk', 0), { milk: 0 });
  assert.deepEqual(put(night, put(night, one, 'milk', 1), 'milk', 0), { milk: 0, tea: 1 });
  assert.deepEqual(put(night, one, 'tea', 0), one);
});

void test('a position survives saving', () => {
  NIGHTS.forEach((night, i) => {
    const state: State = { a: answer(night), h: [{}, answer(night)], r: 2, u: [0], f: night.wrong === true };
    assert.deepEqual(read(JSON.parse(JSON.stringify(state)), night), state, `night ${i + 1}`);
  });
});

void test('a damaged save is refused', () => {
  const night = nightOf(1);
  const good = { a: { tea: 0 }, h: [], r: 0, u: [], f: false };
  assert.ok(read(good, night));
  for (const bad of [
    null,
    3,
    'x',
    {},
    { ...good, a: 'tea' },
    { ...good, a: { tea: 3 } },
    { ...good, a: { tea: -1 } },
    { ...good, a: { skis: 0 } },
    { ...good, a: { tea: 0, milk: 0 } },
    { ...good, h: [null] },
    { ...good, h: 4 },
    { ...good, r: 'once' },
    { ...good, u: [9] },
    { ...good, f: 1 },
  ])
    assert.equal(read(bad, night), null, JSON.stringify(bad));
});
