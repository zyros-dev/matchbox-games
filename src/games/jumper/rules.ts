import type { Rng } from '../../lib/rng.ts';
import { holds, placeOf, type Box } from './box.ts';
import { Course } from './course.ts';
import { BLAST, DROP_RADIUS, GRAVITY, HOP, RADIUS, WIDE, offset, paceOf, wrap } from './physics.ts';

export const BELOW = 92;
export const KEY_SPEED = 430;
const LEAD = 270;
const AHEAD = 1600;
const FOLLOW = 9;
const UNIT = 10;
const MOTE = 30;
const FIRST_HOP = 30;

export type Happening =
  | { readonly kind: 'land'; readonly box: Box; readonly streak: number }
  | { readonly kind: 'flare'; readonly box: Box; readonly zone: number }
  | { readonly kind: 'mote'; readonly box: Box; readonly points: number }
  | { readonly kind: 'splash' }
  | { readonly kind: 'fell' };

export class World {
  x = WIDE / 2;
  y = RADIUS + FIRST_HOP;
  speed = 0;
  floor = -BELOW;
  clock = 0;
  zone = 0;
  streak = 0;
  score = 0;
  glide = 0;
  blasting = false;
  dead: 'splash' | 'fell' | null = null;
  stood: Box;
  lands = 0;
  readonly happenings: Happening[] = [];
  readonly course: Course;
  private highest = 0;
  private height = 0;

  constructor(random: Rng) {
    this.course = new Course(random);
    this.course.fill(AHEAD);
    const first = this.course.boxes[0];
    if (!first) throw new Error('No first box');
    this.stood = first;
  }

  get multiplier(): number {
    return this.zone + 1;
  }

  drag(dx: number): void {
    if (!this.dead) this.x = wrap(this.x + dx);
  }

  step(dt: number): void {
    if (this.dead) return;
    const slow = dt * paceOf(this.zone);
    this.clock += slow;
    this.drag(this.glide * KEY_SPEED * dt);
    const was = this.y;
    this.y += this.speed * slow - (GRAVITY * slow * slow) / 2;
    this.speed -= GRAVITY * slow;
    if (this.speed <= 0) {
      this.blasting = false;
      this.land(was - RADIUS, this.y - RADIUS);
    }
    this.climb();
    this.scroll(dt);
    this.splash();
    if (this.y + RADIUS < this.floor) this.die('fell');
    for (const box of this.course.boxes) if (box.burnt > 0) box.burnt += dt;
  }

  private land(was: number, now: number): void {
    for (const box of this.course.boxes) {
      if (box.y > was || box.y < now || !holds(box, this.x, this.clock)) continue;
      this.bounce(box);
      return;
    }
  }

  private bounce(box: Box): void {
    this.y = box.y + RADIUS;
    this.speed = HOP;
    this.lands++;
    this.streak = box.layer > this.highest ? this.streak + 1 : 0;
    this.highest = Math.max(this.highest, box.layer);
    this.stood = box;
    box.landed = this.lands;
    box.lives--;
    if (box.lives <= 0) box.burnt = 0.001;
    this.happenings.push({ kind: 'land', box, streak: this.streak });
    if (box.mote) this.take(box);
    if (box.kind === 'flare') this.blast(box);
  }

  private take(box: Box): void {
    box.mote = false;
    const points = MOTE * this.multiplier;
    this.score += points;
    this.happenings.push({ kind: 'mote', box, points });
  }

  private blast(box: Box): void {
    this.zone++;
    this.speed = BLAST;
    this.blasting = true;
    this.happenings.push({ kind: 'flare', box, zone: this.zone });
  }

  private climb(): void {
    const height = Math.floor(this.y / UNIT);
    if (height <= this.height) return;
    this.score += (height - this.height) * this.multiplier;
    this.height = height;
  }

  private scroll(dt: number): void {
    const aim = Math.max(this.stood.y - BELOW, this.y - LEAD, this.floor);
    this.floor += (aim - this.floor) * (1 - Math.exp(-dt * FOLLOW));
    this.course.fill(this.floor + AHEAD);
    this.course.trim(this.floor - 60);
  }

  private splash(): void {
    for (const drop of this.course.drops)
      if (Math.hypot(offset(this.x, drop.x), this.y - drop.y) < RADIUS + DROP_RADIUS - 3) this.die('splash');
  }

  private die(how: 'splash' | 'fell'): void {
    if (this.dead) return;
    this.dead = how;
    this.happenings.push({ kind: how });
  }

  xOf(box: Box): number {
    return placeOf(box, this.clock);
  }
}
