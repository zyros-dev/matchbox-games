import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS } from '../src/games/dungeon/levels.ts';
import { cleared, play } from '../src/games/dungeon/rules.ts';
import { begin, read } from '../src/games/dungeon/save.ts';
import { nextMove, solveRoom } from '../src/games/dungeon/solver.ts';
import { at } from '../src/lib/util.ts';

/** Play the hint moves to the end. */
function solution(level: number): string[] {
  const { room, turns, best } = begin(level);
  const solved = solveRoom(room, room.start, turns);
  if (!solved) assert.fail(`level ${level}: too large to search`);
  const moves: string[] = [];
  let now = room.start;
  while (!cleared(now)) {
    const a = nextMove(solved, now, turns - moves.length);
    if (a === null) assert.fail(`level ${level}: no way to win`);
    moves.push(a);
    now = play(room, now, a);
  }
  assert.equal(moves.length, best, `level ${level}: fewest turns`);
  return moves;
}

void test('every level can be cleared in the fewest turns it states', () => {
  assert.equal(LEVELS.length, 48);
  for (let level = 1; level <= LEVELS.length; level++) solution(level);
});

void test('a saved position reads back unchanged', () => {
  for (let level = 1; level <= LEVELS.length; level++) {
    const m = solution(level);
    const half = { m: m.slice(0, Math.ceil(m.length / 2)) };
    const position = read(JSON.parse(JSON.stringify(half)), level);
    assert.deepEqual(position?.moves, half.m, `level ${level}`);
    assert.equal(position.past.length, half.m.length + 1);
  }
  assert.deepEqual(read({ m: [] }, 1)?.moves, []);
});

void test('damaged saves give null', () => {
  const { turns } = begin(1);
  const bad: unknown[] = [null, 3, 'w', [], {}, { m: 'w' }, { m: [1] }, { m: ['x'] }, { m: ['g9'] }, { m: ['n0'] }];
  bad.push({ m: Array.from({ length: turns + 1 }, () => 'w') });
  for (const v of bad) assert.equal(read(v, 1), null, JSON.stringify(v));
  assert.equal(at(begin(1).past, 0).down, false);
});
