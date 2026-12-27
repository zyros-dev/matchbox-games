import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Points,
  PointsMaterial,
} from 'three';
import type { Scene } from 'three';
import { paint, towerTexture } from './art.ts';
import { Batch } from './batch.ts';

const PER_SIDE = 12;
const APART = 8;
const LONG = PER_SIDE * APART;
const TALLEST = 19;
const LOW = -13;
const STARS = 140;
const STREAKS = 40;
const STREAK_RUN = 60;

interface Box {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly turn: number;
  readonly hue: Color;
}

function tower(side: number, nth: number): Box[] {
  const x = side * (6.6 + Math.random() * 5.5);
  const z = nth * APART + Math.random() * 3 + (side > 0 ? APART / 2 : 0);
  const high = 9 + Math.floor(Math.random() * (TALLEST - 9));
  return Array.from({ length: high }, (_, level) => ({
    x: x + (Math.random() - 0.5) * 0.5,
    y: LOW + level * 1.05,
    z,
    turn: (Math.random() - 0.5) * 0.35,
    hue: new Color(paint.towers[Math.floor(Math.random() * paint.towers.length)]).multiplyScalar(0.75),
  }));
}

function stars(): Points {
  const at = new Float32Array(STARS * 3);
  for (let i = 0; i < STARS; i++) {
    at[i * 3] = (Math.random() - 0.5) * 150;
    at[i * 3 + 1] = -8 + Math.random() * 56;
    at[i * 3 + 2] = -90 - Math.random() * 20;
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(at, 3));
  return new Points(shape, new PointsMaterial({ color: paint.star, size: 1.6, sizeAttenuation: false, fog: false }));
}

interface Streak {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

const streak = (_: unknown, i: number): Streak => ({
  x: (i % 2 ? 1 : -1) * (3.8 + Math.random() * 3),
  y: -2 + Math.random() * 6,
  z: Math.random() * STREAK_RUN,
});

export class Scenery {
  readonly calls = 3;
  private readonly lines: readonly Streak[] = Array.from({ length: STREAKS }, streak);
  private readonly streaks: Batch;
  private readonly boxes: readonly Box[];
  private readonly batch: Batch;

  constructor(scene: Scene) {
    this.boxes = [-1, 1].flatMap((side) => Array.from({ length: PER_SIDE }, (_, nth) => tower(side, nth)).flat());
    const skin = new MeshLambertMaterial({ map: towerTexture() });
    this.batch = new Batch(new BoxGeometry(2.3, 1, 1.7), skin, this.boxes.length);
    const thin = new MeshBasicMaterial({ color: paint.star, transparent: true, opacity: 0.45, depthWrite: false });
    this.streaks = new Batch(new BoxGeometry(1, 1, 1), thin, STREAKS);
    scene.add(this.batch.mesh, this.streaks.mesh, stars());
  }

  draw(distance: number, fast: number): void {
    this.rush(distance, fast);
    this.batch.clear();
    for (const box of this.boxes) {
      const z = 10 - ((((box.z - distance) % LONG) + LONG) % LONG);
      this.batch.put(box.x, box.y, z, 1, 1, 1, box.hue, box.turn);
    }
    this.batch.show();
  }

  private rush(distance: number, fast: number): void {
    this.streaks.clear();
    const shown = Math.min(STREAKS, Math.round(fast * STREAKS * 1.2));
    for (let i = 0; i < shown; i++) {
      const line = this.lines[i];
      if (!line) continue;
      const z = 6 - ((((line.z - distance * 1.5) % STREAK_RUN) + STREAK_RUN) % STREAK_RUN);
      this.streaks.put(line.x, line.y, z, 0.035, 0.035, 1.5 + fast * 4);
    }
    this.streaks.show();
  }
}
