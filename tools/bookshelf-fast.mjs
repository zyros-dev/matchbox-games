// The simulated player that rates Bookshelf levels, and a solver, both working on typed arrays so that they are fast.
// The same answers as the game's rules and solver: a shelf counts zero exactly when its tags are satisfied.
import { rng } from '../src/lib/rng.ts';

const COLORS = 'rbgpi';

const TAGS = ['up', 'down', 'num', 'apart', 'ends', 'only', 'tog', 'each', 'hill', 'dip'];

/** How many places of a shelf are wrong for one tag, as a person would see it. h, c and n are the books in a row. */
function broken(tag, set, h, c, n, size) {
  let bad = 0;
  switch (tag) {
    case 0:
      for (let i = 1; i < size; i++) bad += h[i] < h[i - 1] ? 1 : 0;
      return bad;
    case 1:
      for (let i = 1; i < size; i++) bad += h[i] > h[i - 1] ? 1 : 0;
      return bad;
    case 2:
      for (let i = 1; i < size; i++) bad += n[i] < n[i - 1] ? 1 : 0;
      return bad;
    case 3:
      for (let i = 1; i < size; i++) bad += c[i] === c[i - 1] ? 1 : 0;
      return bad;
    case 4:
      return c[0] === c[size - 1] ? 0 : 1;
    case 5:
      for (let i = 0; i < size; i++) bad += (set >> c[i]) & 1 ? 0 : 1;
      return bad;
    case 6:
    case 7: {
      let seen = 0;
      for (let i = 0; i < size; i++) {
        const bit = 1 << c[i];
        if (seen & bit && (tag === 7 || c[i] !== c[i - 1])) bad++;
        seen |= bit;
      }
      return bad;
    }
    default: {
      // Climb then drop, or drop then climb: the best turning point.
      const way = tag === 8 ? 1 : -1;
      let least = 99;
      for (let p = 1; p < size - 1; p++) {
        let wrong = 0;
        let first = 1;
        let then = 1;
        for (let i = 1; i < size; i++) {
          const step = (h[i] - h[i - 1]) * (i <= p ? way : -way);
          if (step < 0) wrong++;
          else if (step > 0) {
            if (i <= p) first = 0;
            else then = 0;
          }
        }
        wrong += first + then;
        if (wrong < least) least = wrong;
      }
      return least;
    }
  }
}

export function board(level) {
  const count = level.books.length;
  const H = level.books.map((b) => b.h);
  const C = level.books.map((b) => COLORS.indexOf(b.c));
  const N = level.books.map((b) => b.n);
  const shelves = level.shelves.map((s) => ({
    at: s.at,
    size: s.size,
    tags: s.rules.map((r) => ({
      id: TAGS.indexOf(r.id),
      set: r.set.reduce((m, c) => m | (1 << COLORS.indexOf(c)), 0),
    })),
    h: new Array(s.size).fill(0),
    c: new Array(s.size).fill(0),
    n: new Array(s.size).fill(0),
  }));
  const home = shelves.flatMap((s, i) => new Array(s.size).fill(i));
  // Books that look alike get the same number.
  const look = Int16Array.from(H, (h, i) => h * 100 + C[i] * 10 + N[i]);
  const same = (a, b) => look[a] === look[b];

  const cost = (order, shelf) => {
    const s = shelves[shelf];
    for (let j = 0; j < s.size; j++) {
      const b = order[s.at + j];
      s.h[j] = H[b];
      s.c[j] = C[b];
      s.n[j] = N[b];
    }
    let bad = 0;
    for (const t of s.tags) bad += broken(t.id, t.set, s.h, s.c, s.n, s.size);
    return bad;
  };

  const free = [];
  for (let i = 0; i < count; i++) if (!level.books[i].fixed) free.push(i);
  const pairs = [];
  for (const a of free) for (const b of free) if (a < b) pairs.push([a, b]);

  return { count, shelves, home, look, same, cost, pairs };
}

/** How much a player prefers a swap that mends one more place. */
const EAGER = 7;
/**
 * A player who mostly makes sensible moves: swaps that mend places are far likelier than swaps that break them, and a
 * swap that wins is always taken. When the swaps run out the level starts again. Returns log2 of the average number of
 * swaps made for each win. It stops after `games` wins or `budget` swaps.
 */
