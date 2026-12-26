/** Pictures drawn once on a canvas, then reused by PixiJS as sprites. */
import { Texture } from 'pixi.js';

const SHARP = 3;

export type Paint = (c: CanvasRenderingContext2D) => void;

/** Draw in your own units. `pad` leaves room around the picture for glows. */
export function picture(width: number, height: number, pad: number, paint: Paint): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((width + pad * 2) * SHARP);
  canvas.height = Math.ceil((height + pad * 2) * SHARP);
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas is not available');
  c.setTransform(SHARP, 0, 0, SHARP, pad * SHARP, pad * SHARP);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  paint(c);
  const texture = Texture.from(canvas);
  texture.source.autoGenerateMipmaps = true;
  texture.source.scaleMode = 'linear';
  return texture;
}
export const PICTURE_SCALE = 1 / SHARP;

export function across(
  c: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  stops: readonly (readonly [number, string])[],
): CanvasGradient {
  const g = c.createLinearGradient(x0, 0, x1, 0);
  for (const [place, value] of stops) g.addColorStop(place, value);
  return g;
}
