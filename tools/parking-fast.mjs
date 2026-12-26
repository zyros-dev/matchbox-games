// Every position of a Parking jam board at once, for tools/make-parking.mjs. The same moves as the game's rules, with
// vehicles as bit masks: a few hundred times faster than asking the rules move by move. The test proves every level
// again with the game's own rules.
//
// A board is { cars: [{ taxi, len, hor, line, low }], walls: [cell] } and a position has one place for each vehicle,
// 0 to 4, or 5 for a taxi that drove out. `low` says that a taxi's gate is on the left or the top.

const GONE = 5;

/** The cells of every vehicle at every place, as two masks of 18 cells. */
function shapes({ cars, walls }) {
  const n = cars.length;
  const low = new Int32Array(n * 6);
  const high = new Int32Array(n * 6);
  cars.forEach((c, i) => {
    for (let p = 0; p <= 6 - c.len; p++)
      for (let j = 0; j < c.len; j++) {
        const cell = c.hor ? c.line * 6 + p + j : (p + j) * 6 + c.line;
        if (cell < 18) low[i * 6 + p] |= 1 << cell;
        else high[i * 6 + p] |= 1 << (cell - 18);
      }
  });
  let treesLow = 0;
  let treesHigh = 0;
  for (const cell of walls) {
    if (cell < 18) treesLow |= 1 << cell;
    else treesHigh |= 1 << (cell - 18);
  }
  return { low, high, treesLow, treesHigh };
}

/** Calls visit(vehicle, new place, new key) for every move from a position. */
function mover(board) {
  const { cars } = board;
  const n = cars.length;
  const { low, high, treesLow, treesHigh } = shapes(board);
  const power = cars.map((_, i) => 6 ** i);
  const at = new Int32Array(n);
  return {
    power,
    moves(key, visit) {
      let rest = key;
      let a = treesLow;
      let b = treesHigh;
      for (let i = 0; i < n; i++) {
        const p = rest % 6;
        rest = (rest - p) / 6;
        at[i] = p;
        if (p !== GONE) {
          a |= low[i * 6 + p];
          b |= high[i * 6 + p];
        }
      }
      for (let i = 0; i < n; i++) {
        const p = at[i];
        if (p === GONE) continue;
        const c = cars[i];
        const x = a ^ low[i * 6 + p];
        const y = b ^ high[i * 6 + p];
        const end = 6 - c.len;
        for (let dir = -1; dir <= 1; dir += 2)
          for (let q = p + dir; q >= 0 && q <= end && !(x & low[i * 6 + q]) && !(y & high[i * 6 + q]); q += dir) {
            const to = c.taxi && q === (c.low ? 0 : end) ? GONE : q;
            visit(i, to, key + (to - p) * power[i]);
          }
      }
    },
  };
}

const keyOf = (places) => places.reduce((s, p, i) => s + p * 6 ** i, 0);

/** The shortest way out from these places, as [vehicle, new place], or null. Stops after `limit` positions. */
export function solve(board, places, limit = 600000) {
  const { moves } = mover(board);
  const taxis = board.cars.flatMap((c, i) => (c.taxi ? [6 ** i] : []));
  const won = (k) => taxis.every((p) => Math.floor(k / p) % 6 === GONE);
  const start = keyOf(places);
  if (won(start)) return [];
  const from = new Map([[start, null]]);
  const queue = [start];
  for (let h = 0; h < queue.length && from.size < limit; h++) {
    const k = queue[h];
    let goal = null;
    moves(k, (i, to, m) => {
      if (from.has(m)) return;
      from.set(m, [k, i, to]);
      queue.push(m);
      if (goal === null && to === GONE && won(m)) goal = m;
    });
    if (goal !== null) {
      const path = [];
      for (let f = from.get(goal); f; f = from.get(f[0])) path.push([f[1], f[2]]);
      return path.reverse();
    }
  }
  return null;
}

/**
 * Room for one walk through a board, used again for every board: much quicker than a Map that grows each time.
 * A position is kept as two numbers, its first ten places and the rest, with its places and taken cells, so that
 * none has to be worked out again.
 */
const MOST = 30001;
const SLOTS = 1 << 17;
const room = {
  front: new Int32Array(MOST),
  rest: new Int32Array(MOST),
  places: new Uint8Array(MOST * 20),
  low: new Int32Array(MOST),
  high: new Int32Array(MOST),
  /** A position's id plus one, found by a hash of its two numbers. */
  slots: new Int32Array(SLOTS),
  first: new Int32Array(MOST + 1),
  next: new Int32Array(MOST * 80),
  car: new Uint8Array(MOST * 80),
  exit: new Int32Array(MOST),
  free: new Uint8Array(MOST),
  won: new Uint8Array(MOST),
};

const SPLIT = 10;

const slotOf = (a, b) => {
  const { front, rest, slots } = room;
  let s = (Math.imul(a, -1640531535) ^ Math.imul(b, 374761393)) >>> 15;
  while (slots[s] && (front[slots[s] - 1] !== a || rest[slots[s] - 1] !== b)) s = (s + 1) & (SLOTS - 1);
  return s;
};

/**
 * Every position that can be reached from these places, and how far each is from a win (-1: never). Null when there
 * are more than `limit`. The answer is only good until the next call.
 */
