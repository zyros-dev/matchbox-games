import { rng, type Rng } from '../../lib/rng.ts';
import { GAP, PART_ANGLE, PARTS, SPIKE, type Floor } from './deal.ts';
import { DROP, FASTEST, GRAVITY, partAt, touched, wrap, type Tower } from './rules.ts';

const STUCK = 1.3;
const SOON = 0.3;
const MARGIN = 0.12;
const nearest = (from: number, to: number): number => wrap(to - from + Math.PI) - Math.PI;

function centers(floor: Floor, wanted: (part: number) => boolean): number[] {
  return Array.from({ length: PARTS }, (_, i) => (i + 0.5) * PART_ANGLE).filter((a) => wanted(partAt(floor, a)));
}

const closest = (from: number, list: readonly number[]): number =>
  list.reduce((best, a) => (Math.abs(nearest(from, a)) < Math.abs(nearest(from, best)) ? a : best), list[0] ?? from);

function gapAngle(floor: Floor, from: number): number {
  const gaps = centers(floor, (p) => p === GAP);
  const wide = gaps.filter((a) => [a - PART_ANGLE, a + PART_ANGLE].some((b) => partAt(floor, b) === GAP));
  return closest(from, wide.length ? wide : gaps);
}

function fallTime(tower: Tower, floor: Floor): number {
  const height = Math.max(0, tower.y + floor.index * DROP);
  const free = (tower.vy + Math.sqrt(tower.vy * tower.vy + 2 * GRAVITY * height)) / GRAVITY;
  return Math.max(free, height / FASTEST);
}

export class Bot {
  private random: Rng = rng(1);
  private seen = -1;
  private wait = 0;
  private error = 0;
  private blind = false;
  private age = 0;

  begin(seed: number): void {
    this.random = rng(seed);
    this.seen = -1;
  }

  act(tower: Tower, skill: number, dt: number): void {
    const under = tower.floor(tower.level);
    const floor = under.broken ? tower.floor(tower.level + 1) : under;
    this.age += dt;
    if (floor.index !== this.seen || this.age > STUCK) this.look(floor.index, skill);
    this.wait -= dt;
    if (this.wait > 0) return;
    const here = tower.local(floor);
    const goal = skill > 0 ? gapAngle(floor, here) + this.error : this.error;
    const pace = (3.5 + 4.5 * skill) * dt;
    const need = nearest(here, goal);
    if (!this.blind && this.risky(tower, floor, need, pace / dt)) this.dodge(tower, floor, pace);
    else tower.turn(-Math.max(-pace, Math.min(pace, need)));
  }

  private look(index: number, skill: number): void {
    this.seen = index;
    this.age = 0;
    this.wait = skill >= 1 ? 0.05 : 0.15 + (1 - skill) * 0.3 + this.random() * 0.2;
    this.blind = this.random() < (1 - skill) * 0.55;
    const off = (this.random() - 0.5) * (1 - skill) * 0.8;
    this.error = this.blind || skill <= 0 ? this.random() * 7 : off;
  }

  private risky(tower: Tower, floor: Floor, need: number, speed: number): boolean {
    const time = fallTime(tower, floor);
    if (time > SOON || tower.burning) return false;
    const reach = Math.sign(need) * Math.min(Math.abs(need), speed * time);
    const end = tower.local(floor) + reach;
    return [end - MARGIN, end, end + MARGIN].some((at) => partAt(floor, at) === SPIKE);
  }

  private dodge(tower: Tower, floor: Floor, pace: number): void {
    const here = tower.local(floor);
    if (touched(floor, here) !== SPIKE) return;
    const solid = centers(floor, (p) => p !== SPIKE);
    const safe = closest(here, solid);
    tower.turn(-Math.max(-pace, Math.min(pace, nearest(here, safe))));
  }
}
