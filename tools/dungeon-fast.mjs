// The rules of src/games/dungeon/rules.ts again, without new objects for every position, so that a room can be searched
// thousands of times. tools/make-dungeon.mjs checks every level it keeps against the real rules.
const UP = [0, -1, 0, 1];
const ACROSS = [1, -1, 1, 1, -1, 1, -1, -1];
const WALK = [0, -1, 1, 0, 0, 1, -1, 0];
const MOST = 8;

/** Moves as numbers: 0-3 step, 4 wait, 5-8 boot, 9-12 knife, 13-16 hook, 17.. scroll with monster. */
export const moveName = (a) =>
  a < 4 ? `g${a}` : a === 4 ? 'w' : a < 17 ? `${'knh'[(a - 5) >> 2]}${(a - 5) & 3}` : `s${a - 17}`;

/** room as made by makeRoom. */
export function engine(room) {
  const { n, kinds } = room;
  const count = kinds.length;
  const col = (i) => i % room.w;
  const row = (i) => Math.floor(i / room.w);
  const side = Int8Array.from(room.side.flat());
  const corner = Int8Array.from(room.corner.flat());
  const open = (j) => j >= 0 && !room.wall[j];
  const pit = Uint8Array.from(room.pit, Number);
  const diagonal = (i, j) => corner[i * 4] === j || corner[i * 4 + 1] === j || corner[i * 4 + 2] === j || corner[i * 4 + 3] === j;

  const distances = (h, flies) => {
    const d = new Uint8Array(n).fill(99);
    const q = [h];
    d[h] = 0;
    if (flies)
      for (const j of room.side[h])
        if (open(j)) {
          d[j] = 1;
          q.push(j);
        }
    for (let k = 0; k < q.length; k++)
      for (const j of (flies ? room.corner : room.side)[q[k]])
        if (open(j) && d[j] === 99 && (flies || !pit[j])) {
          d[j] = d[q[k]] + 1;
          q.push(j);
        }
    return d;
  };
  const walk = Array.from({ length: n }, (_, h) => distances(h, false));
  const fly = Array.from({ length: n }, (_, h) => distances(h, true));

  /** Tiles an archer at i hits if you stand on h, or null. */
  const lines = Array.from({ length: n * n }, (_, x) => {
    const i = Math.floor(x / n);
    const h = x % n;
    for (let d = 0; d < 4; d++) {
      const line = [];
      let see = false;
      for (let j = side[i * 4 + d]; open(j); j = side[j * 4 + d]) {
        line.push(j);
        if (j === h) see = true;
      }
      if (see) return line;
    }
    return null;
  });
  const witch = Array.from({ length: n }, (_, h) => [h, ...room.corner[h].filter(open)]);

  // The position being worked on.
  let h = 0;
  const p = new Uint8Array(MOST);
  const hp = new Uint8Array(MOST);
  let items = 0; // one bit for each item still unused
  let down = false;

  const bodyAt = (i) => {
    for (let m = 0; m < count; m++) if (p[m] === i && hp[m]) return m;
    return -1;
  };
  // What each monster means to do.
  const hits = new Array(MOST).fill(null);
  const goes = new Int8Array(MOST);

  const plans = () => {
    let taken = 0;
    for (let m = 0; m < count; m++) {
      hits[m] = null;
      goes[m] = -1;
      if (!hp[m]) continue;
      const k = kinds[m];
      const i = p[m];
      if (k === 'w') hits[m] = witch[h];
      else if (k === 'b') {
        if (diagonal(i, h)) hits[m] = [h];
      } else if (k === 'a') hits[m] = lines[i * n + h];
      else
        for (let d = 0; d < 4; d++)
          if (side[i * 4 + d] === h) {
            hits[m] = k === 't' ? [h, side[h * 4 + ((d + 1) % 4)], side[h * 4 + ((d + 3) % 4)]].filter(open) : [h];
            break;
          }
      if (hits[m]) continue;
      const flies = k === 'b';
      const dist = flies ? fly[h] : walk[h];
      const near = flies ? corner : side;
      let to = -1;
      let best = -1;
      for (let d = 0; d < 4; d++) {
        const j = near[i * 4 + d];
        if (!open(j) || (pit[j] && !flies) || dist[j] >= dist[i] || taken & (1 << j) || j === h || bodyAt(j) >= 0)
          continue;
        const straight = flies
          ? -Math.abs(col(j) - col(h)) - Math.abs(row(j) - row(h)) + 99
          : col(j) === col(i)
            ? Math.abs(row(i) - row(h)) + 0.5
            : Math.abs(col(i) - col(h));
        if (straight > best) {
          best = straight;
          to = j;
        }
      }
      if (to >= 0) {
        taken |= 1 << to;
        goes[m] = to;
      }
    }
  };

  const inLine = (d) => {
    for (let j = side[h * 4 + d]; open(j); j = side[j * 4 + d]) {
      const m = bodyAt(j);
      if (m >= 0) return m;
    }
    return -1;
  };

  const legal = (a) => {
    if (a === 4) return true;
    if (a >= 17) {
      const m = a - 17;
      return (items & 8) > 0 && hp[m] > 0 && !pit[p[m]];
    }
    if (a < 4) {
      const j = side[h * 4 + a];
      if (!open(j)) return false;
      const m = bodyAt(j);
      return m >= 0 ? kinds[m] !== 's' : !pit[j];
    }
    const item = (a - 5) >> 2;
    const d = (a - 5) & 3;
    if (!(items & (1 << item))) return false;
    const j = side[h * 4 + d];
    if (item === 0) return j >= 0 && bodyAt(j) >= 0;
    const m = inLine(d);
    return item === 1 ? m >= 0 && kinds[m] !== 's' : m >= 0 && p[m] !== j;
  };

  const moveTo = (m, to) => {
    p[m] = to;
    if (pit[to] && kinds[m] !== 'b') hp[m] = 0;
  };
  const hurtOne = (m) => {
    hp[m]--;
    hits[m] = null;
    goes[m] = -1;
  };
  const still = (m) => {
    hits[m] = null;
    goes[m] = -1;
  };

  /** One legal move. plans() must have run for this position. */
  const act = (a) => {
    down = false;
    if (a < 4) {
      const j = side[h * 4 + a];
      const m = bodyAt(j);
      if (m >= 0) hurtOne(m);
      else h = j;
    } else if (a >= 17) {
      const m = a - 17;
      items &= ~8;
      still(m);
      const was = h;
      h = p[m];
      p[m] = was;
    } else if (a > 4) {
      const item = (a - 5) >> 2;
      const d = (a - 5) & 3;
      items &= ~(1 << item);
      const j = side[h * 4 + d];
      if (item === 0) {
        const m = bodyAt(j);
        const to = side[j * 4 + d];
        still(m);
        if (open(to) && bodyAt(to) < 0) moveTo(m, to);
      } else if (item === 1) hurtOne(inLine(d));
      else {
        const m = inLine(d);
        still(m);
        while (hp[m] && p[m] !== j) moveTo(m, side[p[m] * 4 + ((d + 2) % 4)]);
      }
    }
    let hurt = 0;
    for (let m = 0; m < count; m++) {
      const hit = hits[m];
      if (!hit || !hp[m]) continue;
      for (const i of hit) {
        if (i === h) down = true;
        else {
          const b = bodyAt(i);
          if (b < 0) continue;
          hurt |= 1 << b;
        }
        if (kinds[m] === 'a') break;
      }
    }
    for (let m = 0; m < count; m++) if (hurt & (1 << m)) hp[m]--;
    if (!down)
      for (let m = 0; m < count; m++) {
        const to = goes[m];
        if (to >= 0 && hp[m] && to !== h && bodyAt(to) < 0) p[m] = to;
      }
  };

  const key = () => {
    let k = h + 32 * items;
    let f = 512;
    for (let m = 0; m < count; m++) {
      if (hp[m]) k += f * (p[m] * 3 + hp[m]);
      f *= 128;
    }
    return k;
  };

  const start = () => {
    h = room.start.h;
    for (let m = 0; m < count; m++) {
      p[m] = room.start.p[m];
      hp[m] = room.start.hp[m];
    }
    items = room.start.t.reduce((s, uses, i) => s + (uses ? 1 << i : 0), 0);
  };

  /**
   * Every position within `left` turns, breadth first. Stops early at the first win if `quick`. Gives null if there
   * are more than `limit` positions. `best` is the fewest turns to a win, or 0.
   */
  const search = (left, limit, quick = false) => {
    start();
    const id = new Map([[key(), 0]]);
    const width = count + 3;
    const data = [h, items, down];
    const push = () => {
      for (let m = 0; m < count; m++) data.push(p[m] * 4 + hp[m]);
    };
    push();
    const depth = [0];
    const won = [false];
    const from = []; // edges of position i are from[i] up to from[i + 1]
    const to = [];
    const move = [];
    const harm = []; // monster health taken by the move
    const parent = [-1];
    const by = [-1];
    let best = 0;
    let goal = -1;
    for (let i = 0; i < depth.length; i++) {
      from.push(to.length);
      if (depth[i] >= left || won[i]) continue;
      const at = i * width;
      const load = () => {
        h = data[at];
        items = data[at + 1];
        for (let m = 0; m < count; m++) {
          const v = data[at + 3 + m];
          p[m] = v >> 2;
          hp[m] = v & 3;
        }
      };
      load();
      plans();
      const meant = hits.slice(0, count);
      const going = goes.slice(0, count);
      let health = 0;
      for (let m = 0; m < count; m++) health += hp[m];
      for (let a = 0; a < 17 + count; a++) {
        load();
        if (!legal(a)) continue;
        for (let m = 0; m < count; m++) {
          hits[m] = meant[m];
          goes[m] = going[m];
        }
        act(a);
        if (down) continue;
        const k = key();
        let x = id.get(k);
        let after = 0;
        for (let m = 0; m < count; m++) after += hp[m];
        if (x === undefined) {
          x = depth.length;
          if (x >= limit) return null;
          id.set(k, x);
          data.push(h, items, false);
          push();
          depth.push(depth[i] + 1);
          won.push(after === 0);
          parent.push(i);
          by.push(a);
          if (after === 0 && !best) {
            best = depth[x];
            goal = x;
            if (quick) return { best };
          }
        }
        to.push(x);
        move.push(a);
        harm.push(health - after);
      }
    }
    from.push(to.length);
    const solution = [];
    for (let i = goal; i > 0; i = parent[i]) solution.unshift(by[i]);
    return { best, size: depth.length, from, to, move, harm, won, solution };
  };

  return { search };
}

