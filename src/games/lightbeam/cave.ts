import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { DX, DY, type Color } from './rules.ts';

export type Special = 'rock' | 'cube' | 'color' | 'bat' | 'chain' | 'lamps';

export interface Plan {
  readonly w: number;
  readonly h: number;
  readonly rules: readonly Special[];
  readonly used: number;
  readonly spare: number;
}

export interface Cave {
  readonly rows: readonly string[];
  readonly links: readonly (readonly [number, number])[];
}

type Thing =
  | { readonly t: 'lamp'; readonly d: number }
  | { readonly t: 'mirror' | 'cube'; readonly lean: number }
  | { readonly t: 'glass' | 'crystal'; readonly c: Color }
  | { readonly t: 'open' | 'rock' | 'bat' };

interface Ray {
  readonly i: number;
  readonly d: number;
  readonly c: Color;
  readonly lamp: number;
  readonly bent: boolean;
  readonly tip: number;
  readonly tipColor: Color;
}

type Spot = readonly [number, Color];

const TINTS = [1, 2, 3] as const;

class Builder {
  private readonly plan: Plan;
  private readonly random: Rng;
  private readonly cells: (Thing | undefined)[];
  private readonly rays: Ray[] = [];
  private readonly seen = new Set<number>();
  private readonly tips: Spot[] = [];
  private readonly passed: Spot[] = [];
  private readonly bent = new Set<number>();
  private used = 0;
  private cubes: number;
  private glass: number;

  constructor(plan: Plan, seed: number) {
    this.plan = plan;
    this.random = rng(seed);
    this.cells = Array.from({ length: plan.w * plan.h }, () => undefined);
    this.cubes = this.has('cube') ? 1 + (plan.used > 6 ? this.random.int(2) : 0) : 0;
    this.glass = this.has('color') ? 1 + (plan.used > 5 ? this.random.int(2) : 0) : 0;
  }

  build(): Cave | null {
    const lamps = this.has('lamps') ? 2 : 1;
    if (!this.placeLamps(lamps)) return null;
    this.grow();
    if (this.used < this.plan.used || this.bent.size < lamps) return null;
    if (this.has('cube') && !this.stands('cube')) return null;
    if (this.has('color') && !this.stands('glass')) return null;
    if (!this.placeCrystals() || !this.placeLures()) return null;
    const links = this.has('chain') ? this.chain() : [];
    return links && { rows: this.write(this.scramble(links)), links };
  }

  private has(rule: Special): boolean {
    return this.plan.rules.includes(rule);
  }

  private stands(t: Thing['t']): boolean {
    return this.cells.some((thing) => thing?.t === t);
  }

  private step(i: number, d: number): number {
    const { w, h } = this.plan;
    const x = (i % w) + at(DX, d);
    const y = Math.floor(i / w) + at(DY, d);
    return x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x;
  }

  private placeLamps(count: number): boolean {
    const { w, h } = this.plan;
    for (let lamp = 0, tries = 0; lamp < count; tries++) {
      if (tries > 40) return false;
      const side = this.random.int(4);
      const along = this.random.int(side % 2 ? h : w);
      const i = at([along, along * w + w - 1, (h - 1) * w + along, along * w], side);
      if (this.cells[i]) continue;
      const d = (side + 2) % 4;
      this.cells[i] = { t: 'lamp', d };
      this.rays.push({ i, d, c: 0, lamp, bent: false, tip: -1, tipColor: 0 });
      lamp++;
    }
    return true;
  }

  private push(ray: Ray): void {
    const key = ray.i * 16 + ray.d * 4 + ray.c;
    if (this.seen.has(key)) return;
    this.seen.add(key);
    this.rays.push(ray);
  }

  private end(ray: Ray): void {
    if (ray.tip >= 0) this.tips.push([ray.tip, ray.tipColor]);
  }

  private grow(): void {
    for (const ray of this.rays) {
      const j = this.step(ray.i, ray.d);
      if (j < 0) this.end(ray);
      else this.pass(ray, j, (this.cells[j] ??= this.invent(ray, j)));
    }
  }

  private invent(ray: Ray, j: number): Thing {
    const { random, plan } = this;
    const roll = random.int(100);
    const free = [ray.d ^ 1, 3 - ray.d].filter((d) => {
      const k = this.step(j, d);
      return k >= 0 && !this.cells[k];
    });
    if (this.used < plan.used && free.length && roll < 45) {
      this.used++;
      const out = random.pick(free);
      const cube = this.cubes > 0 && random.int(plan.used - this.used + 1) < this.cubes;
      if (cube) this.cubes--;
      return { t: cube ? 'cube' : 'mirror', lean: out === (ray.d ^ 1) ? 0 : 1 };
    }
    if (this.glass > 0 && !ray.c && roll >= 80) {
      this.glass--;
      return { t: 'glass', c: random.pick(TINTS) };
    }
    return { t: 'open' };
  }

