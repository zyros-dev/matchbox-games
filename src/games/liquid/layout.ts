/** Pick the number of shelves that gives the biggest bottles in the space there is. */
import { glassHeight, WIDTH } from './geometry.ts';

export interface Layout {
  readonly scale: number;
  /** Bottom center of each bottle, in pixels inside the area. */
  readonly spots: readonly { readonly x: number; readonly y: number }[];
  /** Top edge of each shelf. */
  readonly shelves: readonly number[];
}

/** Most free space over a bottle for lifting and corks, and under it for the shelf, in pixels. */
const OVER = 22;
const UNDER = 34;
/** On short screens they shrink to this part of the row. */
const TIGHT = 0.2;

/** `caps` is the size of each bottle, in order. */
export function arrange(caps: readonly number[], width: number, height: number): Layout {
  const count = caps.length;
  const tallest = glassHeight(Math.max(...caps));
  let rows = 1;
  let scale = 0;
  for (let r = 1; r <= 3; r++) {
    const per = Math.ceil(count / r);
    const s = Math.min(
      (width - 28) / (per * (WIDTH + 9)),
      Math.max(height / r - OVER - UNDER, (height / r) * (1 - TIGHT * 2)) / tallest,
      1.12,
    );
    if (s > scale * 1.04) {
      rows = r;
      scale = s;
    }
  }
  scale = Math.max(scale, 0.2);
  const spots: { x: number; y: number }[] = [];
  const shelves: number[] = [];
  const rowHeight = Math.min(height / rows, tallest * scale + OVER + UNDER + 46);
  const first = (height - rowHeight * rows) / 2;
  let left = count;
  for (let r = 0; r < rows; r++) {
    const here = Math.ceil(left / (rows - r));
    left -= here;
    const y = first + rowHeight * (r + 1) - Math.min(UNDER, rowHeight * TIGHT);
    shelves.push(y);
    const pitch = Math.min((width - 28) / here, WIDTH * scale * 1.42);
    for (let i = 0; i < here; i++) spots.push({ x: width / 2 + (i - (here - 1) / 2) * pitch, y });
  }
  return { scale, spots, shelves };
}
