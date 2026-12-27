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
  private readonly tail: readonly Sprite[];
  private flicker = 0;
  private squash = 0;
  private since = 0;

  constructor(scene: Scene, map: CanvasTexture) {
    this.halo = new Sprite(glow(map));
    this.tail = [HUES.fire, HUES.flameTail, HUES.flameTail].map((hue) => {
      const flame = new Sprite(glow(map));
      flame.material.color.set(hue);
      flame.material.opacity = 0.9;
      return flame;
    });
    scene.add(this.body, this.halo, ...this.tail);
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
    const size = tower.burning ? 4.2 : 1.6;
    this.halo.scale.set(size, size, 1);
    this.halo.position.copy(this.body.position);
    this.halo.material.color.copy(tower.burning ? this.hot : this.warm);
    this.halo.material.opacity = tower.burning ? 0.95 : 0.5;
    this.blaze(tower, middle, dt);
    this.trail(tower, embers, middle, dt);
  }

  private blaze(tower: Tower, middle: number, dt: number): void {
    this.flicker += dt * 34;
    for (let i = 0; i < this.tail.length; i++) {
      const flame = this.tail[i];
      if (!flame) continue;
      flame.visible = tower.burning && !tower.dead;
      const wave = calmMotion() ? 0 : Math.sin(this.flicker + i * 2.1) * 0.16;
      const wide = 1.9 - i * 0.4 + wave;
      flame.scale.set(wide, wide * 1.5, 1);
      flame.position.set(wave * 0.4, middle + 0.7 + i * 0.75, BALL_AT - 0.1);
    }
  }

  private trail(tower: Tower, embers: Embers, middle: number, dt: number): void {
    this.since += dt;
    if (calmMotion() || tower.dead || this.since < 0.016) return;
    this.since = 0;
    if (tower.burning) embers.burst(0, middle + 0.2, BALL_AT, 6, 2.2, 5);
    else if (tower.vy < -FAST) embers.burst(0, middle + 0.2, BALL_AT, 1, 0.7, 2);
  }
}
