// The slow parts of making Ant colony levels, written for speed: the fewest digs, a simulated player and the greedy way.
// The game's own rules decide what may be dug, and test/ants.test.ts proves the result with them.
import { GIFT, route } from '../src/games/ants/rules.ts';
import { rng } from '../src/lib/rng.ts';

const INF = 30000;

/** Fewest digs to reach all food, by Dreyfus and Wagner's method, with the red ants there or chased off. */
function tree(L, soldiers) {
  const n = L.n;
  const open = L.kind.map((k, i) => k !== '#' && (soldiers || !L.guard[i]));
  const need = soldiers ? [...L.foods, L.soldier] : L.foods;
  if (need.some((g) => !open[g])) return null;
  const goals = [...need, ...L.honey.filter((i) => open[i])];
  const k = goals.length;
  const full = 1 << k;
  const must = (1 << need.length) - 1;
  const cost = L.cost;
  const best = new Int16Array(full * n).fill(INF);
  const from = new Int32Array(full * n).fill(-1);
  const buckets = Array.from({ length: 160 }, () => []);
  for (let m = 1; m < full; m++) {
    const o = m * n;
    let low = buckets.length;
    let high = 0;
    const push = (v, d) => {
      buckets[d].push(v);
      if (d < low) low = d;
      if (d > high) high = d;
    };
    if (!(m & (m - 1))) {
      const g = goals[31 - Math.clz32(m)];
      best[o + g] = cost[g];
      push(g, cost[g]);
    } else {
      const top = m & -m;
      for (let s = (m - 1) & m; s; s = (s - 1) & m) {
        if (!(s & top)) continue;
        const a = s * n;
        const b = (m ^ s) * n;
        for (let v = 0; v < n; v++) {
          const c = best[a + v] + best[b + v] - cost[v];
          if (c < best[o + v]) {
            best[o + v] = c;
            from[o + v] = n + s;
          }
        }
      }
      for (let v = 0; v < n; v++) if (best[o + v] < buckets.length) push(v, best[o + v]);
    }
    for (let d = low; d <= high; d++) {
      const list = buckets[d];
      for (let q = 0; q < list.length; q++) {
        const v = list[q];
        if (best[o + v] !== d) continue;
        for (const u of L.nb[v]) {
          const c = d + cost[u];
          if (open[u] && c < best[o + u]) {
            best[o + u] = c;
            from[o + u] = v;
            push(u, c);
          }
        }
      }
      list.length = 0;
    }
  }
  let pick = -1;
  let low = INF;
  for (let m = 0; m < full; m++) {
    if ((m & must) !== must) continue;
    let c = best[m * n + L.nest];
    for (let b = need.length; b < k; b++) if ((m >> b) & 1) c -= GIFT;
    if (c < low) {
      low = c;
      pick = m;
    }
  }
  if (pick < 0 || low > INF / 2) return null;
  const cells = L.kind.map((_, i) => i === L.nest);
  const stack = [[pick, L.nest]];
  while (stack.length) {
    const [m, v] = stack.pop();
    cells[v] = true;
    const f = from[m * n + v];
    if (f >= n) stack.push([f - n, v], [m ^ (f - n), v]);
    else if (f >= 0) stack.push([m, f]);
  }
  return { cost: low, cells };
}

/** The best tunnels, or null if there are none, or if it is not certain that they are the best. */
export function solve(L) {
  const plain = tree(L, false);
  if (L.soldier < 0) return plain && { ...plain, plain: plain.cost };
  const posted = tree(L, true);
  if (!posted || (plain && plain.cost <= posted.cost)) return null; // the soldiers would be for nothing
  const dug = L.kind.map((_, i) => i === L.nest);
  // The way to the soldiers must not itself run past the red ants.
  return route(L, dug, posted.cells, L.soldier) ? { ...posted, plain: plain?.cost ?? INF } : null;
}

/** One player or one greedy way: the tunnels as a tree, and the cheapest paths from them. */
function digger(L, digs) {
  const n = L.n;
  const par = new Int8Array(n);
  const dist = new Int32Array(n);
  const prev = new Int8Array(n);
  const done = new Uint8Array(n);
  const front = new Uint8Array(n);
  const reset = () => {
    par.fill(-1);
    par[L.nest] = L.nest;
  };
  const posted = () => L.soldier >= 0 && par[L.soldier] >= 0;
  /** Cheapest way from the tunnels to every square. `blur` adds chance to the price of each square. */
  const paths = (random, blur) => {
    const soldiers = posted();
    let size = 0;
    for (let i = 0; i < n; i++) {
      const dug = par[i] >= 0;
      dist[i] = dug ? 0 : INF;
      prev[i] = i;
      done[i] = 0;
      if (dug) front[size++] = i;
    }
    // The cheapest square on the front each time, the lowest number first among equals.
    while (size) {
      let at = 0;
      for (let k = 1; k < size; k++) {
        const a = front[k];
        const b = front[at];
        if (dist[a] < dist[b] || (dist[a] === dist[b] && a < b)) at = k;
      }
      const v = front[at];
      front[at] = front[--size];
      done[v] = 1;
      for (const u of L.nb[v]) {
        if (done[u] || L.kind[u] === '#' || (!soldiers && L.guard[u]) || par[u] >= 0) continue;
        const d = dist[v] + L.cost[u] * 16 + (blur ? random.int(blur) : 0);
        if (d < dist[u]) {
          if (dist[u] === INF) front[size++] = u;
          dist[u] = d;
          prev[u] = v;
        }
      }
    }
  };
  const dig = (goal) => {
    for (let v = goal; par[v] < 0; v = prev[v]) par[v] = prev[v];
  };
  const spent = () => {
    let s = 0;
    for (let i = 0; i < n; i++) if (par[i] >= 0) s += L.cost[i];
    for (const h of L.honey) if (par[h] >= 0) s -= GIFT;
    return s;
  };
  return { par, dist, reset, posted, paths, dig, spent, fits: () => spent() <= digs };
}