  private pass(ray: Ray, j: number, thing: Thing): void {
    const { d, c } = ray;
    if (thing.t === 'open') {
      if (ray.bent) this.passed.push([j, c]);
      this.push({ ...ray, i: j, tip: ray.bent ? j : ray.tip, tipColor: ray.bent ? c : ray.tipColor });
    } else if (thing.t === 'glass' && (!c || c === thing.c)) this.push({ ...ray, i: j, c: thing.c });
    else if (thing.t === 'mirror' || thing.t === 'cube') {
      this.bent.add(ray.lamp);
      const next = { i: j, c, lamp: ray.lamp, bent: true, tip: -1, tipColor: 0 } as const;
      this.push({ ...next, d: thing.lean ? 3 - d : d ^ 1 });
      if (thing.t === 'cube') this.push({ ...next, d });
    } else this.end(ray);
  }

  private placeCrystals(): boolean {
    let count = 0;
    let colored = 0;
    const put = ([i, c]: Spot): void => {
      if (this.cells[i]?.t !== 'open') return;
      const own = this.has('color') ? c : 0;
      if (own) colored++;
      count++;
      this.cells[i] = { t: 'crystal', c: own };
    };
    this.tips.forEach(put);
    const wanted = 2 + Math.floor(this.plan.used / 3) + this.random.int(2);
    for (const spot of this.random.shuffle(this.passed)) if (count < wanted) put(spot);
    return count >= 2 && count <= 6 && (!this.has('color') || colored > 0);
  }

  private lures(): number[] {
    const lures = new Set<number>();
    this.cells.forEach((thing, i) => {
      if (thing?.t !== 'mirror' && thing?.t !== 'cube') return;
      for (let d = 0; d < 4; d++)
        for (let j = this.step(i, d); j >= 0; j = this.step(j, d)) {
          const next = this.cells[j];
          if (!next) lures.add(j);
          else if (next.t !== 'open' && next.t !== 'crystal') break;
        }
    });
    return this.random.shuffle([...lures]);
  }

  private placeLures(): boolean {
    const spots = this.lures();
    const { random, plan } = this;
    const fill = (n: number, make: () => Thing): boolean => {
      for (let k = 0; k < n; k++) {
        const i = spots.pop();
        if (i === undefined) return false;
        this.cells[i] = make();
      }
      return true;
    };
    return (
      fill(plan.spare, () => ({ t: 'mirror', lean: random.int(2) })) &&
      (!this.has('bat') || fill(plan.used > 6 ? 2 : 1, () => ({ t: 'bat' }))) &&
      (!this.has('rock') || fill(random.int(2) + (plan.used > 6 ? 2 : 1), () => ({ t: 'rock' })))
    );
  }

  private turners(): number[] {
    return this.cells.flatMap((t, i) => (t?.t === 'mirror' || t?.t === 'cube' ? [i] : []));
  }

  private chain(): (readonly [number, number])[] | null {
    const mirrors = this.turners().filter((i) => this.cells[i]?.t === 'mirror');
    const onWay = (i: number): boolean => this.passesNear(i);
    const tied = this.random.shuffle(mirrors.filter(onWay));
    const others = this.random.shuffle(mirrors.filter((i) => !onWay(i)));
    const links: (readonly [number, number])[] = [];
    for (let k = 0; k < (this.plan.used > 8 ? 2 : 1); k++) {
      const a = tied.pop();
      const b = (this.random.int(3) ? undefined : others.pop()) ?? tied.pop();
      if (a === undefined || b === undefined) return null;
      links.push([Math.min(a, b), Math.max(a, b)]);
    }
    return links;
  }

  private passesNear(i: number): boolean {
    return this.rays.some((ray) => this.step(ray.i, ray.d) === i);
  }

  private scramble(links: readonly (readonly [number, number])[]): ReadonlySet<number> {
    const groups = this.turners().filter((i) => !links.some((l) => l[1] === i));
    const order = this.random.shuffle(groups);
    const count = Math.max(1, Math.floor((order.length * (45 + this.random.int(35))) / 100));
    const turned = new Set(order.slice(0, count));
    for (const [a, b] of links) if (turned.has(a)) turned.add(b);
    return turned;
  }

  private letter(thing: Thing | undefined, turned: boolean): string {
    switch (thing?.t) {
      case 'lamp':
        return '^>v<'.charAt(thing.d);
      case 'mirror':
        return thing.lean !== Number(turned) ? 'N' : 'Z';
      case 'cube':
        return thing.lean !== Number(turned) ? 'n' : 'z';
      case 'glass':
        return ' rab'.charAt(thing.c);
      case 'crystal':
        return 'CRAB'.charAt(thing.c);
      case 'rock':
        return '#';
      case 'bat':
        return 'w';
      case 'open':
      case undefined:
        return '.';
    }
  }

  private write(turned: ReadonlySet<number>): string[] {
    const { w, h } = this.plan;
    const all = this.cells.map((thing, i) => this.letter(thing, turned.has(i))).join('');
    return Array.from({ length: h }, (_, y) => all.slice(y * w, (y + 1) * w));
  }
}

export const lay = (plan: Plan, seed: number): Cave | null => new Builder(plan, seed).build();
