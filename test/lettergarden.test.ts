import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TALL, WIDE } from '../src/games/lettergarden/crossword.ts';
import { bases, fits, spellable } from '../src/games/lettergarden/dictionary.ts';
import { generator, GROUPS } from '../src/games/lettergarden/generate.ts';
import { LEVELS, type Level } from '../src/games/lettergarden/levels.ts';
import { rate } from '../src/games/lettergarden/rating.ts';
import {
  begin,
  hint,
  isWon,
  puzzle,
  spell,
  type Puzzle,
  type State,
  readState,
} from '../src/games/lettergarden/rules.ts';
import { at } from '../src/lib/util.ts';

const open = (level: number): Puzzle => puzzle(at(LEVELS, level - 1), level);

function solved(p: Puzzle, about: string): void {
  let s = begin(p);
  for (const { w, keys } of p.words) {
    assert.ok(fits(w, p.letters), `${about} ${w}`);
    keys.forEach((k, i) => {
      assert.equal(p.cells.get(k), w[i], `${about} crossing ${k}`);
    });
    const out = spell(p, s, w, null);
    if (out.kind === 'bloom') s = out.state;
    else assert.equal(out.kind, 'again', `${about} ${w}`);
  }
  assert.ok(isWon(p, s), about);
}

function kept(p: Puzzle, about: string): void {
  const s: State = { ...(hint(p, begin(p), null)?.state ?? begin(p)), bonus: ['ABC'], bees: 2 };
  assert.deepEqual(readState(JSON.parse(JSON.stringify(s)), p), s, about);
}

void test('every first level can be solved and its positions read back', () => {
  assert.equal(LEVELS.length, 60);
  for (let level = 1; level <= LEVELS.length; level++) {
    solved(open(level), `level ${level}`);
    kept(open(level), `level ${level}`);
  }
});

void test('the rating climbs with the first levels', () => {
  const ratings = LEVELS.map((l, i) => rate(puzzle(l, i + 1), spellable(l.letters)));
  const mean = (list: number[]): number => list.reduce((a, b) => a + b, 0) / list.length;
  assert.ok(mean(ratings.slice(0, 2)) < 1, String(ratings.slice(0, 2)));
  assert.ok(Math.abs(mean(ratings.slice(-5)) - 7) < 1, String(ratings.slice(-5)));
  assert.ok(mean(ratings.slice(10, 25)) < mean(ratings.slice(40)));
});

function tidy(p: Puzzle, about: string): void {
  const listed = new Set(p.words.map((w) => w.keys.join(' ')));
  for (const [dr, dc] of [
    [0, 1],
    [1, 0],
  ] as const)
    for (const start of p.cells.keys()) {
      const [r = 0, c = 0] = start.split(',').map(Number);
      if (p.cells.has(`${r - dr},${c - dc}`)) continue;
      const run: string[] = [];
      for (let i = 0; p.cells.has(`${r + dr * i},${c + dc * i}`); i++) run.push(`${r + dr * i},${c + dc * i}`);
      if (run.length > 1) assert.ok(listed.has(run.join(' ')), `${about}: a run at ${start} is no word`);
      assert.ok(r >= 0 && c >= 0 && r + dr * (run.length - 1) < TALL && c + dc * (run.length - 1) < WIDE, about);
    }
}

const FIRST = LEVELS.length;
const NUMBERS = [...Array.from({ length: 40 }, (_, i) => FIRST + 1 + i), 777, 2001, 12345];

void test('made levels are solvable, near the wanted difficulty, different and always the same', () => {
  const flowers = new Map<number, string>();
  const seen = new Set<string>();
  let off = 0;
  for (const n of NUMBERS) {
    const { level, rating } = generator.best(n);
    const about = `level ${n}`;
    const p = puzzle(level, n);
    solved(p, about);
    kept(p, about);
    tidy(p, about);
    off += Math.abs(rating - generator.wanted(n));
    seen.add(JSON.stringify(level));
    flowers.set(n, level.letters);
    assert.ok(p.letters.length >= 5 && p.letters.length <= 7, about);
    assert.ok(p.words.length >= 5 && p.words.length <= 11, about);
    assert.equal(new Set(p.words.map((w) => w.w)).size, p.words.length, about);
    for (const { word } of spellable(level.letters)) {
      const kind = spell(p, begin(p), word.toUpperCase(), null).kind;
      assert.ok(kind === 'bloom' || kind === 'extra', `${about} ${word}`);
    }
  }
  assert.equal(seen.size, NUMBERS.length);
  assert.ok(off / NUMBERS.length < 0.4, `off by ${off / NUMBERS.length}`);
  for (const [n, letters] of flowers)
    for (let m = n + 1; m < n + GROUPS; m++) assert.notEqual(flowers.get(m), letters, `levels ${n} and ${m}`);
  for (const n of [FIRST + 1, 2001]) assert.deepEqual(generator.make(n), generator.make(n));
});

void test('the word lists are sound and hold no rude words', () => {
  assert.equal(new Set(bases).size, bases.length);
  assert.ok(bases.every((b) => b.length >= 5 && b.length <= 7));
  const extras = new Set(spellable('assitpenis').map((e) => e.word));
  for (const rude of ['ass', 'tit', 'piss', 'penis', 'anus']) assert.ok(!extras.has(rude), rude);
});

void test('hints alone finish a level', () => {
  const made: Level = generator.make(75);
  for (const p of [open(30), puzzle(made, 75)]) {
    let s = begin(p);
    for (let next = hint(p, s, null); next; next = hint(p, s, null)) s = next.state;
    assert.ok(isWon(p, s));
    assert.equal(s.open.length, s.hints);
  }
});

void test('a chosen square is the one a hint opens', () => {
  const p = open(12);
  const key = at(at(p.words, 2).keys, 3);
  assert.equal(hint(p, begin(p), key)?.key, key);
});

void test('three extra words open a letter', () => {
  const p = open(20);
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

void test('damaged saves give null', () => {
  const p = open(5);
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
  for (const v of bad) assert.equal(readState(v, p), undefined, JSON.stringify(v));
});
