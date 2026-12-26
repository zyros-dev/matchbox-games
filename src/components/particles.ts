import { Container, Sprite, type Texture } from 'pixi.js';
import { PICTURE_SCALE, picture } from './textures.ts';

interface Bit {
  sprite: Sprite;
  vx: number;
  vy: number;
  spin: number;
  gravity: number;
  age: number;
  life: number;
  size: number;
}

interface Burst {
  readonly x: number;
  readonly y: number;
  readonly count: number;
  readonly colors: readonly string[];
  readonly speed: number;
  readonly life: number;
  readonly size: number;
  readonly gravity?: number;
  /** Direction in radians, and how wide it spreads. Up is -PI/2. */
  readonly aim?: number;
  readonly spread?: number;
  readonly look?: 'ember' | 'drop' | 'match';
}

/** Embers, droplets and flying matches. */
export class Particles {
  readonly view = new Container();
  private bits: Bit[] = [];
  private readonly spare: Sprite[] = [];
  private readonly looks: Record<'ember' | 'drop' | 'match', Texture>;

  constructor() {
    const dot = (inner: number): Texture =>
      picture(20, 20, 0, (c) => {
        const g = c.createRadialGradient(10, 10, 0, 10, 10, 10);
        g.addColorStop(0, '#fff');
        g.addColorStop(inner, '#fff');
        g.addColorStop(Math.min(inner + 0.1, 1), `rgba(255,255,255,${inner > 0.5 ? 0 : 0.4})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, 20, 20);
      });
    this.looks = {
      ember: dot(0.28),
      drop: dot(0.85),
      match: picture(26, 8, 1, (c) => {
        c.fillStyle = '#efc08a';
        c.beginPath();
        c.roundRect(0, 2.2, 22, 3.6, 1.5);
        c.fill();
        c.fillStyle = '#b97d4d';
        c.fillRect(1, 4.4, 20, 1.4);
        c.fillStyle = '#f0453f';
        c.beginPath();
        c.ellipse(22, 4, 4, 3.4, 0, 0, 7);
        c.fill();
      }),
    };
  }

  burst(b: Burst): void {
    const { aim = -Math.PI / 2, spread = Math.PI * 2, look = 'ember', gravity = 0 } = b;
    for (let i = 0; i < b.count; i++) {
      const sprite = this.spare.pop() ?? this.view.addChild(new Sprite());
      const angle = aim + (Math.random() - 0.5) * spread;
      const speed = b.speed * (0.35 + Math.random() * 0.65);
      sprite.texture = this.looks[look];
      sprite.anchor.set(0.5);
      sprite.tint = look === 'match' ? '#ffffff' : (b.colors[i % b.colors.length] ?? '#ffffff');
      sprite.position.set(b.x, b.y);
      sprite.rotation = look === 'match' ? Math.random() * 6 : 0;
      sprite.visible = true;
      this.bits.push({
        sprite,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        spin: look === 'match' ? (Math.random() - 0.5) * 16 : 0,
        gravity,
        age: 0,
        life: b.life * (0.6 + Math.random() * 0.4),
        size: (b.size * ((0.55 + Math.random() * 0.45) * PICTURE_SCALE)) / (look === 'match' ? 28 : 20),
      });
    }
  }

  step(dt: number): boolean {
    this.bits = this.bits.filter((b) => {
      b.age += dt;
      if (b.age >= b.life) {
        b.sprite.visible = false;
        this.spare.push(b.sprite);
        return false;
      }
      const slow = Math.exp(-dt * (b.gravity > 400 ? 0.8 : 2.4));
      b.vx *= slow;
      b.vy = b.vy * slow + b.gravity * dt;
      b.sprite.x += b.vx * dt;
      b.sprite.y += b.vy * dt;
      b.sprite.rotation += b.spin * dt;
      const left = 1 - b.age / b.life;
      b.sprite.alpha = Math.min(1, left * 2.2);
      b.sprite.scale.set(b.size * (0.4 + 0.6 * Math.min(1, left * 1.6)));
      return true;
    });
    return this.bits.length > 0;
  }
}
