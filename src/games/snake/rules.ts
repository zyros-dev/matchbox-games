import type { Way } from '../../components/pad.ts';
import type { Rng } from '../../lib/rng.ts';
import { BACK, STEPS, apart, around, beside, cellAt, colOf, rowOf } from './grid.ts';
import { pickCell, pickHoles, staysOpen } from './land.ts';

export const GRACE = 0.12;
export const GOLD_LIFE = 6.5;
export const MARK_TIME = 2.2;
export const STREAK_TIME = 4;
export const GOLD_FROM = 4;
export const STONES_FROM = 12;
export const HOLES_FROM = 20;

const SLOWEST_STEP = 0.155;
const FASTEST_STEP = 0.095;
const QUICKER = 0.0026;
const GOLD_EVERY = 5;
const STONE_EVERY = 3;
const MOST_STONES = 12;
const MARK_PATIENCE = -3;
const START_LENGTH = 4;

export interface Link {
  readonly at: number;
  readonly via: number | null;
}

export interface Timed {
  readonly at: number;
  left: number;
}

export type News =
  | { readonly kind: 'eat' | 'gold'; readonly at: number; readonly points: number; readonly streak: number }
  | { readonly kind: 'stone'; readonly at: number }
  | { readonly kind: 'new'; readonly what: 'gold' | 'stones' | 'holes' }
  | { readonly kind: 'saved' | 'tunnel' | 'crash' };

export class World {
  body: Link[] = [];
  way: Way = 'up';
  queue: Way[] = [];
  moved = 0;
  waited = 0;
  stuck = false;
  dead = false;
  eaten = 0;
  steps = 0;
  clock = 0;
  food = 0;
  gold: Timed | null = null;
  mark: Timed | null = null;
  holes: readonly [number, number] | null = null;
  readonly stones = new Set<number>();
  news: News[] = [];
  private grow = 0;
  private streak = 0;
  private ate = -STREAK_TIME;
  private readonly random: Rng;

  constructor(random: Rng) {
    this.random = random;
    this.body = Array.from({ length: START_LENGTH }, (_, i) => ({ at: cellAt(6, 11 + i), via: null }));
    this.food = cellAt(2 + random.int(9), 3 + random.int(4));
  }

  get head(): number {
    return this.body[0]?.at ?? 0;
  }

  get growing(): boolean {
    return this.grow > 0;
  }

  get stepTime(): number {
    return Math.max(FASTEST_STEP, SLOWEST_STEP - this.eaten * QUICKER);
  }

  get facing(): Way {
    return this.queue[0] ?? this.way;
  }

  from(at: number, way: Way): Link | null {
    const next = beside(at, way);
    if (next === null) return null;
    const hole = this.holes?.indexOf(next) ?? -1;
    if (hole < 0) return { at: next, via: null };
    return { at: this.holes?.[1 - hole] ?? next, via: next };
  }

  filled(at: number): boolean {
    const length = this.body.length - (this.growing ? 0 : 1);
    for (let i = 0; i < length; i++) if (this.body[i]?.at === at) return true;
    return false;
  }

  free(to: Link | null): to is Link {
    return to !== null && !this.stones.has(to.at) && !this.filled(to.at);
  }

  turn(way: Way): boolean {
    if (this.dead) return false;
    if (this.stuck) return this.save(way);
    if (this.clock === 0) return this.aim(way);
    const last = this.queue.at(-1) ?? this.way;
    if (way === last || way === BACK[last]) return false;
    if (this.queue.length < 2) this.queue.push(way);
    else {
      const first = this.queue[0] ?? this.way;
      if (way === first || way === BACK[first]) return false;
      this.queue[1] = way;
    }
    return true;
  }

  private aim(way: Way): boolean {
    if (way === BACK.up) return false;
    this.way = way;
    return true;
  }

  step(dt: number): void {
    if (this.dead) return;
    this.clock += dt;
    this.burn(dt);
    this.harden(dt);
    if (this.stuck) {
      this.waited += dt;
      if (this.waited >= GRACE) this.crash();
      return;
    }
    this.moved += dt / this.stepTime;
    if (this.moved < 1) return;
    this.moved -= 1;
    this.arrive();
    this.choose();
  }

  private arrive(): void {
    const to = this.from(this.head, this.way);
    if (!to) return;
    this.body.unshift(to);
    if (this.grow > 0) this.grow--;
    else this.body.pop();
    this.steps++;
    if (to.via !== null) this.news.push({ kind: 'tunnel' });
    if (to.at === this.food) this.eat();
    if (to.at === this.gold?.at) this.eatGold(this.gold);
  }