export function rater(level) {
  const { shelves, home, look, cost, pairs } = board(level);
  const liking = Array.from({ length: 9 }, (_, i) => EAGER ** (4 - i));
  const seen = new Map();
  // The same rows come up over and over, so what each one costs is kept. A row's number is its books in base 19.
  const rows = shelves.map(() => new Map());
  const power = [1, 19, 361, 6859, 130321, 2476099];
  const place = shelves.flatMap((s) => Array.from({ length: s.size }, (_, j) => power[j]));
  const rowOf = (order, i) => {
    let key = 0;
    for (let j = 0; j < shelves[i].size; j++) key += order[shelves[i].at + j] * power[j];
    return key;
  };
  const price = (order, i, key) => {
    let bad = rows[i].get(key);
    if (bad === undefined) rows[i].set(key, (bad = cost(order, i)));
    return bad;
  };
  /** How likely each swap is from here, or the swap that wins. */
  const choose = (order, keys, now, last) => {
    let wrong = 0;
    for (const v of now) wrong += v;
    const sums = new Float64Array(pairs.length);
    let sum = 0;
    for (let p = 0; p < pairs.length; p++) {
      const a = pairs[p][0];
      const b = pairs[p][1];
      if (p !== last && look[order[a]] !== look[order[b]]) {
        const s = home[a];
        const t = home[b];
        const x = order[a];
        const y = order[b];
        order[a] = y;
        order[b] = x;
        let d;
        if (t === s) d = price(order, s, keys[s] + (y - x) * (place[a] - place[b])) - now[s];
        else
          d =
            price(order, s, keys[s] + (y - x) * place[a]) -
            now[s] +
            price(order, t, keys[t] + (x - y) * place[b]) -
            now[t];
        order[a] = x;
        order[b] = y;
        if (wrong + d === 0) return { winner: p, sums };
        sum += liking[d < -4 ? 0 : d > 4 ? 8 : d + 4];
      }
      sums[p] = sum;
    }
    return { winner: -1, sums };
  };
  return (games, budget) => {
    const random = rng(977);
    let moves = 0;
    let wins = 0;
    while (wins < games && moves < budget) {
      const order = level.books.map((b) => b.id);
      const keys = shelves.map((_, i) => rowOf(order, i));
      const now = shelves.map((_, i) => price(order, i, keys[i]));
      let last = -1;
      for (let k = 0; k < level.swaps; k++) {
        // Every new try starts alike, so the first choices come round again and again.
        const key = k < 3 ? `${String.fromCharCode(...order)}${last}` : '';
        let choice = key && seen.get(key);
        if (!choice) {
          choice = choose(order, keys, now, last);
          if (key) seen.set(key, choice);
        }
        moves++;
        if (choice.winner >= 0) {
          wins++;
          break;
        }
        const { sums } = choice;
        const roll = random() * sums[sums.length - 1];
        let p = 0;
        let high = sums.length - 1;
        while (p < high) {
          const mid = (p + high) >> 1;
          if (sums[mid] > roll) high = mid;
          else p = mid + 1;
        }
        const a = pairs[p][0];
        const b = pairs[p][1];
        const x = order[a];
        order[a] = order[b];
        order[b] = x;
        for (const i of [home[a], home[b]]) {
          keys[i] = rowOf(order, i);
          now[i] = price(order, i, keys[i]);
        }
        last = p;
      }
    }
    return Math.log2(moves / Math.max(0.5, wins));
  };
}

/** The share of games a player wins by swapping any two books, without looking. */
export function luck(level, games = 200) {
  const { shelves, home, cost, pairs } = board(level);
  const random = rng(31);
  let wins = 0;
  for (let g = 0; g < games; g++) {
    const order = level.books.map((b) => b.id);
    const now = shelves.map((_, i) => cost(order, i));
    for (let k = 0; k < level.swaps; k++) {
      const [a, b] = pairs[random.int(pairs.length)];
      [order[a], order[b]] = [order[b], order[a]];
      now[home[a]] = cost(order, home[a]);
      now[home[b]] = cost(order, home[b]);
      if (now.every((v) => v === 0)) {
        wins++;
        break;
      }
    }
  }
  return wins / games;
}

/** What a tag remembers about the books placed so far, packed in a number. -1 once it cannot be satisfied. */
function step(tag, set, state, j, size, h, c, n, b) {
  const last = state & 7;
  const rest = state >> 3;
  switch (tag) {
    case 0:
      return j && h[b] < last ? -1 : h[b];
    case 1:
      return j && h[b] > last ? -1 : h[b];
    case 2:
      return j && n[b] < state ? -1 : n[b];
    case 3:
      return j && c[b] === last ? -1 : c[b];
    case 4: {
      const first = j ? state : c[b];
      return j === size - 1 && c[b] !== first ? -1 : first;
    }
    case 5:
      return (set >> c[b]) & 1 ? 0 : -1;
    case 6:
    case 7:
      if ((rest >> c[b]) & 1 && (tag === 7 || c[b] !== last)) return -1;
      return ((rest | (1 << c[b])) << 3) | c[b];
    default: {
      // rest holds two bits: has moved the first way, and has turned.
      let moved = rest & 1;
      let turned = rest >> 1;
      if (j) {
        const way = (h[b] - last) * (tag === 8 ? 1 : -1);
        if (way > 0) {
          if (turned) return -1;
          moved = 1;
        } else if (way < 0) {
          if (!moved) return -1;
          turned = 1;
        }
      }
      return j === size - 1 && !turned ? -1 : (((turned << 1) | moved) << 3) | h[b];
    }
  }
}

