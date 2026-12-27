import {
  BoxGeometry,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  type Scene,
} from 'three';
import { blockTexture, gateTexture, paint } from './art.ts';
import { Batch } from './batch.ts';
import { BEHIND, BLOCK_WIDTHS, KEPT } from './course.ts';
import type { Thing } from './lane.ts';
import { HOLE_HALF, thingAt, type Platform, type Slab } from './platform.ts';
import type { World } from './rules.ts';
import { chevronShape, matchboxShape } from './shapes.ts';

export const BLOCK_HIGH = 1.35;

const BLOCK_DEEP = 1.05;
const THICK = 0.55;
const TILE = 3;
const EDGE = 0.2;
const END = 0.4;
const RAIL = 0.18;
const POST = 1.7;
const SEEN = 150;
const ARROWS = 5;
const TILTED = 0.1;
const PASSED = 9;

export class Road {
  private readonly tiles: Batch;
  private readonly edges: Batch;
  private readonly glows: Batch;
  private readonly rails: Batch;
  private readonly pits: Batch;
  private readonly gates: Batch;
  private readonly posts: Batch;
  private readonly arrows: Batch;
  private readonly still: readonly Batch[];
  private readonly moving: readonly Batch[];
  private readonly batches: readonly Batch[];
  private readonly even = new Color(paint.floor);
  private readonly odd = new Color(paint.floorOdd);
  private base = 0;
  private distance = 0;

