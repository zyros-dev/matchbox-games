import type { Rng } from '../../lib/rng.ts';
import { deal, firstFloor } from './deal.ts';
import { BOOST, FRAGILE, GAP, HIDER, PART_ANGLE, PARTS, SOLID, SPIKE, around, liftOf, type Floor } from './floor.ts';

export const DROP = 3;
export const BOUNCE = 10.8;
export const GRAVITY = 43;
export const FASTEST = 20;
export const BLAZING = 1.7;
export const IGNITE_AFTER = 3;
export const BURNS_AT = 9;
const FIRST_BURNS_AT = 11;
export const BOOST_LASTS = 6;
const MOST_BOOST = 4;
export const EDGE = 0.07;
export const AHEAD = 7;
const CLOSE = 0.17;
const BLAST = 2;
const CARRY_FADES = 10;
const FULL = Math.PI * 2;

export type Kind =
  'land' | 'pass' | 'smash' | 'spike' | 'burn' | 'close' | 'bank' | 'lose' | 'boost' | 'ignite' | 'crack' | 'hot';

export interface Happening {
  readonly kind: Kind;
  readonly floor: Floor;
  readonly at: number;
  readonly points: number;
  readonly amount: number;
}

export const wrap = (angle: number): number => ((angle % FULL) + FULL) % FULL;

export const partIndex = (at: number): number => Math.floor(wrap(at) / PART_ANGLE) % PARTS;

export const partAt = (floor: Floor, at: number): number => floor.parts[partIndex(at)] ?? SOLID;

export const deadly = (floor: Floor, part: number, time: number): boolean =>
  part === SPIKE || (part === HIDER && liftOf(floor, time) === 'up');

export function touchedAt(floor: Floor, at: number, time: number): number {
  if (!deadly(floor, partAt(floor, at), time)) return at;
  const sides = [at - EDGE, at + EDGE];
  return sides.find((side) => !deadly(floor, partAt(floor, side), time)) ?? at;
}

export class Tower {
  spin = 0;
  y = 1.2;
  vy = 0;
  time = 0;
  level = 0;
  streak = 0;
  bounces = 0;
  held = 0;
  factor = 1;
  boostLeft = 0;
  dead = false;
  readonly happenings: Happening[] = [];
  private carry = 0;
  private fresh = 0;
  private readonly floors: Floor[] = [firstFloor()];
  private readonly random: Rng;

  constructor(random: Rng) {
    this.random = random;
    this.floor(AHEAD);
  }

  floor(index: number): Floor {
    let last = this.floors[this.floors.length - 1] ?? firstFloor();
    while (last.index < index) {
      last = deal(this.random, last);
      last.angle = last.turn * this.time;
      this.floors.push(last);
    }
    return this.floors[index - (this.floors[0]?.index ?? 0)] ?? last;
  }

  get burning(): boolean {
    return this.streak >= IGNITE_AFTER;
  }

  get power(): number {
    return this.burning ? 2 + Math.floor((this.streak - IGNITE_AFTER) / 2) : 1;
  }

  get boost(): number {
    return this.boostLeft > 0 ? this.factor : 1;
  }

  get burnsAt(): number {
    return this.level === 0 ? FIRST_BURNS_AT : BURNS_AT;
  }

  local(floor: Floor): number {
    return wrap(-this.spin - floor.angle);
  }

  turn(by: number): void {
    if (!this.dead) this.spin += by;
  }

  fling(speed: number): void {
    this.carry = speed;
  }

  step(dt: number): void {
    if (this.dead) return;
    this.time += dt;
    this.boostLeft = Math.max(0, this.boostLeft - dt);
    this.spin += this.carry * dt;
    this.carry *= Math.exp(-CARRY_FADES * dt);
    for (const floor of this.floors) floor.angle += floor.turn * dt;
    const before = this.y;
    const heavy = this.burning ? BLAZING : 1;
    this.vy = Math.max(this.vy - GRAVITY * heavy * dt, -FASTEST * heavy);
    this.y += this.vy * dt;
    const top = -this.level * DROP;
    if (this.vy < 0 && before >= top && this.y < top) this.meet(this.floor(this.level), top);
  }

