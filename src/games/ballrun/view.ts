import type { Room } from '../../components/run.ts';
import { Fog } from 'three';
import { calmMotion } from '../../lib/util.ts';
import { Stage3D } from '../../three/scene.ts';
import { Ember } from './ember.ts';
import { BALL } from './lane.ts';
import { Road } from './road.ts';
import type { World } from './rules.ts';
import { Scenery } from './scenery.ts';
import { START_SPEED, TOP_SPEED } from './platform.ts';

const CAMERA = { y: 5.3, z: 5.8, tall: -6, wide: -4.2 } as const;
const REACH = Math.hypot(CAMERA.y, CAMERA.z);
const HALF_ROAD = 3;
const FOLLOW = 0.75;
const LEAN = 0.12;
const FAR_BEHIND = 3;
const WIDEN = 13;
const BACK = 0.9;
const FOG = { near: 18, far: 76 } as const;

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
    this.shake = this.fast = this.base = this.lean = 0;
    this.ember.reset();
  }

  near(world: World): void {
    this.ember.splash(world.x + world.nearSide * 0.6, world.y - this.base + 0.5, 14, 4);
  }

  boost(world: World): void {
    this.ember.splash(world.x, world.y - this.base + 0.2, 24, 5);
  }

  crash(): void {
    this.shake = 0.45;
  }

  draw(world: World, dt: number): void {
    this.scenery.draw(world.distance, this.fast);
    const drop = world.ground - this.base;
    this.base += Math.abs(drop) > FAR_BEHIND ? drop : drop * Math.min(1, dt * 7);
    this.road.draw(world, this.base);
    this.ember.draw(world, this.base, this.fast, dt);
    this.aim(world, dt);
    this.stage.draw();
  }

  private aim(world: World, dt: number): void {
    const calm = calmMotion();
    this.shake = Math.max(0, this.shake - dt);
    const faster = calm ? 0 : (world.speed - START_SPEED) / (TOP_SPEED - START_SPEED);
    this.fast += (faster - this.fast) * Math.min(1, dt * 8);
    const { fog } = this.stage.scene;
    if (fog instanceof Fog) fog.far = FOG.far + (world.speed - START_SPEED) * 1.1;
    const rattle = calm ? 0 : Math.sin(this.shake * 90) * this.shake * 0.5;
    const side = world.x * FOLLOW;
    const { camera } = this.stage;
    camera.fov = this.wide + this.fast * WIDEN;
    camera.updateProjectionMatrix();
    const back = this.fast * BACK;
    camera.position.set(side + rattle, CAMERA.y + back * 0.5 + rattle, CAMERA.z + back);
    camera.lookAt(side + rattle, 0, this.ahead);
    const slope = world.air ? 0 : (world.course.platform(world.at)?.slope ?? 0);
    this.lean += ((calm ? 0 : Math.atan(slope) * LEAN) - this.lean) * Math.min(1, dt * 4);
    camera.rotateZ(this.lean);
  }
}
