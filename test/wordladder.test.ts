import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS } from '../src/games/wordladder/levels.ts';
import { change, changed, levelAt, matching, neighbors, solverFor } from '../src/games/wordladder/rules.ts';
import { read, type State } from '../src/games/wordladder/save.ts';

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
