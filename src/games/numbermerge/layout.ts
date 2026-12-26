/** Where the tags, the tray, the marbles and the stamps go for a given stage size. Pure arithmetic. */
import { at } from '../../lib/util.ts';

export interface Spot {
  readonly x: number;
  readonly y: number;
}

export interface Layout {
  /** Short stages put the tags to the left and the stamps to the right of the tray. */
  readonly side: boolean;
  readonly tagW: number;
  readonly tagH: number;
  readonly tags: readonly Spot[];
  readonly tray: Spot & { readonly d: number };
  readonly stampSize: number;
  readonly stamps: readonly Spot[];
}

/** Places on a tray of radius 1 for each number of starting marbles, in reading order, with the marble radius. */
const PLACES: Readonly<Record<number, { r: number; at: readonly (readonly [number, number])[] }>> = {
  2: {
    r: 0.4,
    at: [
      [-0.43, 0],
      [0.43, 0],
    ],
  },
  3: {
    r: 0.4,
    at: [
      [-0.43, -0.27],
      [0.43, -0.27],
      [0, 0.46],
    ],
  },
  4: {
    r: 0.37,
    at: [
      [-0.4, -0.4],
      [0.4, -0.4],
      [-0.4, 0.4],
      [0.4, 0.4],
    ],
  },
  5: {
    r: 0.33,
    at: [
      [-0.36, -0.48],
      [0.36, -0.48],
      [-0.59, 0.18],
      [0.59, 0.18],
      [0, 0.56],
    ],
  },
  6: {
    r: 0.3,
    at: [
      [-0.31, -0.55],
      [0.31, -0.55],
      [-0.62, 0],
      [0.62, 0],
      [-0.31, 0.55],
      [0.31, 0.55],
    ],
  },
  7: {
    r: 0.3,
    at: [
      [-0.31, -0.55],
      [0.31, -0.55],
      [-0.62, 0],
      [0, 0],
      [0.62, 0],
      [-0.31, 0.55],
      [0.31, 0.55],
    ],
  },
};

/** The centre of each place and the largest marble, in stage pixels. */
export function places(count: number, tray: Layout['tray']): { spots: Spot[]; size: number } {
  const set = PLACES[count] ?? at(Object.values(PLACES), 5);
  const radius = tray.d * 0.445;
  const cx = tray.x + tray.d / 2;
  const cy = tray.y + tray.d / 2;
  return {
    spots: set.at.map(([x, y]) => ({ x: cx + x * radius, y: cy + y * radius })),
    size: Math.min(150, set.r * radius * 2),
  };
}

/** Heavier numbers make bigger marbles. */
export const weight = (v: number): number => Math.min(1, 0.78 + (0.22 * Math.log(v)) / Math.log(90));

const clamp = (v: number, low: number, high: number): number => Math.max(low, Math.min(high, v));

export function arrange(width: number, height: number, tags: number, stamps: number): Layout {
  const side = height < 310 && width > height * 1.15;
  return side ? beside(width, height, tags, stamps) : stacked(width, height, tags, stamps);
}

function stacked(width: number, height: number, tags: number, stamps: number): Layout {
  const tagH = clamp(height * 0.14, 46, 74);
  const tagW = clamp(tagH * 1.2, 56, 86);
  const stampSize = clamp(Math.min(height * 0.125, (width - 32 - (stamps - 1) * 10) / stamps), 40, 62);
  const top = tagH + 22;
  const rack = stampSize + 24;
  const d = Math.min(width - 12, height - top - rack - 8, 440);
  const free = Math.max(0, height - top - d - rack);
  const trayY = top + free * 0.4;
  const rackY = trayY + d + Math.min(free * 0.4, 34) + 10;
  const gap = Math.min(22, (width - tags * tagW) / (tags + 1));
  const stampGap = Math.min(14, (width - 32 - stamps * stampSize) / Math.max(1, stamps - 1));
  return {
    side: false,
    tagW,
    tagH,
    tags: Array.from({ length: tags }, (_, i) => ({
      x: width / 2 + (i - (tags - 1) / 2) * (tagW + gap) - tagW / 2,
      y: 18,
    })),
    tray: { x: (width - d) / 2, y: trayY, d },
    stampSize,
    stamps: Array.from({ length: stamps }, (_, i) => ({
      x: width / 2 + (i - (stamps - 1) / 2) * (stampSize + stampGap) - stampSize / 2,
      y: rackY,
    })),
  };
}

function beside(width: number, height: number, tags: number, stamps: number): Layout {
  const tagH = clamp((height - 12) / tags - 14, 40, 58);
  const tagW = clamp(tagH * 1.2, 52, 70);
  const room = width - tagW - 24;
  // A second column of stamps only where it does not shrink the tray.
  const roomy = room - height > 120;
  const columns = stamps > 3 && roomy ? 2 : 1;
  const rows = Math.ceil(stamps / columns);
  const stampSize = clamp((height - (rows - 1) * 6 - 8) / rows, 36, 56);
  const rackW = columns * stampSize + (columns - 1) * 10;
  const d = Math.min(height - 8, room - rackW - 6);
  const spare = Math.max(0, width - tagW - d - rackW);
  const gap = Math.min(spare / 4, 40);
  const left = (width - tagW - d - rackW - gap * 2) / 2;
  const rackX = left + tagW + gap + d + gap;
  const tagStep = tagH + 16;
  return {
    side: true,
    tagW,
    tagH,
    tags: Array.from({ length: tags }, (_, i) => ({
      x: left,
      y: height / 2 + (i - tags / 2) * tagStep + 12,
    })),
    tray: { x: left + tagW + gap, y: (height - d) / 2, d },
    stampSize,
    stamps: Array.from({ length: stamps }, (_, i) => ({
      x: rackX + (i % columns) * (stampSize + 10),
      y: height / 2 + (Math.floor(i / columns) - rows / 2) * (stampSize + 6) + 3,
    })),
  };
}
