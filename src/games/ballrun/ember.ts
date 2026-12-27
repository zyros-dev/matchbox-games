import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  SphereGeometry,
  Vector3,
  Sprite,
  SpriteMaterial,
  type Scene,
} from 'three';
import { calmMotion } from '../../lib/util.ts';
import { fadeTexture, paint } from './art.ts';
import type { Bounce } from './bounce.ts';
import { BALL } from './lane.ts';
import { onSlab, slabUnder, surfaceAt, type Platform } from './platform.ts';
import type { World } from './rules.ts';
import { emberShape } from './shapes.ts';

const ROLL = 0.4;
const LIGHT = new Vector3(3, 10, 6).normalize().multiplyScalar(BALL);
const BITS = 130;
const GONE = -200;

export class Ember {
  readonly calls = 8;
  private readonly ball = new Mesh(emberShape(BALL), new MeshBasicMaterial({ vertexColors: true }));
  private readonly shell = new Group();
  private readonly glow: Sprite;
  private readonly shine: Sprite;
  private readonly rim = new Mesh(
    new SphereGeometry(BALL * 1.07, 48, 32),
    new MeshBasicMaterial({ color: paint.rim, side: BackSide }),
  );
  private readonly flame: Sprite;
  private readonly shade: Mesh;
  private readonly ring: Mesh;
  private readonly sparks: Points;
  private readonly at = new Float32Array(BITS * 3).fill(GONE);
  private readonly speed = new Float32Array(BITS * 3);
  private readonly life = new Float32Array(BITS);
  private next = 0;
  private trail = 0;
  private fallen = 0;
  private tipped = 0;
  private burst = false;
  private heat = 0;

  constructor(scene: Scene) {
    const fade = fadeTexture([
      [0, 'rgba(255,200,90,0.95)'],
      [0.5, 'rgba(255,120,30,0.35)'],
      [1, 'rgba(255,90,20,0)'],
    ]);
    const halo = fadeTexture([
      [0, 'rgba(255,150,40,0)'],
      [0.38, 'rgba(255,150,40,0)'],
      [0.46, 'rgba(255,150,40,0.55)'],
      [1, 'rgba(255,90,20,0)'],
    ]);
    const spot = fadeTexture([
      [0, 'rgba(255,252,235,1)'],
      [0.3, 'rgba(255,244,200,0.55)'],
      [1, 'rgba(255,240,200,0)'],
    ]);
    const soft = { map: fade, blending: AdditiveBlending, depthWrite: false, transparent: true } as const;
    this.glow = new Sprite(new SpriteMaterial({ ...soft, map: halo, depthTest: false }));
    this.shine = new Sprite(new SpriteMaterial({ ...soft, map: spot, depthTest: false }));
    this.flame = new Sprite(new SpriteMaterial({ ...soft }));
    const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const dark = fadeTexture([
      [0, 'rgba(10,2,14,0.9)'],
      [0.5, 'rgba(10,2,14,0.7)'],
      [1, 'rgba(10,2,14,0)'],
    ]);
    this.shade = new Mesh(flat, new MeshBasicMaterial({ map: dark, transparent: true, depthWrite: false }));
    this.shade.renderOrder = 1;
    this.ring = new Mesh(flat, new MeshBasicMaterial({ ...soft, opacity: 0.55 }));
    const shape = new BufferGeometry();
    shape.setAttribute('position', new BufferAttribute(this.at, 3));
    const skin = { color: new Color(paint.spark[0]), size: 0.17, map: fade };
    this.sparks = new Points(
      shape,
      new PointsMaterial({ ...skin, blending: AdditiveBlending, depthWrite: false, transparent: true }),
    );
    this.sparks.frustumCulled = false;
    this.shell.add(this.ball);
    scene.add(this.ring, this.shade, this.flame, this.shell, this.rim, this.glow, this.shine, this.sparks);
  }

  reset(): void {
    this.at.fill(GONE);
    this.life.fill(0);
    this.fallen = this.tipped = 0;
    this.burst = false;
  }

