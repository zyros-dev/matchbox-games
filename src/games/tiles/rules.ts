import type { Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { TUNES, type Note, type Tune } from './tunes.ts';

export const LANES = 4;
export const HIGH = 1000;
export const ROW = 250;
export const SLACK = 130;
export const LONG_AT = 20;
export const PAIR_AT = 48;
export const MOVE_AT = 85;
export const MOVE_FROM = 200;
export const MOVE_TO = 380;
const MISSED = 955;
const SAVED_LATE = 1000;
const FIRST = -760;
const AHEAD = -600;
const SLOWEST = 700;
const FASTER = 6;
const FASTEST = 1700;
const HOLD_PART = 0.8;
const HOLD_POINT = 90;
const AGAIN = 0.3;
const PAIR_CHANCE = 0.16;
const MOVE_CHANCE = 0.2;
const TUNE_BONUS = 5;

export type Kind = 'tap' | 'long' | 'move';
export type News = 'long' | 'pair' | 'move';

export interface Tile {
  readonly start: number;
  readonly length: number;
  readonly from: number;
  readonly lane: number;
  readonly kind: Kind;
  readonly freq: number;
  readonly title: string | null;
  readonly closes: boolean;
  readonly news: News | null;
  hitAt: number;
  hitDistance: number;
  finger: number | null;
  paid: number;
}

export interface Hit {
  readonly tile: Tile;
  readonly points: number;
  readonly late: boolean;
}

export interface Crash {
  readonly kind: 'empty' | 'missed';
  readonly lane: number;
  readonly y: number;
}

interface Place {
  readonly lane: number;
  readonly freq: number;
  readonly from?: number;
}

export class World {
  readonly tiles: Tile[] = [];
  distance = 0;
  time = 0;
  started = false;
  crash: Crash | null = null;
  private readonly random: Rng;
  private readonly seen = new Set<News>();
  private order: Tune[] = [];
  private tune: Tune;
  private noteAt = 0;
  private count = 0;
  private cursor = FIRST;
  private lastLane = -1;
  private lastPair = false;

  constructor(random: Rng) {
    this.random = random;
    this.tune = this.nextTune();
    this.fill();
  }

  get speed(): number {
    return Math.min(FASTEST, SLOWEST + FASTER * this.time);
  }

  bottom(tile: Tile): number {
    return this.distance - tile.start;
  }

  top(tile: Tile): number {
    return this.bottom(tile) - tile.length;
  }

  slide(tile: Tile): number {
    const part = (this.bottom(tile) - MOVE_FROM) / (MOVE_TO - MOVE_FROM);
    return Math.min(1, Math.max(0, part));
  }

  laneOf(tile: Tile): number {
    const part = this.slide(tile);
    return tile.from + (tile.lane - tile.from) * part * part * (3 - 2 * part);
  }

  front(): Tile[] {
    const first = this.tiles.findIndex((tile) => tile.hitAt < 0);
    if (first < 0) return [];
    const { start } = at(this.tiles, first);
    return this.tiles.slice(first, first + 2).filter((tile) => tile.start === start && tile.hitAt < 0);
  }

  step(dt: number): number {
    if (!this.started || this.crash) return 0;
    this.time += dt;
    this.distance += this.speed * dt;
    const points = this.hold();
    const next = this.tiles.find((tile) => tile.hitAt < 0);
    if (next && this.top(next) > MISSED) this.crash = { kind: 'missed', lane: next.lane, y: MISSED };
    this.drop();
    this.fill();
    return points;
  }

  tap(lane: number, y: number, finger: number): Hit | null {
    if (this.crash) return null;
    const tile = this.front().find((t) => this.covers(t, lane, y));
    if (tile) return this.hit(tile, finger);
    const again = this.tiles.some((t) => t.hitAt >= 0 && this.time - t.hitAt < AGAIN && this.covers(t, lane, y));
    if (this.started && !again) this.crash = { kind: 'empty', lane, y };
    return null;
  }

  strike(lane: number, finger: number): Hit | null {
    const [next] = this.front();
    const y = next ? this.bottom(next) - 1 : 0;
    return y > 0 ? this.tap(lane, y, finger) : null;
  }

  lift(finger: number): void {
    for (const tile of this.tiles) if (tile.finger === finger) tile.finger = null;
  }

  private covers(tile: Tile, lane: number, y: number): boolean {
    const part = this.slide(tile);
    const inLane = (part < 1 && lane === tile.from) || (part > 0 && lane === tile.lane);
    return inLane && y >= this.top(tile) - SLACK && y <= this.bottom(tile) + SLACK;
  }

  private hit(tile: Tile, finger: number): Hit {
    const late = this.bottom(tile) > SAVED_LATE;
    this.started = true;
    tile.hitAt = this.time;
    tile.hitDistance = this.distance;
    if (tile.kind === 'long') tile.finger = finger;
    const points = 1 + (late ? 1 : 0) + (tile.closes ? TUNE_BONUS : 0);
    return { tile, points, late };
  }

  private hold(): number {
    let points = 0;
    for (const tile of this.tiles) {
      if (tile.finger === null) continue;
      const most = tile.length * HOLD_PART;
      const held = Math.min(most, this.distance - tile.hitDistance);
      const due = Math.floor(held / HOLD_POINT);
      points += due - tile.paid;
      tile.paid = due;
      if (held >= most || this.top(tile) > HIGH) tile.finger = null;
    }
    return points;
  }

  private drop(): void {
    for (;;) {
      const [first] = this.tiles;
      if (!first || first.hitAt < 0 || first.finger !== null || this.top(first) < HIGH * 1.1) return;
      this.tiles.shift();
    }
  }

  private nextTune(): Tune {
    if (this.order.length === 0) this.order = this.random.shuffle(TUNES);
    return this.order.shift() ?? at(TUNES, 0);
  }

  private fill(): void {
    while (this.distance - this.cursor > AHEAD) this.spawn();
  }

  private spawn(): void {
    if (this.noteAt >= this.tune.notes.length) {
      this.tune = this.nextTune();
      this.noteAt = 0;
      this.cursor += ROW * 0.6;
    }
    const note = at(this.tune.notes, this.noteAt);
    if (this.isLong(note)) this.long(note);
    else if (this.isPair()) this.pair(note);
    else this.single(note);
    this.noteAt++;
    this.count++;
  }

  private isLong({ beats }: Note): boolean {
    return this.count >= LONG_AT && (beats >= 2 || !this.seen.has('long'));
  }

  private isPair(): boolean {
    if (this.count < PAIR_AT || this.lastPair) return false;
    return !this.seen.has('pair') || this.random() < PAIR_CHANCE;
  }

  private freeLane(): number {
    let lane = this.random.int(LANES);
    if (lane === this.lastLane) lane = (lane + 1 + this.random.int(LANES - 1)) % LANES;
    return lane;
  }

  private long({ freq, beats }: Note): void {
    const length = ROW * (beats >= 3 ? 2.4 : 2);
    this.put({ lane: this.freeLane(), freq }, 'long', length, this.teach('long'));
    this.cursor += length + 50;
    this.lastPair = false;
  }

  private pair({ freq }: Note): void {
    const left = this.random.int(2);
    const right = 2 + this.random.int(2);
    const [a, b] = this.random() < 0.5 ? [left, right] : [right, left];
    this.put({ lane: a, freq }, 'tap', ROW * 0.92, this.teach('pair'));
    this.put({ lane: b, freq: freq / 2 }, 'tap', ROW * 0.92, null);
    this.cursor += ROW * 1.2;
    this.lastPair = true;
  }

  private single({ freq, beats }: Note): void {
    const lane = this.freeLane();
    const spacing = ROW * Math.min(1.5, Math.max(0.8, beats));
    const length = Math.min(ROW, spacing - 16);
    const moves = this.count >= MOVE_AT && (!this.seen.has('move') || this.random() < MOVE_CHANCE);
    if (moves) {
      const side = lane === 0 ? 1 : lane === LANES - 1 ? -1 : this.random.pick([-1, 1]);
      this.put({ lane, freq, from: lane + side }, 'move', length, this.teach('move'));
    } else this.put({ lane, freq }, 'tap', length, null);
    this.cursor += spacing;
    this.lastPair = false;
  }

  private teach(news: News): News | null {
    if (this.seen.has(news)) return null;
    this.seen.add(news);
    return news;
  }

  private put({ lane, freq, from = lane }: Place, kind: Kind, length: number, news: News | null): void {
    const opens = this.noteAt === 0 && this.tiles.at(-1)?.start !== this.cursor;
    this.tiles.push({
      start: this.cursor,
      length,
      from,
      lane,
      kind,
      freq,
      title: opens ? this.tune.name : null,
      closes: this.noteAt === this.tune.notes.length - 1 && this.tiles.at(-1)?.start !== this.cursor,
      news,
      hitAt: -1,
      hitDistance: 0,
      finger: null,
      paid: 0,
    });
    this.lastLane = lane;
  }
}
