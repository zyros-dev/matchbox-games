// Make the generated Parking jam levels: node tools/make-parking.mjs [to]
// For each level it parks boards at random from seed 42, walks through every position that can be reached from each,
// and starts the level from the position that comes closest to the wanted difficulty. A far position is a hard level.
// It writes endless.ts, the ratings and, for the test, a shortest solution of every level.
import { writeFileSync } from 'node:fs';
import { isMainThread } from 'node:worker_threads';
import { heat, seedOf } from '../src/lib/endless.ts';
import { rng } from '../src/lib/rng.ts';
import { LEVELS, unpack } from '../src/games/parking/levels.ts';
import { fresh, parse } from '../src/games/parking/rules.ts';
import { run } from './make.mjs';
import { explore, ratingOf, solve, wander } from './parking-fast.mjs';

const FIRST = LEVELS.length;
/** Boards with more positions are left out, so that a hint stays quick on a phone. */
const LIMIT = 20000;
/** How close to the wanted rating is close enough, and how many boards to try for it. */
const CLOSE = 0.15;
const FAR = 0.3;
const BOARDS = 30;
const MOST = 1200;

const wanted = (level) => 3 + heat(level, FIRST) * 4;

/** Every ten levels bring another mix: with or without trees, with one taxi or more. */
function planOf(level, random) {
  const hot = heat(level, FIRST);
  const kind = Math.floor((level - FIRST - 1) / 10) % 4;
  // The hardest boards need their room for cars: fewer trees there, and no third taxi.
  const taxis = kind >= 2 ? (hot > 0.5 && hot < 0.85 && random() < 0.5 ? 3 : 2) : 1;
  const trees = kind % 2 && hot < 0.85 ? (hot > 0.6 ? 1 : 1 + random.int(2)) : 0;
  const cars = (hot < 0.2 ? 5 : hot < 0.45 ? 7 : hot < 0.7 ? 9 : 10) + random.int(hot < 0.7 ? 3 : 2);
  return { taxis, trees, cars, long: hot > 0.6 ? 2 + random.int(3) : 1 + random.int(4) };
}

/**
 * A random board with its vehicles anywhere, or null if they do not fit. With `old`, that board again with one or two
 * of its vehicles parked somewhere else: a good way from a hard board to a harder one.
 */
function lay(plan, random, old) {
  const taken = new Set();
  const lanes = new Set();
  const cars = [];
  const places = [];
  const walls = [];
  const cellsOf = (c, p) => Array.from({ length: c.len }, (_, j) => (c.hor ? c.line * 6 + p + j : (p + j) * 6 + c.line));
  const park = (c, p) => {
    const cells = cellsOf(c, p);
    if (cells.some((k) => taken.has(k))) return false;
    for (const k of cells) taken.add(k);
    cars.push(c);
    places.push(p);
    return true;
  };
  if (old) {
    const others = old.cars.flatMap((c, i) => (c.taxi ? [] : [i]));
    const lifted = new Set([random.pick(others), random() < 0.5 ? random.pick(others) : -1]);
    for (const w of old.walls) {
      taken.add(w);
      walls.push(w);
    }
    old.cars.forEach((c, i) => {
      if (lifted.has(i)) return;
      park(c, old.places[i]);
      if (c.taxi) lanes.add(`${c.hor}${c.line}`);
    });
  }
  for (let tries = 0; cars.length < plan.taxis; tries++) {
    if (tries > 100) return null;
    const c = { taxi: true, len: 2, hor: random() < 0.5, line: random.int(6), low: random() < 0.5 };
    const lane = `${c.hor}${c.line}`;
    if (!lanes.has(lane) && park(c, c.low ? 1 + random.int(4) : random.int(4))) lanes.add(lane);
  }
  /** The way from a taxi to its gate, where no tree may stand. */
  const way = new Set(
    cars.flatMap((c, i) =>
      Array.from({ length: c.low ? places[i] : 4 - places[i] }, (_, j) => {
        const k = c.low ? j : places[i] + 2 + j;
        return c.hor ? c.line * 6 + k : k * 6 + c.line;
      }),
    ),
  );
  for (let tries = 0; walls.length < plan.trees; tries++) {
    if (tries > 100) return null;
    const k = random.int(36);
    if (taken.has(k) || way.has(k)) continue;
    taken.add(k);
    walls.push(k);
  }
  let long = cars.filter((c) => c.len === 3).length;
  for (let tries = 0; cars.length < plan.taxis + plan.cars && tries < 300; tries++) {
    const len = long < plan.long && tries < 200 ? 3 : 2;
    const c = { taxi: false, len, hor: random() < 0.5, line: random.int(6), low: false };
    // Nothing may stand for ever in a taxi's lane.
    if (!lanes.has(`${c.hor}${c.line}`) && park(c, random.int(7 - len)) && len === 3) long++;
  }
  return cars.length < plan.taxis + plan.cars - 1 ? null : { cars, walls, places };
}

