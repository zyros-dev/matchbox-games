import { Color, Mesh, MeshBasicMaterial, Sprite, type CanvasTexture, type Scene } from 'three';
import { calmMotion } from '../../lib/util.ts';
import { BALL_AT, BALL_SIZE, HUES, emberBall, glow } from './art.ts';
import type { Tower } from './rules.ts';
import type { Embers } from './sparks3d.ts';

const FAST = 10;

export class Ball {
  private readonly body = new Mesh(emberBall(), new MeshBasicMaterial({ vertexColors: true }));
  private readonly halo: Sprite;
  private readonly hot = new Color(HUES.fire);
  private readonly warm = new Color(HUES.middle);
  private squash = 0;
  private since = 0;

  constructor(scene: Scene, map: CanvasTexture) {
    this.halo = new Sprite(glow(map));
    scene.add(this.body, this.halo);
  }

  reset(): void {
    this.squash = 0;
  }

  press(): void {
    this.squash = 1;
  }

  draw(tower: Tower, embers: Embers, dt: number): void {
    const calm = calmMotion();
    this.squash = tower.dead ? 1 : this.squash * Math.exp(-dt * 11);
    const squash = calm ? 0 : this.squash;
    const stretch = calm ? 0 : Math.max(0, Math.abs(tower.vy) - 6) * 0.022 * (1 - squash);
    const wide = 1 + squash * 0.35 - stretch * 0.5;
    const tall = 1 - squash * 0.45 + stretch;
    const middle = tower.y + BALL_SIZE * tall;
    this.body.scale.set(wide, tall, wide);
    this.body.position.set(0, middle, BALL_AT);
    const size = tower.burning ? 3.4 : 1.6;
    this.halo.scale.set(size, size, 1);
    this.halo.position.copy(this.body.position);
    this.halo.material.color.copy(tower.burning ? this.hot : this.warm);
    this.halo.material.opacity = tower.burning ? 0.95 : 0.5;
    this.trail(tower, embers, middle, dt);
  }

  private trail(tower: Tower, embers: Embers, middle: number, dt: number): void {
    this.since += dt;
    if (calmMotion() || tower.dead || this.since < 0.016) return;
    this.since = 0;
    if (tower.burning) embers.burst(0, middle + 0.2, BALL_AT, 3, 1.4, 3);
    else if (tower.vy < -FAST) embers.burst(0, middle + 0.2, BALL_AT, 1, 0.7, 2);
  }
}
