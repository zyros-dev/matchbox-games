import type { Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { across, nextTo, type Kind, type Level, type Rule } from './rules.ts';

const NODES = 20000;
const LIMIT = 3000;

type Masks = readonly number[];

interface Link {
  readonly other: number;
  readonly masks: Masks;
}

const bits = (mask: number): number => {
  let n = 0;
  for (let m = mask; m; m &= m - 1) n++;
  return n;
};

class Chairs {
  readonly all: number;
  readonly next: Masks;
  private readonly c: number;

  constructor(c: number) {
    this.c = c;
    this.all = (1 << (2 * c)) - 1;
    this.next = this.pairs((s, t) => nextTo(c, s, t));
  }

  private pairs(fits: (s: number, t: number) => boolean): Masks {
    return Array.from({ length: 2 * this.c }, (_, s) => this.where((t) => t !== s && fits(s, t)));
  }

  private where(fits: (s: number) => boolean): number {
    let out = 0;
    for (let s = 0; s < 2 * this.c; s++) if (fits(s)) out |= 1 << s;
    return out;
  }

  own(k: Kind): number {
    const { c } = this;
    switch (k) {
      case 'c':
        return this.where((s) => s % c === 0);
      case 'C':
        return this.where((s) => s % c !== 0);
      case 'p':
        return this.where((s) => s % c === c - 1);
      case 'P':
        return this.where((s) => s % c !== c - 1);
      case 's':
        return this.where((s) => s < c);
      case 'u':
        return this.where((s) => s >= c);
      case 'e':
        return this.where((s) => s % c === 0 || s % c === c - 1);
      case 'b':
        return this.where((s) => bits(at(this.next, s)) === 2);
      case 'n':
      case 'N':
      case 'a':
      case 'A':
      case 'o':
      case 'O':
      case 'v':
        return this.all;
    }
  }

  between(k: Kind): Masks {
    const { c } = this;
    const side = (s: number, t: number): boolean => s < c === t < c;
    switch (k) {
      case 'n':
      case 'b':
        return this.next;
      case 'N':
        return this.pairs((s, t) => !nextTo(c, s, t));
      case 'a':
        return this.pairs((s, t) => across(c, s, t));
      case 'A':
        return this.pairs((s, t) => !across(c, s, t));
      case 'o':
        return this.pairs(side);
      case 'O':
        return this.pairs((s, t) => !side(s, t));
      case 'c':
      case 'C':
      case 'p':
      case 'P':
      case 's':
      case 'u':
      case 'e':
      case 'v':
        return this.pairs(() => true);
    }
  }
}

export class Sim {
  private readonly level: Level;
  private readonly chairs: Chairs;
  private readonly own: number[];
  private readonly links: Link[][];
  private readonly roomy: readonly number[];
  private readonly seat: number[];
  private taken = 0;
  private tried = 0;

  constructor(level: Level) {
    this.level = level;
    this.chairs = new Chairs(level.c);
    this.own = level.g.map(() => this.chairs.all);
    this.links = level.g.map(() => []);
    this.roomy = level.r.filter((r) => r.k === 'v').map((r) => r.g);
    for (const r of level.r) this.add(r);
    this.seat = level.g.map(() => -1);
  }

  private add(r: Rule): void {
    this.own[r.g] = at(this.own, r.g) & this.chairs.own(r.k);
    const masks = this.chairs.between(r.k);
    for (const other of [r.x, r.y]) {
      if (other < 0) continue;
      at(this.links, r.g).push({ other, masks });
      at(this.links, other).push({ other: r.g, masks });
    }
  }

  private put(g: number, s: number): void {
    this.seat[g] = s;
    this.taken |= 1 << s;
  }

  private lift(g: number): void {
    this.taken &= ~(1 << at(this.seat, g));
    this.seat[g] = -1;
  }

  private room(): boolean {
    return this.roomy.every((g) => {
      const s = at(this.seat, g);
      return s < 0 || (at(this.chairs.next, s) & ~this.taken) !== 0;
    });
  }

  private reset(): void {
    this.taken = 0;
    this.tried = 0;
    this.level.g.forEach((_, g) => {
      this.seat[g] = -1;
      if (g < this.level.fix) this.put(g, at(this.level.sol, g));
    });
  }

  private narrow(domains: number[], g: number): boolean {
    for (const { other, masks } of at(this.links, g))
      if (at(this.seat, other) < 0) domains[other] = at(domains, other) & at(masks, at(this.seat, g));
    return domains.every((d, h) => at(this.seat, h) >= 0 || (d & ~this.taken) !== 0);
  }

  other(): number[] | null | undefined {
    this.reset();
    const domains = [...this.own];
    for (let g = 0; g < this.level.fix; g++) this.narrow(domains, g);
    const found = this.search(domains, false);
    return this.tried > NODES ? undefined : found;
  }

  private tightest(domains: readonly number[]): number {
    let best = -1;
    let least = Infinity;
    for (let g = 0; g < domains.length; g++) {
      if (at(this.seat, g) >= 0) continue;
      const n = bits(at(domains, g) & ~this.taken);
      if (n < least) {
        least = n;
        best = g;
      }
    }
    return best;
  }

  private search(domains: readonly number[], differs: boolean): number[] | null {
    const g = this.tightest(domains);
    if (g < 0) return differs ? [...this.seat] : null;
    for (let m = at(domains, g) & ~this.taken; m && this.tried <= NODES; m &= m - 1) {
      const s = 31 - Math.clz32(m & -m);
      this.tried++;
      this.put(g, s);
      const next = [...domains];
      const found = this.room() && this.narrow(next, g) ? this.search(next, differs || s !== this.level.sol[g]) : null;
      this.lift(g);
      if (found) return found;
    }
    return null;
  }

  private choose(random: Rng): number {
    let best = -1;
    let most = -1;
    for (let g = 0; g < this.seat.length; g++) {
      if (at(this.seat, g) >= 0) continue;
      const known = at(this.links, g).filter((l) => at(this.seat, l.other) >= 0).length;
      const places = this.own[g] === this.chairs.all ? 0 : 1;
      const score = known + places + random() * 1.5;
      if (score > most) {
        most = score;
        best = g;
      }
    }
    return best;
  }

  private open(g: number): number[] {
    let mask = at(this.own, g) & ~this.taken;
    for (const { other, masks } of at(this.links, g)) {
      const t = at(this.seat, other);
      if (t >= 0) mask &= at(masks, t);
    }
    const out: number[] = [];
    for (let m = mask; m; m &= m - 1) {
      const s = 31 - Math.clz32(m & -m);
      this.put(g, s);
      if (this.room()) out.push(s);
      this.lift(g);
    }
    return out;
  }

  private play(random: Rng, standing: number): boolean {
    if (!standing) return true;
    const g = this.choose(random);
    for (const s of random.shuffle(this.open(g))) {
      this.put(g, s);
      if (++this.tried > LIMIT || this.play(random, standing - 1)) return true;
      this.lift(g);
    }
    return false;
  }

  rate(games: number, random: Rng): number {
    const standing = this.level.g.length - this.level.fix;
    let total = 0;
    for (let k = 0; k < games; k++) {
      this.reset();
      this.play(random, standing);
      total += this.tried;
    }
    return Math.round(Math.log2(total / games / standing) * 1000) / 1000;
  }
}
