import { calmMotion } from '../../lib/util.ts';

const HOPS = [
  { from: 0, long: 0.27, high: 0.62 },
  { from: 0.27, long: 0.2, high: 0.26 },
  { from: 0.47, long: 0.14, high: 0.08 },
] as const;
const OVER = 0.61;
const SQUASH = 0.34;
const SPRING = 190;
const DAMP = 11;

export class Bounce {
  height = 0;
  squash = 0;
  dip = 0;
  private time = OVER;
  private pull = 0;

  reset(): void {
    this.height = this.squash = this.dip = this.pull = 0;
    this.time = OVER;
  }

  hit(): void {
    if (calmMotion()) return;
    this.time = 0;
    this.pull = -7;
    this.squash = SQUASH;
  }

  step(dt: number, free: boolean): void {
    this.pull -= (this.dip * SPRING + this.pull * DAMP) * dt;
    this.dip += this.pull * dt;
    const before = this.time;
    this.time = free ? OVER : Math.min(OVER, before + dt);
    this.height = 0;
    for (const { from, long, high } of HOPS) {
      const part = (this.time - from) / long;
      if (part > 0 && part < 1) this.height = 4 * high * part * (1 - part);
      if (from > 0 && before < from && this.time >= from && !free) this.squash = SQUASH * 0.6;
    }
    this.squash *= Math.exp(-dt * 13);
  }
}
