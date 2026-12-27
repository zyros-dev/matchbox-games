import { CanvasTexture, Sprite, SpriteMaterial, SRGBColorSpace, type Scene } from 'three';
import { BALL_AT, HUES } from './art.ts';

const MOST = 8;
const SIZE = 1.7;
const HIGH = 1.05;
const PIXELS = 256;

function disc(pen: CanvasRenderingContext2D, y: number, radius: number, hue: string): void {
  pen.fillStyle = hue;
  pen.beginPath();
  pen.arc(PIXELS / 2, y, radius, 0, Math.PI * 2);
  pen.fill();
}

function face(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PIXELS;
  const pen = canvas.getContext('2d');
  if (pen) {
    const middle = PIXELS / 2;
    disc(pen, middle + 8, 116, HUES.boostEdge);
    disc(pen, middle - 6, 116, HUES.boost);
    disc(pen, middle - 6, 96, HUES.boostGlow);
    pen.fillStyle = HUES.boostMark;
    pen.font = '900 128px Nunito, sans-serif';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText('x2', middle, middle - 4);
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

export class Coins {
  private readonly pool: Sprite[] = [];
  private count = 0;

  constructor(scene: Scene) {
    const material = new SpriteMaterial({ map: face(), alphaTest: 0.5 });
    for (let i = 0; i < MOST; i++) {
      const coin = new Sprite(material);
      coin.visible = false;
      this.pool.push(coin);
      scene.add(coin);
    }
  }

  put(angle: number, y: number, bob: number): void {
    const coin = this.pool[this.count];
    if (!coin) return;
    this.count++;
    coin.visible = true;
    coin.position.set(Math.sin(angle) * BALL_AT, y + HIGH + bob * 0.12, Math.cos(angle) * BALL_AT);
    coin.scale.setScalar(SIZE * (1 + bob * 0.05));
  }

  flush(): void {
    for (let i = this.count; i < MOST; i++) {
      const coin = this.pool[i];
      if (coin) coin.visible = false;
    }
    this.count = 0;
  }
}
