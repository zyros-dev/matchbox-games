import type { Rng } from '../../lib/rng.ts';
import { POWERS, type Box, type Drop, type Item, type Kind, type Power } from './box.ts';
import { GROUPS, stepsOf, type Group, type Spot, type Step } from './groups.ts';
import { clears, grabs } from './path.ts';
import {
  RADIUS,
  REACT,
  WIDE,
  hardness,
  heightOf,
  landingsAt,
  offset,
  paceOf,
  reach,
  widthAt,
  wrap,
} from './physics.ts';

const NEAR = 50;
const BOLD = 0.9;
const MOVE_RATE = 2.1;
const OPENING: readonly Group[] = ['stairs', 'embers', 'vault', 'rhythm', 'fork', 'relay', 'cinder'];
const LATE: Readonly<Partial<Record<Group, number>>> = { chimney: 200 };
const FIRST_ITEMS = [5, 12, 20, 29];
const ITEM_GAP = 11;
const ITEM_SPREAD = 8;
const ITEM_ASIDE = [64, -64, 84, -84, 46, -46, 34, -34];
const FIRST_ASIDE = [34, -34, 46, -46, 56, -56];
const FIRST_REACT = REACT * 1.5;
const PAD_GAP = 14;
const PAD_WIDTH = 52;
const PAD_APART = 14;
const DULL = 2;
const CALM_LAYERS = 6;
const CHANGE = 0.5;
const START_LANDINGS = 6;

interface Part {
  readonly kind: Kind;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly swing?: number;
  readonly rate?: number;
  readonly phase?: number;
}

export class Course {
  readonly boxes: Box[] = [];
  readonly drops: Drop[] = [];
  readonly items: Item[] = [];
  readonly groups: Group[] = [];
  private layer = 0;
  private made = 0;
  private dull = 0;
  private sincePad = 0;
  private itemsMade = 0;
  private itemDue = FIRST_ITEMS[0] ?? 0;
  private last: Box;
  private older: Box | null = null;
  private readonly random: Rng;

  constructor(random: Rng) {
    this.random = random;
    this.last = this.add({ kind: 'plain', x: WIDE / 2, y: 0, w: 84 }, START_LANDINGS);
  }

  fill(height: number): void {
    while (this.last.y < height) this.group(this.next());
  }

  trim(height: number): void {
    while ((this.boxes[0]?.y ?? height) < height) this.boxes.shift();
    while ((this.drops[0]?.y ?? height) < height) this.drops.shift();
    while ((this.items[0]?.y ?? height) < height) this.items.shift();
  }

  put(x: number, y: number, w: number): void {
    const above = this.boxes.findIndex((box) => box.y > y);
    const at = above < 0 ? this.boxes.length : above;
    const layer = this.boxes[at - 1]?.layer ?? 0;
    this.boxes.splice(at, 0, this.make({ kind: 'safe', x, y, w }, landingsAt(y), layer));
  }

  private next(): Group {
    const set = OPENING[this.groups.length];
    if (set) return set;
    const last = this.groups.at(-1);
    const height = heightOf(this.last.y);
    return this.random.pick(GROUPS.filter((g) => g !== last && height >= (LATE[g] ?? 0)));
  }

  private group(name: Group): void {
    this.groups.push(name);
    const side = this.random() < 0.5 ? -1 : 1;
    let base = this.last.x;
    const plan = { side, from: base, w: widthAt(this.last.y), hard: hardness(this.last.y) };
    for (const step of stepsOf(name, plan)) base = this.step(step, base);
  }

  private step(step: Step, base: number): number {
    const from = this.last;
    const older = this.older;
    this.layer++;
    const fork = step.spots.length > 1;
    const built = step.spots.map((spot) => this.spot(this.harden(spot, fork), step.rise, from, fork ? base : from.x));
    const main = built[0] ?? from;
    this.older = fork ? null : from;
    this.last = fork ? { ...main, x: base, swing: 0, kind: 'plain' } : main;
    this.dress(step, older, from, main, fork);
    return fork ? base : main.x;
  }

  private harden(spot: Spot, fork: boolean): Spot {
    const hard = hardness(this.last.y);
    const kept = fork || !spot.shift || spot.kind !== 'plain' || this.layer < CALM_LAYERS;
    if (kept || this.random() >= hard * CHANGE) return spot;
    if (this.random() < 0.5) return { ...spot, kind: 'burn' };
    return { ...spot, kind: 'move', swing: 26 + Math.round(hard * 10), phase: this.random() * Math.PI * 2 };
  }