  private meet(floor: Floor, top: number): void {
    const at = touchedAt(floor, this.local(floor), this.time);
    const part = partAt(floor, at);
    if (part === GAP) {
      this.fall(floor, at);
      return;
    }
    this.y = top;
    if (this.burning) this.smash(floor, at);
    else if (deadly(floor, part, this.time)) this.die('spike', floor, at);
    else this.land(floor, at, part);
  }

  private fall(floor: Floor, at: number): void {
    if (this.bounces > 0) this.bank(floor, at);
    const power = this.power;
    this.streak++;
    this.gain(floor, at, 'pass');
    if (this.power > power) this.note('ignite', floor, at, 0, this.power);
  }

  private smash(floor: Floor, at: number): void {
    const power = this.power;
    this.streak++;
    this.held += Math.min(this.fresh, this.held) * (power - 1);
    this.fresh = 0;
    this.blast(this.floor(this.level + 1));
    if (partAt(floor, at) === BOOST) this.multiply(floor, at);
    this.gain(floor, at, 'smash');
    this.streak = 0;
    this.vy = BOUNCE;
  }

  private blast(floor: Floor): void {
    const middle = partIndex(this.local(floor));
    for (let i = -BLAST; i <= BLAST; i++) {
      const at = around(middle + i);
      if (floor.parts[at] === SPIKE || floor.parts[at] === HIDER) floor.parts[at] = SOLID;
    }
  }

  private gain(floor: Floor, at: number, kind: 'pass' | 'smash'): void {
    const sure = this.boost;
    const earned = 2 * this.streak * this.boost;
    this.held += earned;
    this.fresh += earned;
    this.note(kind, floor, at, sure, this.streak);
    this.bounces = 0;
    this.level++;
    this.floor(this.level + AHEAD);
    while ((this.floors[0]?.index ?? 0) < this.level - 1) this.floors.shift();
  }

  private bank(floor: Floor, at: number): void {
    if (!this.held) return;
    this.note('bank', floor, at, this.held, this.held);
    this.held = 0;
  }

  private land(floor: Floor, at: number, part: number): void {
    this.streak = 0;
    this.fresh = 0;
    this.bounces++;
    if (this.bounces >= this.burnsAt) {
      this.die('burn', floor, at);
      return;
    }
    this.vy = BOUNCE;
    this.note('land', floor, at);
    if (this.bounces >= 2 && part !== BOOST) this.lose(floor, at);
    if (part === BOOST) this.multiply(floor, at);
    if (this.bounces === this.burnsAt - 2) this.note('hot', floor, at);
    if (this.nearSpike(floor, at)) this.note('close', floor, at);
    if (part === FRAGILE) this.note('crack', floor, at, 0, this.clear(floor, at, FRAGILE, GAP));
  }

  private lose(floor: Floor, at: number): void {
    if (!this.held) return;
    this.note('lose', floor, at, 0, this.held);
    this.held = 0;
  }

  private multiply(floor: Floor, at: number): void {
    this.factor = this.boostLeft > 0 ? Math.min(MOST_BOOST, this.factor + 1) : 2;
    this.boostLeft = BOOST_LASTS;
    this.held *= 2;
    this.clear(floor, at, BOOST, SOLID);
    this.note('boost', floor, at, 0, this.factor);
  }

  private clear(floor: Floor, at: number, kind: number, into: number): number {
    let start = partIndex(at);
    for (let i = 0; i < PARTS && floor.parts[around(start - 1)] === kind; i++) start--;
    let mask = 0;
    for (let i = 0; i < PARTS && floor.parts[around(start + i)] === kind; i++) {
      const part = around(start + i);
      floor.parts[part] = into;
      mask |= 1 << part;
    }
    return mask;
  }

  private nearSpike(floor: Floor, at: number): boolean {
    return deadly(floor, partAt(floor, at - CLOSE), this.time) || deadly(floor, partAt(floor, at + CLOSE), this.time);
  }

  private die(kind: 'spike' | 'burn', floor: Floor, at: number): void {
    this.dead = true;
    this.vy = 0;
    this.note(kind, floor, at);
  }

  private note(kind: Kind, floor: Floor, at: number, points = 0, amount = 0): void {
    this.happenings.push({ kind, floor, at, points, amount });
  }
}
