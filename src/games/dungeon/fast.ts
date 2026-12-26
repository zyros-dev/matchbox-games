import { at } from '../../lib/util.ts';
import type { Kind, Move, Room } from './rules.ts';

const g = (list: ArrayLike<number>, i: number): number => list[i] ?? 0;

const MOST = 4;
const SCROLL = 17;
const WAIT = 4;

export const moveName = (a: number): Move =>
  a < WAIT ? `g${a}` : a === WAIT ? 'w' : a < SCROLL ? `${'knh'.charAt((a - 5) >> 2)}${(a - 5) & 3}` : `s${a - SCROLL}`;

class Ground {
  readonly n: number;
  readonly kinds: readonly Kind[];
  readonly side: Int8Array;
  readonly corner: Int8Array;
  readonly wall: readonly boolean[];
  readonly pit: readonly boolean[];
  private readonly walk: (Uint8Array | undefined)[] = [];
  private readonly fly: (Uint8Array | undefined)[] = [];
  private readonly w: number;
  private readonly lines = new Map<number, readonly number[] | null>();
  private readonly around: readonly (readonly number[])[];

  constructor(room: Room) {
    this.n = room.n;
    this.w = room.w;
    this.kinds = room.kinds;
    this.wall = room.wall;
    this.pit = room.pit;
    this.side = Int8Array.from(room.side.flat());
    this.corner = Int8Array.from(room.corner.flat());
    this.around = room.wall.map((_, h) => [h, ...at(room.corner, h).filter((j) => this.open(j))]);
  }

  open(j: number): boolean {
    return j >= 0 && this.wall[j] === false;
  }

  private distances(h: number, flies: boolean): Uint8Array {
    const d = new Uint8Array(this.n).fill(99);
    const queue = [h];
    d[h] = 0;
    const reach = (near: Int8Array, from: number, far: number): void => {
      for (let k = 0; k < 4; k++) {
        const j = g(near, from * 4 + k);
        if (this.open(j) && d[j] === 99 && (flies || !this.pit[j])) {
          d[j] = far;
          queue.push(j);
        }
      }
    };
    if (flies) reach(this.side, h, 1);
    for (let k = 0; k < queue.length; k++) {
      const from = at(queue, k);
      reach(flies ? this.corner : this.side, from, g(d, from) + 1);
    }
    return d;
  }

  private line(i: number, h: number): readonly number[] | null {
    const key = i * this.n + h;
    let found = this.lines.get(key);
    if (found !== undefined) return found;
    found = null;
    for (let d = 0; d < 4 && !found; d++) {
      const line: number[] = [];
      let see = false;
      for (let j = g(this.side, i * 4 + d); this.open(j); j = g(this.side, j * 4 + d)) {
        line.push(j);
        if (j === h) see = true;
      }
      if (see) found = line;
    }
    this.lines.set(key, found);
    return found;
  }

  strike(kind: Kind, i: number, h: number): readonly number[] | null {
    if (kind === 'w') return at(this.around, h);
    if (kind === 'a') return this.line(i, h);
    const near = kind === 'b' ? this.corner : this.side;
    for (let d = 0; d < 4; d++)
      if (g(near, i * 4 + d) === h) {
        if (kind !== 't') return [h];
        const sides = [g(this.side, h * 4 + ((d + 1) % 4)), g(this.side, h * 4 + ((d + 3) % 4))];
        return [h, ...sides.filter((j) => this.open(j))];
      }
    return null;
  }

  step(kind: Kind, i: number, h: number, free: (j: number) => boolean): number {
    const flies = kind === 'b';
    const dist = ((flies ? this.fly : this.walk)[h] ??= this.distances(h, flies));
    const near = flies ? this.corner : this.side;
    const col = (j: number): number => j % this.w;
    const row = (j: number): number => (j / this.w) | 0;
    let to = -1;
    let best = -1;
    for (let d = 0; d < 4; d++) {
      const j = g(near, i * 4 + d);
      if (!this.open(j) || (this.pit[j] && !flies) || g(dist, j) >= g(dist, i) || j === h || !free(j)) continue;
      const straight = flies
        ? 99 - Math.abs(col(j) - col(h)) - Math.abs(row(j) - row(h))
        : col(j) === col(i)
          ? Math.abs(row(i) - row(h)) + 0.5
          : Math.abs(col(i) - col(h));
      if (straight > best) {
        best = straight;
        to = j;
      }
    }
    return to;
  }
}

class Turn {
  private readonly ground: Ground;
  private readonly count: number;
  private h = 0;
  private items = 0;
  private readonly p = new Uint8Array(MOST);
  private readonly hp = new Uint8Array(MOST);
  private readonly hits: (readonly number[] | null)[] = [];
  private readonly goes = new Int8Array(MOST);
  private readonly meantHits: (readonly number[] | null)[] = [];
  private readonly meantGoes = new Int8Array(MOST);

  constructor(ground: Ground) {
    this.ground = ground;
    this.count = ground.kinds.length;
  }