export function explore(board, start, limit) {
  const { cars } = board;
  const n = cars.length;
  const masks = shapes(board);
  const { low: maskLow, high: maskHigh } = masks;
  const { front, rest, places, low, high, slots, first, next, car, exit, free, won } = room;
  const power = Int32Array.from(cars, (_, i) => 6 ** (i % SPLIT));
  const length = Int32Array.from(cars, (c) => c.len);
  const gates = Int32Array.from(cars, (c) => (c.taxi ? (c.low ? 0 : 6 - c.len) : -1));
  const inside = cars.flatMap((c, i) => (c.taxi ? [i] : []));
  slots.fill(0);
  let size = 1;
  let edges = 0;
  front[0] = keyOf(start.slice(0, SPLIT));
  rest[0] = keyOf(start.slice(SPLIT));
  places.set(start, 0);
  low[0] = start.reduce((m, p, i) => (p === GONE ? m : m | maskLow[i * 6 + p]), masks.treesLow);
  high[0] = start.reduce((m, p, i) => (p === GONE ? m : m | maskHigh[i * 6 + p]), masks.treesHigh);
  slots[slotOf(front[0], rest[0])] = 1;
  first[0] = 0;
  for (let h = 0; h < size; h++) {
    let out = -1;
    let over = 1;
    for (const i of inside) if (places[h * n + i] !== GONE) over = 0;
    won[h] = over;
    if (!over)
      for (let i = 0; i < n; i++) {
        const p = places[h * n + i];
        if (p === GONE) continue;
        const x = low[h] ^ maskLow[i * 6 + p];
        const y = high[h] ^ maskHigh[i * 6 + p];
        const end = 6 - length[i];
        const gate = gates[i];
        for (let dir = -1; dir <= 1; dir += 2)
          for (let q = p + dir; q >= 0 && q <= end; q += dir) {
            const at = i * 6 + q;
            if (x & maskLow[at] || y & maskHigh[at]) break;
            const to = q === gate ? GONE : q;
            const a = i < SPLIT ? front[h] + (to - p) * power[i] : front[h];
            const b = i < SPLIT ? rest[h] : rest[h] + (to - p) * power[i];
            const s = slotOf(a, b);
            if (!slots[s]) {
              if (size >= limit) return null;
              front[size] = a;
              rest[size] = b;
              for (let k = 0; k < n; k++) places[size * n + k] = places[h * n + k];
              places[size * n + i] = to;
              low[size] = to === GONE ? x : x | maskLow[at];
              high[size] = to === GONE ? y : y | maskHigh[at];
              slots[s] = ++size;
            }
            if (to === GONE && out < 0) out = edges;
            next[edges] = slots[s] - 1;
            car[edges++] = i;
          }
      }
    exit[h] = out;
    free[h] = out >= 0 ? 1 : 0;
    first[h + 1] = edges;
  }
  // Backwards from every win.
  const count = new Int32Array(size + 1);
  for (let e = 0; e < edges; e++) count[next[e] + 1]++;
  for (let i = 0; i < size; i++) count[i + 1] += count[i];
  const fill = count.slice();
  const back = new Int32Array(edges);
  for (let h = 0; h < size; h++) for (let e = first[h]; e < first[h + 1]; e++) back[fill[next[e]]++] = h;
  const far = new Int32Array(size).fill(-1);
  const queue = new Int32Array(size);
  let tail = 0;
  for (let h = 0; h < size; h++)
    if (won[h]) {
      far[h] = 0;
      queue[tail++] = h;
    }
  for (let q = 0; q < tail; q++) {
    const h = queue[q];
    for (let e = count[h]; e < count[h + 1]; e++)
      if (far[back[e]] < 0) {
        far[back[e]] = far[h] + 1;
        queue[tail++] = back[e];
      }
  }
  return { size, places, first, next, car, exit, free, far };
}

/**
 * The simulated player. It drives a taxi out as soon as it can and otherwise slides some vehicle somewhere, but not
 * the one it has just moved. Gives the average number of moves from `start`.
 */
export function wander(graph, start, runs, random) {
  const { first, next, car, exit, far } = graph;
  // Millions of picks: its own generator, started from the level's, is several times quicker.
  let seed = random.int(1 << 30) + 1;
  let total = 0;
  for (let run = 0; run < runs; run++) {
    let at = start;
    let last = -1;
    let moves = 0;
    while (far[at] !== 0 && moves < 100000) {
      let e = exit[at];
      if (e < 0) {
        const from = first[at];
        const size = first[at + 1] - from;
        // The moves of one vehicle lie together, so this tells when there is no other one to move.
        const only = car[from] === last && car[from + size - 1] === last;
        do {
          seed ^= seed << 13;
          seed ^= seed >>> 17;
          seed ^= seed << 5;
          e = from + ((seed >>> 0) % size);
        } while (car[e] === last && !only);
      }
      last = car[e];
      at = next[e];
      moves++;
    }
    total += moves;
  }
  return total / runs;
}

/**
 * How hard a start is, on the scale of the first levels: half from the simulated player, half from the fewest moves.
 * The first level comes out at 0 and the last five of the first sixty at 7 on average.
 */
export const ratingOf = (moves, par) => ((Math.log2(moves) + 2 * Math.log2(par)) / 2 - 1.71) * 0.74;