  draw(world: World, base: number, fast: number, dt: number, bounce: Bounce): void {
    const x = world.x + this.tipped;
    this.die(world, x, world.y - base, dt);
    this.heat = fast;
    const flat = 1 - bounce.squash;
    const y = world.y - base + BALL * flat + bounce.height - this.fallen;
    const z = world.dead === 'hole' ? -Math.min(0.5, this.fallen * 0.2) : 0;
    this.ball.visible = world.dead !== 'block';
    this.glow.visible = this.rim.visible = this.shine.visible = this.ball.visible;
    this.shell.position.set(x, y, z);
    this.ball.rotation.set((-world.distance / BALL) * ROLL, 0, -x / BALL);
    this.rim.position.copy(this.shell.position);
    this.rim.scale.set(1 + bounce.squash * 0.6, flat, 1 + bounce.squash * 0.6);
    this.shell.scale.copy(this.rim.scale);
    this.shine.position.copy(this.shell.position).add(LIGHT);
    this.glow.position.copy(this.shell.position);
    const flicker = Math.sin(world.distance * 3) * 0.06;
    this.glow.scale.setScalar(2 + flicker);
    this.shine.scale.setScalar(BALL * (0.7 + fast * 0.8));
    this.flame.visible = this.ball.visible && fast > 0.05;
    this.flame.position.set(x, y - BALL * 0.3, z + BALL + fast);
    this.flame.scale.set(0.8 + fast * 0.6, 0.8 + fast * 1.8, 1);
    this.flame.material.opacity = Math.min(1, 0.3 + fast);
    this.ground(world, x, base);
    this.fly(world, x, y, fast, dt);
  }

  splash(x: number, y: number, count: number, push: number): void {
    if (calmMotion()) return;
    for (let i = 0; i < count; i++)
      this.spawn(x, y, 0, (Math.random() - 0.5) * push, Math.random() * push * 0.8, (Math.random() - 0.3) * push, 0.7);
  }

  private die(world: World, x: number, y: number, dt: number): void {
    const dropping = world.dead === 'hole' || world.dead === 'fall';
    if (dropping) this.fallen += dt * (2 + this.fallen * 4);
    if (world.dead === 'fall') this.tipped += dt * world.fallSide * 2.5;
    if (world.dead !== 'block' || this.burst) return;
    this.burst = true;
    this.splash(x, y + BALL, 60, 7);
  }

  private ground(world: World, x: number, base: number): void {
    const under = world.course.platform(world.air ? world.at + 1 : world.at);
    const shown = world.dead === null && under !== null && (!world.air || this.over(under, x));
    this.shade.visible = this.ring.visible = shown;
    if (!under || !shown) return;
    const roll = Math.atan(under.slope);
    const y = surfaceAt(under, x) - base;
    const z = Math.min(0, world.distance - under.start - 1);
    this.shade.position.set(x, y + 0.06, z);
    this.shade.rotation.z = this.ring.rotation.z = roll;
    this.shade.scale.setScalar(world.air ? 0.9 : 1.15);
    this.ring.position.set(x, y + 0.05, z);
    const wide = 1 + this.heat * 0.7;
    this.ring.scale.set((world.air ? 2 : 1.5) * wide, 1, (world.air ? 2 : 2.1) * wide);
  }

  private over(under: Platform, x: number): boolean {
    return onSlab(slabUnder(under, x), under.slope, x, 0);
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

  private fly(world: World, x: number, y: number, fast: number, dt: number): void {
    this.trail += dt * (22 + fast * 80 + (world.flash > 0 ? 50 : 0));
    const life = 0.3 + fast * 0.4;
    for (; this.trail >= 1; this.trail--)
      if (!world.dead && !calmMotion())
        this.spawn(x + (Math.random() - 0.5) * 0.4, y - 0.2, 0.3, 0, 0.5, world.speed * 0.45, life);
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
