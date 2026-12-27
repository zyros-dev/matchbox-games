import {
  CircleGeometry,
  Color,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  type CanvasTexture,
  type Scene,
} from 'three';
import { BALL_AT, HUES, splatTexture } from './art.ts';
import { GAP, type Floor } from './floor.ts';
import { partAt } from './rules.ts';

const SCORCHES = 10;

interface Scorch {
  readonly floor: Floor;
  readonly at: number;
  readonly size: number;
}

class Discs {
  private readonly mesh: InstancedMesh;
  private readonly matrix = new Matrix4();
  private readonly step = new Matrix4();
  private count = 0;

  constructor(scene: Scene, map: CanvasTexture, hue: string, opacity: number) {
    const material = new MeshBasicMaterial({
      map,
      color: new Color(hue),
      opacity,
      transparent: true,
      depthWrite: false,
    });
    const disc = new CircleGeometry(0.5, 16);
    disc.rotateX(-Math.PI / 2);
    this.mesh = new InstancedMesh(disc, material, SCORCHES);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }

  put(angle: number, y: number, size: number): void {
    this.matrix.makeRotationY(angle);
    this.matrix.multiply(this.step.makeTranslation(0, y, BALL_AT));
    this.matrix.multiply(this.step.makeScale(size, 1, size));
    this.mesh.setMatrixAt(this.count++, this.matrix);
  }

  flush(): void {
    this.mesh.count = this.count;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.count = 0;
  }
}

export class Marks {
  private readonly burns: Discs;
  private readonly shade: Discs;
  private readonly scorches: Scorch[] = [];

  constructor(scene: Scene, glow: CanvasTexture) {
    this.burns = new Discs(scene, splatTexture(), HUES.scorch, 0.8);
    this.shade = new Discs(scene, glow, HUES.shadow, 0.9);
  }

  clear(): void {
    this.scorches.length = 0;
  }

  scorch(floor: Floor, at: number): void {
    this.scorches.push({ floor, at, size: 0.75 + Math.random() * 0.3 });
    if (this.scorches.length > SCORCHES) this.scorches.shift();
  }

  shadow(y: number, size: number): void {
    this.shade.put(0, y + 0.02, size);
    this.shade.flush();
  }

  draw(level: number, spin: number, drop: number): void {
    for (const { floor, at, size } of this.scorches)
      if (floor.index >= level && partAt(floor, at) !== GAP)
        this.burns.put(spin + floor.angle + at, -floor.index * drop + 0.01, size);
    this.burns.flush();
  }
}
