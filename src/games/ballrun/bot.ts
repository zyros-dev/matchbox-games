import { rng, type Rng } from '../../lib/rng.ts';
import { nearest, safeSpans } from './lane.ts';
import type { World } from './rules.ts';
import { BEHIND, HIT_LONG, KEPT, LIP_AT, RAMP_HALF, ROW, asks, centreOf, type Row, type Track } from './track.ts';

const STEP = 1 / 120;

export class Bot {
  private random: Rng = rng(1);
  private seen = -1;
  private lapse = false;
  private error = 0;
  private target: number | null = null;

  reset(track: Track): void {
    let seed = 7;
    for (let index = 0; index < KEPT - BEHIND; index++) {
      const thing = track.row(index)?.things[0];
      if (thing && thing.kind !== 'none') seed = (seed * 31 + Math.round(thing.x * 1000) + index) | 0;
    }
    this.random = rng(seed);
    this.seen = -1;
    this.target = null;
  }

  act(world: World, skill: number, look = 0.35 + skill * 0.4, finger = 5 + skill * 4): void {
    const row = this.nextObstacle(world);
    if (!row) return;
    if (row.index !== this.seen) this.meet(row.index, skill);
    const ahead = centreOf(row.index) - world.distance;
    if (ahead > (this.lapse ? 0.1 : look) * world.speed) return;
    this.target ??= this.aim(row, world.x) + this.error;
    const most = finger * STEP;
    world.drag(Math.max(-most, Math.min(most, this.target - world.x)));
  }

  private aim(row: Row, x: number): number {
    if (row.ramp === null) return nearest(safeSpans(row.things, 0.12), x);
    const spare = RAMP_HALF * 0.6;
    return nearest([[row.ramp - spare, row.ramp + spare]], x);
  }

  private meet(index: number, skill: number): void {
    this.seen = index;
    this.target = null;
    this.lapse = skill <= 0 || (skill < 1 && this.random() < (1 - skill) ** 5.5);
    this.error = (this.random() - 0.5) * (1 - skill) * 0.3;
  }

  private nextObstacle(world: World): Row | null {
    const first = Math.max(0, Math.floor(world.distance / ROW) - 1);
    for (let index = first; index < first + KEPT - 4; index++) {
      const row = world.track.row(index);
      if (row && asks(row) && centreOf(index) + (row.ramp === null ? HIT_LONG : -LIP_AT) >= world.distance) return row;
    }
    return null;
  }
}
