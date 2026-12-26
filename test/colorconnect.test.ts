import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generator, walledLevel } from '../src/games/colorconnect/generate.ts';
import { begin, reach, shown } from '../src/games/colorconnect/play.ts';
import {
  empty,
  isWon,
  lay,
  nextHint,
  open,
  parse,
  read,
  tidy,
  walled,
  write,
  type Level,
  type Paths,
} from '../src/games/colorconnect/rules.ts';
import { Solver, solution } from '../src/games/colorconnect/solver.ts';
import { at } from '../src/lib/util.ts';

const LEVELS = [...Array.from({ length: 200 }, (_, i) => i + 1), 777, 2001, 12345];

const simple = (L: Level, path: readonly number[]): boolean =>
  path.every((a, i) => path.slice(i + 2).every((b) => !open(L, a, b) && !walled(L, a, b)));

function drawn(L: Level, answer: Paths): Paths {
  let paths = empty(L);
  for (const path of answer) {
    const stroke = begin(L, paths, at(path, 0));
    assert.ok(stroke);
    for (const cell of path.slice(1)) assert.ok(reach(L, stroke, cell));
    paths = tidy(shown(L, stroke));
  }
  return paths;
}

void test('every level has one solution and it can be drawn', () => {
  const seen = new Set<string>();
  for (const n of LEVELS) {
    const L = parse(generator.make(n));
    seen.add(write(L));
    const { count, sure } = new Solver(L).count();
    assert.ok(sure && count === 1, `level ${n}`);
    const answer = solution(L);
    assert.ok(answer);
    assert.ok(
      answer.every((p) => p.length >= 3 && simple(L, p)),
      `level ${n}`,
    );
    assert.ok(isWon(L, drawn(L, answer)), `level ${n}`);
    assert.ok(L.size >= 4 && L.size <= 8 && L.dots.length <= 10, `level ${n}`);
    assert.equal(L.walls.length > 0, walledLevel(n), `level ${n}`);
  }
  assert.ok(seen.size > LEVELS.length - 5, `${seen.size} different levels`);
});

void test('levels are near the wanted rating and the same twice', () => {
  let off = 0;
  const some = LEVELS.filter((n) => n % 3 === 0);
  for (const n of some) {
    const { level, rating } = generator.best(n);
    off += Math.abs(rating - generator.wanted(n)) / some.length;
    assert.equal(level, generator.make(n));
  }
  assert.ok(off < 0.6, `off by ${off}`);
});

const small = parse('4;0-3,4-12,5-15;');

void test('drawing over a line cuts it and backing off gives it back', () => {
  const across = begin(small, empty(small), 0);
  assert.ok(across);
  for (const cell of [1, 2, 3]) reach(small, across, cell);
  const paths = tidy(shown(small, across));
  assert.deepEqual(paths[0], [0, 1, 2, 3]);
  const down = begin(small, paths, 5);
  assert.ok(down);
  reach(small, down, 1);
  assert.deepEqual(shown(small, down)[0], [3, 2]);
  reach(small, down, 5);
  assert.deepEqual(shown(small, down)[0], [0, 1, 2, 3]);
});

void test('a line stops at its twin, at other dots and at walls', () => {
  const L = parse('4;0-2,4-12,5-15;1-5');
  const stroke = begin(L, empty(L), 0);
  assert.ok(stroke);
  assert.ok(reach(L, stroke, 1));
  assert.ok(!reach(L, stroke, 5));
  assert.ok(reach(L, stroke, 2));
  assert.ok(!reach(L, stroke, 3));
  assert.ok(!reach(L, stroke, 4) || at(shown(L, stroke), 0).at(-1) === 2);
});

void test('a fast finger fills the squares in between', () => {
  const stroke = begin(small, empty(small), 0);
  assert.ok(stroke);
  assert.ok(reach(small, stroke, 3));
  assert.deepEqual(stroke.path, [0, 1, 2, 3]);
});

void test('a saved position is checked', () => {
  const paths = [[0, 1], [], []];
  assert.deepEqual(read(small, { paths, past: [] }), { paths, past: [] });
  for (const bad of [
    null,
    { paths: [[1], [], []], past: [] },
    { paths: [[0, 2], [], []], past: [] },
    { paths: [[0, 1], [4, 0], []], past: [] },
    { paths: [[0], []], past: [] },
    { paths, past: [1] },
  ])
    assert.equal(read(small, bad), null);
});

void test('the hint repairs a wrong line first', () => {
  const answer = [[0], [4, 8], [5]];
  assert.equal(nextHint([[], [4, 0], []], answer), 1);
  assert.deepEqual(lay(small, [[0, 1], [4, 0], []], 1, [4, 8])[1], [4, 8]);
});
