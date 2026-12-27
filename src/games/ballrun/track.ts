import type { Rng } from '../../lib/rng.ts';
import { HALF, OPEN, nearest, reachOf, safeSpans, worstMove, type Span, type Thing } from './lane.ts';

export const ROW = 3;
export const KEPT = 36;
export const BEHIND = 3;
export const CALM_ROWS = 10;
export const GAPS_FROM = 22;
export const SLIDERS_FROM = 54;
export const FIRST_GATE = 42;
export const GATE_EVERY = 80;
export const START_SPEED = 18;
export const TOP_SPEED = 40;
export const SPEED_STEP = 1.2;
export const KICK = 0.15;
export const KICK_TIME = 0.9;
export const HIT_LONG = 0.85;
export const LIP_AT = 1.2;
export const RAMP_HALF = 0.75;
export const FINGER = 8;
export const PERCEIVE = 0.2;
export const BLOCK_WIDTHS = [1, 1.5, 2.1] as const;

const HOLE_WIDTHS = [1.1, 1.6, 2.2] as const;
const KICK_ROWS = 15;
const SETTLE_TIME = 0.65;
const SLIDE_TIME = 0.45;
const SLACK = 0.1;
const TRIES = 30;
const PLAIN_AFTER = 20;
const NARROWEST = 0.45;
const SQUEEZE = 0.9;
const FLIGHT_TIME = 0.3;
const SHORTEST_FLIGHT = 4.8;
const LANDING_FREE = 0.45;

export const levelOfRow = (row: number): number =>
  row < FIRST_GATE ? 0 : Math.floor((row - FIRST_GATE) / GATE_EVERY) + 1;
export const speedOfLevel = (level: number): number => Math.min(TOP_SPEED, START_SPEED + level * SPEED_STEP);
export const gateRow = (nth: number): number => FIRST_GATE + nth * GATE_EVERY;
export const reactTime = (level: number): number => Math.max(0.42, 0.6 - level * 0.012);
export const centreOf = (row: number): number => (row + 0.5) * ROW;

export function peakSpeed(row: number): number {
  const level = levelOfRow(row);
  const fresh = level > 0 && row - gateRow(level - 1) < KICK_ROWS;
  return speedOfLevel(level) * (fresh ? 1 + KICK : 1);
}

export interface Row {
  index: number;
  readonly things: readonly [Thing, Thing];
  ramp: number | null;
  flight: number;
  gate: boolean;
  settle: number;
  start: number;
}

const nothing = (): Thing => ({ kind: 'none', x: 0, from: 0, half: 0 });

const blank = (): Row => ({
  index: -1,
  things: [nothing(), nothing()],
  ramp: null,
  flight: 0,
  gate: false,
  settle: 0,
  start: 1,
});

export const asks = (row: Row): boolean => row.things[0].kind !== 'none' || row.ramp !== null;

export function thingAt(row: Row, thing: Thing, ahead: number): number {
  if (thing.from === thing.x) return thing.x;
  const done = Math.min(1, Math.max(0, (row.start - ahead) / (row.start - row.settle)));
  return thing.from + (thing.x - thing.from) * done * done * (3 - 2 * done);
}

const within = (random: Rng, half: number): number => (random() * 2 - 1) * (HALF - half);

const clamp = (x: number, room: number): number => Math.max(-room, Math.min(room, x));

function flush(x: number, room: number): number {
  const kept = clamp(x, room);
  return room - Math.abs(kept) < SQUEEZE ? Math.sign(kept) * room : kept;
}

