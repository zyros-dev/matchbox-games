import type { Rng } from '../../lib/rng.ts';
import { holds, placeOf, type Box, type Item, type Power } from './box.ts';
import { Course } from './course.ts';
import {
  BLAST,
  DROP_HIT,
  GRAVITY,
  HOP,
  ITEM_HIT,
  RADIUS,
  SPRING_HOP,
  UNIT,
  WIDE,
  offset,
  paceOf,
  wrap,
} from './physics.ts';

export const BELOW = 92;
export const KEY_SPEED = 430;
export const ROCKET_TIME = 2;
export const MOTH_TIME = 5;
export const SPRINGS = 5;
const ROCKET_SPEED = 820;
const ROCKET_END = 420;
const TOSS = 1150;
const PULL = 120;
const LEAD = 270;
const AHEAD = 1600;
const FOLLOW = 9;
const FIRST_HOP = 30;
const SAFE_WIDTH = 124;
const SWEPT = 190;

export type Happening =
  | { readonly kind: 'land'; readonly box: Box; readonly streak: number; readonly impact: number }
  | { readonly kind: 'pad'; readonly box: Box }
  | { readonly kind: 'take'; readonly item: Item }
  | { readonly kind: 'shatter' }
  | { readonly kind: 'ended'; readonly power: Power }
  | { readonly kind: 'splash' }
  | { readonly kind: 'fell' };

export interface Gear {
  readonly kind: Power;
  left: number;
}

export class World {
  x = WIDE / 2;
  y = RADIUS + FIRST_HOP;
  speed = 0;
  floor = -BELOW;
  clock = 0;
  streak = 0;
  score = 0;
  glide = 0;
  blasting = false;
  soft = false;
  gear: Gear | null = null;
  dead: 'splash' | 'fell' | null = null;
  stood: Box;
  lands = 0;
  readonly happenings: Happening[] = [];
  readonly course: Course;
  private highest = 0;

  constructor(random: Rng) {
    this.course = new Course(random);
    this.course.fill(AHEAD);
    const first = this.course.boxes[0];
    if (!first) throw new Error('No first box');
    this.stood = first;
  }

  get pace(): number {
    return paceOf(this.stood.y);
  }

  get rocketing(): boolean {
    return this.gear?.kind === 'rocket';
  }

  get safe(): boolean {
    return this.soft || this.rocketing || this.gear?.kind === 'spring';
  }

  drag(dx: number): void {
    if (!this.dead) this.x = wrap(this.x + dx);
  }

  step(dt: number): void {
    if (this.dead) return;
    const slow = dt * this.pace;
    this.clock += slow;
    this.drag(this.glide * KEY_SPEED * dt);
    if (this.rocketing) this.y += ROCKET_SPEED * dt;
    else this.fall(slow);
    this.wear(dt);
    this.climb();
    this.scroll(dt);
    this.pick();
    this.splash();
    if (this.y + RADIUS < this.floor) this.drowned();
    for (const box of this.course.boxes) if (box.gone > 0) box.gone += dt;
  }

  xOf(box: Box): number {
    return placeOf(box, this.clock);
  }

  private fall(slow: number): void {
    const was = this.y;
    this.y += this.speed * slow - (GRAVITY * slow * slow) / 2;
    this.speed -= GRAVITY * slow;
    if (this.speed > 0) return;
    this.blasting = false;
    this.land(was - RADIUS, this.y - RADIUS);
  }

  private land(was: number, now: number): void {
    for (let i = this.course.boxes.length - 1; i >= 0; i--) {
      const box = this.course.boxes[i];
      if (!box || box.y > was || box.y < now || !holds(box, this.x, this.clock)) continue;
      this.bounce(box);
      return;
    }
  }

  private bounce(box: Box): void {
    const impact = -this.speed;
    this.y = box.y + RADIUS;
    this.speed = HOP;
    this.soft = false;
    this.lands++;
    this.streak = box.layer > this.highest ? this.streak + 1 : 0;
    this.highest = Math.max(this.highest, box.layer);
    this.stood = box;
    box.lives--;
    if (box.lives <= 0) box.gone = 0.001;
    this.renew(box.y);
    this.happenings.push({ kind: 'land', box, streak: this.streak, impact });
    if (this.gear?.kind === 'spring') this.sprung(this.gear);
    if (box.kind === 'pad') this.blast(box);
  }

