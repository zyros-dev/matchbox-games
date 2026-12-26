import type { Way } from '../../components/pad.ts';
import { rng } from '../../lib/rng.ts';
import { BACK, WAYS } from './grid.ts';
import type { World } from './rules.ts';

interface Choice {
  readonly way: Way;
  readonly at: number;
  readonly room: number;
  readonly far: number;
}

function search(world: World, start: number, head: number, target: number): { room: number; far: number } {
  const seen = new Map([[start, 0]]);
  let far = Infinity;
  for (const [at, steps] of seen) {
    if (at === target) far = Math.min(far, steps);
    for (const way of WAYS) {
      const to = world.from(at, way);
      if (world.free(to) && to.at !== head && !seen.has(to.at)) seen.set(to.at, steps + 1);
    }
  }
  return { room: seen.size, far };
}

function choices(world: World, head: number): Choice[] {
  const goal = world.gold && world.gold.left > 2 ? world.gold.at : world.food;
  return WAYS.flatMap((way) => {
    const to = way === BACK[world.way] ? null : world.from(head, way);
    if (!world.free(to)) return [];
    return [{ way, at: to.at, ...search(world, to.at, head, goal) }];
  });
}

function best(world: World, head: number): Way | null {
  const need = world.body.length + 3;
  const worth = (c: Choice): number =>
    c.room >= need ? 10000 - Math.min(c.far, 999) + (c.way === world.way ? 0.5 : 0) : c.room;
  return choices(world, head).sort((a, b) => worth(b) - worth(a))[0]?.way ?? null;
}

export class Bot {
  private readonly random = rng(99);
  private seen = -1;
  private late = false;

  play(world: World, skill: number): void {
    if (world.dead) return;
    if (world.stuck) {
      if (!this.late && world.waited > 0.02) this.decide(world, world.head);
      return;
    }
    if (world.steps === this.seen) return;
    this.seen = world.steps;
    const slip = (1 - skill) ** 3;
    this.late = this.random() < slip * 0.3;
    if (this.random() < slip * 0.07) {
      world.turn(this.random.pick(WAYS));
      return;
    }
    if (this.late) return;
    const next = world.from(world.head, world.way);
    if (next) this.decide(world, next.at);
  }

  private decide(world: World, from: number): void {
    const way = best(world, from);
    if (!way) return;
    world.queue = [];
    world.turn(way);
  }
}