  get monsters(): number {
    let packed = 0;
    for (let m = 0; m < this.count; m++) if (g(this.hp, m) > 0) packed |= (g(this.p, m) * 4 + g(this.hp, m)) << (7 * m);
    return packed;
  }

  get you(): number {
    return this.h | (this.items << 5);
  }

  get health(): number {
    let sum = 0;
    for (let m = 0; m < this.count; m++) sum += g(this.hp, m);
    return sum;
  }

  load(monsters: number, you: number): void {
    this.h = you & 31;
    this.items = you >> 5;
    for (let m = 0; m < this.count; m++) {
      const v = (monsters >> (7 * m)) & 127;
      this.p[m] = v >> 2;
      this.hp[m] = v & 3;
    }
  }

  private bodyAt(i: number): number {
    for (let m = 0; m < this.count; m++) if (this.p[m] === i && g(this.hp, m) > 0) return m;
    return -1;
  }

  private inLine(d: number): number {
    const { ground } = this;
    for (let j = g(ground.side, this.h * 4 + d); ground.open(j); j = g(ground.side, j * 4 + d)) {
      const m = this.bodyAt(j);
      if (m >= 0) return m;
    }
    return -1;
  }

  plan(): void {
    const { ground } = this;
    let taken = 0;
    const free = (j: number): boolean => !(taken & (1 << j)) && this.bodyAt(j) < 0;
    for (let m = 0; m < this.count; m++) {
      this.meantHits[m] = null;
      this.meantGoes[m] = -1;
      if (g(this.hp, m) === 0) continue;
      const kind = at(ground.kinds, m);
      const i = g(this.p, m);
      const hit = ground.strike(kind, i, this.h);
      this.meantHits[m] = hit;
      if (hit) continue;
      const to = ground.step(kind, i, this.h, free);
      if (to < 0) continue;
      taken |= 1 << to;
      this.meantGoes[m] = to;
    }
  }

  legal(a: number): boolean {
    const { ground } = this;
    if (a === WAIT) return true;
    if (a >= SCROLL) {
      const m = a - SCROLL;
      return (this.items & 8) > 0 && g(this.hp, m) > 0 && !ground.pit[g(this.p, m)];
    }
    if (a < WAIT) {
      const j = g(ground.side, this.h * 4 + a);
      if (!ground.open(j)) return false;
      const m = this.bodyAt(j);
      return m >= 0 ? ground.kinds[m] !== 's' : !ground.pit[j];
    }
    const item = (a - 5) >> 2;
    const d = (a - 5) & 3;
    if (!(this.items & (1 << item))) return false;
    const j = g(ground.side, this.h * 4 + d);
    if (item === 0) return j >= 0 && this.bodyAt(j) >= 0;
    const m = this.inLine(d);
    return item === 1 ? m >= 0 && ground.kinds[m] !== 's' : m >= 0 && this.p[m] !== j;
  }

  private moveTo(m: number, to: number): void {
    this.p[m] = to;
    if (this.ground.pit[to] && this.ground.kinds[m] !== 'b') this.hp[m] = 0;
  }

  private still(m: number): void {
    this.hits[m] = null;
    this.goes[m] = -1;
  }

  private hurtOne(m: number): void {
    this.hp[m] = g(this.hp, m) - 1;
    this.still(m);
  }

  private doMove(a: number): void {
    const { side, open } = { side: this.ground.side, open: (j: number) => this.ground.open(j) };
    if (a === WAIT) return;
    if (a < WAIT) {
      const j = g(side, this.h * 4 + a);
      const m = this.bodyAt(j);
      if (m >= 0) this.hurtOne(m);
      else this.h = j;
      return;
    }
    if (a >= SCROLL) {
      const m = a - SCROLL;
      this.items &= ~8;
      this.still(m);
      const was = this.h;
      this.h = g(this.p, m);
      this.p[m] = was;
      return;
    }
    const item = (a - 5) >> 2;
    const d = (a - 5) & 3;
    this.items &= ~(1 << item);
    const j = g(side, this.h * 4 + d);
    if (item === 0) {
      const m = this.bodyAt(j);
      const to = g(side, j * 4 + d);
      this.still(m);
      if (open(to) && this.bodyAt(to) < 0) this.moveTo(m, to);
    } else if (item === 1) this.hurtOne(this.inLine(d));
    else {
      const m = this.inLine(d);
      this.still(m);
      while (g(this.hp, m) > 0 && this.p[m] !== j) this.moveTo(m, g(side, g(this.p, m) * 4 + ((d + 2) % 4)));
    }
  }

  private strikes(): boolean {
    let down = false;
    let hurt = 0;
    for (let m = 0; m < this.count; m++) {
      const hit = this.hits[m];
      if (!hit || g(this.hp, m) === 0) continue;
      for (const i of hit) {
        const b = i === this.h ? -1 : this.bodyAt(i);
        if (i === this.h) down = true;
        else if (b >= 0) hurt |= 1 << b;
        else continue;
        if (this.ground.kinds[m] === 'a') break;
      }
    }
    for (let m = 0; m < this.count; m++) if (hurt & (1 << m)) this.hp[m] = g(this.hp, m) - 1;
    return down;
  }

