import { BoxGeometry, DoubleSide, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, type Scene } from 'three';
import { blockTexture, gateTexture, paint } from './art.ts';
import { Batch } from './batch.ts';
import { Casing } from './casing.ts';
import { BEHIND, BLOCK_WIDTHS, KEPT } from './course.ts';
import type { Thing } from './lane.ts';
import { Placer } from './placer.ts';
import { thingAt, type Platform } from './platform.ts';
import type { World } from './rules.ts';
import { chevronShape, matchboxShape } from './shapes.ts';

export const BLOCK_HIGH = 1.35;

const BLOCK_DEEP = 1.05;
const TILE = 3;
const RAIL = 0.18;
const POST = 1.7;
const SEEN = 150;
const PASSED = 9;

export class Road {
  private readonly placer = new Placer();
  private readonly casing: Casing;
  private readonly rails: Batch;
  private readonly gates: Batch;
  private readonly posts: Batch;
  private readonly arrows: Batch;
  private readonly still: readonly Batch[];
  private readonly moving: readonly Batch[];
  private readonly batches: readonly Batch[];

  constructor(scene: Scene) {
    const cube = new BoxGeometry(1, 1, 1);
    const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.rails = new Batch(cube, new MeshLambertMaterial({ color: paint.rail }), 200);
    const glow = new MeshBasicMaterial({
      map: gateTexture(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    this.gates = new Batch(flat, glow, 4);
    this.posts = new Batch(cube, new MeshBasicMaterial({ color: paint.lip }), 8);
    const faint = { color: paint.downhill, side: DoubleSide };
    this.arrows = new Batch(chevronShape(), new MeshBasicMaterial(faint), 120);
    this.still = this.boxes(false);
    this.moving = this.boxes(true);
    const own = [this.rails, this.gates, this.posts, this.arrows, ...this.still, ...this.moving];
    for (const batch of own) scene.add(batch.mesh);
    this.casing = new Casing(scene, this.placer, this.arrows);
    this.batches = [...own, ...this.casing.batches];
  }

  get calls(): number {
    return this.batches.length;
  }

  draw(world: World, base: number): void {
    this.placer.base = base;
    this.placer.distance = world.distance;
    for (const batch of this.batches) batch.clear();
    for (let index = world.at - BEHIND; index < world.at - BEHIND + KEPT; index++) {
      const platform = world.course.platform(index);
      if (!platform || platform.start - world.distance > SEEN || platform.end < world.distance - PASSED) continue;
      this.platform(platform);
    }
    for (const batch of this.batches) batch.show();
  }

  private platform(platform: Platform): void {
    this.casing.draw(platform, platform.main);
    if (platform.side.half > 0) this.casing.draw(platform, platform.side);
    for (let i = 0; i < platform.count; i++) {
      const thing = platform.things[i];
      if (thing) this.thing(platform, thing);
    }
    if (platform.rails) this.fence(platform);
    if (platform.gate >= 0) this.gate(platform);
  }

  private fence(platform: Platform): void {
    const slab = platform.main;
    for (let d = platform.start; d < platform.end; d += TILE) {
      const long = Math.min(TILE, platform.end - d) - 0.3;
      if (d + long < this.placer.distance - PASSED) continue;
      for (const side of [-1, 1]) {
        const at = side * slab.half;
        this.placer.across(this.rails, platform, slab, at - RAIL / 2, at + RAIL / 2, 0.2, d + long / 2, 0.45, long);
      }
    }
  }

  private boxes(moving: boolean): Batch[] {
    const skin = new MeshLambertMaterial({ map: blockTexture(moving) });
    return BLOCK_WIDTHS.map((wide, size) => new Batch(matchboxShape(size, wide, BLOCK_HIGH, BLOCK_DEEP), skin, 60));
  }

  private thing(platform: Platform, thing: Thing): void {
    if (thing.kind === 'hole') {
      this.casing.hole(platform, thing);
      return;
    }
    const size = BLOCK_WIDTHS.findIndex((wide) => wide === thing.half * 2);
    const set = thing.from === thing.x ? this.still : this.moving;
    const batch = set[size];
    const x = thingAt(platform, thing, thing.d - this.placer.distance);
    if (batch) this.placer.put(batch, platform, x, BLOCK_HIGH / 2, thing.d, 1, 1, 1);
  }

  private gate(platform: Platform): void {
    const { x, half } = platform.main;
    this.placer.put(this.gates, platform, x, 0.05, platform.gate, half * 2, 1, TILE - 0.2);
    for (const side of [-1, 1])
      this.placer.put(this.posts, platform, x + side * half, POST / 2, platform.gate, RAIL, POST, RAIL);
  }
}
