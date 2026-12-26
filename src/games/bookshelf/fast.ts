import { rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import type { Level, Rule, RuleId, Shelf, Swap } from './rules.ts';

const g = (list: Int32Array, i: number): number => list[i] ?? 0;

const COLORS = 'rbgpi';

interface Tag {
  readonly id: RuleId;
  readonly set: number;
}

const tagOf = (rule: Rule): Tag => ({
  id: rule.id,
  set: rule.set.reduce((m, c) => m | (1 << COLORS.indexOf(c)), 0),
});

class Books {
  readonly h: Int32Array;
  readonly c: Int32Array;
  readonly n: Int32Array;
  readonly fixed: readonly boolean[];
  readonly look: Int32Array;

  constructor(level: Level) {
    this.h = Int32Array.from(level.books, (b) => b.h);
    this.c = Int32Array.from(level.books, (b) => COLORS.indexOf(b.c));
    this.n = Int32Array.from(level.books, (b) => b.n);
    this.fixed = level.books.map((b) => b.fixed);
    this.look = Int32Array.from(level.books, (b, i) => b.h * 100 + g(this.c, i) * 10 + b.n);
  }
}

function wrong(books: Books, row: Int32Array, tag: Tag): number {
  switch (tag.id) {
    case 'up':
      return falls(books.h, row, 1);
    case 'down':
      return falls(books.h, row, -1);
    case 'num':
      return falls(books.n, row, 1);
    case 'apart':
      return touching(books.c, row);
    case 'ends':
      return g(books.c, g(row, 0)) === g(books.c, g(row, row.length - 1)) ? 0 : 1;
    case 'only':
      return strangers(books.c, row, tag.set);
    case 'tog':
    case 'each':
      return repeats(books, row, tag.id === 'tog');
    case 'hill':
      return turns(books, row, 1);
    case 'dip':
      return turns(books, row, -1);
  }
}

function falls(value: Int32Array, row: Int32Array, way: number): number {
  let bad = 0;
  for (let i = 1; i < row.length; i++) if ((g(value, g(row, i)) - g(value, g(row, i - 1))) * way < 0) bad++;
  return bad;
}

function touching(color: Int32Array, row: Int32Array): number {
  let bad = 0;
  for (let i = 1; i < row.length; i++) if (g(color, g(row, i)) === g(color, g(row, i - 1))) bad++;
  return bad;
}

function strangers(color: Int32Array, row: Int32Array, set: number): number {
  let bad = 0;
  for (let i = 0; i < row.length; i++) if (!((set >> g(color, g(row, i))) & 1)) bad++;
  return bad;
}

function repeats(books: Books, row: Int32Array, beside: boolean): number {
  let seen = 0;
  let bad = 0;
  let last = -1;
  for (let i = 0; i < row.length; i++) {
    const b = g(row, i);
    const color = g(books.c, b);
    if ((seen >> color) & 1 && !(beside && color === last)) bad++;
    seen |= 1 << color;
    last = color;
  }
  return bad;
}

function turns(books: Books, row: Int32Array, way: number): number {
  let least = 99;
  for (let peak = 1; peak < row.length - 1; peak++) {
    let bad = 0;
    let rose = 0;
    let fell = 0;
    for (let i = 1; i < row.length; i++) {
      const before = i <= peak;
      const step = (g(books.h, g(row, i)) - g(books.h, g(row, i - 1))) * (before ? way : -way);
      if (step < 0) bad++;
      else if (step > 0) {
        if (before) rose = 1;
        else fell = 1;
      }
    }
    least = Math.min(least, bad + 2 - rose - fell);
  }
  return least;
}

export function mess(level: Level): number {
  const books = new Books(level);
  let bad = 0;
  for (const s of level.shelves) {
    const row = Int32Array.from({ length: s.size }, (_, j) => s.at + j);
    for (const rule of s.rules) bad += wrong(books, row, tagOf(rule));
  }
  return bad;
}

const EAGER = 7;
const LIKING = [EAGER * EAGER * EAGER * EAGER, EAGER * EAGER * EAGER, EAGER * EAGER, EAGER, 1].concat(
  [EAGER, EAGER * EAGER, EAGER * EAGER * EAGER, EAGER * EAGER * EAGER * EAGER].map((x) => 1 / x),
);

interface Choice {
  readonly winner: number;
  readonly sums: Float64Array;
}

const SLOTS = 14;

class Memo {
  private readonly keys = new Int32Array(1 << SLOTS).fill(-1);
  private readonly values = new Int8Array(1 << SLOTS);

  get(key: number): number {
    const slot = Math.imul(key, 0x9e3779b1) >>> (32 - SLOTS);
    return this.keys[slot] === key ? (this.values[slot] ?? -1) : -1;
  }

  set(key: number, value: number): void {
    const slot = Math.imul(key, 0x9e3779b1) >>> (32 - SLOTS);
    this.keys[slot] = key;
    this.values[slot] = value;
  }
}

interface Position {
  readonly order: Int32Array;
  readonly keys: Int32Array;
  readonly now: Int32Array;
}

export class Player {
  private readonly level: Level;
  private readonly books: Books;
  private readonly tags: readonly (readonly Tag[])[];
  private readonly home: Int32Array;
  private readonly pairs: readonly Swap[];
  private readonly rows: readonly Memo[];
  private readonly power: Int32Array;
  private readonly scratch: readonly Int32Array[];
  private readonly seen = new Map<string, Choice>();

  constructor(level: Level) {
    this.level = level;
    this.books = new Books(level);
    this.tags = level.shelves.map((s) => s.rules.map(tagOf));
    this.home = Int32Array.from(level.shelves.flatMap((s, i) => new Array<number>(s.size).fill(i)));
    this.rows = level.shelves.map(() => new Memo());
    this.scratch = level.shelves.map((s) => new Int32Array(s.size));
    this.power = Int32Array.from(level.shelves.flatMap((s) => Array.from({ length: s.size }, (_, j) => 19 ** j)));
    const free = level.books.filter((b) => !b.fixed).map((b) => b.id);
    this.pairs = free.flatMap((a) => free.filter((b) => a < b).map((b): Swap => [a, b]));
  }

  trouble(games: number, budget: number): number {
    const random = rng(977);
    let moves = 0;
    let wins = 0;
    while (wins < games && moves < budget) {
      const position = this.start();
      let last = -1;
      for (let k = 0; k < this.level.swaps; k++) {
        const choice = this.choice(position, last, k < 3);
        moves++;
        if (choice.winner >= 0) {
          wins++;
          break;
        }
        last = pickFrom(choice.sums, random());
        this.make(position, at(this.pairs, last));
      }
    }
    return Math.log2(moves / Math.max(0.5, wins));
  }

  luck(games: number): number {
    const random = rng(31);
    let wins = 0;
    for (let k = 0; k < games; k++) {
      const position = this.start();
      for (let s = 0; s < this.level.swaps; s++) {
        this.make(position, random.pick(this.pairs));
        if (position.now.every((v) => v === 0)) {
          wins++;
          break;
        }
      }
    }
    return wins / games;
  }

  private start(): Position {
    const order = Int32Array.from(this.level.books, (b) => b.id);
    const keys = Int32Array.from(this.level.shelves, (s) => this.key(order, s));
    const now = keys.map((key, i) => this.price(order, i, key));
    return { order, keys, now };
  }

  private key(order: Int32Array, shelf: Shelf): number {
    let key = 0;
    for (let j = 0; j < shelf.size; j++) key += g(order, shelf.at + j) * g(this.power, j);
    return key;
  }

  private price(order: Int32Array, i: number, key: number): number {
    const rows = at(this.rows, i);
    let bad = rows.get(key);
    if (bad < 0) {
      const shelf = at(this.level.shelves, i);
      const row = at(this.scratch, i);
      for (let j = 0; j < shelf.size; j++) row[j] = g(order, shelf.at + j);
      bad = 0;
      for (const tag of at(this.tags, i)) bad += wrong(this.books, row, tag);
      rows.set(key, bad);
    }
    return bad;
  }

  private make({ order, keys, now }: Position, [a, b]: Swap): void {
    const x = g(order, a);
    order[a] = g(order, b);
    order[b] = x;
    for (const i of [g(this.home, a), g(this.home, b)]) {
      keys[i] = this.key(order, at(this.level.shelves, i));
      now[i] = this.price(order, i, g(keys, i));
    }
  }

  private choice(position: Position, last: number, keep: boolean): Choice {
    if (!keep) return this.weigh(position, last);
    const key = `${String.fromCharCode(...position.order)}${last}`;
    let choice = this.seen.get(key);
    if (!choice) this.seen.set(key, (choice = this.weigh(position, last)));
    return choice;
  }

  private weigh(position: Position, last: number): Choice {
    const total = position.now.reduce((sum, v) => sum + v, 0);
    const sums = new Float64Array(this.pairs.length);
    let sum = 0;
    for (let p = 0; p < this.pairs.length; p++) {
      const pair = at(this.pairs, p);
      const [a, b] = pair;
      const { order } = position;
      if (p !== last && g(this.books.look, g(order, a)) !== g(this.books.look, g(order, b))) {
        const change = this.change(position, pair);
        if (total + change === 0) return { winner: p, sums };
        sum += LIKING[Math.max(-4, Math.min(4, change)) + 4] ?? 0;
      }
      sums[p] = sum;
    }
    return { winner: -1, sums };
  }

  private change({ order, keys, now }: Position, [a, b]: Swap): number {
    const s = g(this.home, a);
    const t = g(this.home, b);
    const x = g(order, a);
    const y = g(order, b);
    order[a] = y;
    order[b] = x;
    const one = (y - x) * g(this.power, a);
    const two = (x - y) * g(this.power, b);
    const change =
      s === t
        ? this.price(order, s, g(keys, s) + one + two) - g(now, s)
        : this.price(order, s, g(keys, s) + one) - g(now, s) + this.price(order, t, g(keys, t) + two) - g(now, t);
    order[a] = x;
    order[b] = y;
    return change;
  }
}

function pickFrom(sums: Float64Array, roll: number): number {
  const want = roll * (sums[sums.length - 1] ?? 0);
  let low = 0;
  let high = sums.length - 1;
  while (low < high) {
    const mid = (low + high) >> 1;
    if ((sums[mid] ?? 0) > want) high = mid;
    else low = mid + 1;
  }
  return low;
}

function follow(books: Books, tag: Tag, state: number, j: number, size: number, b: number): number {
  const last = state & 7;
  const rest = state >> 3;
  const h = g(books.h, b);
  const c = g(books.c, b);
  switch (tag.id) {
    case 'up':
      return j && h < last ? -1 : h;
    case 'down':
      return j && h > last ? -1 : h;
    case 'num':
      return j && g(books.n, b) < state ? -1 : g(books.n, b);
    case 'apart':
      return j && c === last ? -1 : c;
    case 'ends': {
      const first = j ? state : c;
      return j === size - 1 && c !== first ? -1 : first;
    }
    case 'only':
      return (tag.set >> c) & 1 ? 0 : -1;
    case 'tog':
    case 'each':
      if ((rest >> c) & 1 && (tag.id === 'each' || c !== last)) return -1;
      return ((rest | (1 << c)) << 3) | c;
    case 'hill':
    case 'dip': {
      let moved = rest & 1;
      let turned = rest >> 1;
      const way = j ? (h - last) * (tag.id === 'hill' ? 1 : -1) : 0;
      if (way > 0) {
        if (turned) return -1;
        moved = 1;
      } else if (way < 0) {
        if (!moved) return -1;
        turned = 1;
      }
      return j === size - 1 && !turned ? -1 : (((turned << 1) | moved) << 3) | h;
    }
  }
}

interface Seat {
  readonly place: number;
  readonly j: number;
  readonly size: number;
  readonly tags: readonly Tag[];
}

type Accept = (from: readonly number[]) => boolean;

export class Arranger {
  private readonly books: Books;
  private readonly seats: readonly Seat[];
  private readonly states: readonly Int32Array[];
  private budget: number;

  constructor(level: Level, budget: number) {
    this.budget = budget;
    this.books = new Books(level);
    const weight = (s: Shelf): number =>
      s.rules.reduce((sum, r) => sum + (r.id === 'only' || r.id === 'each' ? 3 : 2), 0);
    const shelves = [...level.shelves].sort((a, b) => weight(b) - weight(a));
    this.seats = shelves.flatMap((s) => {
      const tags = s.rules.map(tagOf);
      return Array.from({ length: s.size }, (_, j) => ({ place: s.at + j, j, size: s.size, tags }));
    });
    this.states = this.seats.map((s) => new Int32Array(s.tags.length));
  }

  get spent(): boolean {
    return this.budget < 0;
  }

  arrange(max: number, accept?: Accept): number[] | null {
    const count = this.seats.length;
    const root = Int32Array.from({ length: count }, (_, i) => i);
    const used = new Int32Array(count);
    const from = new Int32Array(count);
    const { fixed, look } = this.books;
    const find = (x: number): number => {
      while (g(root, x) !== x) x = g(root, x);
      return x;
    };
    const place = (n: number, cost: number): boolean => {
      if (--this.budget < 0) return false;
      if (n === count) return !accept || accept(Array.from(from));
      const seat = at(this.seats, n);
      const pos = seat.place;
      const rp = find(pos);
      for (let q = -1; q < count; q++) {
        const src = q < 0 ? pos : q;
        if (q === pos || g(used, src)) continue;
        if (src !== pos && (fixed[src] === true || fixed[pos] === true || g(look, src) === g(look, pos))) continue;
        const rs = find(src);
        const add = rs === rp ? 0 : 1;
        if (cost + add > max || !this.fits(n, seat, src)) continue;
        used[src] = 1;
        from[pos] = src;
        if (add) root[rs] = rp;
        const done = place(n + 1, cost + add);
        if (add) root[rs] = rs;
        used[src] = 0;
        if (done) return true;
      }
      return false;
    };
    return place(0, 0) ? Array.from(from) : null;
  }

  private fits(n: number, seat: Seat, book: number): boolean {
    const states = at(this.states, n);
    for (let t = 0; t < seat.tags.length; t++) {
      const before = seat.j ? g(at(this.states, n - 1), t) : 0;
      const next = follow(this.books, at(seat.tags, t), before, seat.j, seat.size, book);
      if (next < 0) return false;
      states[t] = next;
    }
    return true;
  }
}

export function swapsTo(from: readonly number[]): Swap[] {
  const held = from.map((_, i) => i);
  const swaps: Swap[] = [];
  for (let p = 0; p < from.length; p++) {
    const want = at(from, p);
    const q = held.indexOf(want);
    if (q === p) continue;
    swaps.push([p, q]);
    held[q] = at(held, p);
    held[p] = want;
  }
  return swaps;
}
