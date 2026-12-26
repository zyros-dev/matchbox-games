import type { Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';

export const BASE = 100;
export const TALL = 24;
export const REACH = 140;
export const FOUR_SIDES_FROM = 10;
export const UNEVEN_FROM = 22;
export const GROW_AT = 3;
export const GROWTH = 7;

const SLOWEST = 112;
const FASTEST = 235;
const QUICKER = 3;
const EASY_DROPS = 4;
const EASY_SNAP = 12;
const SNAP = 5.5;
const SWING = 0.5;

export interface Box {
  x: number;
  z: number;
  w: number;
  d: number;
}

export type Axis = 'x' | 'z';

export interface Mover extends Box {
  readonly axis: Axis;
  readonly side: 1 | -1;
  readonly speed: number;
  readonly swing: number;
  readonly phase: number;
  along: number;
  heading: 1 | -1;
}

export type Drop =
  | { readonly kind: 'perfect'; readonly streak: number; readonly grew: boolean }
  | { readonly kind: 'cut' | 'miss'; readonly cut: Box; readonly axis: Axis; readonly toward: number };

export const speedAt = (count: number): number => Math.min(FASTEST, SLOWEST + count * QUICKER);

export const snapAt = (count: number): number => (count < EASY_DROPS ? EASY_SNAP : SNAP);

export const sizeOf = (box: Box, axis: Axis): number => (axis === 'x' ? box.w : box.d);

export class Tower {
  readonly boxes: Box[] = [{ x: 0, z: 0, w: BASE, d: BASE }];
  mover: Mover | null = null;
  streak = 0;
  over = false;
  private readonly random: Rng;

  constructor(random: Rng) {
    this.random = random;
    this.spawn();
  }

  get top(): Box {
    return at(this.boxes, this.boxes.length - 1);
  }

  get count(): number {
    return this.boxes.length - 1;
  }

  step(dt: number): void {
    if (this.over) return;
    if (!this.mover) {
      this.spawn();
      return;
    }
    const m = this.mover;
    const uneven = 1 + m.swing * Math.sin((m.along / REACH) * 4 + m.phase);
    m.along += m.heading * m.speed * uneven * dt;
    if (Math.abs(m.along) >= REACH) {
      m.along = Math.sign(m.along) * REACH;
      m.heading = m.along > 0 ? -1 : 1;
    }
    this.place(m);
  }

  drop(): Drop | null {
    const m = this.mover;
    if (!m || this.over) return null;
    this.mover = null;
    const { axis } = m;
    const under = this.top;
    const offset = m[axis] - under[axis];
    if (Math.abs(offset) <= snapAt(this.count)) return this.snap(under);
    this.streak = 0;
    const size = sizeOf(under, axis);
    const toward = Math.sign(offset);
    const box = { x: m.x, z: m.z, w: m.w, d: m.d };
    if (Math.abs(offset) >= size) {
      this.over = true;
      return { kind: 'miss', cut: box, axis, toward };
    }
    const kept = { ...box };
    const cut = { ...box };
    const length = axis === 'x' ? 'w' : 'd';
    kept[length] = size - Math.abs(offset);
    kept[axis] = under[axis] + offset / 2;
    cut[length] = Math.abs(offset);
    cut[axis] = under[axis] + toward * (size / 2 + Math.abs(offset) / 2);
    this.boxes.push(kept);
    return { kind: 'cut', cut, axis, toward };
  }

  private snap(under: Box): Drop {
    this.streak++;
    const box = { ...under };
    const grew = this.streak >= GROW_AT && (box.w < BASE || box.d < BASE);
    if (grew) {
      box.w = Math.min(BASE, box.w + GROWTH);
      box.d = Math.min(BASE, box.d + GROWTH);
    }
    this.boxes.push(box);
    return { kind: 'perfect', streak: this.streak, grew };
  }

  private spawn(): void {
    const { count, top, random } = this;
    const axis: Axis = count % 2 === 0 ? 'x' : 'z';
    const far = random() < 0.5 && count >= FOUR_SIDES_FROM;
    const phase = random() * Math.PI * 2;
    const side = far ? -1 : 1;
    this.mover = {
      ...top,
      axis,
      side,
      phase,
      speed: speedAt(count),
      swing: count >= UNEVEN_FROM ? SWING : 0,
      along: -REACH,
      heading: 1,
    };
    this.place(this.mover);
  }

  private place(m: Mover): void {
    m[m.axis] = this.top[m.axis] + m.side * m.along;
  }
}
