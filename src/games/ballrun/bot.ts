import { rng, type Rng } from '../../lib/rng.ts';
import { nearest, safeSpans } from './lane.ts';
import type { World } from './rules.ts';
import { BEHIND, HIT_LONG, KEPT, ROW, centreOf, solid, type Row, type Track } from './track.ts';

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

  act(world: World, skill: number, look = 0.35 + skill * 0.4, finger = 4 + skill * 3): void {
    const row = this.nextObstacle(world);
    if (!row) return;
    if (row.index !== this.seen) this.meet(row.index, skill);
    const ahead = centreOf(row.index) - world.distance;
    if (ahead > (this.lapse ? 0.1 : look) * world.speed) return;
    this.target ??= nearest(safeSpans(row.things, 0.12), world.x) + this.error;
    const most = finger * STEP;
    world.drag(Math.max(-most, Math.min(most, this.target - world.x)));
  }

  private meet(index: number, skill: number): void {
    const ease = Math.max(0.04, Math.min(1, (index - 28) / 40));
    this.seen = index;
    this.target = null;
    this.lapse = skill <= 0 || (skill < 1 && this.random() < (1 - skill) ** 4.5 * ease);
    this.error = (this.random() - 0.5) * (1 - skill) * 0.3;
  }

  private nextObstacle(world: World): Row | null {
    const first = Math.max(0, Math.floor(world.distance / ROW) - 1);
    for (let index = first; index < first + KEPT - 4; index++) {
      const row = world.track.row(index);
      if (row && solid(row) && centreOf(index) + HIT_LONG >= world.distance) return row;
    }
    return null;
  }
}
