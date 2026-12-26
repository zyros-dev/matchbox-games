// The light of a parsed cave on bit masks, for tools/make-lightbeam.mjs. Same rules as rules.ts, much faster.
// Bit g of a mask is set when group g is turned.
import { rng } from '../src/lib/rng.ts';

const EMPTY = 0;
const STOP = 1;
const BAT = 2;
const GLASS = 3;
const TURN = 4;
const CRYSTAL = 5;

export function fast(board) {
  const { w, h, cells } = board;
  const size = w * h;
  const kind = new Int8Array(size);
  const color = new Int8Array(size);
  const group = new Int8Array(size);
  const lean = new Int8Array(size);
  const split = new Int8Array(size);
  const next = new Int16Array(size * 4);
  const lamps = [];
  cells.forEach((c, i) => {
    const x = i % w;
    const y = (i - x) / w;
    next[i * 4] = y ? i - w : -1;
    next[i * 4 + 1] = x < w - 1 ? i + 1 : -1;
    next[i * 4 + 2] = y < h - 1 ? i + w : -1;
    next[i * 4 + 3] = x ? i - 1 : -1;
    if (c.t === 'lamp') {
      kind[i] = STOP;
      lamps.push(i * 16 + c.d * 4);
    } else if (c.t === 'rock') kind[i] = STOP;
    else if (c.t === 'bat') kind[i] = BAT;
    else if (c.t === 'glass') ((kind[i] = GLASS), (color[i] = c.c));
    else if (c.t === 'crystal') ((kind[i] = CRYSTAL), (color[i] = c.c));
    else if (c.t === 'mirror' || c.t === 'cube') {
      kind[i] = TURN;
      group[i] = c.g;
      lean[i] = c.o;
      split[i] = c.t === 'cube' ? 1 : 0;
    } else kind[i] = EMPTY;
  });
  const queue = new Int16Array(size * 16);
  const seen = new Int32Array(size * 16);
  const shone = new Int32Array(size);
  let run = 0;
  const memo = new Map();

  function look(mask) {
    let e = memo.get(mask);
    if (e) return e;
    run++;
    let tail = 0;
    let hit = 0;
    let lit = 0;
    let bats = 0;
    const push = (key) => {
      if (seen[key] === run) return;
      seen[key] = run;
      queue[tail++] = key;
    };
    for (const k of lamps) push(k);
    for (let head = 0; head < tail; head++) {
      const key = queue[head];
      const c = key & 3;
      const d = (key >> 2) & 3;
      const j = next[(key >> 4) * 4 + d];
      if (j < 0) continue;
      switch (kind[j]) {
        case STOP:
          break;
        case BAT:
          if (shone[j] !== run) ((shone[j] = run), bats++);
          break;
        case GLASS:
          if (!c || c === color[j]) push(j * 16 + d * 4 + color[j]);
          break;
        case TURN: {
          const g = group[j];
          hit |= 1 << g;
          push(j * 16 + (lean[j] ^ ((mask >> g) & 1) ? 3 - d : d ^ 1) * 4 + c);
          if (split[j]) push(j * 16 + d * 4 + c);
          break;
        }
        case CRYSTAL:
          if ((!color[j] || color[j] === c) && shone[j] !== run) ((shone[j] = run), lit++);
          push(j * 16 + d * 4 + c);
          break;
        default:
          push(j * 16 + d * 4 + c);
      }
    }
    e = { hit, lit, bats, won: !bats && lit === board.crystals.length };
    memo.set(mask, e);
    return e;
  }

  return {
    look,
    /** Which groups and which cells the light can meet in any position a player can reach. Null if there are too many. */
    reach() {
      const masks = [0];
      const known = new Set(masks);
      const met = new Uint8Array(size);
      let all = 0;
      let wins = 0;
      for (let k = 0; k < masks.length; k++) {
        const mask = masks[k];
        memo.delete(mask);
        const { hit, won } = look(mask);
        if (won) wins++;
        for (let j = 0; j < size; j++) if (shone[j] === run) met[j] = 1;
        for (let n = 0; n < queue.length && seen[queue[n]] === run; n++) {
          const key = queue[n];
          const j = next[(key >> 4) * 4 + ((key >> 2) & 3)];
          if (j >= 0) met[j] = 1;
        }
        all |= hit;
        for (let bits = hit; bits; bits &= bits - 1) {
          const other = mask ^ (bits & -bits);
          if (known.has(other)) continue;
          if (known.size > 40000) return null;
          known.add(other);
          masks.push(other);
        }
      }
      return { all, met, wins };
    },
    /**
     * The average turns of a player who only turns mirrors in the light, never takes the last turn back, and seven
     * times in ten picks the turn that leaves the most crystals lit and the fewest bats awake.
     */
    play(games) {
      const random = rng(1);
      let total = 0;
      const choice = [];
      const best = [];
      for (let game = 0; game < games; game++) {
        let mask = 0;
        let last = -1;
        let turns = 0;
        for (; turns < 1500; turns++) {
          const e = look(mask);
          if (e.won) break;
          choice.length = 0;
          for (let g = 0; g < board.groups; g++) if ((e.hit >> g) & 1 && g !== last) choice.push(g);
          if (!choice.length) choice.push(last);
          let g;
          if (random() < 0.7) {
            let top = -1e9;
            best.length = 0;
            for (const x of choice) {
              const f = look(mask ^ (1 << x));
              const score = f.won ? 1000 : f.lit - f.bats;
              if (score > top) ((top = score), (best.length = 0));
              if (score === top) best.push(x);
            }
            g = best[random.int(best.length)];
          } else g = choice[random.int(choice.length)];
          mask ^= 1 << g;
          last = g;
        }
        total += turns;
      }
      return total / games;
    },
  };
}
