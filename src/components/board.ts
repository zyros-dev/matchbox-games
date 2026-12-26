import type { Room } from './run.ts';

const SHARPEST = 2;

export class Board {
  readonly pen: CanvasRenderingContext2D;
  width = 0;
  height = 0;
  private readonly canvas = document.createElement('canvas');

  constructor(stage: HTMLElement) {
    const pen = this.canvas.getContext('2d');
    if (!pen) throw new Error('No canvas on this phone');
    this.pen = pen;
    stage.replaceChildren(this.canvas);
  }

  fit({ width, height }: Room): void {
    const sharp = Math.min(devicePixelRatio, SHARPEST);
    this.width = width;
    this.height = height;
    this.canvas.width = Math.round(width * sharp);
    this.canvas.height = Math.round(height * sharp);
    this.pen.setTransform(sharp, 0, 0, sharp, 0, 0);
  }

  clear(): void {
    this.pen.clearRect(0, 0, this.width, this.height);
  }
}
