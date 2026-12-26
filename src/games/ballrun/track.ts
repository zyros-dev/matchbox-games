import type { Rng } from '../../lib/rng.ts';
import { HALF, OPEN, safeSpans, worstMove, type Span, type Thing } from './lane.ts';

export const ROW = 3;
export const KEPT = 36;
export const BEHIND = 3;
export const CALM_ROWS = 9;
export const GAPS_FROM = 40;
export const BOOSTS_FROM = 85;
export const SLIDERS_FROM = 135;
export const START_SPEED = 7.5;
export const TOP_SPEED = 17;
export const BOOST = 1.4;
export const BOOST_DISTANCE = 36;
export const LEAP = 4.8;
export const HIT_LONG = 0.85;
export const FINGER = 6;
export const PERCEIVE = 0.2;
export const BLOCK_WIDTHS = [1, 1.5, 2.1] as const;

const HOLE_WIDTHS = [1.1, 1.6, 2.2] as const;
const GAIN = 0.026;
const BOOST_ROWS = 14;
const SETTLE_TIME = 0.65;
const SLIDE_TIME = 0.45;
const SLACK = 0.1;
const TRIES = 12;
const NARROWEST = 0.45;
const SQUEEZE = 0.9;

export const speedOfRow = (row: number): number => Math.min(TOP_SPEED, START_SPEED + Math.max(0, row) * GAIN);
export const reactTime = (row: number): number => Math.max(0.52, 0.85 - row * 0.001);
export const centreOf = (row: number): number => (row + 0.5) * ROW;

export interface Row {
  index: number;
  readonly things: readonly [Thing, Thing];
  leap: boolean;
  boost: number | null;
  settle: number;
  start: number;
}

const nothing = (): Thing => ({ kind: 'none', x: 0, from: 0, half: 0 });

const blank = (): Row => ({ index: -1, things: [nothing(), nothing()], leap: false, boost: null, settle: 0, start: 1 });

export const solid = (row: Row): boolean => row.things[0].kind !== 'none';

export function thingAt(row: Row, thing: Thing, ahead: number): number {
  if (thing.from === thing.x) return thing.x;
  const done = Math.min(1, Math.max(0, (row.start - ahead) / (row.start - row.settle)));
  return thing.from + (thing.x - thing.from) * done * done * (3 - 2 * done);
}

const within = (random: Rng, half: number): number => (random() * 2 - 1) * (HALF - half);

function flush(x: number, room: number): number {
  const kept = Math.max(-room, Math.min(room, x));
  return room - Math.abs(kept) < SQUEEZE ? Math.sign(kept) * room : kept;
}

const squeezed = (row: Row): boolean => {
  const spans = safeSpans(row.things, 0);
  return !spans.length || spans.some(([from, to]) => to - from < NARROWEST);
};

const clear = (a: Thing, b: Thing): boolean =>
  b.kind === 'none' || Math.min(a.x, a.from) - a.half > b.x + b.half || Math.max(a.x, a.from) + a.half < b.x - b.half;

export class Track {
  private readonly rows: Row[] = Array.from({ length: KEPT }, blank);
  private made = 0;
  private obstacle = CALM_ROWS;
  private last = 0;
  private boostUntil = 0;
  private boostAt = -1;
  private boostNext = BOOSTS_FROM;
  private line = 0;
  private safe: readonly Span[] = OPEN;
  private random: Rng | null = null;

  reset(random: Rng): void {
    this.random = random;
    this.made = this.last = this.line = this.boostUntil = 0;
    this.obstacle = CALM_ROWS;
    this.boostAt = -1;
    this.boostNext = BOOSTS_FROM;
    this.safe = OPEN;
    this.reach(0);
  }

  row(index: number): Row | null {
    const row = this.rows[((index % KEPT) + KEPT) % KEPT];
    return row?.index === index ? row : null;
  }