  private renew(under: number): void {
    for (const box of this.course.boxes) {
      if (box.kind !== 'burn' || box.lives > 0 || box.y <= under) continue;
      box.lives = box.strength;
      box.gone = 0;
    }
  }

  private sprung(gear: Gear): void {
    this.speed = SPRING_HOP;
    this.soft = true;
    gear.left--;
    if (gear.left <= 0) this.drop(gear);
  }

  private blast(box: Box): void {
    this.speed = BLAST;
    this.blasting = this.soft = true;
    this.happenings.push({ kind: 'pad', box });
  }

  private wear(dt: number): void {
    const { gear } = this;
    if (!gear || gear.kind === 'spring' || gear.kind === 'lantern') return;
    if (gear.kind === 'moth') this.lure(dt);
    gear.left -= dt;
    if (gear.left > 0) return;
    if (gear.kind === 'rocket') this.landSoftly();
    this.drop(gear);
  }

  private drop(gear: Gear): void {
    this.gear = null;
    this.happenings.push({ kind: 'ended', power: gear.kind });
  }

  lured(): Box | null {
    const rising = this.speed > 0;
    const low = rising ? this.stood.y + 1 : -Infinity;
    const high = rising ? Infinity : this.y - RADIUS;
    const live = this.course.boxes.filter((b) => b.lives > 0 && b.kind !== 'pad' && b.y > low && b.y <= high);
    return (rising ? live[0] : live.at(-1)) ?? null;
  }

  private lure(dt: number): void {
    const box = this.lured();
    if (!box) return;
    const left = offset(this.x, this.xOf(box));
    this.drag(Math.sign(left) * Math.min(Math.abs(left), PULL * dt));
  }

  private landSoftly(): void {
    const feet = this.y - RADIUS;
    const below = this.course.boxes.filter((b) => b.y < feet - 20);
    const top = below.at(-1)?.y ?? feet - 50;
    const under = below.findLast((b) => b.y < top - 20)?.y ?? top - 100;
    const at = (top + under) / 2;
    this.course.put(this.x, at, SAFE_WIDTH);
    const { drops } = this.course;
    for (let i = drops.length - 1; i >= 0; i--) if (Math.abs((drops[i]?.y ?? 0) - at) < SWEPT) drops.splice(i, 1);
    this.speed = ROCKET_END;
    this.soft = true;
  }

  private pick(): void {
    if (this.rocketing) return;
    const { items } = this.course;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item || Math.hypot(offset(this.x, item.x), this.y - item.y) >= ITEM_HIT) continue;
      items.splice(i, 1);
      this.wield(item.kind);
      this.happenings.push({ kind: 'take', item });
      return;
    }
  }

  private wield(kind: Power): void {
    const left = { rocket: ROCKET_TIME, spring: SPRINGS, lantern: 1, moth: MOTH_TIME }[kind];
    this.gear = { kind, left };
    if (kind !== 'rocket') return;
    this.speed = 0;
    this.blasting = false;
  }

  private climb(): void {
    const height = Math.floor((this.y - RADIUS - FIRST_HOP) / UNIT);
    this.score = Math.max(this.score, height);
  }

  private scroll(dt: number): void {
    const aim = Math.max(this.stood.y - BELOW, this.y - LEAD, this.floor);
    this.floor += (aim - this.floor) * (1 - Math.exp(-dt * FOLLOW));
    this.course.fill(this.floor + AHEAD);
    this.course.trim(this.floor - 60);
  }

  private splash(): void {
    if (this.safe) return;
    const { drops } = this.course;
    const hit = drops.findIndex((d) => Math.hypot(offset(this.x, d.x), this.y - d.y) < DROP_HIT);
    if (hit < 0) return;
    if (this.gear?.kind !== 'lantern') {
      this.die('splash');
      return;
    }
    drops.splice(hit, 1);
    this.shatter();
  }

  private drowned(): void {
    if (this.gear?.kind !== 'lantern') {
      this.die('fell');
      return;
    }
    this.y = this.floor + RADIUS;
    this.speed = TOSS;
    this.blasting = true;
    this.shatter();
  }

  private shatter(): void {
    this.gear = null;
    this.soft = true;
    this.happenings.push({ kind: 'shatter' });
  }

  private die(how: 'splash' | 'fell'): void {
    if (this.dead) return;
    this.dead = how;
    this.happenings.push({ kind: how });
  }
}
