/** Puts the tray, the string, the tags, the stamps and their shelf where the layout says. */
import { at } from '../../lib/util.ts';
import type { Layout } from './layout.ts';

export function put(e: HTMLElement, x: number, y: number, w: number, h: number): void {
  Object.assign(e.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
}

/** The string the tags hang from. */
function strings(l: Layout, width: number): string {
  const knots = l.tags.map((t) => ({ x: t.x + l.tagW / 2, y: t.y }));
  const start = at(knots, 0);
  const end = at(knots, knots.length - 1);
  const line = l.side
    ? `M${start.x} 0V${end.y}`
    : `M-4 0Q${start.x / 2} ${start.y - 8} ${start.x} ${start.y - 8}L${end.x} ${end.y - 8}Q${(end.x + width) / 2} ${end.y - 8} ${width + 4} 0`;
  const drops = l.side ? '' : knots.map((k) => `M${k.x} ${k.y - 8}v12`).join('');
  return `<path d="${line}${drops}"/>`;
}

export function furnish(stage: HTMLElement, l: Layout): void {
  const tray = stage.querySelector<HTMLElement>('.tray');
  const rope = stage.querySelector('.rope');
  const shelf = stage.querySelector<HTMLElement>('.shelf');
  if (!tray || !rope || !shelf) return;
  const width = stage.clientWidth;
  put(tray, l.tray.x, l.tray.y, l.tray.d, l.tray.d);
  rope.innerHTML = strings(l, width);
  stage.querySelectorAll<HTMLElement>('.tag').forEach((e, i) => {
    const spot = at(l.tags, i);
    put(e, spot.x, spot.y, l.tagW, l.tagH);
    e.style.fontSize = `${l.tagH * 0.56}px`;
  });
  stage.querySelectorAll<HTMLElement>('.stamp').forEach((e, i) => {
    const spot = at(l.stamps, i);
    put(e, spot.x, spot.y, l.stampSize, l.stampSize);
  });
  shelf.hidden = l.side;
  const first = at(l.stamps, 0);
  const last = at(l.stamps, l.stamps.length - 1);
  const x = Math.max(8, first.x - 18);
  const right = Math.min(width - 8, last.x + l.stampSize + 18);
  put(shelf, x, first.y + l.stampSize + 3, right - x, 15);
}
