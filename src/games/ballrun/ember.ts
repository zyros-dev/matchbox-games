import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Sprite,
  SpriteMaterial,
  type Scene,
} from 'three';
import { calmMotion } from '../../lib/util.ts';
import { emberTexture, fadeTexture, paint } from './art.ts';
import { LANE_WIDE } from './road.ts';
import type { World } from './rules.ts';
import { JUMP_TIME } from './track.ts';

export const BALL = 0.42;
const JUMP_HIGH = 1.15;
const BITS = 90;
const GONE = -200;

export class Ember {
  readonly calls = 7;
  private readonly ball = new Mesh(new IcosahedronGeometry(BALL, 2), new MeshBasicMaterial({ map: emberTexture() }));
  private readonly glow: Sprite;
  private readonly shine: Sprite;
  private readonly rim = new Mesh(
    new IcosahedronGeometry(BALL * 1.09, 2),
    new MeshBasicMaterial({ color: paint.rim, side: BackSide }),
  );
  private readonly shade: Mesh;
  private readonly ring: Mesh;
  private readonly sparks: Points;
  private readonly at = new Float32Array(BITS * 3).fill(GONE);
  private readonly speed = new Float32Array(BITS * 3);
  private readonly life = new Float32Array(BITS);
  private next = 0;
  private trail = 0;
  private fallen = 0;
  private burst = false;

  constructor(scene: Scene) {
    const fade = fadeTexture('rgba(255,200,90,0.95)', 'rgba(255,120,30,0.35)', 'rgba(255,90,20,0)');
    const soft = { map: fade, blending: AdditiveBlending, depthWrite: false, transparent: true } as const;
    this.glow = new Sprite(new SpriteMaterial(soft));
    const white = fadeTexture('rgba(255,250,230,0.95)', 'rgba(255,240,200,0.3)', 'rgba(255,240,200,0)');
    this.shine = new Sprite(new SpriteMaterial({ ...soft, map: white, depthTest: false }));
    this.shine.scale.setScalar(BALL * 1.1);
    const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const dark = fadeTexture('rgba(10,2,14,0.9)', 'rgba(10,2,14,0.7)', 'rgba(10,2,14,0)');
    this.shade = new Mesh(flat, new MeshBasicMaterial({ map: dark, transparent: true, depthWrite: false }));
    this.ring = new Mesh(flat, new MeshBasicMaterial({ ...soft, opacity: 0.55 }));
    const shape = new BufferGeometry();
    shape.setAttribute('position', new BufferAttribute(this.at, 3));
    const skin = { color: new Color(paint.spark[0]), size: 0.17, map: fade };
    this.sparks = new Points(
      shape,
      new PointsMaterial({ ...skin, blending: AdditiveBlending, depthWrite: false, transparent: true }),
    );
    this.sparks.frustumCulled = false;
    scene.add(this.ring, this.shade, this.ball, this.rim, this.glow, this.shine, this.sparks);
  }

  reset(): void {
    this.at.fill(GONE);
    this.life.fill(0);
    this.fallen = 0;
    this.burst = false;
  }

  draw(world: World, dt: number): void {
    const x = (world.x - 1) * LANE_WIDE;
    const up = Math.sin(Math.PI * (1 - world.air / JUMP_TIME)) * (world.air > 0 ? JUMP_HIGH : 0);
    this.die(world, x, dt);
    const y = BALL + up - this.fallen;
    const z = world.dead === 'hole' ? -Math.min(0.5, this.fallen * 0.2) : 0;
    this.ball.visible = world.dead !== 'block';
    this.glow.visible = this.rim.visible = this.shine.visible = this.ball.visible;
    this.ball.position.set(x, y, z);
    this.ball.rotation.x = -world.distance / BALL / 2;
    this.rim.position.copy(this.ball.position);
    this.shine.position.set(x - BALL * 0.3, y + BALL * 0.45, z + BALL);
    this.glow.position.set(x, y, z + 0.1);
    this.glow.scale.setScalar(world.boost > 0 ? 2.6 : 1.9 + Math.sin(world.distance * 3) * 0.06);
    this.ground(world, x, up);
    this.fly(world, x, y, dt);
  }

  splash(x: number, y: number, count: number, push: number): void {
    if (calmMotion()) return;
    for (let i = 0; i < count; i++)
      this.spawn(x, y, 0, (Math.random() - 0.5) * push, Math.random() * push * 0.8, (Math.random() - 0.3) * push, 0.7);
  }

  private die(world: World, x: number, dt: number): void {
    if (world.dead === 'hole') this.fallen += dt * (4 + this.fallen * 8);
    if (world.dead !== 'block' || this.burst) return;
    this.burst = true;
    this.splash(x, BALL, 60, 7);
  }

  private ground(world: World, x: number, up: number): void {
    const shown = world.dead === null;
    this.shade.visible = this.ring.visible = shown;
    this.shade.position.set(x, 0.01, 0);
    this.shade.scale.setScalar(1.15 - up * 0.3);
    this.ring.position.set(x, 0, 0);
    this.ring.scale.set(1.5, 1, 2.1);
  }

  private spawn(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number): void {
    const i = this.next;
    this.next = (i + 1) % BITS;
    this.at[i * 3] = x;
    this.at[i * 3 + 1] = y;
    this.at[i * 3 + 2] = z;
    this.speed[i * 3] = vx;
    this.speed[i * 3 + 1] = vy;
    this.speed[i * 3 + 2] = vz;
    this.life[i] = life;
  }

  private fly(world: World, x: number, y: number, dt: number): void {
    this.trail += dt * (world.boost > 0 ? 60 : 24);
    for (; this.trail >= 1; this.trail--)
      if (!world.dead && !calmMotion())
        this.spawn(x + (Math.random() - 0.5) * 0.4, y - 0.2, 0.3, 0, 0.5, world.speed * 0.45, 0.35);
    for (let i = 0; i < BITS; i++) this.drift(i, dt);
    const { position } = this.sparks.geometry.attributes;
    if (position) position.needsUpdate = true;
  }

  private drift(i: number, dt: number): void {
    const { at, speed, life } = this;
    const left = (life[i] ?? 0) - dt;
    life[i] = left;
    if (left <= 0) {
      at[i * 3 + 1] = GONE;
      return;
    }
    speed[i * 3 + 1] = (speed[i * 3 + 1] ?? 0) - 6 * dt;
    for (let k = i * 3; k < i * 3 + 3; k++) at[k] = (at[k] ?? 0) + (speed[k] ?? 0) * dt;
  }
}
