import { rng, type Rng } from '../../lib/rng.ts';
import { placeOf, type Box } from './box.ts';
import { FINGER, GRAVITY, HOP, REACT, flight, offset, paceOf } from './physics.ts';
import type { World } from './rules.ts';

const STEP = 1 / 120;

export class Bot {
  private random: Rng = rng(1);
  private target: Box | null = null;
  private seen = -1;
  private wait = 0;
  private error = 0;

  begin(seed: number): void {
    this.random = rng(seed);
    this.target = null;
    this.seen = -1;
  }

  act(world: World, skill: number): void {
    if (skill <= 0 || world.dead) return;
    if (world.lands !== this.seen) this.meet(world, skill);
    this.wait -= STEP;
    if (this.wait > 0) return;
    const aim = this.aim(world);
    if (!aim) return;
    const left = offset(world.x, placeOf(aim, world.clock + this.falls(world, aim)) + this.error);
    const most = FINGER * STEP;
    world.drag(Math.max(-most, Math.min(most, left)));
  }

  private meet(world: World, skill: number): void {
    this.seen = world.lands;
    this.target = this.above(world);
    const clumsy = 1 - skill;
    const lapse = this.random() < clumsy ** 4;
    this.wait = lapse ? 0.75 : REACT * (1 + clumsy * 0.6);
    this.error = (this.random() - 0.5) * clumsy * 60 + (lapse ? (this.random() - 0.5) * 140 : 0);
  }

  private above(world: World): Box | null {
    const next = world.course.boxes.filter((b) => b.y > world.stood.y + 1 && b.lives > 0);
    const lowest = Math.min(...next.map((b) => b.y));
    const row = next.filter((b) => b.y === lowest);
    return row.find((b) => b.kind !== 'burn') ?? row[0] ?? null;
  }

  private aim(world: World): Box | null {
    const { target } = this;
    if (target && (world.speed > 0 || world.y - 14 >= target.y)) return target;
    const under = world.course.boxes.filter((b) => b.lives > 0 && b.y <= world.y - 14);
    return under.at(-1) ?? target;
  }

  private falls(world: World, box: Box): number {
    if (world.blasting) return 0;
    const rise = box.y - world.stood.y;
    const gone = (HOP - world.speed) / GRAVITY;
    return Math.max(0, flight(rise) - gone) / paceOf(world.zone) / 1.4;
  }
}
