import { BoxGeometry, Color, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, type Scene } from 'three';
import { blockTexture, boostTexture, paint } from './art.ts';
import { Batch } from './batch.ts';
import { HOLE_HALF, type World } from './rules.ts';
import { BEHIND, KEPT, LANES, ROW, centreOf, has, slideAt, type Row } from './track.ts';

export const LANE_WIDE = 1.5;
export const BLOCK_HIGH = 1.35;
export const laneX = (lane: number): number => (lane - 1) * LANE_WIDE;

const EDGE = (LANES * LANE_WIDE) / 2 + 0.12;
const PLANK = 1.38;

export class Road {
  private readonly planks: Batch;
  private readonly rungs: Batch;
  private readonly rails: Batch;
  private readonly heads: Batch;
  private readonly lips: Batch;
  private readonly blocks: Batch;
  private readonly boosts: Batch;
  private readonly batches: readonly Batch[];
  private readonly even = new Color(paint.plank);
  private readonly odd = new Color(paint.plankOdd);

  constructor(scene: Scene) {
    const cube = new BoxGeometry(1, 1, 1);
    const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const lit = (hue: string): MeshLambertMaterial => new MeshLambertMaterial({ color: hue });
    this.planks = new Batch(cube, lit('#ffffff'), KEPT * LANES * 2);
    this.rungs = new Batch(cube, lit(paint.rung), KEPT * LANES * 2);
    this.rails = new Batch(cube, lit(paint.rail), KEPT * 2);
    this.heads = new Batch(cube, lit(paint.head), KEPT * 2);
    this.lips = new Batch(cube, new MeshBasicMaterial({ color: paint.lip }), KEPT * LANES * 2);
    this.blocks = new Batch(cube, new MeshLambertMaterial({ map: blockTexture() }), KEPT * 2);
    const glow = new MeshBasicMaterial({ map: boostTexture(), transparent: true, depthWrite: false });
    this.boosts = new Batch(flat, glow, KEPT);
    this.batches = [this.planks, this.rungs, this.rails, this.heads, this.lips, this.blocks, this.boosts];
    for (const batch of this.batches) scene.add(batch.mesh);
  }

  get calls(): number {
    return this.batches.length;
  }

  draw(world: World): void {
    for (const batch of this.batches) batch.clear();
    const first = Math.floor(world.distance / ROW) - BEHIND;
    for (let index = first; index < first + KEPT; index++) this.row(world, index);
    for (const batch of this.batches) batch.show();
  }

  private row(world: World, index: number): void {
    const row = world.track.row(index);
    const z = world.distance - centreOf(index);
    this.edges(z);
    for (let lane = 0; lane < LANES; lane++) this.floor(row, index, lane, z);
    if (row) this.things(row, z);
  }

  private edges(z: number): void {
    for (const side of [-1, 1]) {
      this.rails.put(side * EDGE, -0.08, z + 0.12, 0.17, 0.17, ROW - 0.45);
      this.heads.put(side * EDGE, -0.06, z - ROW / 2 + 0.28, 0.25, 0.25, 0.34);
    }
  }

  private floor(row: Row | null, index: number, lane: number, z: number): void {
    const x = laneX(lane);
    const hue = (index + lane) % 2 ? this.odd : this.even;
    if (!row || !has(row.hole, lane)) {
      this.planks.put(x, -0.2, z, PLANK, 0.3, ROW - 0.08, hue);
      for (const part of [-0.75, 0.75]) this.rungs.put(x, -0.05, z + part, PLANK - 0.3, 0.05, 0.1);
      return;
    }
    const rest = ROW / 2 - HOLE_HALF;
    for (const side of [-1, 1]) {
      this.planks.put(x, -0.2, z + side * (HOLE_HALF + rest / 2), PLANK, 0.3, rest, hue);
      this.lips.put(x, -0.04, z + side * (HOLE_HALF + 0.07), PLANK, 0.09, 0.14);
    }
  }

  private things(row: Row, z: number): void {
    for (let lane = 0; lane < LANES; lane++) {
      if (has(row.boost, lane)) this.boosts.put(laneX(lane), -0.02, z, 1.25, 1, ROW - 0.2);
      if (!has(row.block, lane)) continue;
      const at = lane === row.slideTo ? slideAt(row, -z) : lane;
      this.blocks.put(laneX(at), BLOCK_HIGH / 2 - 0.05, z, 1.16, BLOCK_HIGH, 1.05);
    }
  }
}
