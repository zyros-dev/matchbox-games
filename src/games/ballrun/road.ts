import { BoxGeometry, Color, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, type Scene } from 'three';
import { blockTexture, gateTexture, paint, rampTexture } from './art.ts';
import { Batch } from './batch.ts';
import { HALF, type Thing } from './lane.ts';
import { HOLE_HALF, type World } from './rules.ts';
import { matchboxShape, rampShape } from './shapes.ts';
import { BEHIND, BLOCK_WIDTHS, KEPT, RAMP_HALF, ROW, centreOf, thingAt, type Row } from './track.ts';

export const BLOCK_HIGH = 1.35;

const BLOCK_DEEP = 1.05;
const RAIL = 0.18;
const HEAD = 0.34;
const LIP = 0.13;
const WALL = 0.7;
const POST = 1.7;
const RAMP_LONG = 1.5;
const RAMP_HIGH = 0.55;

export class Road {
  private readonly floor: Batch;
  private readonly lips: Batch;
  private readonly walls: Batch;
  private readonly ramps: Batch;
  private readonly rails: Batch;
  private readonly heads: Batch;
  private readonly gates: Batch;
  private readonly posts: Batch;
  private readonly marks: Batch;
  private readonly still: readonly Batch[];
  private readonly moving: readonly Batch[];
  private readonly batches: readonly Batch[];
  private readonly even = new Color(paint.floor);
  private readonly odd = new Color(paint.floorOdd);

  constructor(scene: Scene) {
    const cube = new BoxGeometry(1, 1, 1);
    const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const lit = (hue: string): MeshLambertMaterial => new MeshLambertMaterial({ color: hue });
    const plain = (hue: string): MeshBasicMaterial => new MeshBasicMaterial({ color: hue });
    this.floor = new Batch(flat, lit('#ffffff'), KEPT * 6);
    this.lips = new Batch(flat, plain(paint.lip), KEPT * 4);
    this.walls = new Batch(new PlaneGeometry(1, 1), plain(paint.wall), KEPT * 2);
    this.ramps = new Batch(rampShape(), new MeshBasicMaterial({ map: rampTexture() }), KEPT / 2);
    this.rails = new Batch(cube, lit(paint.rail), KEPT * 2);
    this.heads = new Batch(cube, lit(paint.head), KEPT * 2);
    const glow = new MeshBasicMaterial({
      map: gateTexture(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.gates = new Batch(flat, glow, 4);
    this.posts = new Batch(cube, plain(paint.lip), 8);
    this.marks = new Batch(cube, plain(paint.ramp), KEPT);
    this.still = this.boxes(false);
    this.moving = this.boxes(true);
    const flats = [this.floor, this.lips, this.walls, this.ramps, this.rails, this.heads];
    this.batches = [...flats, this.gates, this.posts, this.marks, ...this.still, ...this.moving];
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
    const hue = index % 2 ? this.odd : this.even;
    this.edges(z);
    if (!row) {
      this.plank(-HALF, HALF, z, ROW, hue);
      return;
    }
    this.ground(row, z, hue);
    this.things(row, z);
  }

  private edges(z: number): void {
    for (const side of [-1, 1]) {
      const x = side * (HALF + RAIL / 2);
      this.rails.put(x, -0.07, z + HEAD / 2, RAIL, 0.3, ROW - HEAD);
      this.heads.put(x, -0.05, z - ROW / 2 + HEAD / 2, RAIL + 0.08, 0.34, HEAD);
    }
  }

  private plank(from: number, to: number, z: number, long: number, hue: Color): void {
    if (to - from > 0.001) this.floor.put((from + to) / 2, 0, z, to - from, 1, long, hue);
  }

  private ground(row: Row, z: number, hue: Color): void {
    const [a, b] = row.things;
    const first = a.kind === 'hole' && (b.kind !== 'hole' || a.x < b.x) ? a : b;
    const second = first === a ? b : a;
    if (row.ramp === null && first.kind !== 'hole') {
      this.plank(-HALF, HALF, z, ROW, hue);
      return;
    }
    const rest = ROW / 2 - HOLE_HALF;
    for (const side of [-1, 1]) this.plank(-HALF, HALF, z + side * (HOLE_HALF + rest / 2), rest, hue);
    if (row.ramp !== null) {
      this.hole(0, HALF, z);
      this.ramp(row.ramp, z + HOLE_HALF);
      return;
    }
    let from = -HALF;
    from = this.gap(first, from, z, hue);
    if (second.kind === 'hole') from = this.gap(second, from, z, hue);
    this.plank(from, HALF, z, HOLE_HALF * 2, hue);
  }

  private gap(thing: Thing, from: number, z: number, hue: Color): number {
    this.plank(from, thing.x - thing.half, z, HOLE_HALF * 2, hue);
    this.hole(thing.x, thing.half, z);
    return thing.x + thing.half;
  }

  private hole(x: number, half: number, z: number): void {
    const inside = HOLE_HALF - LIP / 2;
    for (const side of [-1, 1]) {
      this.lips.put(x, 0, z + side * inside, half * 2, 1, LIP);
      this.lips.put(x + side * (half - LIP / 2), 0, z, LIP, 1, (HOLE_HALF - LIP) * 2);
    }
    this.walls.put(x, -WALL / 2 - 0.01, z - HOLE_HALF + 0.002, half * 2, WALL, 1);
  }

  private ramp(x: number, lip: number): void {
    this.ramps.put(x, 0.006, lip + RAMP_LONG / 2, RAMP_HALF * 2, RAMP_HIGH, RAMP_LONG);
    for (const side of [-1, 1]) this.marks.put(x + side * (RAMP_HALF - 0.07), 0.55, lip + 0.08, 0.14, 1.1, 0.14);
  }

  private boxes(moving: boolean): Batch[] {
    const skin = new MeshLambertMaterial({ map: blockTexture(moving) });
    return BLOCK_WIDTHS.map((wide, size) => new Batch(matchboxShape(size, wide, BLOCK_HIGH, BLOCK_DEEP), skin, KEPT));
  }

  private gate(z: number): void {
    this.gates.put(0, 0.012, z, HALF * 2, 1, ROW - 0.2);
    for (const side of [-1, 1]) this.posts.put(side * (HALF + RAIL / 2), POST / 2, z, RAIL, POST, RAIL);
  }

  private things(row: Row, z: number): void {
    if (row.gate) this.gate(z);
    for (const thing of row.things) {
      if (thing.kind !== 'block') continue;
      const size = BLOCK_WIDTHS.findIndex((wide) => wide === thing.half * 2);
      const boxes = thing.from === thing.x ? this.still : this.moving;
      boxes[size]?.put(thingAt(row, thing, -z), BLOCK_HIGH / 2, z, 1, 1, 1);
    }
  }
}
