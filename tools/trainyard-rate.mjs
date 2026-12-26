// How hard a Train yard is, for tools/make-trainyard.mjs: every setting tried at once, and a simulated player.
// The rules are those of src/games/trainyard/rules.ts, on numbers instead of objects. The test proves the levels
// with the real ones.
import { bolted, flips } from '../src/games/trainyard/rules.ts';
import { rng } from '../src/lib/rng.ts';

/** Turns the player may take before a game is given up. */
const LIMIT = 6000;
/** No station in the levels made by hand takes more carriages. */
const MOST = 5;

export function fast(yard) {
  const n = yard.train.length;
  const colors = [...yard.ends];
  const units = yard.switches.filter((s) => !bolted(s) && !(s.mate !== null && s.mate < s.id));
  const maskOf = (s) => (1 << s.id) | (s.mate === null ? 0 : 1 << s.mate);
  const own = units.map(maskOf);
  const flip = yard.switches.map((s) => (flips(s) ? maskOf(s) : 0));
  const cells = yard.grid.map((row) =>
    row.map((c) => (!c ? null : 'sw' in c ? [c.sw.id, c.sw.dirs[0], c.sw.dirs[1]] : [-1, c.dir, c.dir])),
  );
  const ends = Array(n).fill('');
  const routes = Array(n).fill(0);
  /** Send the train: the color each carriage reaches, and the switches it went over, as a mask. */
  const send = (bits) => {
    let now = bits;
    for (let i = 0; i < n; i++) {
      let lane = yard.start;
      let over = 0;
      for (const row of cells) {
        const [id, a, b] = row[lane];
        if (id < 0) lane += a;
        else {
          lane += (now >> id) & 1 ? b : a;
          now ^= flip[id];
          over |= 1 << id;
        }
      }
      ends[i] = colors[lane];
      routes[i] = over;
    }
    return ends;
  };
  return { n, units, own, send, ends, routes };
}

const counts = (s) => {
  const out = {};
  for (const c of s) out[c] = (out[c] ?? 0) + 1;
  return out;
};

/** The settings of the free switches that bring the train home. It stops looking once there are more than `most`. */
export function winners(yard, sim = fast(yard), most = Infinity) {
  const want = counts(yard.train);
  const out = [];
  for (let m = 0; m < 1 << sim.own.length && out.length <= most; m++) {
    const bits = sim.own.reduce((b, mask, i) => ((m >> i) & 1 ? b ^ mask : b), 0);
    const got = sim.send(bits).join('');
    const home = yard.loose ? Object.entries(counts(got)).every(([c, k]) => want[c] === k) : got === yard.train;
    if (home) out.push(bits);
  }
  return out;
}

/**
 * A yard worth playing, with the setting that solves it, or null. The start must not win, every switch must be on the
 * way of some carriage when the train gets home, and very few settings may get it home: one for a coupled train, and
 * for a loose one at most one in eight.
 */
export function judge(yard) {
  if (new Set(yard.train).size < 2 || Object.values(counts(yard.train)).some((k) => k > MOST)) return null;
  const sim = fast(yard);
  const most = yard.loose ? Math.max(1, (1 << sim.own.length) >> 3) : 1;
  const won = winners(yard, sim, most);
  if (!won.length || won.length > most || won.includes(0)) return null;
  const every = (1 << yard.switches.length) - 1;
  for (const bits of won) {
    sim.send(bits);
    if (sim.routes.reduce((a, b) => a | b) !== every) return null;
  }
  // The hint leads to the nearest one, so store that.
  const thrown = (bits) => sim.own.filter((m) => bits & m).length;
  const bits = won.reduce((a, b) => (thrown(b) < thrown(a) ? b : a));
  return { sim, bits };
}

/**
 * A player who mostly makes sensible moves: throws a switch on the way of the first carriage that goes wrong, and
 * usually takes it back when that made things worse. Gives log2 of the average number of switches thrown.
 */
export function rate(yard, games, seed = 1, sim = fast(yard)) {
  const { n, own, send, routes } = sim;
  const random = rng(seed);
  const want = counts(yard.train);
  let wrong = 0;
  /** How good a setting looks. Sets `wrong` to the first carriage that is wrong, or -1. */
  const look = (bits) => {
    const got = send(bits);
    wrong = -1;
    let right = 0;
    let first = n;
    const have = {};
    for (let i = 0; i < n; i++) {
      // A loose train only needs the right number of each color.
      const good = yard.loose
        ? (have[got[i]] = (have[got[i]] ?? 0) + 1) <= (want[got[i]] ?? 0)
        : got[i] === yard.train[i];
      if (good) right++;
      else if (wrong < 0) {
        wrong = i;
        first = i;
      }
    }
    return (yard.loose ? 0 : first * 2) + right;
  };
  let total = 0;
  for (let g = 0; g < games; g++) {
    let bits = 0;
    let score = look(bits);
    let at = wrong;
    let turns = 0;
    while (at >= 0 && turns < LIMIT) {
      let mask = own[random.int(own.length)];
      // Mostly a switch that the wrong carriage went over, or one before it on the way.
      if (random() < 0.75) {
        send(bits);
        const near = own.filter((m) => m & routes[at]);
        if (near.length) mask = near[random.int(near.length)];
      }
      const next = bits ^ mask;
      const found = look(next);
      turns++;
      if (found >= score || wrong < 0 || random() < 0.12) {
        bits = next;
        score = found;
        at = wrong;
      }
    }
    total += Math.max(1, turns);
  }
  return Math.log2(total / games);
}
