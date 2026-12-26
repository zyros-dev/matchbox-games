import type { Room } from '../../components/run.ts';
import { calmMotion } from '../../lib/util.ts';
import { Stage3D } from '../../three/scene.ts';
import { Ember } from './ember.ts';
import { LANE_WIDE, Road } from './road.ts';
import type { World } from './rules.ts';
import { Scenery } from './scenery.ts';

const CAMERA = { y: 4.6, z: 5.4, tall: -5.5, wide: -3.8 } as const;
const REACH = Math.hypot(CAMERA.y, CAMERA.z);
const HALF_ROAD = 2.75;

const widthAngle = ({ width, height }: Room): number => {
  const angle = (2 * Math.atan((HALF_ROAD * height) / (REACH * width)) * 180) / Math.PI;
  return Math.max(52, Math.min(82, angle));
};

export class View {
  private readonly stage: Stage3D;
  private readonly road: Road;
  private readonly scenery: Scenery;
  private readonly ember: Ember;
  private shake = 0;
  private wide = 60;
  private kick = 0;
  private ahead: number = CAMERA.tall;

  constructor(element: HTMLElement) {
    this.stage = new Stage3D(element, { near: 16, far: 72 });
    this.scenery = new Scenery(this.stage.scene);
    this.road = new Road(this.stage.scene);
    this.ember = new Ember(this.stage.scene);
    element.dataset['calls'] = String(this.scenery.calls + this.road.calls + this.ember.calls);
  }

  fit(room: Room): void {
    this.wide = widthAngle(room);
    this.ahead = room.width > room.height ? CAMERA.wide : CAMERA.tall;
    this.stage.fit(room, this.wide);
  }

  reset(): void {
    this.shake = this.kick = 0;
    this.ember.reset();
  }

  near(world: World): void {
    this.ember.splash((world.x - 1 + world.nearSide * 0.5) * LANE_WIDE, 0.5, 14, 4);
  }

  boost(world: World): void {
    this.ember.splash((world.x - 1) * LANE_WIDE, 0.2, 24, 5);
  }

  crash(): void {
    this.shake = 0.45;
  }

  draw(world: World, dt: number): void {
    this.scenery.draw(world.distance);
    this.road.draw(world);
    this.ember.draw(world, dt);
    this.aim(world, dt);
    this.stage.draw();
  }

  private aim(world: World, dt: number): void {
    const calm = calmMotion();
    this.shake = Math.max(0, this.shake - dt);
    this.kick += ((world.boost > 0 && !calm ? 8 : 0) - this.kick) * Math.min(1, dt * 5);
    const rattle = calm ? 0 : Math.sin(this.shake * 90) * this.shake * 0.5;
    const side = (world.x - 1) * LANE_WIDE * 0.3;
    const { camera } = this.stage;
    camera.fov = this.wide + this.kick;
    camera.updateProjectionMatrix();
    camera.position.set(side + rattle, CAMERA.y + rattle, CAMERA.z);
    camera.lookAt(side * 0.6 + rattle, 0, this.ahead);
  }
}
