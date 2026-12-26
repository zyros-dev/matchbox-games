import type { Rng } from '../../lib/rng.ts';
import { at, isRecord } from '../../lib/util.ts';
import { SLOTS, Solver, type Ball } from './physics.ts';

export const WIDTH = 310;
export const FLOOR = 450;
const WIDEST = 360;
const DEEPEST = 500;
export const LINE = 76;
export const HELD = 36;
export const RADII = [13, 17, 22, 26, 31, 36, 42, 49, 57, 67, 80] as const;
export const LAST = RADII.length - 1;
export const DOOM = 2.2;
const WEIGHTS = [20, 24, 24, 19, 13] as const;
const GENTLE = 6;
const AGAIN = 0.45;
const SETTLES = 0.9;
const GROWS = 0.14;
const TOUCHES = 0.6;
const CHAIN = 0.9;
const NUDGE = 70;
export const BONUS = 500;

export interface Fruit extends Ball {
  kind: number;
  age: number;
  above: number;
}

export type Happening =
  | { readonly type: 'drop'; readonly kind: number }
  | { readonly type: 'land'; readonly speed: number; readonly kind: number }
  | {
      readonly type: 'merge';
      readonly x: number;
      readonly y: number;
      readonly kind: number;
      readonly chain: number;
      readonly points: number;
    };

export const pointsFor = (kind: number): number => (kind > LAST ? BONUS : (kind * (kind + 1)) / 2);

const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value));

export class Crate {
  readonly fruits: Fruit[] = [];
  readonly news: Happening[] = [];
  aim = WIDTH / 2;
  hand = 0;
  next = 0;
  drops = 0;
  wait = 0;
  chain = 0;
  gained = 0;
  lost = false;
  private quiet = 0;
  private ids = 1;
  private readonly free: number[] = [];
  private readonly solver = new Solver(WIDTH, FLOOR);
  private random: Rng | null = null;

  begin(random: Rng, kept: unknown): void {
    this.random = random;
    this.fruits.length = 0;
    this.news.length = 0;
    this.free.length = 0;
    for (let slot = SLOTS - 1; slot >= 0; slot--) this.free.push(slot);
    this.solver.forget();
    this.aim = WIDTH / 2;
    this.wait = this.chain = this.gained = this.quiet = this.drops = 0;
    this.lost = false;
    this.ids = 1;
    const state = readState(kept);
    if (state) this.restore(state);
    for (let i = 0; i < this.drops; i++) random();
    this.hand = this.roll(this.drops);
    this.next = this.roll(this.drops + 1);
  }

  get ready(): boolean {
    return this.wait <= 0 && !this.lost;
  }

  get danger(): number {
    let most = 0;
    for (const fruit of this.fruits) most = Math.max(most, fruit.above);
    return most / DOOM;
  }

  point(x: number): void {
    const r = at(RADII, this.hand);
    this.aim = clamp(x, r, WIDTH - r);
  }

  drop(): boolean {
    if (!this.ready || !this.free.length) return false;
    this.point(this.aim);
    const fruit = this.add(this.hand, this.aim, HELD);
    fruit.vy = 120;
    fruit.spin = (this.aim - WIDTH / 2) / 400;
    this.note({ type: 'drop', kind: this.hand });
    this.drops++;
    this.hand = this.next;
    this.next = this.roll(this.drops + 1);
    this.wait = AGAIN;
    return true;
  }

  landing(x: number, r: number): number {
    let y = FLOOR - r;
    for (const fruit of this.fruits) {
      const reach = fruit.r + r;
      const dx = Math.abs(fruit.x - x);
      if (dx < reach) y = Math.min(y, fruit.y - Math.sqrt(reach * reach - dx * dx));
    }
    return Math.max(HELD, y);
  }

  step(dt: number): void {
    if (this.lost) return;
    this.wait -= dt;
    this.quiet += dt;
    if (this.quiet > CHAIN) this.chain = 0;
    this.grow(dt);
    this.solver.step(this.fruits, dt);
    this.mergeTouching();
    this.watch(dt);
  }

  keep(): unknown {
    const round = (v: number): number => Math.round(v * 100) / 100;
    return {
      drops: this.drops,
      aim: round(this.aim),
      fruits: this.fruits.map((f) => [f.kind, f.x, f.y, f.vx, f.vy, f.angle, f.spin, f.age, f.above].map(round)),
    };
  }

  add(kind: number, x: number, y: number): Fruit {
    const slot = this.free.pop() ?? 0;
    const fruit: Fruit = {
      id: this.ids++,
      slot,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      angle: 0,
      spin: 0,
      r: at(RADII, kind),
      hit: 0,
      age: 0,
      above: 0,
    };
    this.fruits.push(fruit);
    return fruit;
  }

