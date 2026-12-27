import type { Rng } from '../../lib/rng.ts';
import { EDGE_X, reachOf } from './lane.ts';
import {
  HIT_LONG,
  KICK,
  KICK_TIME,
  LIP_AT,
  RAMP_HALF,
  ROW,
  START_SPEED,
  Track,
  centreOf,
  gateRow,
  speedOfLevel,
  thingAt,
  type Row,
} from './track.ts';

export const HOLE_HALF = 1;

const HOLE_EDGE = 0.2;
const LAUNCH_END = 0.6;
const RAMP_GRACE = 0.05;
const KEY_SPEED = 5.5;
const NEAR = 0.24;
const STREAK_TIME = 5;

export type Death = 'block' | 'hole';

export class World {
  readonly track = new Track();
  distance = 0;
  speed = START_SPEED;
  x = 0;
  glide = 0;
  air = 0;
  kick = 0;
  flight = 1;
  score = 0;
  time = 0;
  dead: Death | null = null;
  nears = 0;
  streak = 0;
  nearSide = 0;
  leaps = 0;
  boosts = 0;
  private was = 0;
  private rows = 0;
  private judged = 0;
  private nearAt = 0;
  private closest = Infinity;
  private closestSide = 0;

  begin(random: Rng): void {
    this.distance = 0;
    this.speed = START_SPEED;
    this.x = this.was = this.glide = 0;
    this.air = this.kick = this.score = this.time = 0;
    this.nears = this.streak = this.leaps = this.boosts = this.rows = this.judged = 0;
    this.nearAt = 0;
    this.closest = Infinity;
    this.dead = null;
    this.track.reset(random);
  }

  drag(by: number): void {
    if (!this.dead) this.x = Math.max(-EDGE_X, Math.min(EDGE_X, this.x + by));
  }

  step(dt: number): void {
    if (this.dead) return;
    this.time += dt;
    this.drag(this.glide * KEY_SPEED * dt);
    this.run(dt);
    this.ramp();
    const row = this.track.row(Math.floor(this.distance / ROW));
    if (row) this.touch(row);
    this.was = this.x;
    this.judge();
    this.count();
  }

  private run(dt: number): void {
    this.pass();
    const target = speedOfLevel(this.boosts) * (1 + (KICK * this.kick) / KICK_TIME);
    this.speed += (target - this.speed) * Math.min(1, dt * 8);
    this.distance += this.speed * dt;
    this.kick = Math.max(0, this.kick - dt);
    this.air = Math.max(0, this.air - this.speed * dt);
  }

  private pass(): void {
    if (this.distance < centreOf(gateRow(this.boosts))) return;
    this.boosts++;
    this.kick = KICK_TIME;
  }

  private ramp(): void {
    const index = Math.floor((this.distance + LIP_AT) / ROW);
    const row = this.track.row(index);
    const ramp = row?.ramp ?? null;
    if (ramp === null || !row || this.air > 0) return;
    const ahead = centreOf(index) - this.distance;
    if (ahead > LIP_AT || ahead < LAUNCH_END || Math.abs(this.x - ramp) > RAMP_HALF + RAMP_GRACE) return;
    this.air = this.flight = row.flight;
    this.leaps++;
  }

  private touch(row: Row): void {
    const off = this.distance - centreOf(row.index);
    if (Math.abs(off) < HIT_LONG) this.meet(row, off);
    if (row.ramp !== null && this.air === 0 && Math.abs(off) < HOLE_HALF - HOLE_EDGE) this.dead = 'hole';
  }

  private meet(row: Row, off: number): void {
    const low = Math.min(this.was, this.x);
    const high = Math.max(this.was, this.x);
    for (const thing of row.things) {
      if (thing.kind === 'none') continue;
      const at = thingAt(row, thing, -off);
      const clearance = Math.max(at - high, low - at) - reachOf(thing);
      if (thing.kind === 'block' && clearance < 0) this.dead = 'block';
      else if (thing.kind === 'hole') this.fallInto(at, reachOf(thing), off);
      if (clearance >= 0 && clearance < this.closest) {
        this.closest = clearance;
        this.closestSide = Math.sign(at - this.x);
      }
    }
  }

  private fallInto(at: number, reach: number, off: number): void {
    if (this.air === 0 && Math.abs(this.x - at) < reach && Math.abs(off) < HOLE_HALF - HOLE_EDGE) this.dead = 'hole';
  }

  private judge(): void {
    while (!this.dead && centreOf(this.judged) + HIT_LONG < this.distance) {
      this.judged++;
      if (this.closest < NEAR) this.narrow();
      this.closest = Infinity;
    }
  }

  private narrow(): void {
    this.streak = this.time - this.nearAt < STREAK_TIME ? this.streak + 1 : 0;
    this.nearAt = this.time;
    this.nearSide = this.closestSide;
    this.nears++;
  }

  private count(): void {
    const reached = Math.floor(this.distance / ROW);
    if (this.dead || reached <= this.rows) return;
    this.score += (reached - this.rows) * (this.boosts + 1);
    this.rows = reached;
    this.track.reach(reached);
  }
}
