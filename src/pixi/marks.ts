import type { Texture } from 'pixi.js';
import type { Mark } from '../theme.ts';
import { picture } from './textures.ts';

const PATHS: Record<Mark, string> = {
  circle: 'M10 4a6 6 0 100 12 6 6 0 000-12z',
  triangle: 'M10 3.500L17 16H3z',
  square: 'M4.500 4.500h11v11h-11z',
  diamond: 'M10 2.500L16.500 10 10 17.500 3.500 10z',
  star: 'M10 2.500l2.300 4.900 5.300.6-3.900 3.700 1 5.300-4.700-2.600L5.300 17l1-5.300L2.400 8l5.300-.6z',
  cross: 'M7.500 3.500h5v4h4v5h-4v4h-5v-4h-4v-5h4z',
  ring: 'M10 3a7 7 0 100 14 7 7 0 000-14zM10 7a3 3 0 110 6 3 3 0 010-6z',
  bar: 'M3 7.500h14v5H3z',
  moon: 'M12 3a7 7 0 100 14A9 9 0 0112 3z',
  drop: 'M10 2.500c3 4 5 6.300 5 9a5 5 0 01-10 0c0-2.700 2-5 5-9z',
};

/** A shape for each liquid color, for players who can't tell the colors apart. */
export function markPicture(mark: Mark): Texture {
  return picture(20, 20, 1, (c) => {
    const path = new Path2D(PATHS[mark]);
    c.fillStyle = '#ffffff';
    c.strokeStyle = 'rgba(30,8,28,.55)';
    c.lineWidth = 2;
    c.stroke(path);
    c.fill(path, 'evenodd');
  });
}

export function questionPicture(): Texture {
  return picture(20, 20, 0, (c) => {
    c.fillStyle = '#b988a0';
    c.font = '900 17px Nunito, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('?', 10, 11);
  });
}
