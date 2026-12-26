import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS } from '../src/games/ants/levels.ts';
import {
  allowed,
  fill,
  finish,
  fresh,
  hint,
  isWon,
  parse,
  posted,
  step,
  used,
  type Level,
} from '../src/games/ants/rules.ts';
import { read } from '../src/games/ants/save.ts';
import { at } from '../src/lib/util.ts';

/** Follow hints until the level is won, keeping each position. */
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
    assert.deepEqual(read(JSON.parse(JSON.stringify(state)), L), state, `level ${level}`);
    assert.deepEqual(read({ par: state.par }, L), { par: state.par, past: [] });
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
    assert.equal(read(bad, L), null, JSON.stringify(bad));
});
