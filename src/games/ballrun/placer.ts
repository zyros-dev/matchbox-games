import type { Color } from 'three';
import type { Batch } from './batch.ts';
import type { Platform, Slab } from './platform.ts';

export class Placer {
  base = 0;
  distance = 0;

  put(
    batch: Batch,
    platform: Platform,
    x: number,
    lift: number,
    d: number,
    wide: number,
    high: number,
    deep: number,
    hue?: Color,
  ): void {
    const roll = Math.atan(platform.slope);
    const { main, side } = platform;
    const slab = side.half > 0 && Math.abs(x - side.x) < Math.abs(x - main.x) ? side : main;
    const top = platform.level - this.base + (x - slab.x) * platform.slope;
    const z = this.distance - d;
    batch.put(x - Math.sin(roll) * lift, top + Math.cos(roll) * lift, z, wide, high, deep, hue, 0, roll);
  }

  across(
    batch: Batch,
    platform: Platform,
    slab: Slab,
    from: number,
    to: number,
    lift: number,
    d: number,
    high: number,
    deep: number,
    hue?: Color,
  ): void {
    if (to - from <= 0.01) return;
    const x = slab.x + (from + to) / 2 / Math.hypot(1, platform.slope);
    this.put(batch, platform, x, lift, d, to - from, high, deep, hue);
  }
}
