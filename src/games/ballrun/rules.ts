import type { Rng } from '../../lib/rng.ts';
import { Course } from './course.ts';
import { BALL, reachOf } from './lane.ts';
import {
  HIT_LONG,
  FLASH_TIME,
  HOLE_HALF,
  PULL,
  START_SPEED,
  UNIT,
  onSlab,
  reachAcross,
  slabUnder,
  speedOfLevel,
  surfaceAt,
  thingAt,
  type Platform,
} from './platform.ts';

const HOLE_EDGE = 0.2;
const SURGE = 2.6;
const KEY_SPEED = 5.5;
const NEAR = 0.24;
const EDGE_NEAR = 0.25;
const EDGE_GRACE = 0.12;
const STREAK_TIME = 5;
const WIDEST = 10;
const BONUS = 10;

export type Death = 'block' | 'hole' | 'fall';

export class World {
  readonly course = new Course();
  distance = 0;
  speed = START_SPEED;
  x = 0;
  y = 0;
  ground = 0;
  glide = 0;
  at = 0;
  air = false;
  flash = 0;
  score = 0;
  time = 0;
  dead: Death | null = null;
  fallSide = 0;
  nears = 0;
  streak = 0;
  nearSide = 0;
  lands = 0;
  boosts = 0;
  bonuses = 0;
  private was = 0;
  private units = 0;
  private judged = 0;
  private nearAt = 0;
  private closest = Infinity;
  private closestSide = 0;
  private takeoff = 0;
  private risky = false;

  begin(random: Rng): void {
    this.distance = this.x = this.was = this.y = this.ground = this.glide = this.at = 0;
    this.speed = START_SPEED;
    this.flash = this.score = this.time = this.takeoff = 0;
    this.nears = this.streak = this.lands = this.boosts = this.bonuses = this.units = this.judged = 0;
    this.nearAt = 0;
    this.closest = Infinity;
    this.dead = null;
    this.air = this.risky = false;
    this.course.reset(random);
  }

  drag(by: number): void {
    if (!this.dead) this.x = Math.max(-WIDEST, Math.min(WIDEST, this.x + by));
  }

  step(dt: number): void {
    if (this.dead) return;
    this.time += dt;
    this.drag(this.glide * KEY_SPEED * dt);
    this.roll(dt);
    const here = this.course.platform(this.at);
    if (!here) return;
    if (this.air) this.fly(here);
    else this.ride(here, dt);
    this.was = this.x;
    this.count();
  }

  private roll(dt: number): void {
    this.speed += (speedOfLevel(this.boosts) - this.speed) * Math.min(1, dt * SURGE);
    this.distance += this.speed * dt;
    this.flash = Math.max(0, this.flash - dt);
  }

  private ride(here: Platform, dt: number): void {
    this.drag(-PULL * here.slope * dt);
    if (here.rails) this.fence(here.main.x, here.main.half / Math.hypot(1, here.slope));
    this.y = surfaceAt(here, this.x);
    this.ground = here.level;
    this.boost(here);
    if (this.distance > here.end) this.leave();
    else if (!here.rails && !onSlab(slabUnder(here, this.x), here.slope, this.x, EDGE_GRACE)) this.fall(here);
    else this.meet(here);
  }

  private fence(middle: number, half: number): void {
    const room = half - BALL * 0.6;
    this.x = Math.max(middle - room, Math.min(middle + room, this.x));
  }

  private boost(here: Platform): void {
    if (here.gate < 0 || this.distance < here.gate || this.boosts > here.boosts) return;
    this.boosts++;
    this.flash = FLASH_TIME;
  }

  private fall(here: Platform): void {
    this.dead = 'fall';
    this.fallSide = Math.sign(this.x - slabUnder(here, this.x).x) || 1;
  }

  private leave(): void {
    this.air = true;
    this.takeoff = this.y;
    this.closest = Infinity;
    this.judged = 0;
    if (this.risky) this.pay();
  }

  private pay(): void {
    this.risky = false;
    this.bonuses++;
    this.score += BONUS * (this.boosts + 1);
  }

  private fly(from: Platform): void {
    const next = this.course.platform(this.at + 1);
    if (!next) return;
    const part = Math.min(1, (this.distance - from.end) / (next.start - from.end));
    if (next.rails) this.guide(from, next, part);
    const to = Math.min(this.takeoff, surfaceAt(next, this.x));
    this.y = this.takeoff + (to - this.takeoff) * part * part;
    this.ground = from.level + (next.level - from.level) * part;
    if (part >= 1) this.land(next);
  }

  private guide(from: Platform, next: Platform, part: number): void {
    const [a, b] = [from.main, next.main];
    const narrow = a.half / Math.hypot(1, from.slope);
    const wide = b.half / Math.hypot(1, next.slope);
    this.fence(a.x + (b.x - a.x) * part, narrow + (wide - narrow) * part);
  }

  private land(next: Platform): void {
    this.at++;
    this.air = false;
    this.lands++;
    this.course.reach(this.at);
    const slab = slabUnder(next, this.x);
    if (!onSlab(slab, next.slope, this.x, EDGE_GRACE)) {
      this.fall(next);
      return;
    }
    this.risky = slab === next.side;
    const room = reachAcross(slab, next.slope) - Math.abs(this.x - slab.x);
    if (room < EDGE_NEAR && !next.rails) this.narrow(Math.sign(this.x - slab.x));
  }

  private meet(here: Platform): void {
    const low = Math.min(this.was, this.x);
    const high = Math.max(this.was, this.x);
    for (let i = this.judged; i < here.count; i++) {
      const thing = here.things[i];
      if (!thing) return;
      const off = this.distance - thing.d;
      if (off < -HIT_LONG) return;
      if (off > HIT_LONG) {
        this.pass(here, i);
        continue;
      }
      const at = thingAt(here, thing, -off);
      const clearance = Math.max(at - high, low - at) - reachOf(thing);
      if (thing.kind === 'block' && clearance < 0) this.dead = 'block';
      else if (thing.kind === 'hole' && clearance < 0 && Math.abs(off) < HOLE_HALF - HOLE_EDGE) this.dead = 'hole';
      if (clearance >= 0 && clearance < this.closest) {
        this.closest = clearance;
        this.closestSide = Math.sign(at - this.x);
      }
    }
  }

  private pass(here: Platform, i: number): void {
    this.judged = i + 1;
    if (here.things[i + 1]?.d === here.things[i]?.d && i + 1 < here.count) return;
    if (this.closest < NEAR) this.narrow(this.closestSide);
    this.closest = Infinity;
  }

  private narrow(side: number): void {
    this.streak = this.time - this.nearAt < STREAK_TIME ? this.streak + 1 : 0;
    this.nearAt = this.time;
    this.nearSide = side;
    this.nears++;
  }

  private count(): void {
    const reached = Math.floor(this.distance / UNIT);
    if (this.dead || reached <= this.units) return;
    this.score += (reached - this.units) * (this.boosts + 1);
    this.units = reached;
  }
}
