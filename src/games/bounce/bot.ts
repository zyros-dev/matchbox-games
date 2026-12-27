import { rng, type Rng } from '../../lib/rng.ts';
import { GAP, PART_ANGLE, PARTS, around, type Floor } from './deal.ts';
import { DROP, FASTEST, GRAVITY, deadly, partAt, touchedAt, wrap, type Tower } from './rules.ts';

const STUCK = 0.9;
const SOON = 0.3;
const MARGIN = 0.1;
const nearest = (from: number, to: number): number => wrap(to - from + Math.PI) - Math.PI;

const LOOKS = 3;
const REACH = 0.95;
const nearer = (from: number, best: number, next: number): number =>
  Math.abs(nearest(from, next)) < Math.abs(nearest(from, best)) ? next : best;

function openings(floor: Floor): number[] {
  const found: number[] = [];
  for (let i = 0; i < PARTS; i++) {
    if (floor.parts[i] !== GAP || floor.parts[around(i - 1)] === GAP) continue;
    let wide = 1;
    while (wide < PARTS && floor.parts[around(i + wide)] === GAP) wide++;
    if (wide > 1) found.push((i + wide / 2) * PART_ANGLE);
  }
  return found;
}

function depth(tower: Tower, level: number, facing: number, looks: number): number {
  if (looks <= 0) return 0;
  const floor = tower.floor(level);
  let best = 0;
  for (const opening of openings(floor)) {
    const next = opening + floor.angle;
    if (Math.abs(nearest(facing, next)) <= REACH) best = Math.max(best, 1 + depth(tower, level + 1, next, looks - 1));
  }
  return best;
}

function chosen(tower: Tower, floor: Floor, greedy: boolean): number {
  const here = tower.local(floor);
  let best = here;
  let value = -Infinity;
  for (const opening of openings(floor)) {
    const below = greedy ? depth(tower, floor.index + 1, opening + floor.angle, LOOKS - 1) : 0;
    const worth = below - Math.abs(nearest(here, opening)) / (tower.streak > 0 ? 1 : 5);
    if (worth <= value) continue;
    value = worth;
    best = opening;
  }
  return best;
}

function safeAngle(floor: Floor, from: number, time: number): number {
  let best = from + Math.PI;
  for (let i = 0; i < PARTS; i++) {
    const middle = (i + 0.5) * PART_ANGLE;
    if (!deadly(floor, partAt(floor, middle), time)) best = nearer(from, best, middle);
  }
  return best;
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
  private greedy = true;
  private goal = 0;
  private aimed = false;
  private age = 0;

  begin(seed: number): void {
    this.random = rng(seed);
    this.seen = -1;
  }

  act(tower: Tower, skill: number, dt: number): void {
    const floor = tower.floor(tower.level);
    this.age += dt;
    if (floor.index !== this.seen || this.age > STUCK) this.look(tower, floor.index, skill);
    this.wait -= dt;
    if (this.wait > 0 && tower.streak === 0) return;
    if (this.wait <= 0 && (!this.aimed || floor.turn)) {
      this.goal = chosen(tower, floor, this.greedy);
      this.aimed = true;
    }
    const here = tower.local(floor);
    const pace = (2 + 5 * skill) * dt;
    const need = nearest(here, skill > 0 ? this.goal + this.error : this.error);
    const step = Math.max(-pace, Math.min(pace, need));
    if (!this.blind && this.risky(tower, floor, need, pace / dt)) this.dodge(tower, floor, pace);
    else tower.turn(-step);
  }

  private look(tower: Tower, index: number, skill: number): void {
    const falling = tower.streak > 0;
    const slip = skill >= 1 ? 0.035 : (1 - skill) * 0.12;
    this.seen = index;
    this.age = 0;
    this.aimed = false;
    if (falling) this.wait = (1 - skill) * (0.25 + this.random() * 0.3);
    else {
      this.wait = skill >= 1 ? 0.035 : 0.08 + (1 - skill) * 0.2 + this.random() * (1 - skill) * 0.18;
      this.blind = skill <= 0 || this.random() < slip;
      this.greedy = this.random() < skill * skill * 0.9;
    }
    const off = (this.random() - 0.5) * (1 - skill) * 1.2;
    this.error = this.blind ? this.random() * 7 : off;
  }

  private risky(tower: Tower, floor: Floor, need: number, speed: number): boolean {
    const time = fallTime(tower, floor);
    if (time > SOON || tower.burning) return false;
    const reach = Math.sign(need) * Math.min(Math.abs(need), speed * time);
    const end = tower.local(floor) + reach;
    const then = tower.time + time;
    return (
      deadly(floor, partAt(floor, end - MARGIN), then) ||
      deadly(floor, partAt(floor, end), then) ||
      deadly(floor, partAt(floor, end + MARGIN), then)
    );
  }

  private dodge(tower: Tower, floor: Floor, pace: number): void {
    const then = tower.time + fallTime(tower, floor);
    const here = tower.local(floor);
    if (!deadly(floor, partAt(floor, touchedAt(floor, here, then)), then)) return;
    const safe = safeAngle(floor, here, then);
    tower.turn(-Math.max(-pace, Math.min(pace, nearest(here, safe))));
  }
}
