import type { Puzzle } from '../../engine/search.ts';
import { at } from '../../lib/util.ts';
import { Ground } from './ground.ts';
import type { Plan, Pos, Room } from './rules.ts';

export const MOST = 4;
export const WAIT = 4;
export const SCROLL = 17;
const ITEM_KINDS = 4;

const g = (list: ArrayLike<number>, i: number): number => list[i] ?? 0;

const liking = (a: number, harm: number): number => (harm > 0 ? 8 * harm : a < WAIT ? 4 : a === WAIT ? 3 : 1);

export class Turn implements Puzzle {
  private readonly ground: Ground;
  private readonly count: number;
  readonly moves: number;
  weight = 0;
  private h = 0;
  private items = 0;
  private opened: readonly [number, number] = [0, 0];
  private changed = false;
  private readonly p = new Uint8Array(MOST);
  private readonly hp = new Uint8Array(MOST);
  private readonly hits: (readonly number[] | null)[] = [];
  private readonly goes = new Int8Array(MOST);
  private readonly meantHits: (readonly number[] | null)[] = [];
  private readonly meantGoes = new Int8Array(MOST);

  constructor(room: Room) {
    this.ground = new Ground(room);
    this.count = room.kinds.length;
    this.moves = SCROLL + this.count;
  }

  get low(): number {
    let packed = 0;
    for (let m = 0; m < this.count; m++) if (g(this.hp, m) > 0) packed |= (g(this.p, m) * 4 + g(this.hp, m)) << (7 * m);
    return packed;
  }

  get high(): number {
    return this.h | (this.items << 5);
  }

  private get health(): number {
    let sum = 0;
    for (let m = 0; m < this.count; m++) sum += g(this.hp, m);
    return sum;
  }

  solved(monsters: number): boolean {
    return monsters === 0;
  }

  open(monsters: number, you: number): void {
    this.opened = [monsters, you];
    this.unpack(monsters, you);
    this.plan();
  }

  follow(a: number): boolean {
    if (this.changed) this.unpack(...this.opened);
    if (!this.legal(a)) return false;
    this.changed = true;
    const health = this.health;
    if (!this.act(a)) return false;
    this.weight = liking(a, health - this.health);
    return true;
  }

  load(s: Pos): void {
    this.h = s.h;
    this.items = s.t.reduce((bits, uses, i) => bits | (uses ? 1 << i : 0), 0);
    this.p.set(s.p);
    this.hp.set(s.hp);
    this.hp.fill(0, this.count);
  }

  pos(down: boolean): Pos {
    const living = Array.from({ length: this.count }, (_, m) => m);
    return {
      h: this.h,
      p: living.map((m) => g(this.p, m)),
      hp: living.map((m) => g(this.hp, m)),
      t: Array.from({ length: ITEM_KINDS }, (_, i) => (this.items >> i) & 1),
      down,
    };
  }

  meant(): Plan[] {
    return Array.from({ length: this.count }, (_, m): Plan => {
      const hit = this.meantHits[m];
      if (hit) return { hit };
      const to = g(this.meantGoes, m);
      return to < 0 ? null : { to };
    });
  }

  private unpack(monsters: number, you: number): void {
    this.changed = false;
    this.h = you & 31;
    this.items = you >> 5;
    for (let m = 0; m < this.count; m++) {
      const v = (monsters >> (7 * m)) & 127;
      this.p[m] = v >> 2;
      this.hp[m] = v & 3;
    }
  }

  private body(i: number): number {
    for (let m = 0; m < this.count; m++) if (this.p[m] === i && g(this.hp, m) > 0) return m;
    return -1;
  }

  inLine(d: number): number {
    const { ground } = this;
    for (let j = g(ground.side, this.h * 4 + d); ground.open(j); j = g(ground.side, j * 4 + d)) {
      const m = this.body(j);
      if (m >= 0) return m;
    }
    return -1;
  }

  plan(): void {
    const { ground } = this;
    let taken = 0;
    const free = (j: number): boolean => !(taken & (1 << j)) && this.body(j) < 0;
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
      const m = this.body(j);
      return m >= 0 ? ground.kinds[m] !== 's' : !ground.pit[j];
    }
    const item = (a - 5) >> 2;
    const d = (a - 5) & 3;
    if (!(this.items & (1 << item))) return false;
    const j = g(ground.side, this.h * 4 + d);
    if (item === 0) return j >= 0 && this.body(j) >= 0;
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
      const m = this.body(j);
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
      const m = this.body(j);
      const to = g(side, j * 4 + d);
      this.still(m);
      if (open(to) && this.body(to) < 0) this.moveTo(m, to);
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
        const b = i === this.h ? -1 : this.body(i);
        if (i === this.h) down = true;
        else if (b >= 0) hurt |= 1 << b;
        else continue;
        if (this.ground.kinds[m] === 'a') break;
      }
    }
    for (let m = 0; m < this.count; m++) if (hurt & (1 << m)) this.hp[m] = g(this.hp, m) - 1;
    return down;
  }

  act(a: number, shot: (down: boolean) => void = () => undefined): boolean {
    for (let m = 0; m < this.count; m++) {
      this.hits[m] = this.meantHits[m] ?? null;
      this.goes[m] = g(this.meantGoes, m);
    }
    this.doMove(a);
    shot(false);
    const down = this.strikes();
    shot(down);
    if (down) {
      shot(down);
      return false;
    }
    for (let m = 0; m < this.count; m++) {
      const to = g(this.goes, m);
      if (to >= 0 && g(this.hp, m) > 0 && to !== this.h && this.body(to) < 0) this.p[m] = to;
    }
    shot(false);
    return true;
  }
}
