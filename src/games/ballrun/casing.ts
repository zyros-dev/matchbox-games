import { Color, MeshBasicMaterial, MeshLambertMaterial, BoxGeometry, PlaneGeometry, type Scene } from 'three';
import { labelTexture, paint, strikerTexture } from './art.ts';
import { Batch } from './batch.ts';
import type { Thing } from './lane.ts';
import type { Placer } from './placer.ts';
import { HOLE_HALF, RIM, type Platform, type Slab } from './platform.ts';

const BOX_LONG = 11;
const LID = 0.14;
const THICK = 1.5;
const TALL = 2.3;
const DRAWER = 1.3;
const SLIM = 2;
const WALL = 0.12;
const EDGE = 0.16;
const END = 0.34;
const STRIKE = 0.28;
const GRAIN = 3;
const INSIDE = 3.5;
const ARROW_AT = 1.8;
const SEEN = 150;
const PASSED = 9;
const MATCHES = [
  [-0.55, -1.6],
  [0.35, 0.5],
  [-0.15, 2.1],
] as const;

export class Casing {
  readonly batches: readonly Batch[];
  private readonly lids: Batch;
  private readonly labels: Batch;
  private readonly strikers: Batch;
  private readonly trim: Batch;
  private readonly lidHues = new Map<string, readonly [Color, Color]>();
  private readonly lip = new Color(paint.lip);
  private readonly card = new Color(paint.card);
  private readonly cardDark = new Color(paint.cardDark);
  private readonly head = new Color(paint.head);
  private readonly stick = new Color(paint.rail);
  private readonly pit = new Color(paint.pit);

  private readonly placer: Placer;
  private readonly arrows: Batch;

  constructor(scene: Scene, placer: Placer, arrows: Batch) {
    this.placer = placer;
    this.arrows = arrows;
    const lid = new BoxGeometry(1, 1, 1).translate(0, -0.5, 0);
    const cube = new BoxGeometry(1, 1, 1);
    const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const print = {
      map: labelTexture(),
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    };
    this.lids = new Batch(lid, new MeshLambertMaterial({ color: '#ffffff' }), 600);
    this.labels = new Batch(flat, new MeshBasicMaterial(print), 80);
    this.strikers = new Batch(cube, new MeshLambertMaterial({ map: strikerTexture() }), 800);
    this.trim = new Batch(cube, new MeshBasicMaterial({ color: '#ffffff' }), 1200);
    this.batches = [this.lids, this.labels, this.strikers, this.trim];
    for (const batch of this.batches) scene.add(batch.mesh);
    for (const [group, hue] of Object.entries(paint.lids))
      this.lidHues.set(group, [new Color(hue), new Color(hue).multiplyScalar(0.8)]);
  }

  draw(platform: Platform, slab: Slab): void {
    const length = platform.end - platform.start;
    const boxes = Math.max(1, Math.round(length / BOX_LONG));
    const long = length / boxes;
    for (let k = 0; k < boxes; k++) {
      const from = platform.start + k * long;
      if (this.seen(from, from + long)) this.box(platform, slab, from, from + long, k);
    }
    this.striking(platform, slab);
    this.lips(platform, slab);
    this.tray(platform, slab);
  }

  private seen(from: number, to: number): boolean {
    return to > this.placer.distance - PASSED && from < this.placer.distance + SEEN;
  }

  private thick(slab: Slab): number {
    return slab.half * 2 < SLIM ? TALL : THICK;
  }

  private box(platform: Platform, slab: Slab, from: number, to: number, k: number): void {
    const hue = this.lidHues.get(platform.group)?.[k % 2];
    if (!hue) return;
    this.lid(platform, slab, from, to, hue);
    const thick = this.thick(slab);
    for (const side of [-1, 1]) {
      const at = side * (slab.half - WALL / 2);
      const middle = (from + to) / 2;
      this.placer.across(this.lids, platform, slab, at - WALL / 2, at + WALL / 2, -LID, middle, thick, to - from, hue);
    }
    if (k === 0)
      this.placer.across(this.lids, platform, slab, -slab.half, slab.half, -LID, from + WALL, thick, WALL * 2, hue);
    if (k > 0 && !this.near(platform, slab, from, 1.4))
      this.placer.across(this.trim, platform, slab, -slab.half, slab.half, 0, from, 0.02, 0.09, this.pit);
    this.print(platform, slab, from, to);
    this.tilt(platform, slab, from + ARROW_AT);
    this.tilt(platform, slab, to - ARROW_AT);
  }