/** Joining the nearest food to the tunnels each time, or each food to the nest on its own. Does that win? */
export function greedy(L, digs) {
  const d = digger(L, digs);
  const nearest = (list) => list.reduce((a, b) => (d.dist[b] < d.dist[a] ? b : a));
  for (const own of [false, true]) {
    d.reset();
    const all = new Set([L.nest]);
    for (;;) {
      const left = L.foods.filter((f) => !all.has(f));
      if (!left.length) break;
      d.paths(null, 0);
      let goal = nearest(left);
      if (d.dist[goal] >= INF) {
        if (L.soldier < 0 || d.posted() || d.dist[L.soldier] >= INF) break;
        goal = L.soldier;
      }
      d.dig(goal);
      for (let i = 0; i < L.n; i++) if (d.par[i] >= 0) all.add(i);
      // On its own: forget the tunnels, but not the red ants having been chased off.
      if (own) {
        d.reset();
        if (L.soldier >= 0 && all.has(L.soldier)) d.par[L.soldier] = L.soldier;
      }
    }
    if (L.foods.every((f) => all.has(f))) {
      d.reset();
      for (const i of all) d.par[i] = i;
      if (d.fits()) return true;
    }
  }
  return false;
}

const MOST = 600;

/**
 * A player who digs towards food along short paths. Over the digs allowed, they fill in the branch to one food and
 * try again, and after a few of those they start over. Gives log2 of the moves needed, on average.
 */
export function effort(L, digs, games) {
  const d = digger(L, digs);
  const wanted = new Uint8Array(L.n);
  for (const i of [...L.foods, ...L.honey, ...(L.soldier < 0 ? [] : [L.soldier])]) wanted[i] = 1;
  const kids = new Uint8Array(L.n);
  /** Fill in the dead end that leads to one food or drop. */
  const prune = (random) => {
    kids.fill(0);
    for (let i = 0; i < L.n; i++) if (d.par[i] >= 0 && i !== L.nest) kids[d.par[i]]++;
    const ends = [];
    for (let i = 0; i < L.n; i++) if (d.par[i] >= 0 && i !== L.nest && !kids[i]) ends.push(i);
    if (!ends.length) return false;
    let v = ends[random.int(ends.length)];
    do {
      const up = d.par[v];
      d.par[v] = -1;
      kids[up]--;
      v = up;
    } while (v !== L.nest && !kids[v] && !wanted[v]);
    // Without the soldiers, the red ants come back.
    return !(L.soldier >= 0 && !d.posted() && L.guard.some((g, i) => g && d.par[i] >= 0));
  };
  const targets = [];
  const weights = [];
  let total = 0;
  for (let game = 0; game < games; game++) {
    const random = rng(game * 31 + 7);
    let moves = 0;
    let fixes = 0;
    d.reset();
    while (moves < MOST) {
      const fed = L.foods.every((f) => d.par[f] >= 0);
      if (fed) {
        if (d.fits()) break;
        moves++;
        if (++fixes > 5 || !prune(random)) {
          d.reset();
          fixes = 0;
        }
        continue;
      }
      // Now and then a longer way is tried.
      d.paths(random, random() < 0.2 ? 40 : 6);
      targets.length = 0;
      weights.length = 0;
      let sum = 0;
      const add = (i, pull) => {
        const far = d.dist[i] / 16;
        const w = pull / (far * far * far + 0.5);
        targets.push(i);
        weights.push(w);
        sum += w;
      };
      let stuck = false;
      for (const f of L.foods)
        if (d.par[f] < 0) {
          if (d.dist[f] < INF) add(f, 1);
          else stuck = true;
        }
      for (const h of L.honey) if (d.par[h] < 0 && d.dist[h] < 4 * 16) add(h, 1);
      if (L.soldier >= 0 && d.par[L.soldier] < 0 && d.dist[L.soldier] < INF) add(L.soldier, stuck || !sum ? 4 : 0.7);
      if (!targets.length) {
        moves = MOST;
        break;
      }
      let roll = random() * sum;
      let i = 0;
      while (i < targets.length - 1 && roll >= weights[i]) roll -= weights[i++];
      d.dig(targets[i]);
      moves++;
    }
    total += moves;
  }
  return Math.log2(total / games);
}
