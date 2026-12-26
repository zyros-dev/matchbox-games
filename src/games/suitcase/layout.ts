/** Where the case and the loose things go. The loose things have a slot each, so none moves when another is taken. */
import { shape, type Case } from './rules.ts';

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface View {
  /** Pixels to a square in the case, and in the slots. */
  readonly c: number;
  readonly t: number;
  /** The leather around the lining. */
  readonly pad: number;
  /** The open case: the shell, without lid and handle. */
  readonly shell: Box;
  readonly handle: number;
  /** Top left of the first square. */
  readonly gx: number;
  readonly gy: number;
  /** Height of the open lid above the case, 0 when there is no room. */
  readonly lid: number;
  readonly tray: Box;
  readonly slots: readonly Box[];
}

interface Slot {
  i: number;
  s: number;
}
interface Row {
  w: number;
  h: number;
  list: Slot[];
}

function shelves(ids: readonly string[], t: number, w: number, h: number): Row[] | null {
  const list = ids
    .map((id, i) => ({ i, s: Math.max(34, (Math.max(shape(id, 0).w, shape(id, 0).h) + 0.3) * t) }))
    .sort((a, b) => b.s - a.s || a.i - b.i);
  const rows: Row[] = [];
  for (const q of list) {
    if (q.s > w) return null;
    let r = rows.find((row) => row.w + q.s <= w);
    if (!r) rows.push((r = { w: 0, h: q.s, list: [] }));
    r.w += q.s;
    r.list.push(q);
  }
  return rows.reduce((s, r) => s + r.h, 0) <= h ? rows : null;
}

const EDGE = 10;
const GAP = 10;

interface Plan {
  score: number;
  side: boolean;
  c: number;
  t: number;
  pad: number;
  cw: number;
  ch: number;
  handle: number;
  tw: number;
  rows: Row[];
}

export function arrange(box: Case, ids: readonly string[], W: number, H: number): View | null {
  let best: Plan | null = null;
  const inW = W - 2 * EDGE;
  for (const side of [false, true])
    for (let c = 14; c <= 84; c++) {
      const pad = Math.round(c * 0.2) + 6;
      const cw = box.w * c + 2 * pad;
      const handle = Math.round(c * 0.2) + 6;
      const ch = box.h * c + 2 * pad + handle;
      const tw = side ? inW - cw - GAP : inW;
      // room kept for the open lid, on screens tall enough to spare it
      const open = H > 430 ? Math.min(64, Math.max(40, c * 0.8)) : 0;
      const th = side ? H - 12 : H - ch - open - GAP - 12;
      if (cw > inW || ch + open > H - 4 || tw < 60 || th < 36) continue;
      let t = c * 0.85;
      let rows = shelves(ids, t, tw - 8, th);
      while (t > 7 && !rows) rows = shelves(ids, (t -= 0.5), tw - 8, th);
      if (!rows) continue;
      const score = Math.min(c, t * 1.8) + 0.15 * (c + t);
      if (!best || score > best.score) best = { score, side, c, t, pad, cw, ch, handle, tw, rows };
    }
  if (!best) return null;
  const { side, c, t, pad, cw, ch, handle, tw, rows } = best;
  const need = rows.reduce((s, r) => s + r.h, 0);
  let lid: number;
  let left: number;
  let top: number;
  let tray: Box;
  if (side) {
    const spare = H - ch - 8;
    lid = spare > 44 ? Math.min(spare, c * 1.5) : 0;
    left = (W - cw - GAP - tw) / 2;
    top = (H - ch - lid) / 2 + lid;
    const h = Math.min(H - 8, need + 28);
    tray = { x: left + cw + GAP, y: (H - h) / 2, w: tw, h };
  } else {
    const spare = H - ch - GAP - 12 - need;
    lid = spare >= 36 ? Math.min(Math.max(36, spare - 8), c * 1.6) : 0;
    const rest = spare - lid;
    left = (W - cw) / 2;
    top = lid + rest * 0.35 + 2;
    const h = need + 8 + Math.min(rest * 0.5, rows.length * 18);
    tray = { x: EDGE, y: top + ch + GAP + Math.max(0, H - top - ch - GAP - 4 - h) * 0.4, w: inW, h };
  }
  const slots: Box[] = ids.map(() => ({ x: 0, y: 0, w: 0, h: 0 }));
  const gap = (tray.h - need) / (rows.length + 1);
  let y = tray.y + gap;
  for (const r of rows) {
    const space = (tray.w - r.w) / (r.list.length + 1);
    let x = tray.x + space;
    for (const q of r.list) {
      slots[q.i] = { x, y, w: q.s, h: r.h };
      x += q.s + space;
    }
    y += r.h + gap;
  }
  const shell = { x: left, y: top, w: cw, h: ch - handle };
  return { c, t, pad, shell, handle, gx: left + pad, gy: top + pad, lid, tray, slots };
}
