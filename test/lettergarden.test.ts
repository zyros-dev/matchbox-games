import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS } from '../src/games/lettergarden/levels.ts';
import { begin, hint, isWon, puzzle, spell, type State } from '../src/games/lettergarden/rules.ts';
import { read } from '../src/games/lettergarden/save.ts';
import { at } from '../src/lib/util.ts';

const fits = (word: string, letters: string): boolean => {
  const left = Array.from(letters);
  return Array.from(word).every((c) => left.includes(c) && left.splice(left.indexOf(c), 1).length > 0);
};

void test('every level can be solved with the letters of its flower, and crossings agree', () => {
  assert.equal(LEVELS.length, 60);
  for (let level = 1; level <= LEVELS.length; level++) {
    const p = puzzle(level);
    let s = begin(p);
    for (const { w, keys } of p.words) {
      assert.ok(fits(w, p.letters), `level ${level} ${w}`);
      keys.forEach((k, i) => {
        assert.equal(p.cells.get(k), w[i], `level ${level} crossing ${k}`);
      });
      const out = spell(p, s, w, null);
      if (out.kind === 'bloom') s = out.state;
      else assert.equal(out.kind, 'again', `level ${level} ${w}`);
    }
    assert.ok(isWon(p, s), `level ${level}`);
  }
});

void test('hints alone finish a level', () => {
  const p = puzzle(30);
  let s = begin(p);
  for (let next = hint(p, s, null); next; next = hint(p, s, null)) s = next.state;
  assert.ok(isWon(p, s));
  assert.equal(s.open.length, s.hints);
});

void test('a chosen square is the one a hint opens', () => {
  const p = puzzle(12);
  const key = at(at(p.words, 2).keys, 3);
  assert.equal(hint(p, begin(p), key)?.key, key);
});

void test('three extra words open a letter', () => {
  const p = puzzle(20);
  const extras = [...p.extras].filter((w) => w.length >= 3 && !p.words.some((o) => o.w === w)).slice(0, 3);
  let s: State = begin(p);
  extras.forEach((w, i) => {
    const out = spell(p, s, w, null);
    if (out.kind !== 'extra') assert.fail(w);
    assert.equal(out.slot, i);
    assert.equal(out.opened !== null, i === 2);
    s = out.state;
  });
  assert.equal(s.bees, 0);
  assert.equal(s.open.length, 1);
  assert.equal(spell(p, s, at(extras, 0), null).kind, 'oldExtra');
  assert.equal(spell(p, s, 'ZZZ', null).kind, 'unknown');
  assert.equal(spell(p, s, 'AB', null).kind, 'short');
});

void test('positions read back unchanged and damaged ones give null', () => {
  for (let level = 1; level <= LEVELS.length; level++) {
    const p = puzzle(level);
    const s: State = { ...(hint(p, begin(p), null)?.state ?? begin(p)), bonus: ['ABC'], bees: 2 };
    assert.deepEqual(read(JSON.parse(JSON.stringify(s)), p), s, `level ${level}`);
  }
  const p = puzzle(5);
  const good = begin(p);
  const bad: unknown[] = [
    null,
    7,
    [],
    {},
    { ...good, found: [99] },
    { ...good, found: [0, 0] },
    { ...good, open: ['9,9'] },
    { ...good, bonus: [3] },
    { ...good, bees: 3 },
    { ...good, hints: -1 },
    { ...good, order: [0, 1] },
    { ...good, order: good.order.map(() => 0) },
  ];
  for (const v of bad) assert.equal(read(v, p), null, JSON.stringify(v));
});