  private restore(state: State): void {
    this.drops = state.drops;
    this.aim = Math.min(state.aim, WIDTH);
    for (const [kind, x, y, vx, vy, angle, spin, age, above] of state.fruits) {
      const r = at(RADII, kind);
      const fruit = this.add(kind, clamp(x, r, WIDTH - r), Math.min(y, FLOOR - r));
      Object.assign(fruit, { vx, vy, angle, spin, age, above });
    }
  }

  private roll(turn: number): number {
    const most = turn < 2 ? 2 : turn < GENTLE ? 3 : WEIGHTS.length;
    let total = 0;
    for (let k = 0; k < most; k++) total += at(WEIGHTS, k);
    let left = (this.random?.() ?? 0) * total;
    let kind = 0;
    while (kind < most - 1 && left >= at(WEIGHTS, kind)) left -= at(WEIGHTS, kind++);
    return kind;
  }

  private note(news: Happening): void {
    if (this.news.length < 40) this.news.push(news);
  }

  private grow(dt: number): void {
    for (const fruit of this.fruits) {
      const full = at(RADII, fruit.kind);
      if (fruit.r >= full) continue;
      const small = at(RADII, fruit.kind - 1);
      fruit.r = Math.min(full, fruit.r + ((full - small) * dt) / GROWS);
    }
  }

  private mergeTouching(): void {
    for (let i = 0; i < this.fruits.length; i++) {
      const a = at(this.fruits, i);
      for (let k = i + 1; k < this.fruits.length; k++) {
        const b = at(this.fruits, k);
        if (a.kind !== b.kind) continue;
        const reach = a.r + b.r + TOUCHES;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (dx * dx + dy * dy > reach * reach) continue;
        this.merge(i, k);
        i--;
        break;
      }
    }
  }

  private merge(i: number, k: number): void {
    const [b] = this.fruits.splice(k, 1) as [Fruit];
    const [a] = this.fruits.splice(i, 1) as [Fruit];
    this.free.push(a.slot, b.slot);
    const kind = a.kind + 1;
    const x = (a.x + b.x) / 2;
    const y = (a.y + b.y) / 2;
    this.chain++;
    this.quiet = 0;
    const points = pointsFor(kind);
    this.gained += points;
    this.note({ type: 'merge', x, y, kind, chain: this.chain, points });
    if (kind > LAST) return;
    this.nudge(x, y, at(RADII, kind));
    const made = this.add(kind, x, y);
    made.r = a.r;
    made.x = clamp(x, made.r, WIDTH - made.r);
    made.vx = (a.vx + b.vx) / 2;
    made.vy = (a.vy + b.vy) / 2;
    made.spin = (a.spin + b.spin) / 2;
    made.angle = (a.angle + b.angle) / 4;
    made.age = SETTLES;
    made.above = Math.max(a.above, b.above) / 2;
  }

  private nudge(x: number, y: number, r: number): void {
    for (const fruit of this.fruits) {
      const dx = fruit.x - x;
      const dy = fruit.y - y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 0.001 || d > r + fruit.r + 6) continue;
      fruit.vx += (dx / d) * NUDGE;
      fruit.vy += (dy / d) * NUDGE;
    }
  }

  private watch(dt: number): void {
    for (const fruit of this.fruits) {
      fruit.age += dt;
      if (fruit.hit > 260) this.note({ type: 'land', speed: fruit.hit, kind: fruit.kind });
      const high = fruit.age > SETTLES && fruit.y - fruit.r < LINE;
      fruit.above = high ? fruit.above + dt : Math.max(0, fruit.above - dt * 3);
      if (fruit.above >= DOOM) this.lost = true;
    }
  }
}

type Saved = [number, number, number, number, number, number, number, number, number];

interface State {
  drops: number;
  aim: number;
  fruits: Saved[];
}

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function isFruit(v: unknown): v is Saved {
  if (!Array.isArray(v) || v.length !== 9 || !v.every(isNumber)) return false;
  const [kind, x, y, vx, vy, , , age, above] = v as Saved;
  const inside = x >= 0 && x <= WIDEST && y >= -DEEPEST && y <= DEEPEST;
  const calm = Math.abs(vx) < 5000 && Math.abs(vy) < 5000;
  return Number.isInteger(kind) && kind >= 0 && kind <= LAST && inside && calm && age >= 0 && above >= 0;
}

export function readState(v: unknown): State | null {
  if (!isRecord(v)) return null;
  const { drops, aim, fruits } = v;
  if (!isNumber(drops) || !Number.isInteger(drops) || drops < 0 || drops > 100000) return null;
  if (!isNumber(aim) || aim < 0 || aim > WIDEST) return null;
  if (!Array.isArray(fruits) || fruits.length >= SLOTS || !fruits.every(isFruit)) return null;
  return { drops, aim, fruits };
}
