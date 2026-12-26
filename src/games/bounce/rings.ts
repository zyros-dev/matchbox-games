import { Color, DoubleSide, InstancedMesh, Matrix4, MeshBasicMaterial, type BufferGeometry, type Scene } from 'three';
import { BALL_AT, HUES, cracked, slab, spikes } from './art.ts';
import { GAP, PART_ANGLE, SPIKE, type Floor } from './deal.ts';

const ROOM = 420;

export interface Flight {
  readonly out: number;
  readonly tilt: number;
  readonly size: number;
}

export const AT_REST: Flight = { out: 0, tilt: 0, size: 1 };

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
  private readonly crumbs: Batch;
  private readonly thorns: Batch;
  private readonly safe = pair(HUES.safe, HUES.safeOdd);
  private readonly turning = pair(HUES.turning, HUES.turningOdd);
  private readonly crumble = pair(HUES.crumble, HUES.crumbleOdd);
  private readonly danger = new Color(HUES.danger);
  private readonly white = new Color(HUES.white);
  private readonly matrix = new Matrix4();
  private readonly step = new Matrix4();

  constructor(scene: Scene) {
    this.slabs = new Batch(scene, slab());
    this.crumbs = new Batch(scene, cracked());
    this.thorns = new Batch(scene, spikes());
  }

  put(floor: Floor, spin: number, y: number, flight = AT_REST): void {
    floor.parts.forEach((part, i) => {
      if (part === GAP) return;
      this.place(spin + floor.angle + (i + 0.5) * PART_ANGLE, y, flight);
      const odd = i % 2;
      if (part === SPIKE) {
        this.slabs.add(this.matrix, this.danger);
        this.thorns.add(this.matrix, this.white);
      } else if (floor.crumbles) this.crumbs.add(this.matrix, this.crumble[odd] ?? this.white);
      else this.slabs.add(this.matrix, (floor.turn ? this.turning : this.safe)[odd] ?? this.white);
    });
  }

  flush(): void {
    this.slabs.flush();
    this.crumbs.flush();
    this.thorns.flush();
  }

  private place(angle: number, y: number, { out, tilt, size }: Flight): void {
    this.matrix.makeRotationY(angle);
    this.matrix.multiply(this.step.makeTranslation(0, y, BALL_AT + out));
    if (tilt) this.matrix.multiply(this.step.makeRotationX(tilt));
    if (size !== 1) this.matrix.multiply(this.step.makeScale(size, size, size));
    this.matrix.multiply(this.step.makeTranslation(0, 0, -BALL_AT));
  }
}
