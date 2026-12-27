import type { Rng } from '../../lib/rng.ts';
import { GROUPS, OPENING, spec, type Load, type Spec } from './groups.ts';
import { nearest, reachOf, without, worstMove, type Span, type Thing } from './lane.ts';
import {
  AIR_TIME,
  DROP,
  FINGER,
  HIT_LONG,
  KICK,
  PERCEIVE,
  PULL,
  SLOTS,
  blankPlatform,
  spansOf,
  speedOfLevel,
  type Platform,
} from './platform.ts';

export const KEPT = 14;
export const BEHIND = 2;
export const RAIL_SECONDS = 4.6;
export const FIRST_GATE = 96;
export const GATE_APART = 240;
export const BLOCK_WIDTHS = [1, 1.5, 2.1] as const;

const HOLE_WIDTHS = [1.1, 1.6] as const;
const FIRST_BOX = 31.5;
const BOUND = 3.2;
const SLACK = 0.1;
const TRIES = 30;
const NARROWEST = 0.3;
const SETTLE_TIME = 0.65;
const SLIDE_TIME = 0.45;
const HARDEST = 3;

export const reactTime = (level: number): number => Math.max(0.42, 0.56 - level * 0.008);

const clamp = (x: number, low: number, high: number): number => Math.max(low, Math.min(high, x));

export class Course {
  private readonly ring: Platform[] = Array.from({ length: KEPT }, blankPlatform);
  private random: Rng | null = null;
  private made = 0;
  private cursor = 0;
  private boosts = 0;
  private kicked = false;
  private nextGate = FIRST_GATE;
  private queue: Spec[] = [];
  private opened = 0;
  private last = '';
  private seen = new Map<string, number>();
  private safe: readonly Span[] = [];
  private ground: readonly Span[] = [];
  private safeAt = 0;
  private slope = 0;
  private line = 0;
  private middle = 0;

  reset(random: Rng): void {
    this.random = random;
    this.made = this.cursor = this.boosts = this.opened = this.safeAt = this.slope = this.line = this.middle = 0;
    this.kicked = false;
    this.nextGate = FIRST_GATE;
    this.queue = [];
    this.last = '';
    this.seen.clear();
    this.safe = this.ground = [[-2, 2]];
    this.reach(0);
  }

  platform(index: number): Platform | null {
    const found = this.ring[((index % KEPT) + KEPT) % KEPT];
    return found?.index === index ? found : null;
  }

  reach(current: number): void {
    while (this.made < current + KEPT - BEHIND) this.make(this.made++);
  }

  private make(index: number): void {
    const slot = this.ring[index % KEPT];
    const random = this.random;
    if (!slot || !random) return;
    const next = this.choose(random, index);
    const speed = speedOfLevel(this.boosts) * (this.kicked ? 1 + KICK : 1);
    const gap = index === 0 ? 0 : AIR_TIME * speed;
    slot.index = index;
    slot.group = next.group;
    slot.start = this.cursor + gap;
    slot.end = slot.start + next.seconds * speed;
    slot.level = -index * DROP;
    slot.slope = next.slope;
    slot.rails = next.group === 'rails';
    slot.boosts = this.boosts;
    slot.count = 0;
    slot.settle = speed * SETTLE_TIME;
    slot.slide = slot.settle + speed * SLIDE_TIME;
    slot.gate = next.group === 'strip' ? slot.start + (slot.end - slot.start) * 0.55 : -1;
    this.lay(slot, next, gap, speed);
    this.load(slot, next.load, speed, random);
    this.leave(slot);
  }

  private choose(random: Rng, index: number): Spec {
    if (index === 0) return spec('rails', { width: 4.5, seconds: RAIL_SECONDS, load: 'box' });
    if (index === 1) return spec('strip', { width: 4.8, seconds: 1.5, shift: random() < 0.5 ? 0.9 : -0.9 });
    if (index === 2)
      return spec('lean', { width: 4.2, seconds: 1.1, shift: 0.6, slope: random() < 0.5 ? 0.25 : -0.25 });
    if (this.cursor >= this.nextGate) return spec('strip', { width: 5, seconds: 1.2 });
    if (!this.queue.length) this.deal(random);
    return this.queue.shift() ?? spec('level', {});
  }

  private deal(random: Rng): void {
    const scripted = OPENING[this.opened];
    const names = Object.keys(GROUPS).filter((name) => name !== this.last);
    const name = scripted ?? random.pick(names);
    const times = this.seen.get(name) ?? 0;
    const build = GROUPS[name];
    if (!build) return;
    const specs = build(random, Math.min(HARDEST, times), random() < 0.5 ? -1 : 1);
    this.queue = scripted ? specs.slice(0, 2) : specs;
    this.opened++;
    this.seen.set(name, times + 1);
    this.last = name;
  }