/** The board at another position, written the way levels.ts writes them, with the vehicles in reading order. */
function write({ cars, walls }, places, par) {
  const cellOf = (i) => (cars[i].hor ? cars[i].line * 6 + places[i] : places[i] * 6 + cars[i].line);
  const order = cars.map((_, i) => i).sort((a, b) => cellOf(a) - cellOf(b));
  const grid = Array(36).fill('.');
  for (const k of walls) grid[k] = '#';
  const gates = [];
  let others = 0;
  let taxis = 0;
  for (const i of order) {
    const c = cars[i];
    const letter = c.taxi ? 'XYZ'[taxis++] : 'abcdefghijklmnop'[others++];
    for (let j = 0; j < c.len; j++) grid[cellOf(i) + j * (c.hor ? 1 : 6)] = letter;
    if (c.taxi) gates.push(`${c.hor ? (c.low ? 'L' : 'R') : c.low ? 'T' : 'B'}${c.line}`);
  }
  return `${grid.join('')}|${gates.join(',')}|${par}`;
}

const boardOf = (L) => ({ cars: L.cars.map((c) => ({ ...c, low: c.gate?.low ?? false })), walls: L.walls });

/**
 * Take away every vehicle and tree that has no part: it does not move on the way out, and the level is no easier
 * without it. The fewest moves stay the same.
 */
function prune(board, places) {
  let now = { cars: board.cars, walls: board.walls, places };
  let path = solve(now, now.places);
  const par = path.length;
  const without = function* () {
    const moved = new Set(path.map(([i]) => i));
    for (const w of now.walls) yield { ...now, walls: now.walls.filter((v) => v !== w) };
    for (let i = 0; i < now.cars.length; i++)
      if (!moved.has(i))
        yield { walls: now.walls, cars: now.cars.filter((_, k) => k !== i), places: now.places.filter((_, k) => k !== i) };
  };
  for (let again = true; again; ) {
    again = false;
    for (const less of without()) {
      const shorter = solve(less, less.places);
      if (shorter?.length !== par) continue;
      now = less;
      path = shorter;
      again = true;
      break;
    }
  }
  return now;
}

/**
 * The positions with every taxi still inside and none free to go, grouped by how far they are from a win, nearest
 * first. Nearer than 4 moves is no level.
 */
function startsOf({ size, places, far, free }, n, inside) {
  const fits = new Int32Array(size);
  const count = new Int32Array(47);
  let found = 0;
  outer: for (let h = 0; h < size; h++) {
    const d = far[h];
    if (d < 4 || d > 45 || free[h]) continue;
    for (const i of inside) if (places[h * n + i] === 5) continue outer;
    count[d + 1]++;
    fits[found++] = h;
  }
  for (let d = 1; d < 47; d++) count[d] += count[d - 1];
  const sorted = new Int32Array(found);
  const at = count.slice();
  for (let k = 0; k < found; k++) sorted[at[far[fits[k]]]++] = fits[k];
  const groups = [];
  for (let d = 4; d <= 45; d++) if (count[d + 1] > count[d]) groups.push(sorted.subarray(count[d], count[d + 1]));
  return groups;
}

