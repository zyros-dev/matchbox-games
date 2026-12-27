import type { Room } from '../../components/run.ts';
import { Fog } from 'three';
import { calmMotion } from '../../lib/util.ts';
import { Stage3D } from '../../three/scene.ts';
import { Ember } from './ember.ts';
import { Bounce } from './bounce.ts';
import { BALL } from './lane.ts';
import { Road } from './road.ts';
import type { World } from './rules.ts';
import { Scenery } from './scenery.ts';
import { START_SPEED, TOP_SPEED } from './platform.ts';

const CAMERA = { y: 6, z: 6, tall: -8, wide: -6 } as const;
const REACH = Math.hypot(CAMERA.y, CAMERA.z);
const HALF_ROAD = 3;
const FOLLOW = 0.75;
const WIDEST_VIEW = 112;
const LEAN = 0.12;
const FAR_BEHIND = 3;
const WIDEN = 17;
const BURST = 17;
const BURST_FADES = 1.5;
const BACK = 1;
const BURST_BACK = 1.5;
const FOG = { near: 45, far: 135 } as const;

const unitsPerPixel = (room: Room, angle: number, ahead: number): number => {
  const long = Math.hypot(CAMERA.y, ahead - CAMERA.z);
  const depth = (CAMERA.y * (CAMERA.y - BALL) + CAMERA.z * (CAMERA.z - ahead)) / long;
  return (2 * Math.tan((angle * Math.PI) / 360) * depth) / room.height;
};

const widthAngle = ({ width, height }: Room): number => {
  const angle = (2 * Math.atan((HALF_ROAD * height) / (REACH * width)) * 180) / Math.PI;
  return Math.max(52, Math.min(82, angle));
};

export class View {
  perPixel = 0;
  private readonly stage: Stage3D;
  private readonly road: Road;
  private readonly scenery: Scenery;
  private readonly ember: Ember;
  private shake = 0;
  private wide = 60;
  private fast = 0;
  private burst = 0;
  private push = 0;
  private lands = 0;
  private readonly bounce = new Bounce();
  private base = 0;
  private lean = 0;
  private ahead: number = CAMERA.tall;

  constructor(element: HTMLElement) {
    this.stage = new Stage3D(element, FOG);
    this.scenery = new Scenery(this.stage.scene);
    this.road = new Road(this.stage.scene);
    this.ember = new Ember(this.stage.scene);
    element.dataset['calls'] = String(this.scenery.calls + this.road.calls + this.ember.calls);
  }

  fit(room: Room): void {
    this.wide = widthAngle(room);
    this.ahead = room.width > room.height ? CAMERA.wide : CAMERA.tall;
    this.perPixel = unitsPerPixel(room, this.wide, this.ahead);
    this.stage.camera.near = 0.5;
    this.stage.fit(room, this.wide);
  }

  reset(): void {
    this.shake = this.fast = this.base = this.lean = this.burst = this.push = this.lands = 0;
    this.bounce.reset();
    this.ember.reset();
  }

  near(world: World): void {
    this.ember.splash(world.x + world.nearSide * 0.6, world.y - this.base + 0.5, 14, 4);
  }

  boost(world: World): void {
    this.ember.splash(world.x, world.y - this.base + 0.2, 36, 7);
    this.burst = 1;
    this.shake = Math.max(this.shake, 0.22);
  }

  crash(): void {
    this.shake = 0.45;
  }

  draw(world: World, dt: number): void {
    this.land(world, dt);
    this.burst *= Math.exp(-dt * BURST_FADES);
    this.push += (this.burst - this.push) * Math.min(1, dt * 14);
    const rush = Math.min(1, this.fast + (calmMotion() ? 0 : this.push * 0.6));
    this.scenery.draw(world.distance, rush);
    const drop = world.ground - this.base;
    this.base += Math.abs(drop) > FAR_BEHIND ? drop : drop * Math.min(1, dt * 7);
    this.road.draw(world, this.base);
    this.ember.draw(world, this.base, rush, dt, this.bounce);
    this.aim(world, dt);
    this.stage.draw();
  }

  private land(world: World, dt: number): void {
    if (world.lands > this.lands) {
      this.bounce.hit();
      this.ember.splash(world.x, world.y - this.base + 0.15, 12, 4);
    }
    this.lands = world.lands;
    this.bounce.step(dt, world.air || world.dead !== null);
  }

  private aim(world: World, dt: number): void {
    const calm = calmMotion();
    this.shake = Math.max(0, this.shake - dt);
    const faster = calm ? 0 : (world.speed - START_SPEED) / (TOP_SPEED - START_SPEED);
    this.fast += (faster - this.fast) * Math.min(1, dt * 8);
    const { fog } = this.stage.scene;
    if (fog instanceof Fog) fog.far = FOG.far + (world.speed - START_SPEED) * 1.2;
    const rattle = calm ? 0 : Math.sin(this.shake * 90) * this.shake * 0.5;
    const side = world.x * FOLLOW;
    const { camera } = this.stage;
    const burst = calm ? 0 : this.push;
    camera.fov = Math.min(WIDEST_VIEW, this.wide + Math.sqrt(this.fast) * WIDEN + burst * BURST);
    camera.updateProjectionMatrix();
    const back = this.fast * BACK + burst * BURST_BACK;
    camera.position.set(side + rattle, CAMERA.y + back * 0.5 + rattle + this.bounce.dip, CAMERA.z + back);
    camera.lookAt(side + rattle, this.bounce.dip * 0.4, this.ahead);
    const slope = world.air ? 0 : (world.course.platform(world.at)?.slope ?? 0);
    this.lean += ((calm ? 0 : Math.atan(slope) * LEAN) - this.lean) * Math.min(1, dt * 4);
    camera.rotateZ(this.lean);
  }
}