  private dress(step: Step, older: Box | null, from: Box, to: Box, fork: boolean): void {
    let lively = fork || to.kind !== 'plain';
    const extra = this.random() < hardness(to.y) * CHANGE || this.dull >= DULL;
    const aside = step.drop ?? (extra ? 140 : undefined);
    const single = !fork && from.layer !== to.layer;
    if (aside !== undefined && single && this.layer >= CALM_LAYERS)
      lively = this.hang(aside, older, from, to) || lively;
    this.sincePad++;
    if (!fork && (step.pad || this.sincePad > PAD_GAP)) lively = this.pad(from, to) || lively;
    if (!fork && this.layer >= this.itemDue) lively = this.offer(from, to) || lively;
    if (!lively && this.dull >= DULL && single && this.layer >= CALM_LAYERS) lively = this.scorch(to);
    this.dull = lively ? 0 : this.dull + 1;
  }

  private scorch(box: Box): boolean {
    const tray: Box = { ...box, kind: 'burn', strength: 1, lives: 1 };
    this.boxes[this.boxes.lastIndexOf(box)] = tray;
    if (this.last === box) this.last = tray;
    return true;
  }

  private spot(spot: Spot, rise: number, from: Box, base: number): Box {
    const swing = spot.swing ?? 0;
    const y = from.y + rise;
    const far = BOLD * reach(rise, paceOf(from.y));
    const most = far - Math.max(0, from.w - spot.w) / 2 - swing - from.swing;
    const want = offset(from.x, wrap(base + spot.shift));
    const way = Math.sign(want) || 1;
    const least = swing || from.swing || !spot.shift ? 0 : NEAR;
    const shift = way * Math.max(least, Math.min(Math.abs(want), most));
    const rate = swing ? MOVE_RATE : 0;
    const part = { kind: spot.kind, x: wrap(from.x + shift), y, w: spot.w, swing, rate, phase: spot.phase ?? 0 };
    return this.add(part, spot.kind === 'burn' ? 1 : landingsAt(y));
  }

  private pad(from: Box, to: Box): boolean {
    if (from.swing || to.swing) return false;
    const way = -(Math.sign(offset(from.x, to.x)) || 1);
    const x = wrap(from.x + way * BOLD * reach(to.y - from.y, paceOf(from.y)));
    if (Math.abs(offset(x, to.x)) < (to.w + PAD_WIDTH) / 2 + PAD_APART) return false;
    const kept = this.last;
    this.add({ kind: 'pad', x, y: to.y - 6, w: PAD_WIDTH }, landingsAt(to.y));
    this.last = kept;
    this.sincePad = 0;
    return true;
  }

  private offer(from: Box, to: Box): boolean {
    if (from.swing || to.swing) return false;
    const kind = this.kindDue();
    const middle = from.x + offset(from.x, to.x) / 2;
    const y = from.y + RADIUS + (to.y - from.y) * 0.85;
    const late = this.itemsMade ? REACT : FIRST_REACT;
    for (const aside of this.itemsMade ? ITEM_ASIDE : FIRST_ASIDE) {
      const item = { kind, x: wrap(middle + aside), y };
      const cold = this.drops.some((drop) => Math.hypot(offset(drop.x, item.x), drop.y - y) < 50);
      if (cold || !grabs(from, to, item, paceOf(from.y), late)) continue;
      this.items.push(item);
      this.itemsMade++;
      this.itemDue = FIRST_ITEMS[this.itemsMade] ?? this.layer + ITEM_GAP + this.random.int(ITEM_SPREAD);
      return true;
    }
    return false;
  }

  private kindDue(): Power {
    return POWERS[this.itemsMade] ?? this.random.pick(POWERS);
  }

  private hang(aside: number, older: Box | null, from: Box, to: Box): boolean {
    if (from.swing || to.swing) return false;
    const middle = from.x + offset(from.x, to.x) / 2;
    const pace = paceOf(from.y);
    for (const extra of [0, 24, -24, 48, -48]) {
      const drop = { x: wrap(middle + aside + extra), y: from.y + RADIUS + (to.y - from.y) * 0.62 };
      if (!clears(from, to, drop, pace) || (older && !clears(older, from, drop, paceOf(older.y)))) continue;
      this.drops.push(drop);
      return true;
    }
    return false;
  }

  private make(part: Part, strength: number, layer: number): Box {
    return { swing: 0, rate: 0, phase: 0, ...part, id: this.made++, layer, strength, lives: strength, gone: 0 };
  }

  private add(part: Part, strength: number): Box {
    const box = this.make(part, strength, this.layer);
    this.boxes.push(box);
    this.last = box;
    return box;
  }
}