const rampSpan = (x: number): readonly Span[] => [[x - RAMP_HALF, x + RAMP_HALF]];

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
  private leftAt = 0;
  private holed = false;
  private slid = false;
  private landing = false;
  private line = 0;
  private safe: readonly Span[] = OPEN;
  private ramp: number | null = null;
  private random: Rng | null = null;

  reset(random: Rng): void {
    this.random = random;
    this.made = this.leftAt = this.line = 0;
    this.obstacle = CALM_ROWS;
    this.holed = this.slid = this.landing = false;
    this.safe = OPEN;
    this.ramp = null;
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
    row.ramp = null;
    row.flight = 0;
    row.gate = levelOfRow(index) > levelOfRow(index - 1);
    for (const thing of row.things) thing.kind = 'none';
    if (index === this.obstacle) this.fill(row, random);
  }

  private fill(row: Row, random: Rng): void {
    if (this.ramp === null) this.obstacles(row, random);
    else this.jump(row, this.ramp);
    this.plan(row, random);
  }

  private jump(row: Row, x: number): void {
    row.ramp = x;
    row.flight = Math.max(SHORTEST_FLIGHT, peakSpeed(row.index) * FLIGHT_TIME);
    this.ramp = null;
    this.holed = true;
    this.safe = rampSpan(x);
    this.line = x;
    this.leftAt = centreOf(row.index) - LIP_AT;
  }

  private plan(row: Row, random: Rng): void {
    const { index } = row;
    const speed = peakSpeed(index + 8);
    const react = reactTime(levelOfRow(index));
    let gap = Math.max(2, Math.ceil((react * speed) / ROW)) + random.int(2);
    this.landing = row.ramp !== null;
    if (this.landing) gap = this.landingGap(row, react, speed);
    else if (index + gap >= GAPS_FROM && random() < 0.14) gap = this.aimRamp(row, gap, random);
    this.obstacle = this.clearOfGate(index + gap);
  }

  private landingGap(row: Row, react: number, speed: number): number {
    const touchdown = row.flight - LIP_AT + 0.6;
    let gap = Math.max(2, Math.ceil((touchdown + react * speed * 0.4) / ROW));
    while (this.free(row.index + gap, HIT_LONG) < LANDING_FREE) gap++;
    return gap;
  }

  private aimRamp(row: Row, least: number, random: Rng): number {
    const side = this.line > 0 ? -1 : 1;
    const away = 1.15 + random() * 0.5;
    const x = clamp(this.line + side * away, HALF - RAMP_HALF);
    const need = (worstMove(this.safe, rampSpan(x)) + SLACK) / FINGER + PERCEIVE + 0.02;
    let gap = least;
    while (this.free(row.index + gap, LIP_AT) < need) gap++;
    this.ramp = x;
    return gap;
  }

  private free(index: number, entry: number): number {
    const at = this.clearOfGate(index);
    return (centreOf(at) - entry - this.leftAt) / peakSpeed(at);
  }

  private clearOfGate(index: number): number {
    const gate = gateRow(levelOfRow(index - 2));
    return index >= gate - 1 && index <= gate + 1 ? gate + 2 : index;
  }

  private obstacles(row: Row, random: Rng): void {
    const { index } = row;
    const speed = peakSpeed(index);
    const level = levelOfRow(index);
    row.settle = speed * SETTLE_TIME;
    row.start = row.settle + speed * SLIDE_TIME;
    const free = this.free(index, HIT_LONG);
    const reach = FINGER * (Math.min(free, SETTLE_TIME) - PERCEIVE) - SLACK;
    const owed = !this.holed && index >= GAPS_FROM;
    const holes = owed || (index >= GAPS_FROM && random() < 0.25);
    const two = index >= 16 && random() < Math.min(0.75, 0.5 + level * 0.03);
    const inWay = !this.landing || random() < Math.min(0.95, 0.55 + level * 0.05);
    const [first, second] = row.things;
    const placed = this.add(row, first, second, random, holes ? 'hole' : 'block', reach, inWay);
    if (placed && two) this.add(row, second, first, random, holes && random() < 0.5 ? 'hole' : 'block', reach, false);
    this.holed ||= row.things.some((thing) => thing.kind === 'hole');
    this.slid ||= row.things.some((thing) => thing.kind === 'block' && thing.from !== thing.x);
    this.safe = safeSpans(row.things, SLACK);
    this.line = nearest(this.safe, this.line);
    this.leftAt = centreOf(index) + HIT_LONG;
  }

  private add(
    row: Row,
    thing: Thing,
    other: Thing,
    random: Rng,
    kind: 'block' | 'hole',
    reach: number,
    inWay: boolean,
  ): boolean {
    for (let attempt = 0; attempt < TRIES; attempt++) {
      const first = other.kind === 'none';
      this.shape(row.index, thing, random, kind, attempt >= PLAIN_AFTER);
      if (first) this.place(thing, random, inWay);
      else this.guard(thing, random);
      if (first && inWay && Math.abs(thing.x - this.line) > reachOf(thing) - 0.05) continue;
      if (thing.kind === 'block') this.slide(row.index, thing, random);
      const spans = safeSpans(row.things, SLACK);
      if (clear(thing, other) && !squeezed(row) && worstMove(this.safe, spans) <= reach) return true;
    }
    thing.kind = 'none';
    return false;
  }

  private guard(thing: Thing, random: Rng): void {
    if (random() < 0.3) return;
    const side = this.line > 0 ? -1 : 1;
    thing.x = thing.from = (random() < 0.8 ? side : -side) * (HALF - thing.half);
  }

  private shape(index: number, thing: Thing, random: Rng, kind: 'block' | 'hole', plain: boolean): void {
    const sizes = kind === 'block' ? BLOCK_WIDTHS : HOLE_WIDTHS;
    const widest = plain || index < GAPS_FROM ? 1 : index < SLIDERS_FROM ? 2 : 3;
    thing.kind = kind;
    thing.half = (sizes[random.int(widest)] ?? 1) / 2;
    thing.x = thing.from = flush(within(random, thing.half), HALF - thing.half);
  }

  private place(thing: Thing, random: Rng, inWay: boolean): void {
    const room = HALF - thing.half;
    const beside = (random() < 0.5 ? -1 : 1) * (reachOf(thing) + 0.25 + random() * 0.4);
    const x = this.line + (inWay ? (random() - 0.5) * 0.8 : beside);
    thing.x = thing.from = flush(x, room);
  }

  private slide(index: number, thing: Thing, random: Rng): void {
    if (index < SLIDERS_FROM || (this.slid && random() >= 0.3)) return;
    const from = thing.x > 0 ? thing.x - 1 - random() * 1.5 : thing.x + 1 + random() * 1.5;
    thing.from = flush(from, HALF - thing.half);
  }
}