  private near(platform: Platform, slab: Slab, d: number, margin: number): boolean {
    if (platform.gate >= 0 && Math.abs(platform.gate - d) < margin + 1) return true;
    if (slab !== platform.main) return false;
    for (let i = 0; i < platform.count; i++) if (Math.abs((platform.things[i]?.d ?? 0) - d) < margin) return true;
    return false;
  }

  private print(platform: Platform, slab: Slab, from: number, to: number): void {
    const wide = Math.min(2.8, slab.half * 2 - 1);
    const deep = wide * 1.25;
    const middle = (from + to) / 2;
    if (to - from < deep + 1 || this.near(platform, slab, middle, deep / 2 + 1.2)) return;
    this.placer.across(this.labels, platform, slab, -wide / 2, wide / 2, 0.008, middle, 1, deep);
  }

  private tilt(platform: Platform, slab: Slab, d: number): void {
    if (Math.abs(platform.slope) <= 0.1 || this.near(platform, slab, d, 1.4)) return;
    this.placer.put(this.arrows, platform, slab.x, 0.015, d, -Math.sign(platform.slope), 1, 1);
  }

  private lid(platform: Platform, slab: Slab, from: number, to: number, hue: Color): void {
    const hole = this.holeIn(platform, slab, from, to);
    if (!hole) {
      this.sheet(platform, slab, -slab.half, slab.half, from, to, hue);
      return;
    }
    const near = hole.d - HOLE_HALF;
    const far = hole.d + HOLE_HALF;
    if (near > from) this.lid(platform, slab, from, near, hue);
    if (far < to) this.lid(platform, slab, far, to, hue);
    this.cut(platform, slab, hole.d, Math.max(from, near), Math.min(to, far), hue);
  }

  private holeIn(platform: Platform, slab: Slab, from: number, to: number): Thing | null {
    if (slab !== platform.main) return null;
    for (let i = 0; i < platform.count; i++) {
      const thing = platform.things[i];
      if (thing?.kind === 'hole' && thing.d + HOLE_HALF > from + 0.001 && thing.d - HOLE_HALF < to - 0.001)
        return thing;
    }
    return null;
  }

  private cut(platform: Platform, slab: Slab, d: number, from: number, to: number, hue: Color): void {
    const scale = Math.hypot(1, platform.slope);
    let left = -slab.half;
    for (let next = this.holeAt(platform, d, -Infinity); next; next = this.holeAt(platform, d, next.x)) {
      const at = (next.x - slab.x) * scale;
      this.sheet(platform, slab, left, at - next.half * scale, from, to, hue);
      left = at + next.half * scale;
    }
    this.sheet(platform, slab, left, slab.half, from, to, hue);
  }

  private holeAt(platform: Platform, d: number, past: number): Thing | null {
    let best: Thing | null = null;
    for (let i = 0; i < platform.count; i++) {
      const thing = platform.things[i];
      if (thing?.kind !== 'hole' || thing.d !== d || thing.x <= past) continue;
      if (!best || thing.x < best.x) best = thing;
    }
    return best;
  }

  private sheet(
    platform: Platform,
    slab: Slab,
    left: number,
    right: number,
    from: number,
    to: number,
    hue: Color,
  ): void {
    this.placer.across(this.lids, platform, slab, left, right, 0, (from + to) / 2, LID, to - from, hue);
  }