  private choose(): void {
    this.way = this.queue.shift() ?? this.way;
    if (this.free(this.from(this.head, this.way))) return;
    this.stuck = true;
    this.waited = 0;
    this.moved = 0;
    const next = this.queue.shift();
    if (next) this.save(next);
  }

  private save(way: Way): boolean {
    if (way === BACK[this.way] || !this.free(this.from(this.head, way))) return false;
    this.way = way;
    this.stuck = false;
    this.queue = [];
    this.news.push({ kind: 'saved' });
    return true;
  }

  private crash(): void {
    this.dead = true;
    this.news.push({ kind: 'crash' });
  }

  private score(kind: 'eat' | 'gold', at: number, points: number): void {
    this.streak = this.clock - this.ate < STREAK_TIME ? this.streak + 1 : 0;
    this.ate = this.clock;
    this.grow++;
    this.news.push({ kind, at, points, streak: this.streak });
  }

  private eat(): void {
    this.score('eat', this.food, 1);
    this.eaten++;
    this.food = -1;
    this.food = pickCell(this.random, (at) => this.roomy(at) && apart(at, this.head) >= 4) ?? -1;
    if (this.food < 0) this.food = pickCell(this.random, (at) => this.empty(at)) ?? -1;
    this.deepen();
  }

  private eatGold(gold: Timed): void {
    this.score('gold', gold.at, 2 + Math.ceil((3 * gold.left) / GOLD_LIFE));
    this.gold = null;
  }

  private empty(at: number): boolean {
    return (
      !this.stones.has(at) &&
      !this.body.some((link) => link.at === at) &&
      !(this.holes?.includes(at) ?? false) &&
      at !== this.food &&
      at !== this.gold?.at &&
      at !== this.mark?.at
    );
  }

  private roomy(at: number): boolean {
    return this.empty(at) && around(at).filter((c) => !this.stones.has(c)).length >= 2;
  }

  private deepen(): void {
    const { eaten } = this;
    if (eaten >= GOLD_FROM && (eaten - GOLD_FROM) % GOLD_EVERY === 0) this.addGold();
    if (eaten >= STONES_FROM && (eaten - STONES_FROM) % STONE_EVERY === 0) this.addMark();
    if (eaten >= HOLES_FROM && !this.holes) this.addHoles();
  }

  private addGold(): void {
    const reach = (GOLD_LIFE * 0.55) / this.stepTime;
    const at = pickCell(this.random, (c) => {
      const far = apart(c, this.head);
      return this.roomy(c) && far >= 4 && far <= reach;
    });
    if (at === null || this.gold) return;
    this.gold = { at, left: GOLD_LIFE };
    if (this.eaten === GOLD_FROM) this.news.push({ kind: 'new', what: 'gold' });
  }

  private burn(dt: number): void {
    if (!this.gold) return;
    this.gold.left -= dt;
    if (this.gold.left <= 0) this.gold = null;
  }

  private inTheWay(at: number): boolean {
    if (apart(at, this.head) <= 3) return true;
    const [dx, dy] = STEPS[this.way];
    const x = colOf(at) - colOf(this.head);
    const y = rowOf(at) - rowOf(this.head);
    const ahead = x * dx + y * dy;
    return Math.abs(x * dy - y * dx) <= 1 && ahead > 0 && ahead <= 6;
  }

  private mayHarden(at: number): boolean {
    if (this.holes?.some((hole) => apart(hole, at) <= 2)) return false;
    return staysOpen(new Set([...this.stones, at]));
  }

  private addMark(): void {
    if (this.mark || this.stones.size >= MOST_STONES) return;
    const at = pickCell(this.random, (c) => this.empty(c) && !this.inTheWay(c) && this.mayHarden(c));
    if (at === null) return;
    this.mark = { at, left: MARK_TIME };
    if (!this.stones.size) this.news.push({ kind: 'new', what: 'stones' });
  }

  private harden(dt: number): void {
    const { mark } = this;
    if (!mark) return;
    mark.left -= dt;
    if (mark.left > 0) return;
    const { at } = mark;
    const taken = this.body.some((link) => link.at === at) || at === this.food || at === this.gold?.at;
    if (!taken && !this.inTheWay(at) && this.mayHarden(at)) {
      this.stones.add(at);
      this.mark = null;
      this.news.push({ kind: 'stone', at });
    } else if (mark.left < MARK_PATIENCE) this.mark = null;
  }

  private addHoles(): void {
    this.holes = pickHoles(
      this.random,
      (at) => this.empty(at) && apart(at, this.head) >= 5 && ![...this.stones].some((stone) => apart(stone, at) <= 2),
    );
    if (this.holes) this.news.push({ kind: 'new', what: 'holes' });
  }
}
