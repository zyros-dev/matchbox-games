// Make the generated Number merge levels: node tools/make-numbermerge.mjs [to]
// For each level it draws marbles and stamps from seed 42, works out the exact chance of every board that random legal
// play can end on, and asks for one of those boards whose chance fits the wanted difficulty.
import { LEVELS } from '../src/games/numbermerge/levels.ts';
import { calc, OPS } from '../src/games/numbermerge/rules.ts';
import { heat, seedOf } from '../src/lib/endless.ts';
import { rng } from '../src/lib/rng.ts';
import { run } from './make.mjs';

const FIRST = LEVELS.length;
/** The stored difficulty is log2(1/p). The last five first levels average 12, and that is a rating of 7. */
const SCALE = 7 / 12;
const CLOSE = 0.1;
const TRIES = 80;
/** Wanted numbers stay in the range of the first levels, and mostly in the lower part of it. */
const HIGH = 89;
const USUAL = 50;
/** Some way to win never makes a number above this. */
const BIG = 150;

/** Between 3 and 7 (owner). */
const wanted = (level) => 3 + heat(level, FIRST) * 4;

/** Every ten levels bring another mix of stamps, with at most two of take away, multiply and divide. */
const MIXES = ['+-*', '+-/', '+*/', '+*', '+-*', '+-', '+*/', '+-/'];

/** Marbles and stamps, as on the first levels. */
const shapes = (goal) => {
  if (goal < 3.8) return ['53', '54', '54', '64'];
  if (goal < 5) return ['54', '64', '64', '74'];
  if (goal < 6) return ['64', '65', '74', '65'];
  return ['65', '75', '75', '74'];
};

const byNumber = (a, b) => a - b;
const nameOf = (marbles, stamps, goals) =>
  [[...marbles].sort(byNumber), [...stamps].sort(), [...goals].sort(byNumber)].join(';');
const taken = new Set(LEVELS.map(([m, s, w]) => nameOf(m.split(' ').map(Number), [...s], w.split(' ').map(Number))));

/** Every board that uses all the stamps, with the chance that random legal play ends on it. */
export function ends(marbles, stamps) {
  const count = OPS.map((op) => stamps.filter((s) => s === op).length);
  let layer = new Map([['', { list: [...marbles].sort(byNumber), count, p: 1 }]]);
  for (let step = 0; step < stamps.length; step++) {
    const next = new Map();
    for (const { list, count: left, p } of layer.values()) {
      const moves = [];
      for (let o = 0; o < 4; o++) {
        if (!left[o]) continue;
        for (let i = 1; i < list.length; i++)
          for (let j = 0; j < i; j++) {
            const v = calc(OPS[o], list[i], list[j]);
            if (v) moves.push([o, i, j, v]);
          }
      }
      for (const [o, i, j, v] of moves) {
        const made = list.filter((_, z) => z !== i && z !== j);
        const place = made.findIndex((u) => u >= v);
        made.splice(place < 0 ? made.length : place, 0, v);
        const rest = left.slice();
        rest[o]--;
        const key = `${made.join()}|${rest.join('')}`;
        const seen = next.get(key);
        if (seen) seen.p += p / moves.length;
        else next.set(key, { list: made, count: rest, p: p / moves.length });
      }
    }
    layer = next;
  }
  return [...layer.values()];
}

/** Whether the board can be reached without any big number on the way. */
function gently(marbles, stamps, goals) {
  const target = [...goals].sort(byNumber).join();
  const dead = new Set();
  const walk = (list, left) => {
    if (!left.length) return [...list].sort(byNumber).join() === target;
    const key = `${[...list].sort(byNumber).join()}|${left.join('')}`;
    if (dead.has(key)) return false;
    dead.add(key);
    return left.some((op, q) => {
      const rest = left.filter((_, z) => z !== q);
      return list.some((a, i) =>
        list.some((b, j) => {
          if (j >= i) return false;
          const v = calc(op, a, b);
          return v > 0 && v <= BIG && walk([...list.filter((_, z) => z !== i && z !== j), v], rest);
        }),
      );
    });
  };
  return walk(marbles, stamps);
}

/** One of each stamp of the mix, then more of them, in the order + - * /. */
function stampsFor(random, mix, count) {
  const out = random.shuffle([...mix]).slice(0, count);
  while (out.length < count) out.push(random() < 0.4 ? '+' : random.pick([...mix]));
  return out.sort((a, b) => OPS.indexOf(a) - OPS.indexOf(b));
}

/** Numbers from 2 up, at most one of them twice. */
function marblesFor(random, count, top) {
  const out = [];
  while (out.length < count) {
    const v = 2 + random.int(top - 1);
    if (!out.includes(v) || new Set(out).size === out.length) out.push(v);
  }
  return out;
}

const pack = (marbles, stamps, goals) =>
  `${stamps.join('')}${marbles.map((v) => v.toString(36)).join('')}.${goals.map((v) => v.toString(36)).join('.')}`;

function choose(level) {
  const goal = wanted(level);
  const mix = MIXES[Math.floor((level - FIRST - 1) / 10) % MIXES.length];
  let best = null;
  for (let k = 0; !best || (best.off > CLOSE && k < TRIES); k++) {
    const random = rng(seedOf(level, k));
    const [count, used] = [...random.pick(shapes(goal))].map(Number);
    const stamps = stampsFor(random, mix, used);
    const marbles = marblesFor(random, count, 9 + random.int(goal < 5 ? 7 : 12));
    const boards = [];
    for (const { list, p } of ends(marbles, stamps)) {
      if (list.some((v) => v < 2 || v > HIGH || marbles.includes(v)) || new Set(list).size < list.length) continue;
      const rating = -Math.log2(p) * SCALE;
      const off = Math.abs(rating - goal);
      if (off <= CLOSE || !best || off < best.off) boards.push({ list, rating, off });
    }
    const near = boards.filter((b) => b.off <= CLOSE);
    const small = near.filter((b) => b.list.every((v) => v <= USUAL));
    const order = near.length
      ? random.shuffle(small.length && random() < 0.85 ? small : near)
      : boards.sort((a, b) => a.off - b.off);
    for (const { list, rating, off } of order) {
      if (best && off >= best.off) break;
      if (taken.has(nameOf(marbles, stamps, list)) || !gently(marbles, stamps, list)) continue;
      best = { off, rating, line: pack(marbles, stamps, random.shuffle(list)) };
      break;
    }
  }
  return { line: best.line, rating: best.rating, wanted: goal };
}

await run(import.meta.url, {
  id: 'numbermerge',
  first: FIRST,
  about: 'the stamps, the marbles in base 36, then a dot before each wanted number in base 36',
  choose,
});
