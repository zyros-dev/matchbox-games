import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rater } from '../src/games/wordladder/fast.ts';
import { generator } from '../src/games/wordladder/generate.ts';
import { LEVELS } from '../src/games/wordladder/levels.ts';
import { change, changed, familiar, levelAt, matching, neighbors, solverFor } from '../src/games/wordladder/rules.ts';
import { read, type State } from '../src/games/wordladder/save.ts';
import { at } from '../src/lib/util.ts';

void test('every level can be climbed by the rules, by a shortest ladder', () => {
  assert.equal(LEVELS.length, 52);
  for (let n = 1; n <= LEVELS.length; n++) {
    const puzzle = levelAt(n);
    const solver = solverFor(puzzle);
    assert.ok(Number.isFinite(solver.best), `level ${n}`);
    let rungs = [puzzle.first];
    let won = false;
    while (!won) {
      const top = rungs.at(-1) ?? '';
      const next = solver.nextWord(top);
      assert.ok(next !== null, `level ${n}`);
      const i = changed(top, next);
      const made = change(puzzle, rungs, i, next[i] ?? '');
      assert.ok(made.kind === 'up', `level ${n}: ${top} to ${next}`);
      rungs = made.rungs;
      won = made.won;
      assert.ok(rungs.length <= solver.best + 4, `level ${n} wanders`);
    }
  }
});

void test('the rules refuse what is not a word, a nest or the same letter, and climb back down', () => {
  const nested = LEVELS.find((l) => l.nests.length > 0);
  assert.ok(nested);
  const cat = levelAt(1);
  assert.equal(change(cat, ['rat'], 0, 'r').kind, 'same');
  assert.equal(change(cat, ['rat'], 0, 'x').kind, 'unknown');
  const back = change(cat, ['rat', 'bat'], 0, 'r');
  assert.ok(back.kind === 'back' && back.rungs.length === 1);
  const [wasp = ''] = nested.nests;
  const from = neighbors(wasp)[0] ?? '';
  const i = changed(from, wasp);
  assert.equal(change({ ...nested, first: from }, [from], i, wasp[i] ?? '').kind, 'nest');
  assert.equal(matching('rat', 'cat'), 2);
});

void test('saved positions read back unchanged', () => {
  for (let n = 1; n <= LEVELS.length; n++) {
    const puzzle = levelAt(n);
    const next = solverFor(puzzle).nextWord(puzzle.first) ?? '';
    const rungs = next === puzzle.target ? [puzzle.first] : [puzzle.first, next];
    const state: State = { rungs, past: [[puzzle.first]] };
    assert.deepEqual(read(JSON.parse(JSON.stringify(state)), puzzle), state);
  }
});

void test('damaged saves give null', () => {
  const puzzle = levelAt(1);
  const bad: unknown[] = [
    null,
    7,
    {},
    { rungs: [], past: [] },
    { rungs: 'rat', past: [] },
    { rungs: ['dog'], past: [] },
    { rungs: ['rat', 'dog'], past: [] },
    { rungs: ['rat', 'xat'], past: [] },
    { rungs: ['rat', 'cat'], past: [] },
    { rungs: ['rat', 4], past: [] },
    { rungs: ['rat'] },
    { rungs: ['rat'], past: [['dog']] },
    { rungs: ['rat'], past: [1] },
  ];
  for (const v of bad) assert.equal(read(v, puzzle), null, JSON.stringify(v));
});

const SOME = [...Array.from({ length: 40 }, (_, i) => 53 + i), 777, 2001, 12345, 1000003];

void test('levels made on the phone are climbed through familiar words and are near the wanted rating', () => {
  const seen = new Set<string>();
  let off = 0;
  for (const n of SOME) {
    const { level, rating } = generator.best(n);
    seen.add(`${level.first} ${level.target}`);
    off += Math.abs(rating - generator.wanted(n)) / SOME.length;
    assert.ok(Math.abs(rating - generator.wanted(n)) < 1, `level ${n} is rated ${rating}`);
    for (const word of [level.first, level.target, ...level.nests]) assert.ok(familiar.has(word), word);
    const solver = solverFor(level, familiar);
    assert.ok(solver.best >= 3 && solver.best <= 11, `level ${n} takes ${solver.best}`);
    for (const nest of level.nests) {
      const without = { ...level, nests: level.nests.filter((w) => w !== nest) };
      assert.ok(solverFor(without).best < solver.best, `level ${n}: the nest on ${nest} does nothing`);
    }
    let rungs = [level.first];
    for (let step = 0; step < solver.best; step++) {
      const top = at(rungs, step);
      const next = solver.nextWord(top) ?? '';
      assert.ok(familiar.has(next), `level ${n}: ${next}`);
      const i = changed(top, next);
      const made = change(level, rungs, i, next.charAt(i));
      assert.ok(made.kind === 'up', `level ${n}: ${top} to ${next}`);
      rungs = made.rungs;
      assert.equal(made.won, step === solver.best - 1, `level ${n}`);
    }
    const half: State = { rungs: rungs.slice(0, 2), past: [[level.first]] };
    assert.deepEqual(read(half, level), half);
  }
  assert.ok(off < 0.3, `mean distance ${off}`);
  assert.equal(seen.size, SOME.length, 'no pair appears twice');
});

void test('the same number always gives the same level', () => {
  for (const n of [53, 60, 2001]) assert.deepEqual(generator.make(n), generator.make(n));
});

void test('the rating climbs with the first levels', () => {
  const ratings = LEVELS.map((l) => rater(l.target, l.nests)(l.first));
  const mean = (from: number, count: number): number =>
    ratings.slice(from, from + count).reduce((sum, r) => sum + r / count, 0);
  const means = [0, 13, 26, 39].map((from) => mean(from, 13));
  assert.ok(
    means.every((m, i) => i === 0 || m > at(means, i - 1)),
    means.join(),
  );
  assert.ok(at(ratings, 0) < 0.5 && Math.abs(mean(47, 5) - 7) < 0.7, `${at(ratings, 0)} ${mean(47, 5)}`);
});
