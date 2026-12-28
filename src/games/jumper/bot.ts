import { rng, type Rng } from '../../lib/rng.ts';
import { placeOf, type Box, type Item } from './box.ts';
import { FINGER, GRAVITY, HOP, RADIUS, REACT, flight, offset } from './physics.ts';
import type { World } from './rules.ts';

const STEP = 1 / 120;
const SLIPS = 0.004;

export class Bot {
  private random: Rng = rng(1);
  private target: Box | null = null;
  private want: Item | null = null;
  private seen = -1;
  private wait = 0;
  private error = 0;

  begin(seed: number): void {
    this.random = rng(seed);
    this.target = this.want = null;
    this.seen = -1;
  }

  act(world: World, skill: number): void {
    if (skill <= 0 || world.dead) return;
    if (world.lands !== this.seen) this.meet(world, skill);
    this.wait -= STEP;
    if (this.wait > 0) return;
    const x = this.goal(world);
    if (x === null) return;
    const left = offset(world.x, x + this.error);
    const most = FINGER * STEP;
    world.drag(Math.max(-most, Math.min(most, left)));
  }

  private meet(world: World, skill: number): void {
    this.seen = world.lands;
    this.target = this.above(world);
    this.want = this.prize(world);
    const clumsy = Math.max(0, 1 - skill);
    const lapse = skill <= 1 && this.random() < SLIPS + clumsy ** 4;
    this.wait = lapse ? 0.7 : REACT * (1 + clumsy * 0.6);
    this.error = (this.random() - 0.5) * clumsy * 64 + (lapse ? (this.random() - 0.5) * 140 : 0);
  }

  private pick(boxes: readonly Box[], y: number | undefined): Box | null {
    const row = boxes.filter((b) => b.y === y);
    return row.find((b) => b.kind !== 'burn') ?? row[0] ?? null;
  }

  private above(world: World): Box | null {
    const next = world.course.boxes.filter((b) => b.y > world.stood.y + 1 && b.lives > 0 && b.kind !== 'pad');
    return this.pick(next, next[0]?.y);
  }

  private prize(world: World): Item | null {
    const { y } = world.stood;
    return world.course.items.find((i) => i.y > y && i.y < y + 130) ?? null;
  }

  private goal(world: World): number | null {
    const { want } = this;
    const open = want && world.course.items.includes(want) && world.speed > 0 && world.y < want.y + RADIUS;
    if (open && !world.safe) return want.x;
    const box = this.box(world);
    return box && placeOf(box, world.clock + this.falls(world, box));
  }

  private box(world: World): Box | null {
    const { target } = this;
    if (world.safe) return this.below(world);
    if (target && target.lives > 0 && (world.speed > 0 || world.y - RADIUS >= target.y)) return target;
    return this.below(world) ?? target;
  }

  private below(world: World): Box | null {
    const top = world.y - RADIUS + (Math.max(0, world.speed) ** 2 / (2 * GRAVITY)) * 0.8;
    const under = world.course.boxes.filter(
      (b) => b.lives > 0 && b.kind !== 'pad' && b.y <= top && this.within(world, b),
    );
    return this.pick(under, under.at(-1)?.y);
  }

  private within(world: World, box: Box): boolean {
    const drop = world.y - RADIUS - box.y;
    const time = (world.speed + Math.sqrt(Math.max(0, world.speed ** 2 + 2 * GRAVITY * drop))) / GRAVITY / world.pace;
    return Math.abs(offset(world.x, placeOf(box, world.clock))) - box.w / 2 <= FINGER * time * 0.8;
  }

  private falls(world: World, box: Box): number {
    if (!box.swing || world.safe) return 0;
    const gone = (HOP - world.speed) / GRAVITY;
    return Math.max(0, flight(box.y - world.stood.y) - gone) / world.pace / 1.4;
  }
}
