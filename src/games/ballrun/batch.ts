import { DynamicDrawUsage, InstancedMesh, Object3D, type BufferGeometry, type Color, type Material } from 'three';

const dummy = new Object3D();

export class Batch {
  readonly mesh: InstancedMesh;
  private used = 0;

  constructor(shape: BufferGeometry, skin: Material, most: number) {
    this.mesh = new InstancedMesh(shape, skin, most);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
  }

  clear(): void {
    this.used = 0;
  }

  put(
    x: number,
    y: number,
    z: number,
    wide: number,
    high: number,
    deep: number,
    hue?: Color,
    turn = 0,
    roll = 0,
  ): void {
    if (this.used >= this.mesh.instanceMatrix.count) return;
    dummy.position.set(x, y, z);
    dummy.scale.set(wide, high, deep);
    dummy.rotation.set(0, turn, roll);
    dummy.updateMatrix();
    this.mesh.setMatrixAt(this.used, dummy.matrix);
    if (hue) this.mesh.setColorAt(this.used, hue);
    this.used++;
  }

  show(): void {
    this.mesh.count = this.used;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