/**
 * How hard a searched room is with each number of turns of light up to `most`: log2 of the moves a simulated player
 * makes before winning.
 * The player never steps into a marked blow, likes to strike, keeps items for when they do something, and starts
 * again when the torch is out. The average over endlessly many games is worked out exactly.
 */
export function rate(found, most) {
  const { size, from, to, move, harm, won } = found;
  let p = new Float64Array(size);
  let len = new Float64Array(size);
  for (let i = 0; i < size; i++) p[i] = won[i] ? 1 : 0;
  const ratings = [99];
  let np = new Float64Array(size);
  let nlen = new Float64Array(size);
  for (let left = 1; left <= most; left++) {
    for (let i = 0; i < size; i++) {
      if (won[i]) {
        np[i] = 1;
        nlen[i] = 0;
        continue;
      }
      let all = 0;
      let sp = 0;
      let sl = 0;
      for (let e = from[i]; e < from[i + 1]; e++) {
        const a = move[e];
        const w = harm[e] > 0 ? 8 * harm[e] : a < 4 ? 4 : a === 4 ? 3 : 1;
        all += w;
        sp += w * p[to[e]];
        sl += w * (1 + len[to[e]]);
      }
      np[i] = all ? sp / all : 0;
      nlen[i] = all ? sl / all : 0;
    }
    [p, np] = [np, p];
    [len, nlen] = [nlen, len];
    ratings.push(p[0] > 0 ? Math.log2(len[0] / p[0]) : 99);
  }
  return ratings;
}
