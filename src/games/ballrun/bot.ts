import { rng, type Rng } from '../../lib/rng.ts';
import { HIT_LONG, HOLE_HALF, type World } from './rules.ts';
import { BEHIND, KEPT, LANES, ROW, centreOf, has, type Row, type Track } from './track.ts';

export class Bot {
  private random: Rng = rng(1);
  private seen = -1;
  private fumble = false;

  reset(track: Track): void {
    let seed = 7;
    for (let index = 0; index < KEPT - BEHIND; index++) {
      const row = track.row(index);
      if (row) seed = (seed * 31 + row.block + row.hole * 8) | 0;
    }
    this.random = rng(seed);
    this.seen = -1;
    this.fumble = false;
  }

  act(world: World, skill: number, look = 0.35 + skill * 0.4): void {
    const row = this.nextObstacle(world);
    if (!row) return;
    if (row.index !== this.seen) {
      this.seen = row.index;
      this.fumble = skill < 1 && this.random() < (1 - skill) ** 5;
    }
    const ahead = centreOf(row.index) - world.distance;
    if (this.fumble || ahead > look * world.speed) return;
    const lane = this.safeLane(world, row);
    if (lane !== null) world.steer(Math.sign(lane - world.lane));
    else if (ahead - HOLE_HALF < world.speed * 0.12 && world.air === 0) world.jump();
  }

  private nextObstacle(world: World): Row | null {
    const first = Math.floor(world.distance / ROW) - 1;
    for (let index = Math.max(0, first); index < first + KEPT - 4; index++) {
      const row = world.track.row(index);
      if (row && (row.block || row.hole) && centreOf(index) + HIT_LONG >= world.distance) return row;
    }
    return null;
  }

  private safeLane(world: World, row: Row): number | null {
    let best: number | null = null;
    for (let lane = 0; lane < LANES; lane++) {
      if (has(row.block | row.hole, lane)) continue;
      if (best === null || Math.abs(lane - world.lane) < Math.abs(best - world.lane)) best = lane;
    }
    return best;
  }
}
