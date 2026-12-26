import assert from 'node:assert/strict';
import { test } from 'node:test';
import { effort } from '../src/games/ants/player.ts';
import { finish, hint, solve } from '../src/games/ants/solver.ts';
import { generator, SCALE } from '../src/games/ants/generate.ts';
import { LEVELS } from '../src/games/ants/levels.ts';
import {
  allowed,
  fill,
  fresh,
  isWon,
  parse,
  posted,
  readLevel,
  step,
  used,
  type Level,
  readState,
} from '../src/games/ants/rules.ts';
import { at } from '../src/lib/util.ts';

function play(L: Level): number[][] {
  let par = fresh(L);
  const seen = [par];
  for (let turn = 0; turn < 30 && !isWon(L, par); turn++) {
    const h = hint(L, par);
    assert.ok(h, 'there is a hint');
    if (h.kind === 'fill') par = fill(L, par, h.square).par;
    else {
      let pen = at(h.path, 0);
      for (const c of h.path.slice(1)) {
        const s = step(L, par, pen, c);
        if (s.kind !== 'dug') assert.fail(`a hint walks into ${s.kind}`);
        ({ par, pen } = s);
        if (isWon(L, par)) break;
      }
    }
    seen.push(par);
  }
  return seen;
}

void test('there are 48 levels and each can be won with the digs given', () => {
  assert.equal(LEVELS.length, 48);
  for (let level = 1; level <= LEVELS.length; level++) {
    const L = parse(level);
    const last = play(L).at(-1);
    assert.ok(last && isWon(L, last), `level ${level}`);
    assert.ok(used(L, last) <= allowed(L, last), `level ${level}`);
  }
});

void test('from level 7 on the digs given are the fewest that work', () => {
  for (let level = 7; level <= LEVELS.length; level++) {
    const L = parse(level);
    const plan = finish(
      L,
      fresh(L).map((p) => p >= 0),
    );
    assert.equal(plan?.cost, L.digs, `level ${level}`);
  }
});

void test('a hint fills in a tunnel that wastes digs', () => {
  const L = parse(2);
  let par = fresh(L);
  let pen = L.nest;
  for (const c of [13, 18, 23, 22, 21, 20, 15, 10]) {
    const s = step(L, par, pen, c);
    if (s.kind === 'dug') ({ par, pen } = s);
  }
  assert.ok(!isWon(L, par));
  assert.equal(hint(L, par)?.kind, 'fill');
});

void test('red ants guard their squares until the soldiers are reached', () => {
  const L = parse(25);
  const guarded = L.guard.findIndex(Boolean);
  const beside = at(L.nb, guarded).find((i) => !L.guard[i]) ?? -1;
  const par = fresh(L);
  par[beside] = L.nest;
  assert.deepEqual(step(L, par, beside, guarded), { kind: 'blocked', why: 'guard' });
  assert.ok(!posted(L, par));
});

void test('positions read back unchanged', () => {
  for (let level = 1; level <= LEVELS.length; level++) {
    const L = parse(level);
    const seen = play(L);
    const state = { par: at(seen, seen.length - 1), past: seen.slice(0, -1) };
    assert.deepEqual(readState(JSON.parse(JSON.stringify(state)), L), state, `level ${level}`);
    assert.deepEqual(readState({ par: state.par }, L), { par: state.par, past: [] });
  }
});

void test('damaged saves give null', () => {
  const L = parse(5);
  const par = fresh(L);
  const loop = [...par];
  const [a, b] = [0, 1];
  loop[a] = b;
  loop[b] = a;
  const stone = [...par];
  stone[L.kind.indexOf('#')] = L.nest;
  for (const bad of [
    null,
    7,
    'x',
    {},
    { par: 'x' },
    { par: par.slice(1) },
    { par: par.map(() => -1) },
    { par: par.map((p) => p + 0.5) },
    { par: loop },
    { par: stone },
    { par, past: 'x' },
    { par, past: [[1, 2]] },
  ])
    assert.equal(readState(bad, L), undefined, JSON.stringify(bad));
});

const SOME = [...Array.from({ length: 40 }, (_, i) => 49 + i), 777, 2001, 12345];

void test('levels made on the phone are won with exactly the digs given and near the wanted rating', () => {
  const seen = new Set<string>();
  let off = 0;
  for (const n of SOME) {
    const { level, rating } = generator.best(n);
    const distance = Math.abs(rating - generator.wanted(n));
    seen.add(JSON.stringify(level));
    off += distance / SOME.length;
    assert.ok(distance < 1, `level ${n} is rated ${rating}`);
    const L = readLevel(level);
    const last = play(L).at(-1);
    assert.ok(last && isWon(L, last), `level ${n}`);
    assert.equal(used(L, last), allowed(L, last), `level ${n}`);
    assert.deepEqual(readState({ par: last }, L), { par: last, past: [] }, `level ${n}`);
  }
  assert.ok(off < 0.3, `mean distance ${off}`);
  assert.equal(seen.size, SOME.length, 'no level appears twice');
});

void test('the same number always gives the same level', () => {
  for (const n of [49, 60, 2001]) assert.deepEqual(generator.make(n), generator.make(n));
});

void test('the quick solver finds the fewest digs, and the rating climbs with the first levels', () => {
  const ratings = LEVELS.map((layout, i) => {
    const L = readLevel(layout);
    if (i >= 6) assert.equal(solve(L)?.cost, L.digs, `level ${i + 1}`);
    return effort(L, L.digs)(40) * SCALE;
  });
  const mean = (from: number, many: number): number =>
    ratings.slice(from, from + many).reduce((sum, r) => sum + r / many, 0);
  const means = [0, 12, 24, 36].map((from) => mean(from, 12));
  means.forEach((m, i) => {
    assert.ok(i === 0 || m > at(means, i - 1), means.join());
  });
  assert.ok(at(ratings, 0) < 0.5 && mean(43, 5) > 6.5, means.join());
});