  reach(current: number): void {
    while (this.made < current + KEPT - BEHIND) this.make(this.made++);
  }

  private make(index: number): void {
    const row = this.rows[index % KEPT];
    const random = this.random;
    if (!row || !random) return;
    row.index = index;
    row.leap = false;
    row.boost = null;
    for (const thing of row.things) thing.kind = 'none';
    if (index === this.boostAt) row.boost = within(random, 0.65);
    if (index === this.obstacle) this.fill(row, random);
  }

  private speed(index: number): number {
    return speedOfRow(index) * (index <= this.boostUntil ? BOOST : 1);
  }

  private fill(row: Row, random: Rng): void {
    const { index } = row;
    const kind = index < GAPS_FROM ? 1 : random();
    if (kind < 0.1) {
      row.leap = true;
      this.safe = OPEN;
    } else this.place(row, random, kind < 0.32);
    this.last = index;
    const boosted = this.planBoost(index, random);
    const gap = this.spacing(row) + random.int(index < GAPS_FROM ? 2 : 3);
    this.obstacle = index + Math.max(boosted ? 3 : 2, gap);
  }

  private spacing(row: Row): number {
    const speed = this.speed(row.index + 8);
    const flight = row.leap ? LEAP : 0;
    return Math.ceil((reactTime(row.index) * speed + flight) / ROW);
  }

  private planBoost(index: number, random: Rng): boolean {
    if (index < this.boostNext) return false;
    this.boostAt = index + 1;
    this.boostUntil = index + 1 + BOOST_ROWS;
    this.boostNext = index + 24 + random.int(26);
    return true;
  }

  private place(row: Row, random: Rng, holes: boolean): void {
    const speed = this.speed(row.index);
    row.settle = speed * SETTLE_TIME;
    row.start = row.settle + speed * SLIDE_TIME;
    const free = ((row.index - this.last) * ROW - 2 * HIT_LONG) / speed;
    const reach = FINGER * (Math.min(free, SETTLE_TIME) - PERCEIVE) - SLACK;
    const two = row.index >= 30 && random() < Math.min(0.75, 0.15 + row.index * 0.0025);
    const [first, second] = row.things;
    const placed = this.add(row, first, second, random, holes ? 'hole' : 'block', reach);
    if (placed && two) this.add(row, second, first, random, holes && random() < 0.5 ? 'hole' : 'block', reach);
    this.safe = safeSpans(row.things, SLACK);
    const [from, to] = random.pick(this.safe);
    this.line = from + random() * (to - from);
  }

  private add(row: Row, thing: Thing, other: Thing, random: Rng, kind: 'block' | 'hole', reach: number): boolean {
    for (let attempt = 0; attempt < TRIES; attempt++) {
      this.shape(row.index, thing, random, kind, other.kind === 'none');
      const spans = safeSpans(row.things, SLACK);
      if (clear(thing, other) && !squeezed(row) && worstMove(this.safe, spans) <= reach) return true;
    }
    thing.kind = 'none';
    return false;
  }

  private shape(index: number, thing: Thing, random: Rng, kind: 'block' | 'hole', first: boolean): void {
    const sizes = kind === 'block' ? BLOCK_WIDTHS : HOLE_WIDTHS;
    const widest = index < 30 ? 1 : index < 60 ? 2 : 3;
    thing.kind = kind;
    thing.half = (sizes[random.int(widest)] ?? 1) / 2;
    const room = HALF - thing.half;
    const inWay = first && random() < 0.7;
    const x = inWay ? this.line + (random() - 0.5) * 0.8 : within(random, thing.half);
    thing.x = thing.from = flush(x, room);
    if (kind === 'hole' || index < SLIDERS_FROM || random() >= 0.25) return;
    const from = thing.x > 0 ? thing.x - 1 - random() * 1.5 : thing.x + 1 + random() * 1.5;
    thing.from = flush(from, room);
  }
}