  hole(platform: Platform, thing: Thing): void {
    const slab = platform.main;
    const scale = Math.hypot(1, platform.slope);
    const at = (thing.x - slab.x) * scale;
    const half = thing.half * scale;
    const floor = -this.thick(slab);
    const from = Math.max(platform.start, thing.d - INSIDE);
    const to = Math.min(platform.end, thing.d + INSIDE);
    const inner = slab.half - WALL;
    this.placer.across(this.trim, platform, slab, -inner, inner, floor, (from + to) / 2, 0.02, to - from, this.pit);
    for (const [u, along] of MATCHES) this.match(platform, slab, at + u * half, floor + 0.05, thing.d + along);
    const long = HOLE_HALF * 2 + RIM * 2;
    for (const side of [-1, 1]) {
      const edge = at + side * (half + RIM / 2);
      this.placer.across(this.trim, platform, slab, edge - RIM / 2, edge + RIM / 2, 0, thing.d, 0.06, long, this.card);
      const end = thing.d + side * (HOLE_HALF + RIM / 2);
      this.placer.across(this.trim, platform, slab, at - half, at + half, 0, end, 0.06, RIM, this.card);
    }
  }

  private match(platform: Platform, slab: Slab, u: number, lift: number, d: number): void {
    this.placer.across(this.trim, platform, slab, u - 0.05, u + 0.05, lift, d, 0.08, 0.9, this.stick);
    this.placer.across(this.trim, platform, slab, u - 0.09, u + 0.09, lift, d + 0.5, 0.12, 0.2, this.head);
  }

  private striking(platform: Platform, slab: Slab): void {
    const depth = this.thick(slab);
    for (let from = platform.start; from < platform.end - 0.2; from += GRAIN) {
      const to = Math.min(platform.end, from + GRAIN);
      if (!this.seen(from, to)) continue;
      const d = (from + to) / 2;
      for (const side of [-1, 1]) {
        const top = side * (slab.half - EDGE - STRIKE / 2);
        const half = STRIKE / 2;
        this.placer.across(this.strikers, platform, slab, top - half, top + half, 0, d, 0.03, to - from);
        const flank = side * (slab.half + 0.01);
        const low = -depth * 0.5;
        this.placer.across(this.strikers, platform, slab, flank - 0.02, flank + 0.02, low, d, depth * 0.6, to - from);
      }
    }
  }

  private lips(platform: Platform, slab: Slab): void {
    const length = platform.end - platform.start;
    const middle = platform.start + length / 2;
    for (const side of [-1, 1]) {
      const at = side * (slab.half - EDGE / 2);
      this.placer.across(this.trim, platform, slab, at - EDGE / 2, at + EDGE / 2, 0.01, middle, 0.08, length, this.lip);
    }
    const inner = slab.half - EDGE;
    for (const d of [platform.start + END / 2, platform.end - END / 2])
      this.placer.across(this.trim, platform, slab, -inner, inner, 0.01, d, 0.08, END, this.lip);
  }

  private tray(platform: Platform, slab: Slab): void {
    const start = platform.start;
    if (!this.seen(start - DRAWER, start)) return;
    const wide = slab.half - 0.14;
    const floor = -this.thick(slab) * 0.55;
    const middle = start - DRAWER / 2;
    this.placer.across(this.trim, platform, slab, -wide, wide, floor, middle, 0.08, DRAWER, this.cardDark);
    const front = start - DRAWER;
    this.placer.across(this.trim, platform, slab, -wide, wide, floor + 0.22, front, 0.5, 0.14, this.card);
    for (const side of [-1, 1]) {
      const at = side * (wide - 0.07);
      this.placer.across(this.trim, platform, slab, at - 0.07, at + 0.07, floor + 0.22, middle, 0.5, DRAWER, this.card);
    }
    for (let u = -wide + 0.42; u < wide - 0.3; u += 0.42) {
      const lift = floor + 0.14;
      this.placer.across(this.trim, platform, slab, u - 0.06, u + 0.06, lift, middle + 0.1, 0.12, 0.85, this.stick);
      this.placer.across(
        this.trim,
        platform,
        slab,
        u - 0.11,
        u + 0.11,
        lift + 0.03,
        front + 0.34,
        0.18,
        0.3,
        this.head,
      );
    }
  }
}
