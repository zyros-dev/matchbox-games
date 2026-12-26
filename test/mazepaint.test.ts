import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARROW_FROM, TURN_FROM, generator, specialsOf } from '../src/games/mazepaint/generate.ts';
import {
  DIRS,
  floorOf,
  graphOf,
  neverStuck,
  replay,
  slide,
  type Dir,
  type Level,
  type Maze,
} from '../src/games/mazepaint/rules.ts';
import { read, write } from '../src/games/mazepaint/save.ts';
import { Solver } from '../src/games/mazepaint/solver.ts';
import { rng } from '../src/lib/rng.ts';

const maze = (rows: readonly string[], start = 0): Maze => ({
  w: rows[0]?.length ?? 0,
  h: rows.length,
  cells: rows.join(''),
  start,
});

const numbers = [
  ...Array.from({ length: 190 }, (_, i) => i + 1),
  500,
  777,
  1234,
  2000,
  3456,
  5678,
  9000,
  12345,
  40000,
  99999,
];
const made = new Map<number, Level>(numbers.map((n) => [n, generator.make(n)]));

void test('the ball rolls to the wall, bumpers bend it and arrows let it in one way', () => {
  assert.deepEqual(slide(maze(['...#']), 0, 1), { path: [1, 2], end: 2 });
  assert.equal(slide(maze(['...#']), 0, 3), null);
  assert.equal(slide(maze(['..\\', '##.', '##.']), 0, 1)?.end, 8);
  assert.equal(slide(maze(['/..', '.##']), 2, 3)?.end, 3);
  assert.equal(slide(maze(['.>.']), 0, 1)?.end, 2);
  assert.equal(slide(maze(['.>.']), 2, 3), null);
});

void test('a maze where the ball could get stuck is refused', () => {
  assert.equal(neverStuck(maze(['...', '#.#'])), false);
  assert.equal(neverStuck(maze(['...', '##.'])), true);
});

void test('every level can be painted by the solver and never gets the ball stuck', () => {
  for (const [n, level] of made) {
    const graph = graphOf(level);
    assert.ok(neverStuck(level, graph), `level ${n}`);
    const start = replay(level, []);
    assert.ok(start);
    const dirs = new Solver(level, graph).solve(start);
    assert.ok(dirs && dirs.length <= level.par + 2, `level ${n}: ${dirs?.length} moves, par ${level.par}`);
    assert.equal(replay(level, dirs)?.painted.size, floorOf(level).length, `level ${n}`);
  }
});

void test('after any moves the maze can still be finished', () => {
  for (const [n, level] of made) {
    if (n % 7) continue;
    const solver = new Solver(level, graphOf(level));
    const random = rng(n);
    const walked: Dir[] = [];
    let here = level.start;
    for (let k = 0; k < 60; k++) {
      const dir = random.pick(DIRS.filter((d) => slide(level, here, d)));
      here = slide(level, here, dir)?.end ?? here;
      walked.push(dir);
    }
    const position = replay(level, walked);
    assert.ok(position);
    assert.ok(solver.solve(position), `level ${n}`);
  }
});

void test('levels are the same every time, start tiny and bring rules late', () => {
  for (const n of [1, 17, 40, 123]) assert.deepEqual(generator.make(n), made.get(n));
  for (const n of [1, 2, 3]) assert.ok((made.get(n)?.par ?? 99) <= 4, `level ${n}`);
  for (const [n, level] of made) {
    const specials = specialsOf(n);
    assert.equal(/[/\\]/.test(level.cells), specials.includes('turn'), `bumpers on ${n}`);
    assert.equal(/[<>^v]/.test(level.cells), specials.includes('arrow'), `arrows on ${n}`);
  }
  assert.deepEqual(specialsOf(TURN_FROM - 1), []);
  assert.ok(!specialsOf(ARROW_FROM - 1).includes('arrow'));
});

void test('saved moves are checked', () => {
  const level = maze(['...', '##.']);
  assert.deepEqual(read(write([1, 2]), level), [1, 2]);
  assert.equal(read({ moves: 'L' }, level), null);
  assert.equal(read({ moves: 'x' }, level), null);
  assert.equal(read({ moves: 3 }, level), null);
  assert.equal(read(null, level), null);
});
