/** Where everything stands, in stage pixels. Short wide screens put the shelves side by side. */
import type { Level } from './rules.ts';
import { at } from '../../lib/util.ts';

export const PLANK = 17;

export interface Spot {
  readonly x: number;
  readonly y: number;
}

export interface Box extends Spot {
  readonly w: number;
  readonly h: number;
}

export interface Layout {
  readonly board: Box;
  /** The space each shelf's books stand in. */
  readonly bays: readonly Box[];
  /** Height of a tag, and how small its words may get. */
  readonly tag: number;
  /** Height below a shelf's books for the plank and tags. */
  readonly under: number;
  /** Width of a book's place and height of the tallest book. */
  readonly w: number;
  readonly room: number;
  readonly tall: number;
  readonly lift: number;
  /** Where each place stands: left and top of its box. */
  readonly places: readonly Spot[];
  /** Height free above the board. */
  readonly over: number;
}

export function arrangeShelves(level: Level, width: number, height: number): Layout {
  // The board's foot and shadow need a little room below it.
  const free = height - 6;
  const count = level.shelves.length;
  const most = Math.max(...level.shelves.map((s) => s.size));
  const cols = height < 300 && width > height * 1.7 ? count : 1;
  const rows = Math.ceil(count / cols);
  const margin = width < 340 ? 6 : 12;
  const short = height < 300;
  // With very little height the tags cover the planks, so the books keep it.
  const tiny = height < 280 && cols === 1;
  const pad = tiny ? 3 : width < 340 || short ? 5 : 9;
  const gap = tiny ? 2 : short ? 3 : 8;
  const tag = Math.round(Math.min(34, Math.max(28, height * 0.065)));
  const under = tiny ? tag - 1 : PLANK + tag - 7;
  const inner = width - 2 * margin - 2 * pad;
  const share = Math.floor((inner - (cols - 1) * gap) / cols);
  const tallest = Math.floor((free - 2 * pad - rows * under - (rows - 1) * gap) / rows);

  let w = Math.min(68, Math.floor((share - 8) / most));
  const room = Math.floor(Math.min(tallest, w * 3.3, 200));
  const lamp = room > 100 ? 18 : room > 60 ? 9 : 2;
  const tall = room - lamp;
  if (tall < w * 1.4) w = Math.max(28, Math.floor(tall / 1.4));
  const lift = room > 100 ? 16 : 8;
  // Wide enough for two tags side by side, even under a short shelf.
  const bay = Math.min(share, Math.max(most * w + 20, 262));

  const boardW = cols * bay + (cols - 1) * gap + 2 * pad;
  const boardH = rows * (room + under) + (rows - 1) * gap + 2 * pad;
  const left = Math.round((width - boardW) / 2);
  const over = Math.max(0, free - boardH);
  const top = Math.round(over > 110 ? over * 0.55 : over / 2);

  const bays = level.shelves.map((_, i) => ({
    x: left + pad + (i % cols) * (bay + gap),
    y: top + pad + Math.floor(i / cols) * (room + under + gap),
    w: bay,
    h: room,
  }));
  const places = level.shelves.flatMap((s, i) => {
    const b = at(bays, i);
    const from = Math.round(b.x + (b.w - s.size * w) / 2);
    return Array.from({ length: s.size }, (_, j) => ({ x: from + j * w, y: b.y }));
  });
  return { board: { x: left, y: top, w: boardW, h: boardH }, bays, tag, under, w, room, tall, lift, places, over: top };
}