  private lay(slot: Platform, next: Spec, gap: number, speed: number): void {
    const shift = Math.abs(this.middle + next.shift) > BOUND ? -next.shift : next.shift;
    const free = (slot.start - this.safeAt) / speed;
    const reach = (FINGER - PULL * Math.abs(this.slope)) * (free - PERCEIVE) - SLACK;
    const air = FINGER * (gap / speed) * 0.7;
    let part = 1;
    for (let attempt = 0; attempt < 8; attempt++) {
      this.shape(slot, next, this.middle + shift * part);
      if (slot.index === 0 || this.joins(slot, reach, air)) break;
      part = attempt < 6 ? part * 0.7 : 0;
    }
    this.middle = clamp(this.middle + shift * part, -BOUND, BOUND);
  }

  private shape(slot: Platform, next: Spec, middle: number): void {
    const at = clamp(middle, -BOUND, BOUND);
    const way = Math.sign(next.side);
    slot.main.x = next.side ? at + way * (next.width / 2 + 0.4) : at;
    slot.main.half = next.width / 2;
    slot.side.x = next.side ? at - way * (Math.abs(next.side) / 2 + 0.4) : 0;
    slot.side.half = Math.abs(next.side) / 2;
  }

  private joins(slot: Platform, reach: number, air: number): boolean {
    const spans = spansOf(slot);
    const across = spans.every(([from, to]) => {
      const aim = nearest([[from, to]], this.line);
      return Math.abs(nearest(this.ground, aim) - aim) <= air;
    });
    return across && worstMove(this.safe, spans) <= reach;
  }

  private load(slot: Platform, load: Load, speed: number, random: Rng): void {
    if (load === 'none') return;
    let at = slot.index === 0 ? FIRST_BOX : slot.start + speed * 0.5;
    const stop = slot.end - speed * 0.25;
    const step = reactTime(this.boosts) * speed;
    this.safe = spansOf(slot);
    this.safeAt = slot.start;
    this.line = nearest(this.safe, this.line);
    for (; at < stop && slot.count < SLOTS - 1; at += step + random() * step * 0.2)
      this.row(slot, load, at, speed, random);
  }

  private row(slot: Platform, load: Load, at: number, speed: number, random: Rng): void {
    const free = (at - HIT_LONG - this.safeAt) / speed;
    const reach = (FINGER - PULL * Math.abs(slot.slope)) * (Math.min(free, SETTLE_TIME) - PERCEIVE) - SLACK;
    const base = spansOf(slot);
    const first = this.add(slot, load, at, base, base, reach, random, true);
    if (!first) return;
    let spans = without(base, first, SLACK);
    if (load === 'field' || (load === 'holes' && random() < 0.35)) {
      const second = this.add(slot, load, at, spans, without(base, first, 0), reach, random, false);
      if (second) spans = without(spans, second, SLACK);
    }
    this.safe = spans;
    this.safeAt = at + HIT_LONG;
    this.line = nearest(spans, this.line);
  }

  private add(
    slot: Platform,
    load: Load,
    at: number,
    open: readonly Span[],
    real: readonly Span[],
    reach: number,
    random: Rng,
    inWay: boolean,
  ): Thing | null {
    const one = slot.things[slot.count];
    if (!one) return null;
    for (let attempt = 0; attempt < TRIES; attempt++) {
      this.form(slot, one, load, at, random, inWay, attempt > TRIES / 2);
      const spans = without(real, one, 0);
      const roomy = spans.length > 0 && spans.every(([from, to]) => to - from >= NARROWEST);
      const covers = !inWay || Math.abs(one.x - this.line) < reachOf(one) - 0.05;
      if (roomy && covers && worstMove(this.safe, without(open, one, SLACK)) <= reach) {
        slot.count++;
        return one;
      }
    }
    return null;
  }

  private form(slot: Platform, one: Thing, load: Load, at: number, random: Rng, inWay: boolean, plain: boolean): void {
    const hole = load === 'holes';
    const wide = slot.main.half * 2;
    const widest = plain || wide < 3.4 ? 1 : wide < 4.7 || hole ? 2 : 3;
    const sizes = hole ? HOLE_WIDTHS : BLOCK_WIDTHS;
    one.kind = hole ? 'hole' : 'block';
    one.d = at;
    one.half = (sizes[random.int(widest)] ?? 1) / 2;
    const room = slot.main.half - one.half;
    const [low, high] = [slot.main.x - room, slot.main.x + room];
    const aim = inWay ? this.line + (random() - 0.5) * 0.8 : slot.main.x + (random() < 0.5 ? -room : room);
    one.x = one.from = clamp(aim, low, high);
    if (load !== 'slider') return;
    const side = one.x > slot.main.x ? -1 : 1;
    one.from = clamp(one.x + side * (1.2 + random() * 1.5), low, high);
  }

  private leave(slot: Platform): void {
    const spans = spansOf(slot);
    this.ground = spans;
    if (!slot.count) {
      this.safe = spans;
      this.safeAt = slot.start;
    }
    this.slope = slot.slope;
    this.line = nearest(spans, this.line);
    this.cursor = slot.end;
    this.kicked = slot.gate >= 0;
    if (slot.gate < 0) return;
    this.boosts++;
    this.nextGate = slot.gate + GATE_APART;
  }
}
