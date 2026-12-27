import type { Rng } from '../../lib/rng.ts';
import type { Box, Drop, Kind } from './box.ts';
import { GROUPS, stepsOf, type Group, type Spot, type Step } from './groups.ts';
import { clears } from './path.ts';
import { RADIUS, WIDE, offset, paceOf, reach, wrap } from './physics.ts';

const NEAR = 50;
const BOLD = 0.9;
const MOVE_RATE = 2.1;
export const BLAST_RISE = 640;
const OPENING: readonly (Group | 'flare')[] = ['stairs', 'embers', 'flare', 'rhythm', 'fork', 'flare'];
const BETWEEN = 2;

export class Course {
  readonly boxes: Box[] = [];
  readonly drops: Drop[] = [];
  readonly groups: (Group | 'flare')[] = [];
  private zone = 0;
  private layer = 0;
  private made = 0;
  private since = 0;
  private last: Box;
  private older: readonly Box[] = [];
  private row: readonly Box[] = [];
  private readonly random: Rng;

  constructor(random: Rng) {
    this.random = random;
    this.last = this.add({ kind: 'plain', x: WIDE / 2, y: 0, w: 74 }, 2);
    this.row = [this.last];
  }

  fill(height: number): void {
    while (this.last.y < height) this.group(this.next());
  }

  trim(height: number): void {
    while ((this.boxes[0]?.y ?? height) < height) this.boxes.shift();
    while ((this.drops[0]?.y ?? height) < height) this.drops.shift();
  }

  private next(): Group | 'flare' {
    const set = OPENING[this.groups.length];
    if (set) return set;
    if (this.since >= BETWEEN) return 'flare';
    const last = this.groups.findLast((g) => g !== 'flare');
    return this.random.pick(GROUPS.filter((g) => g !== last));
  }

  private group(name: Group | 'flare'): void {
    this.groups.push(name);
    if (name === 'flare') {
      this.flare();
      return;
    }
    this.since++;
    const side = this.random() < 0.5 ? -1 : 1;
    let base = this.last.x;
    for (const step of stepsOf(name, { side, from: base, zone: this.zone })) base = this.step(step, base);
  }

  private step(step: Step, base: number): number {
    const from = this.last;
    const older = this.older;
    const under = this.row;
    this.layer++;
    const fork = step.spots.length > 1;
    const built = step.spots.map((spot) => this.spot(spot, step.rise, from, fork ? base : from.x));
    const main = built[0] ?? from;
    this.older = under;
    this.row = built;
    this.last = fork ? { ...main, x: base, swing: 0 } : main;
    if (step.drop !== undefined) this.hang(step.drop, older, under, main);
    return fork ? base : main.x;
  }

  private spot(spot: Spot, rise: number, from: Box, base: number): Box {
    const swing = spot.swing ?? 0;
    const most = BOLD * reach(rise, paceOf(this.zone)) - Math.max(0, from.w - spot.w) / 2 - swing - from.swing;
    const want = offset(from.x, wrap(base + spot.shift));
    const way = Math.sign(want) || 1;
    const least = swing || !spot.shift ? 0 : NEAR;
    const shift = way * Math.max(least, Math.min(Math.abs(want), most));
    return this.add(
      {
        kind: spot.kind,
        x: wrap(from.x + shift),
        y: from.y + rise,
        w: spot.w,
        swing,
        rate: swing ? MOVE_RATE : 0,
        phase: spot.phase ?? 0,
        mote: spot.mote ?? false,
      },
      spot.kind === 'burn' ? 1 : Infinity,
    );
  }

  private hang(aside: number, older: readonly Box[], under: readonly Box[], to: Box): void {
    const from = under.length === 1 ? under[0] : undefined;
    if (!from || from.swing || to.swing) return;
    const middle = from.x + offset(from.x, to.x) / 2;
    const pace = paceOf(this.zone);
    for (const extra of [0, 24, -24]) {
      const drop = { x: wrap(middle + aside + extra), y: from.y + RADIUS + (to.y - from.y) * 0.62 };
      if (!clears(from, to, drop, pace) || !older.every((old) => clears(old, from, drop, pace))) continue;
      this.drops.push(drop);
      return;
    }
  }

  private flare(): void {
    this.since = 0;
    this.layer++;
    const from = this.last;
    const flare = this.add({
      kind: 'flare',
      x: wrap(from.x + (this.random() < 0.5 ? -66 : 66)),
      y: from.y + 96,
      w: 68,
    });
    this.zone++;
    this.layer++;
    this.last = this.add({
      kind: 'catch',
      x: wrap(flare.x + 70 + this.random() * 180),
      y: flare.y + BLAST_RISE,
      w: 104,
    });
    this.older = [];
    this.row = [this.last];
  }

  private add(part: Partial<Box> & { kind: Kind; x: number; y: number; w: number }, lives = Infinity): Box {
    const box: Box = {
      swing: 0,
      rate: 0,
      phase: 0,
      mote: false,
      ...part,
      id: this.made++,
      layer: this.layer,
      zone: this.zone,
      lives,
      burnt: 0,
      landed: 0,
    };
    this.boxes.push(box);
    this.last = box;
    return box;
  }
}
