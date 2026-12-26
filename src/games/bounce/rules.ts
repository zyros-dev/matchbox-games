import type { Rng } from '../../lib/rng.ts';
import { GAP, PART_ANGLE, PARTS, SOLID, SPIKE, deal, firstFloor, type Floor } from './deal.ts';

export const DROP = 3;
export const BOUNCE = 10.8;
export const GRAVITY = 43;
export const FASTEST = 20;
export const FIRE_AFTER = 3;
export const EDGE = 0.07;
export const AHEAD = 7;
const CLOSE = 0.17;
const CARRY_FADES = 10;
const FULL = Math.PI * 2;

export interface Happening {
  readonly kind: 'land' | 'pass' | 'smash' | 'spike' | 'close';
  readonly floor: Floor;
  readonly at: number;
  readonly points: number;
}

export const wrap = (angle: number): number => ((angle % FULL) + FULL) % FULL;

export const partAt = (floor: Floor, at: number): number =>
  floor.broken ? GAP : (floor.parts[Math.floor(wrap(at) / PART_ANGLE) % PARTS] ?? SOLID);

export function touched(floor: Floor, at: number): number {
  const middle = partAt(floor, at);
  if (middle !== SPIKE) return middle;
  const sides = [partAt(floor, at - EDGE), partAt(floor, at + EDGE)];
  return sides.find((part) => part !== SPIKE) ?? SPIKE;
}

export class Tower {
  spin = 0;
  y = 1.2;
  vy = 0;
  level = 0;
  streak = 0;
  dead = false;
  readonly happenings: Happening[] = [];
  private carry = 0;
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
      this.floors.push(last);
    }
    return this.floors[index - (this.floors[0]?.index ?? 0)] ?? last;
  }

  get burning(): boolean {
    return this.streak >= FIRE_AFTER;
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
    this.spin += this.carry * dt;
    this.carry *= Math.exp(-CARRY_FADES * dt);
    for (const floor of this.floors) floor.angle += floor.turn * dt;
    const before = this.y;
    this.vy = Math.max(this.vy - GRAVITY * dt, -FASTEST);
    this.y += this.vy * dt;
    const top = -this.level * DROP;
    if (this.vy < 0 && before >= top && this.y < top) this.meet(this.floor(this.level), top);
  }

  private meet(floor: Floor, top: number): void {
    const at = this.local(floor);
    const part = touched(floor, at);
    if (part === GAP) {
      this.streak++;
      this.leave(floor, at, 'pass', this.streak);
      return;
    }
    this.y = top;
    if (this.burning) {
      this.leave(floor, at, 'smash', this.streak + 1);
      this.streak = 0;
      this.vy = BOUNCE;
      return;
    }
    this.streak = 0;
    if (part === SPIKE) {
      this.dead = true;
      this.vy = 0;
      this.note('spike', floor, at);
      return;
    }
    this.vy = BOUNCE;
    this.note('land', floor, at);
    if ([at - CLOSE, at + CLOSE].some((a) => partAt(floor, a) === SPIKE)) this.note('close', floor, at);
    floor.broken = floor.crumbles;
  }

  private leave(floor: Floor, at: number, kind: 'pass' | 'smash', points: number): void {
    this.note(kind, floor, at, points);
    this.level++;
    this.floor(this.level + AHEAD);
    while ((this.floors[0]?.index ?? 0) < this.level - 1) this.floors.shift();
  }

  private note(kind: Happening['kind'], floor: Floor, at: number, points = 0): void {
    this.happenings.push({ kind, floor, at, points });
  }
}
