import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Points,
  PointsMaterial,
  type CanvasTexture,
  type Scene,
} from 'three';
import { HUES } from './art.ts';

const ROOM = 140;
const FALL = 14;
const AWAY = -100000;

export class Embers {
  private readonly places = new Float32Array(ROOM * 3);
  private readonly speeds = new Float32Array(ROOM * 3);
  private readonly colors = new Float32Array(ROOM * 3);
  private readonly shades = new Float32Array(ROOM * 3);
  private readonly left = new Float32Array(ROOM);
  private readonly geometry = new BufferGeometry();
  private readonly hues = HUES.spark.map((hue) => new Color(hue));
  private next = 0;

  constructor(scene: Scene, map: CanvasTexture) {
    this.geometry.setAttribute('position', new BufferAttribute(this.places, 3));
    this.geometry.setAttribute('color', new BufferAttribute(this.colors, 3));
    const material = new PointsMaterial({
      map,
      size: 0.34,
      vertexColors: true,
      blending: AdditiveBlending,
      depthWrite: false,
      transparent: true,
    });
    const points = new Points(this.geometry, material);
    points.frustumCulled = false;
    scene.add(points);
    this.clear();
  }

  clear(): void {
    this.left.fill(0);
    for (let i = 0; i < ROOM; i++) this.places[i * 3 + 1] = AWAY;
    this.geometry.getAttribute('position').needsUpdate = true;
  }

  burst(x: number, y: number, z: number, count: number, speed: number, lift = speed * 0.6): void {
    for (let n = 0; n < count; n++) {
      const i = this.next;
      this.next = (i + 1) % ROOM;
      const angle = Math.random() * Math.PI * 2;
      const fast = speed * (0.3 + Math.random() * 0.7);
      this.places.set([x, y, z], i * 3);
      this.speeds.set([Math.cos(angle) * fast, lift * Math.random(), Math.sin(angle) * fast], i * 3);
      this.hues[i % this.hues.length]?.toArray(this.shades, i * 3);
      this.left[i] = 0.35 + Math.random() * 0.35;
    }
  }

  move(dt: number): void {
    for (let i = 0; i < ROOM; i++) {
      const left = Math.max(0, (this.left[i] ?? 0) - dt);
      this.left[i] = left;
      if (!left) {
        this.places[i * 3 + 1] = AWAY;
        continue;
      }
      const fade = Math.min(1, left * 3);
      for (let k = i * 3; k < i * 3 + 3; k++) {
        this.places[k] = (this.places[k] ?? 0) + (this.speeds[k] ?? 0) * dt;
        this.colors[k] = (this.shades[k] ?? 0) * fade;
      }
      this.speeds[i * 3 + 1] = (this.speeds[i * 3 + 1] ?? 0) - FALL * dt;
    }
    this.geometry.getAttribute('position').needsUpdate = true;
    this.geometry.getAttribute('color').needsUpdate = true;
  }
}