/** The code of one level: the fewest moves, then the 36 cells from a short list of what can begin in the next one. */
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function pack(text) {
  const [grid, gates, par] = text.split('|');
  const sides = gates.split(',');
  const done = new Set();
  let bits = '';
  for (let k = 0; k < 36; k++) {
    if (done.has(k)) continue;
    const c = grid[k];
    if (c === '.') bits += '0';
    else if (c === '#') bits += '1110';
    else {
      const hor = k % 6 < 5 && grid[k + 1] === c;
      let len = 0;
      for (let j = k; j < 36 && grid[j] === c && len < 3; j += hor ? 1 : 6) {
        done.add(j);
        len++;
      }
      if (c <= 'Z') bits += `1111${'LRTB'.indexOf(sides['XYZ'.indexOf(c)][0]).toString(2).padStart(2, '0')}`;
      else bits += len === 2 ? (hor ? '100' : '101') : hor ? '1100' : '1101';
    }
  }
  bits = bits.replace(/0+$/, '');
  let out = ABC[Number(par)];
  for (let i = 0; i < bits.length; i += 6) out += ABC[parseInt(bits.slice(i, i + 6).padEnd(6, '0'), 2)];
  return out;
}

function choose(level) {
  const goal = wanted(level);
  const plan = planOf(level, rng(seedOf(level, 0)));
  let best = null;
  /** The hardest board so far, up to the wanted rating. */
  let top = null;
  for (let k = 0; k < MOST; k++) {
    // The longer it takes, the less exact the fit has to be.
    if (best && (best.off <= CLOSE || (k >= BOARDS && best.off <= FAR) || (k >= 4 * BOARDS && best.off <= 0.5))) break;
    const random = rng(seedOf(level, k));
    // Where nothing fits for a long time, the lot is too full.
    const fit = best ? plan : { ...plan, cars: plan.cars - Math.floor(k / 200) };
    const laid = lay(fit, random, goal > 4.5 && k % 8 ? top?.board : undefined);
    if (!laid) continue;
    const graph = explore(laid, laid.places, LIMIT);
    if (!graph) continue;
    const n = laid.cars.length;
    const inside = laid.cars.flatMap((c, i) => (c.taxi ? [i] : []));
    const at = (h) => Array.from(graph.places.subarray(h * n, h * n + n));
    const starts = startsOf(graph, n, inside);
    // The rating rises with the distance, so look for the right distance by halves.
    let low = 0;
    let high = starts.length - 1;
    let close = null;
    while (low <= high) {
      const mid = (low + high) >> 1;
      const h = starts[mid][random.int(starts[mid].length)];
      const par = graph.far[h];
      // A quick look is enough to find the distance. What is kept gets a full rating.
      const rating = ratingOf(wander(graph, h, 12, random), par);
      const off = Math.abs(rating - goal);
      if (!close || off < close.off) close = { off, rating, h, par, places: at(h) };
      if (rating < goal) low = mid + 1;
      else high = mid - 1;
    }
    if (!close) continue;
    // Without what it does not need the board plays differently, so it is judged only after that is gone.
    const hope = Math.min(close.rating, goal);
    if (best && close.off >= best.off + 0.4 && (!top || hope < top.near)) continue;
    const lean = prune(laid, close.places);
    let rating;
    if (lean.cars.length + lean.walls.length < laid.cars.length + laid.walls.length) {
      const again = explore(lean, lean.places, LIMIT);
      if (!again) continue;
      rating = ratingOf(wander(again, 0, 40, random), close.par);
    } else rating = ratingOf(wander(graph, close.h, 40, random), close.par);
    // A board that has stopped getting harder is dropped for a new one.
    const near = Math.min(rating, goal);
    if (!top || near >= top.near || k - top.since > 80)
      top = { near, since: top && near === top.near ? top.since : k, board: lean };
    const off = Math.abs(rating - goal);
    if (!best || off < best.off) best = { off, rating, text: write(lean, lean.places, close.par) };
  }
  return { line: pack(best.text), rating: best.rating, wanted: goal };
}

await run(import.meta.url, { id: 'parking', first: FIRST, about: 'the fewest moves and the start, packed', choose });

// A shortest solution for every level, so that the test can replay them by the game's rules.
if (isMainThread) {
  // The file has just been written, so read it afresh and not as it was when this run began.
  const { MADE } = await import(new URL('../src/games/parking/endless.ts?new', import.meta.url));
  const lines = [];
  for (const line of MADE.split('\n')) {
    const L = parse(unpack(line));
    const path = solve(boardOf(L), fresh(L).pos);
    lines.push(path.map(([i, to]) => i.toString(36) + to).join(''));
  }
  writeFileSync(new URL('../test/parking-solutions.txt', import.meta.url), `${lines.join('\n')}\n`);
}
