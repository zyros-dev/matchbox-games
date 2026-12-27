import { rng, type Rng } from '../../lib/rng.ts';
import { nearest, without, type Span } from './lane.ts';
import { HIT_LONG, PULL, spansOf, type Platform } from './platform.ts';
import type { World } from './rules.ts';

const STEP = 1 / 120;

interface Demand {
  readonly key: number;
  readonly at: number;
  readonly spans: readonly Span[];
}

function demand(world: World): Demand | null {
  const here = world.course.platform(world.at);
  if (!here) return null;
  if (!world.air)
    for (let i = 0; i < here.count; i++) {
      const thing = here.things[i];
      if (thing && thing.d + HIT_LONG >= world.distance) return row(here, thing.d);
    }
  const next = world.course.platform(world.at + 1);
  return next && { key: next.index * 100, at: next.start, spans: spansOf(next) };
}

function row(platform: Platform, at: number): Demand {
  let spans = spansOf(platform);
  let first = 0;
  platform.things.forEach((thing, i) => {
    if (i >= platform.count || thing.d !== at) return;
    spans = without(spans, thing, 0.12);
    first ||= i + 1;
  });
  return { key: platform.index * 100 + first, at, spans };
}

export class Bot {
  private random: Rng = rng(1);
  private seen = -1;
  private lapse = false;
  private error = 0;

  reset(world: World): void {
    let seed = 7;
    for (let index = 1; index < 8; index++)
      seed = (seed * 31 + Math.round((world.course.platform(index)?.main.x ?? 0) * 1000) + index) | 0;
    this.random = rng(seed);
    this.seen = -1;
  }

  act(world: World, skill: number, look = 0.35 + skill * 0.4, finger = 5 + skill * 4): void {
    const want = demand(world);
    const here = world.course.platform(world.at);
    if (skill <= 0 || !want || !here) return;
    if (want.key !== this.seen) this.meet(want.key, skill);
    const hold = world.air || here.rails ? 0 : PULL * here.slope * STEP;
    const soon = (want.at - world.distance) / world.speed <= (this.lapse ? 0.08 : look);
    let target = soon ? nearest(want.spans, world.x) + this.error : world.x;
    if (!world.air) target = nearest(spansOf(here), target);
    const most = finger * STEP - Math.abs(hold);
    world.drag(Math.max(-most, Math.min(most, target - world.x)) + hold);
  }

  private meet(key: number, skill: number): void {
    this.seen = key;
    this.lapse = skill < 1 && this.random() < (1 - skill) ** 4.5;
    this.error = (this.random() - 0.5) * (1 - skill) * 0.3;
  }
}
