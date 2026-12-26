import type { Rng } from '../../lib/rng.ts';

export const LANES = 3;
export const ROW = 3;
export const KEPT = 36;
export const BEHIND = 3;
export const CALM_ROWS = 8;
export const GAPS_FROM = 40;
export const BOOSTS_FROM = 85;
export const SLIDERS_FROM = 135;
export const START_SPEED = 7.5;
export const TOP_SPEED = 17;
export const BOOST = 1.4;
export const BOOST_DISTANCE = 36;
export const JUMP_TIME = 0.55;

const GAIN = 0.026;
const BOOST_ROWS = 14;
const SETTLE_TIME = 0.65;
const SLIDE_TIME = 0.45;

export const speedOfRow = (row: number): number => Math.min(TOP_SPEED, START_SPEED + Math.max(0, row) * GAIN);
export const reactTime = (row: number): number => Math.max(0.52, 0.85 - row * 0.001);
export const centreOf = (row: number): number => (row + 0.5) * ROW;
export const has = (bits: number, lane: number): boolean => (bits & (1 << lane)) !== 0;

export interface Row {
  index: number;
  block: number;
  hole: number;
  boost: number;
  slideFrom: number;
  slideTo: number;
  settle: number;
  start: number;
}

const blank = (): Row => ({ index: -1, block: 0, hole: 0, boost: 0, slideFrom: -1, slideTo: -1, settle: 0, start: 1 });

export function slideAt(row: Row, ahead: number): number {
  const done = Math.min(1, Math.max(0, (row.start - ahead) / (row.start - row.settle)));
  return row.slideFrom + (row.slideTo - row.slideFrom) * done * done * (3 - 2 * done);
}

export class Track {
  private readonly rows: Row[] = Array.from({ length: KEPT }, blank);
  private made = 0;
  private path = 1;
  private obstacle = CALM_ROWS;
  private boostUntil = 0;
  private boostAt = -1;
  private boostNext = BOOSTS_FROM;
  private random: Rng | null = null;

  reset(random: Rng): void {
    this.random = random;
    this.made = 0;
    this.path = 1;
    this.obstacle = CALM_ROWS;
    this.boostUntil = 0;
    this.boostAt = -1;
    this.boostNext = BOOSTS_FROM;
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
    row.block = row.hole = row.boost = 0;
    row.slideFrom = row.slideTo = -1;
    if (index === this.boostAt) row.boost = 1 << random.int(LANES);
    if (index === this.obstacle) this.fill(row, random);
  }

  private fill(row: Row, random: Rng): void {
    const { index } = row;
    this.path = Math.min(LANES - 1, Math.max(0, this.path + random.int(3) - 1));
    const kind = index < GAPS_FROM ? 1 : random();
    if (kind < 0.12) row.hole = (1 << LANES) - 1;
    else if (kind < 0.32) this.holes(row, random);
    else this.blocks(row, random);
    this.planBoost(index, random);
    const full = row.hole === (1 << LANES) - 1;
    const gap = this.spacing(index, full) + random.int(index < GAPS_FROM ? 2 : 3);
    this.obstacle = index + gap;
  }

  private spacing(index: number, full: boolean): number {
    const fast = index < this.boostUntil ? BOOST : 1;
    const speed = speedOfRow(index + 8) * fast;
    const seconds = reactTime(index) + (full ? JUMP_TIME : 0);
    return Math.max(2, Math.ceil((seconds * speed) / ROW));
  }

  private planBoost(index: number, random: Rng): void {
    if (index < this.boostNext) return;
    this.boostAt = index + 1;
    this.boostUntil = index + 1 + BOOST_ROWS;
    this.boostNext = index + 24 + random.int(26);
  }

  private others(random: Rng): number[] {
    const lanes = [0, 1, 2].filter((lane) => lane !== this.path);
    return random.shuffle(lanes);
  }

  private count(index: number, random: Rng): number {
    return random() < Math.min(0.75, 0.15 + index * 0.0025) ? 2 : 1;
  }

  private holes(row: Row, random: Rng): void {
    const [first = 0, second = 0] = this.others(random);
    row.hole = 1 << first;
    if (this.count(row.index, random) < 2) return;
    if (random() < 0.5) row.hole |= 1 << second;
    else row.block = 1 << second;
  }

  private blocks(row: Row, random: Rng): void {
    const [first = 0, second = 0] = this.others(random);
    row.block = 1 << first;
    if (this.count(row.index, random) === 2) row.block |= 1 << second;
    if (row.index >= SLIDERS_FROM && random() < 0.35) this.slider(row, first, random);
  }

  private slider(row: Row, to: number, random: Rng): void {
    const from = [to - 1, to + 1].filter((lane) => lane >= 0 && lane < LANES && !has(row.block, lane));
    if (!from.length) return;
    const speed = speedOfRow(row.index) * (row.index < this.boostUntil ? BOOST : 1);
    row.slideFrom = random.pick(from);
    row.slideTo = to;
    row.settle = speed * SETTLE_TIME;
    row.start = row.settle + speed * SLIDE_TIME;
  }
}