  act(a: number): boolean {
    for (let m = 0; m < this.count; m++) {
      this.hits[m] = this.meantHits[m] ?? null;
      this.goes[m] = g(this.meantGoes, m);
    }
    this.doMove(a);
    if (this.strikes()) return false;
    for (let m = 0; m < this.count; m++) {
      const to = g(this.goes, m);
      if (to >= 0 && g(this.hp, m) > 0 && to !== this.h && this.bodyAt(to) < 0) this.p[m] = to;
    }
    return true;
  }
}

export const LIMIT = 4000;
const ROOMY = LIMIT * 2;
const EDGES = ROOMY * (SCROLL + MOST);
const SLOTS = 1 << 16;

const monsters = new Int32Array(ROOMY);
const you = new Int32Array(ROOMY);
const depth = new Uint8Array(ROOMY);
const parent = new Int32Array(ROOMY);
const by = new Uint8Array(ROOMY);
const first = new Int32Array(ROOMY + 1);
const to = new Int32Array(EDGES);
const weight = new Uint8Array(EDGES);
const slot = new Int32Array(SLOTS);

export interface Found {
  readonly best: number;
  readonly solution: readonly number[];
  readonly size: number;
}

function seek(m: number, y: number): number {
  let i = (Math.imul(m, 0x2c1b3c6d) ^ Math.imul(y + 1, 0x297a2d39)) >>> 16;
  while (g(slot, i) > 0 && (monsters[g(slot, i) - 1] !== m || you[g(slot, i) - 1] !== y)) i = (i + 1) % SLOTS;
  return i;
}

const liking = (a: number, harm: number): number => (harm > 0 ? 8 * harm : a < WAIT ? 4 : a === WAIT ? 3 : 1);

export function search(room: Room, left: number, limit = LIMIT, quick = false): Found | null {
  const turn = new Turn(new Ground(room));
  const start = room.start;
  const items = start.t.reduce((sum, uses, i) => sum + (uses ? 1 << i : 0), 0);
  const packed = start.p.reduce((sum, p, m) => sum | ((p * 4 + at(start.hp, m)) << (7 * m)), 0);
  slot.fill(0);
  monsters[0] = packed;
  you[0] = start.h | (items << 5);
  depth[0] = 0;
  slot[seek(packed, g(you, 0))] = 1;
  let size = 1;
  let edges = 0;
  let goal = -1;
  const moves = SCROLL + room.kinds.length;
  for (let i = 0; i < size; i++) {
    if (quick && goal >= 0) break;
    first[i] = edges;
    const d = g(depth, i);
    const here = g(monsters, i);
    if (d >= left || here === 0) continue;
    turn.load(here, g(you, i));
    turn.plan();
    const health = turn.health;
    let fresh = true;
    for (let a = 0; a < moves; a++) {
      if (!fresh) turn.load(here, g(you, i));
      fresh = true;
      if (!turn.legal(a)) continue;
      fresh = false;
      if (!turn.act(a)) continue;
      const m = turn.monsters;
      const y = turn.you;
      const s = seek(m, y);
      let x = g(slot, s) - 1;
      if (x < 0) {
        if (size >= limit) return null;
        x = size++;
        slot[s] = size;
        monsters[x] = m;
        you[x] = y;
        depth[x] = d + 1;
        parent[x] = i;
        by[x] = a;
        if (m === 0 && goal < 0) goal = x;
      }
      to[edges] = x;
      weight[edges] = liking(a, health - turn.health);
      edges++;
    }
  }
  first[size] = edges;
  if (goal < 0) return null;
  const solution: number[] = [];
  for (let i = goal; i > 0; i = g(parent, i)) solution.unshift(g(by, i));
  return { best: g(depth, goal), solution, size };
}

export function rate(found: Found, most: number): (number | null)[] {
  const { size } = found;
  let p = new Float64Array(size);
  let len = new Float64Array(size);
  let np = new Float64Array(size);
  let nlen = new Float64Array(size);
  for (let i = 0; i < size; i++) p[i] = np[i] = g(monsters, i) === 0 ? 1 : 0;
  const ratings: (number | null)[] = [null];
  for (let left = 1; left <= most; left++) {
    for (let i = 0; i < size; i++) {
      if (g(monsters, i) === 0) continue;
      let all = 0;
      let wins = 0;
      let long = 0;
      for (let e = g(first, i), end = g(first, i + 1); e < end; e++) {
        const w = g(weight, e);
        const x = g(to, e);
        all += w;
        wins += w * g(p, x);
        long += w * (1 + g(len, x));
      }
      np[i] = all ? wins / all : 0;
      nlen[i] = all ? long / all : 0;
    }
    [p, np] = [np, p];
    [len, nlen] = [nlen, len];
    const won = g(p, 0);
    ratings.push(won > 0 ? Math.round(Math.log2(g(len, 0) / won) * 1e6) / 1e6 : null);
  }
  return ratings;
}