/** A lower bound on the places of a shelf that have to get another book before its tags are satisfied. */
function leaving(row, rules) {
  let most = 0;
  // The longest run already in order, gaps allowed, ending at each book.
  const runs = (v) => {
    const long = [];
    v.forEach((x, i) => (long[i] = 1 + Math.max(0, ...long.filter((_, k) => v[k] <= x))));
    return long;
  };
  for (const rule of rules) {
    if (rule.test(row) < 0) continue;
    let least = 1;
    if (rule.id === 'up' || rule.id === 'down' || rule.id === 'num') {
      const v = row.map((b) => (rule.id === 'num' ? b.n : rule.id === 'up' ? b.h : -b.h));
      least = v.length - Math.max(...runs(v));
    } else if (rule.id === 'hill' || rule.id === 'dip') {
      // One run up to a turning book and one run down from it.
      const h = row.map((b) => (rule.id === 'hill' ? b.h : -b.h));
      const up = runs(h);
      const down = runs([...h].reverse()).reverse();
      least = Math.max(1, h.length + 1 - Math.max(...h.map((_, i) => up[i] + down[i])));
    } else if (rule.id === 'only') least = row.filter((b) => !rule.set.includes(b.c)).length;
    else if (rule.id === 'each') least = row.length - new Set(row.map((b) => b.c)).size;
    most = Math.max(most, least);
  }
  return most;
}

/** Steps taken by every search so far: a measure of work that, unlike time, is the same on every run. */
export let steps = 0;

/**
 * Looks for an arrangement that lights every shelf with at most `max` swaps, the way the game's solver does. Returns
 * where the book for each place stands now, or null. `accept` can turn an arrangement down.
 */
export function solver(level) {
  const count = level.books.length;
  const H = Int8Array.from(level.books, (b) => b.h);
  const C = Int8Array.from(level.books, (b) => COLORS.indexOf(b.c));
  const N = Int8Array.from(level.books, (b) => b.n);
  const fixed = level.books.map((b) => b.fixed);
  // Shelves that are hardest to fill go first, so that dead ends show early.
  const weight = (s) => s.rules.reduce((sum, r) => sum + (r.id === 'only' || r.id === 'each' ? 3 : 2), 0);
  const turns = level.shelves.map((_, i) => i).sort((a, b) => weight(level.shelves[b]) - weight(level.shelves[a]));
  const shelves = turns.map((i) => level.shelves[i]);
  const spots = shelves.flatMap((s) => Array.from({ length: s.size }, (_, j) => s.at + j));
  const places = shelves.flatMap((s, k) =>
    Array.from({ length: s.size }, (_, j) => ({
      k,
      j,
      size: s.size,
      tags: s.rules.map((r) => TAGS.indexOf(r.id)),
      sets: s.rules.map((r) => r.set.reduce((m, c) => m | (1 << COLORS.indexOf(c)), 0)),
    })),
  );
  /** How many books of each shelf have to leave, at least. */
  const needs = shelves.map((s) => leaving(level.books.slice(s.at, s.at + s.size), s.rules));
  const states = places.map(() => [0, 0]);
  /** The turn of the shelf each place is on. */
  const home = new Int8Array(count);
  spots.forEach((at, i) => (home[at] = places[i].k));
  /** How many books of each shelf the arrangement so far has moved about. */
  const touched = new Int32Array(level.shelves.length);
  const root = new Int8Array(count);
  const used = new Uint8Array(count);
  const from = new Int8Array(count);

  return (max, accept) => {
    for (let i = 0; i < count; i++) root[i] = i;
    used.fill(0);
    touched.fill(0);
    const place = (n, cost) => {
      steps++;
      if (n === count) return !accept || accept(from);
      const { k, j, size, tags, sets } = places[n];
      const pos = spots[n];
      // A shelf further down that no earlier swap has touched still needs its own. A swap moves two books at most.
      let owed = 0;
      for (let m = k + 1; m < needs.length; m++) {
        if (!touched[m]) owed += needs[m];
      }
      const limit = max - ((owed + 1) >> 1);
      let rp = pos;
      while (root[rp] !== rp) rp = root[rp];
      for (let q = -1; q < count; q++) {
        const src = q < 0 ? pos : q;
        if (q === pos || used[src]) continue;
        if (src !== pos && (fixed[src] || fixed[pos])) continue;
        let rs = src;
        while (root[rs] !== rs) rs = root[rs];
        const add = rs === rp ? 0 : 1;
        if (cost + add > limit) continue;
        let ok = true;
        for (let t = 0; ok && t < tags.length; t++) {
          const next = step(tags[t], sets[t], j ? states[n - 1][t] : 0, j, size, H, C, N, src);
          states[n][t] = next;
          ok = next >= 0;
        }
        if (!ok) continue;
        used[src] = 1;
        touched[home[src]]++;
        from[pos] = src;
        if (add) {
          root[rs] = rp;
          touched[home[rs]]++;
        }
        const done = place(n + 1, cost + add);
        if (add) {
          root[rs] = rs;
          touched[home[rs]]--;
        }
        used[src] = 0;
        touched[home[src]]--;
        if (done) return true;
      }
      return false;
    };
    return place(0, 0) ? Array.from(from) : null;
  };
}
