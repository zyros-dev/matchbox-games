import { Color, DoubleSide, InstancedMesh, Matrix4, MeshBasicMaterial, type BufferGeometry, type Scene } from 'three';
import { calmMotion } from '../../lib/util.ts';
import { BALL_AT, HUES, cracked, holes, slab, spikes, times } from './art.ts';
import { BOOST, FRAGILE, GAP, HIDER, PART_ANGLE, PARTS, SPIKE, around, liftOf, type Floor, type Lift } from './deal.ts';

const ROOM = 420;
const PEEK = 0.3;
const SIGN_HIGH = 0.95;
const SIGN_SIZE = 1.7;

export interface Flight {
  out: number;
  tilt: number;
  size: number;
}

const AT_REST: Flight = { out: 0, tilt: 0, size: 1 };

export interface Look {
  time: number;
  heat: number;
}

class Batch {
  private readonly mesh: InstancedMesh;
  private count = 0;

  constructor(scene: Scene, geometry: BufferGeometry) {
    const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
    this.mesh = new InstancedMesh(geometry, material, ROOM);
    this.mesh.frustumCulled = false;
    this.mesh.setColorAt(0, new Color());
    scene.add(this.mesh);
  }

  add(matrix: Matrix4, color: Color): void {
    if (this.count >= ROOM) return;
    this.mesh.setMatrixAt(this.count, matrix);
    this.mesh.setColorAt(this.count, color);
    this.count++;
  }

  flush(): void {
    this.mesh.count = this.count;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.count = 0;
  }
}

const pair = (even: string, odd: string): readonly [Color, Color] => [new Color(even), new Color(odd)];

export class Rings {
  private readonly slabs: Batch;
  private readonly glass: Batch;
  private readonly thorns: Batch;
  private readonly pits: Batch;
  private readonly marks: Batch;
  private readonly safe = pair(HUES.safe, HUES.safeOdd);
  private readonly turning = pair(HUES.turning, HUES.turningOdd);
  private readonly brittle = pair(HUES.glass, HUES.glassOdd);
  private readonly danger = new Color(HUES.danger);
  private readonly white = new Color(HUES.white);
  private readonly boost = new Color(HUES.boost);
  private readonly boostGlow = new Color(HUES.boostGlow);
  private readonly boostMark = new Color(HUES.boostMark);
  private readonly hider = new Color(HUES.hider);
  private readonly warn = new Color(HUES.hiderWarn);
  private readonly hole = new Color(HUES.hole);
  private readonly hot = new Color(HUES.hot);
  private readonly tint = new Color();
  private readonly matrix = new Matrix4();
  private readonly step = new Matrix4();

  constructor(scene: Scene) {
    this.slabs = new Batch(scene, slab());
    this.glass = new Batch(scene, cracked());
    this.thorns = new Batch(scene, spikes());
    this.pits = new Batch(scene, holes());
    this.marks = new Batch(scene, times());
  }

  put(floor: Floor, spin: number, y: number, look: Look, flight = AT_REST): void {
    const lift = liftOf(floor, look.time);
    for (let i = 0; i < PARTS; i++) {
      const part = floor.parts[i] ?? GAP;
      if (part === GAP) continue;
      this.place(spin + floor.angle + (i + 0.5) * PART_ANGLE, y, flight);
      this.part(floor, part, i % 2, lift, look);
      if (part === BOOST && floor.parts[around(i - 1)] !== BOOST) this.sign(floor, i, spin, y, look, flight);
    }
  }

  shards(floor: Floor, mask: number, spin: number, y: number, flight: Flight): void {
    for (let i = 0; i < PARTS; i++) {
      if (!(mask & (1 << i))) continue;
      this.place(spin + floor.angle + (i + 0.5) * PART_ANGLE, y, flight);
      this.glass.add(this.matrix, this.brittle[i % 2] ?? this.white);
    }
  }

  flush(): void {
    this.slabs.flush();
    this.glass.flush();
    this.thorns.flush();
    this.pits.flush();
    this.marks.flush();
  }

  private part(floor: Floor, part: number, odd: number, lift: Lift, look: Look): void {
    if (part === FRAGILE) this.glass.add(this.matrix, this.heated(this.brittle[odd] ?? this.white, look));
    else if (part === SPIKE) {
      this.slabs.add(this.matrix, this.danger);
      this.thorns.add(this.matrix, this.white);
    } else if (part === HIDER) this.hidden(lift, look);
    else if (part === BOOST) {
      const pulse = calmMotion() ? 0.4 : 0.5 + 0.5 * Math.sin(look.time * 7);
      this.slabs.add(this.matrix, this.tint.copy(this.boost).lerp(this.boostGlow, pulse));
      this.marks.add(this.matrix, this.boostMark);
    } else {
      const hue = (floor.turn ? this.turning : this.safe)[odd] ?? this.white;
      this.slabs.add(this.matrix, this.heated(hue, look));
    }
  }

  private hidden(lift: Lift, look: Look): void {
    if (lift === 'up') {
      this.slabs.add(this.matrix, this.danger);
      this.thorns.add(this.matrix, this.white);
      return;
    }
    const blink = lift === 'warn' && (calmMotion() || Math.floor(look.time * 10) % 2 === 0);
    this.slabs.add(this.matrix, blink ? this.warn : this.hider);
    this.pits.add(this.matrix, this.hole);
    if (lift !== 'warn') return;
    this.thorns.add(this.matrix.multiply(this.step.makeScale(1, PEEK, 1)), this.white);
  }

  private sign(floor: Floor, from: number, spin: number, y: number, { time }: Look, flight: Flight): void {
    let wide = 1;
    while (wide < PARTS && floor.parts[around(from + wide)] === BOOST) wide++;
    const bob = calmMotion() ? 0 : Math.sin(time * 4) * 0.1;
    this.place(spin + floor.angle + (from + wide / 2) * PART_ANGLE, y + SIGN_HIGH + bob, flight);
    this.matrix.multiply(this.step.makeTranslation(0, 0, BALL_AT));
    if (!calmMotion()) this.matrix.multiply(this.step.makeRotationY(Math.sin(time * 2) * 0.6));
    this.matrix.multiply(this.step.makeRotationX(Math.PI / 2));
    this.matrix.multiply(this.step.makeScale(SIGN_SIZE, SIGN_SIZE, SIGN_SIZE));
    this.matrix.multiply(this.step.makeTranslation(0, 0, -BALL_AT));
    this.marks.add(this.matrix, this.boost);
  }

  private heated(hue: Color, { heat, time }: Look): Color {
    if (!heat) return hue;
    const flicker = calmMotion() ? 0 : 0.14 * Math.sin(time * 22);
    return this.tint.copy(hue).lerp(this.hot, Math.min(1, heat + flicker));
  }

  private place(angle: number, y: number, { out, tilt, size }: Flight): void {
    this.matrix.makeRotationY(angle);
    this.matrix.multiply(this.step.makeTranslation(0, y, BALL_AT + out));
    if (tilt) this.matrix.multiply(this.step.makeRotationX(tilt));
    if (size !== 1) this.matrix.multiply(this.step.makeScale(size, size, size));
    this.matrix.multiply(this.step.makeTranslation(0, 0, -BALL_AT));
  }
}