  constructor(scene: Scene) {
    const slab = new BoxGeometry(1, 1, 1).translate(0, -0.5, 0);
    const cube = new BoxGeometry(1, 1, 1);
    const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const plain = (hue: string): MeshBasicMaterial => new MeshBasicMaterial({ color: hue });
    this.tiles = new Batch(slab, new MeshLambertMaterial({ color: '#ffffff' }), 500);
    this.edges = new Batch(cube, plain(paint.lip), 500);
    this.glows = new Batch(cube, plain(paint.under), 80);
    this.rails = new Batch(cube, new MeshLambertMaterial({ color: paint.rail }), 60);
    this.pits = new Batch(flat, plain(paint.pit), 40);
    const glow = new MeshBasicMaterial({
      map: gateTexture(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.gates = new Batch(flat, glow, 4);
    this.posts = new Batch(cube, plain(paint.lip), 8);
    const faint = { color: paint.downhill, side: DoubleSide };
    this.arrows = new Batch(chevronShape(), new MeshBasicMaterial(faint), 120);
    this.still = this.boxes(false);
    this.moving = this.boxes(true);
    const flats = [this.tiles, this.edges, this.glows, this.rails, this.pits, this.gates, this.posts, this.arrows];
    this.batches = [...flats, ...this.still, ...this.moving];
    for (const batch of this.batches) scene.add(batch.mesh);
  }

  get calls(): number {
    return this.batches.length;
  }

  draw(world: World, base: number): void {
    this.base = base;
    this.distance = world.distance;
    for (const batch of this.batches) batch.clear();
    for (let index = world.at - BEHIND; index < world.at - BEHIND + KEPT; index++) {
      const platform = world.course.platform(index);
      if (!platform || platform.start - this.distance > SEEN || platform.end < this.distance - PASSED) continue;
      this.platform(platform);
    }
    for (const batch of this.batches) batch.show();
  }

  private platform(platform: Platform): void {
    this.slab(platform, platform.main);
    if (platform.side.half > 0) this.slab(platform, platform.side);
    for (let i = 0; i < platform.count; i++) {
      const thing = platform.things[i];
      if (thing) this.thing(platform, thing);
    }
    if (platform.gate >= 0) this.gate(platform);
    if (Math.abs(platform.slope) > TILTED) this.downhill(platform);
  }

  private downhill(platform: Platform): void {
    const way = -Math.sign(platform.slope);
    for (let d = platform.start + ARROWS / 2; d < platform.end - 1; d += ARROWS) {
      if (d < this.distance - PASSED || d > this.distance + SEEN || this.holeIn(platform, d - 1, d + 1)) continue;
      this.put(this.arrows, platform, platform.main.x, 0.02, d, way, 1, 1);
    }
  }

  private put(
    batch: Batch,
    platform: Platform,
    x: number,
    lift: number,
    d: number,
    wide: number,
    high: number,
    deep: number,
    hue?: Color,
  ): void {
    const roll = Math.atan(platform.slope);
    const slab = platform.side.half > 0 && this.onSide(platform, x) ? platform.side : platform.main;
    const top = platform.level - this.base + (x - slab.x) * platform.slope;
    const z = this.distance - d;
    batch.put(x - Math.sin(roll) * lift, top + Math.cos(roll) * lift, z, wide, high, deep, hue, 0, roll);
  }

  private onSide(platform: Platform, x: number): boolean {
    return Math.abs(x - platform.side.x) < Math.abs(x - platform.main.x);
  }

  private flatPiece(
    batch: Batch,
    platform: Platform,
    slab: Slab,
    from: number,
    to: number,
    d: number,
    deep: number,
    high: number,
    lift: number,
    hue?: Color,
  ): void {
    if (to - from <= 0.01) return;
    const across = 1 / Math.hypot(1, platform.slope);
    const x = slab.x + ((from + to) / 2) * across;
    this.put(batch, platform, x, lift, d, to - from, high, deep, hue);
  }

  private slab(platform: Platform, slab: Slab): void {
    this.floor(platform, slab);
    const length = platform.end - platform.start;
    const middle = platform.start + length / 2;
    for (const side of [-1, 1]) {
      const at = side * (slab.half - EDGE / 2);
      this.flatPiece(this.edges, platform, slab, at - EDGE / 2, at + EDGE / 2, middle, length, 0.08, 0.03);
    }
    for (const d of [platform.start + END / 2, platform.end - END / 2])
      this.flatPiece(this.edges, platform, slab, -slab.half, slab.half, d, END, 0.08, 0.035);
    this.flatPiece(this.glows, platform, slab, -slab.half, slab.half, platform.start, 0.06, 0.16, -THICK);
    if (platform.rails) this.fence(platform, slab);
  }

  private floor(platform: Platform, slab: Slab): void {
    let k = 0;
    for (let from = platform.start; from < platform.end; from += TILE, k++) {
      const to = Math.min(platform.end, from + TILE);
      if (to < this.distance - PASSED || from > this.distance + SEEN) continue;
      this.strip(platform, slab, from, to, k % 2 ? this.odd : this.even);
    }
  }

  private strip(platform: Platform, slab: Slab, from: number, to: number, hue: Color): void {
    const hole = this.holeIn(platform, from, to);
    if (!hole) {
      this.plank(platform, slab, -slab.half, slab.half, from, to, hue);
      return;
    }
    const near = hole.d - HOLE_HALF;
    const far = hole.d + HOLE_HALF;
    if (near > from) this.strip(platform, slab, from, near, hue);
    if (far < to) this.strip(platform, slab, far, to, hue);
    this.cut(platform, slab, hole.d, Math.max(from, near), Math.min(to, far), hue);
  }

  private holeIn(platform: Platform, from: number, to: number): Thing | null {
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
    for (let next = this.holeAt(platform, slab, d, left); next; next = this.holeAt(platform, slab, d, left)) {
      const at = (next.x - slab.x) * scale;
      this.plank(platform, slab, left, at - next.half * scale, from, to, hue);
      left = at + next.half * scale;
    }
    this.plank(platform, slab, left, slab.half, from, to, hue);
  }

  private holeAt(platform: Platform, slab: Slab, d: number, past: number): Thing | null {
    const scale = Math.hypot(1, platform.slope);
    let best: Thing | null = null;
    for (let i = 0; i < platform.count; i++) {
      const thing = platform.things[i];
      if (thing?.kind !== 'hole' || thing.d !== d) continue;
      if ((thing.x - slab.x - thing.half) * scale < past - 0.001) continue;
      if (!best || thing.x < best.x) best = thing;
    }
    return best;
  }

  private plank(
    platform: Platform,
    slab: Slab,
    left: number,
    right: number,
    from: number,
    to: number,
    hue: Color,
  ): void {
    this.flatPiece(this.tiles, platform, slab, left, right, (from + to) / 2, to - from, THICK, 0, hue);
  }

  private fence(platform: Platform, slab: Slab): void {
    for (let d = platform.start; d < platform.end; d += TILE) {
      const long = Math.min(TILE, platform.end - d) - 0.3;
      for (const side of [-1, 1])
        this.flatPiece(
          this.rails,
          platform,
          slab,
          side * slab.half - RAIL / 2,
          side * slab.half + RAIL / 2,
          d + long / 2,
          long,
          0.45,
          0.2,
        );
    }
  }

  private boxes(moving: boolean): Batch[] {
    const skin = new MeshLambertMaterial({ map: blockTexture(moving) });
    return BLOCK_WIDTHS.map((wide, size) => new Batch(matchboxShape(size, wide, BLOCK_HIGH, BLOCK_DEEP), skin, 60));
  }

  private thing(platform: Platform, thing: Thing): void {
    const scale = Math.hypot(1, platform.slope);
    if (thing.kind === 'hole') {
      const { x, half, d } = thing;
      this.put(this.pits, platform, x, -THICK - 0.5, d, half * 2 * scale, 1, HOLE_HALF * 2);
      for (const side of [-1, 1]) {
        this.put(this.edges, platform, x, 0.02, d + side * HOLE_HALF, half * 2 * scale, 0.07, 0.18);
        this.put(this.edges, platform, x + side * half, 0.02, d, 0.14, 0.07, HOLE_HALF * 2);
      }
      return;
    }
    const size = BLOCK_WIDTHS.findIndex((wide) => wide === thing.half * 2);
    const set = thing.from === thing.x ? this.still : this.moving;
    const batch = set[size];
    const x = thingAt(platform, thing, thing.d - this.distance);
    if (batch) this.put(batch, platform, x, BLOCK_HIGH / 2, thing.d, 1, 1, 1);
  }

  private gate(platform: Platform): void {
    const { x, half } = platform.main;
    this.put(this.gates, platform, x, 0.04, platform.gate, half * 2, 1, TILE - 0.2);
    for (const side of [-1, 1])
      this.put(this.posts, platform, x + side * half, POST / 2, platform.gate, RAIL, POST, RAIL);
  }
}
