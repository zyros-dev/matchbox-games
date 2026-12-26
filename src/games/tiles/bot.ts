import { rng, type Rng } from '../../lib/rng.ts';
import { HIGH, LANES, type Hit, type Tile, type World } from './rules.ts';

interface Plan {
  readonly aim: number;
  readonly wrong: boolean;
}

export class Bot {
  private readonly random: Rng;
  private readonly plans = new Map<Tile, Plan>();
  private busyUntil = 0;
  private finger = 100;

  constructor(world: World) {
    const seed = world.tiles.reduce((sum, tile) => (sum * 31 + tile.lane + Math.round(tile.freq)) % 100003, 7);
    this.random = rng(seed);
  }

  play(world: World, skill: number): Hit | null {
    if (world.time < this.busyUntil) return null;
    for (const tile of world.front()) {
      const plan = this.plan(tile, skill);
      if (world.started && world.bottom(tile) < plan.aim) continue;
      this.busyUntil = world.time + 0.07 + (1 - skill) * 0.3;
      const lane = Math.round(world.laneOf(tile));
      const y = Math.min(HIGH, world.bottom(tile) - tile.length / 2);
      return world.tap(plan.wrong && world.started ? (lane + 2) % LANES : lane, y, this.finger++);
    }
    return null;
  }

  private plan(tile: Tile, skill: number): Plan {
    const old = this.plans.get(tile);
    if (old) return old;
    const careless = 1 - skill;
    const made = {
      aim: 520 + careless * 260 + (this.random() - 0.5) * (80 + careless * 400),
      wrong: this.random() < 0.0004 + careless ** 4 * 0.07,
    };
    this.plans.set(tile, made);
    return made;
  }
}
