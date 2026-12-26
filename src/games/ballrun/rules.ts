import type { Rng } from '../../lib/rng.ts';
import {
  BOOST,
  BOOST_DISTANCE,
  JUMP_TIME,
  LANES,
  ROW,
  START_SPEED,
  Track,
  centreOf,
  has,
  slideAt,
  speedOfRow,
  type Row,
} from './track.ts';

export const LANE_TIME = 0.12;
export const HIT_SIDE = 0.57;
export const HIT_LONG = 0.85;
export const HOLE_HALF = 1;

const EDGE = 0.2;
const JUMP_MEMORY = 0.16;
const NEAR_TIME = 0.3;
const STREAK_TIME = 5;

export type Death = 'block' | 'hole';

export class World {
  readonly track = new Track();
  distance = 0;
  speed = START_SPEED;
  x = 1;
  lane = 1;
  air = 0;
  boost = 0;
  score = 0;
  time = 0;
  dead: Death | null = null;
  nears = 0;
  streak = 0;
  nearSide = 0;
  jumps = 0;
  boosts = 0;
  private wish = 0;
  private rows = 0;
  private judged = 0;
  private boosted = -1;
  private nearAt = 0;
  private readonly left = [-9, -9, -9];

  begin(random: Rng): void {
    this.distance = 0;
    this.speed = START_SPEED;
    this.x = this.lane = 1;
    this.air = this.boost = this.score = this.time = this.wish = 0;
    this.nears = this.streak = this.jumps = this.boosts = this.rows = this.judged = 0;
    this.boosted = -1;
    this.nearAt = 0;
    this.left.fill(-9);
    this.dead = null;
    this.track.reset(random);
  }

  steer(by: number): boolean {
    const next = Math.min(LANES - 1, Math.max(0, this.lane + by));
    if (next === this.lane || this.dead) return false;
    this.left[this.lane] = this.time;
    this.lane = next;
    return true;
  }

  jump(): void {
    if (this.dead) return;
    if (this.air > 0) this.wish = JUMP_MEMORY;
    else this.leap();
  }

  step(dt: number): void {
    if (this.dead) return;
    this.time += dt;
    this.run(dt);
    this.move(dt);
    const row = this.track.row(Math.floor(this.distance / ROW));
    if (row) this.touch(row);
    this.judge();
    this.count();
  }

  private leap(): void {
    this.air = JUMP_TIME;
    this.wish = 0;
    this.jumps++;
  }

  private run(dt: number): void {
    const target = speedOfRow(this.distance / ROW) * (this.boost > 0 ? BOOST : 1);
    this.speed += (target - this.speed) * Math.min(1, dt * 6);
    this.distance += this.speed * dt;
    this.boost = Math.max(0, this.boost - this.speed * dt);
  }

  private move(dt: number): void {
    const most = dt / LANE_TIME;
    this.x += Math.max(-most, Math.min(most, this.lane - this.x));
    this.wish = Math.max(0, this.wish - dt);
    if (this.air === 0) return;
    this.air = Math.max(0, this.air - dt);
    if (this.air === 0 && this.wish > 0) this.leap();
  }

  private touch(row: Row): void {
    const off = this.distance - centreOf(row.index);
    const under = Math.round(this.x);
    if (Math.abs(off) < HIT_LONG && this.hits(row)) this.dead = 'block';
    else if (this.air > 0) return;
    else if (has(row.hole, under) && Math.abs(off) < HOLE_HALF - EDGE) this.dead = 'hole';
    else if (has(row.boost, under) && this.boosted !== row.index) {
      this.boosted = row.index;
      this.boost = BOOST_DISTANCE;
      this.boosts++;
    }
  }

  private hits(row: Row): boolean {
    for (let lane = 0; lane < LANES; lane++) {
      if (!has(row.block, lane)) continue;
      const at = lane === row.slideTo ? slideAt(row, centreOf(row.index) - this.distance) : lane;
      if (Math.abs(this.x - at) < HIT_SIDE) return true;
    }
    return false;
  }

  private judge(): void {
    while (!this.dead && centreOf(this.judged) + HIT_LONG < this.distance) {
      const row = this.track.row(this.judged++);
      if (row) this.narrow(row);
    }
  }

  private narrow(row: Row): void {
    const passed = this.time - HIT_LONG / this.speed;
    for (let lane = 0; lane < LANES; lane++) {
      const danger = has(row.block, lane) || (has(row.hole, lane) && this.air === 0);
      const since = passed - (this.left[lane] ?? 0);
      if (!danger || since > NEAR_TIME || since < -0.1) continue;
      this.streak = this.time - this.nearAt < STREAK_TIME ? this.streak + 1 : 0;
      this.nearAt = this.time;
      this.nearSide = lane - this.x;
      this.nears++;
      return;
    }
  }

  private count(): void {
    const reached = Math.floor(this.distance / ROW);
    if (this.dead || reached <= this.rows) return;
    this.score += (reached - this.rows) * (this.boost > 0 ? 2 : 1);
    this.rows = reached;
    this.track.reach(reached);
  }
}
