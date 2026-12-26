/** The stage: the room with a button over every tile, the items you carry, and their size on this screen. */
import { piece } from '../../components/piece.ts';
import { at } from '../../lib/util.ts';
import { ITEM_ART } from './art.ts';
import { ITEMS, type Item, type Room } from './rules.ts';
import { drawRoom, EDGE } from './scene.ts';
import { ITEM } from './words.ts';

const size = (room: Room): [number, number] => [room.w * 100 + 2 * EDGE.side, room.h * 100 + EDGE.top + EDGE.bottom];

export function board(room: Room, level: number): string {
  const [vw, vh] = size(room);
  const percent = (v: number, of: number): string => `${(100 * v) / of}%`;
  const tiles = Array.from({ length: room.n }, (_, i) =>
    piece({
      look: 'tile',
      label: 'Tile',
      data: { i },
      // A swipe starts on a tile, and the unseen switch would hold on to the finger.
      tick: false,
      style: `left:${percent(EDGE.side + (i % room.w) * 100, vw)};top:${percent(EDGE.top + Math.floor(i / room.w) * 100, vh)};width:${percent(100, vw)};height:${percent(100, vh)}`,
    }),
  ).join('');
  const items = ITEMS.filter((_, i) => at(room.start.t, i) > 0).map((k) =>
    piece({
      look: 'item',
      label: ITEM[k].name,
      data: { k },
      art: `<svg viewBox="0 0 40 40" aria-hidden="true">${ITEM_ART[k]}</svg><span>${ITEM[k].name}</span><b></b>`,
    }),
  );
  const shelf = items.length ? `<div class="items">${items.join('')}</div>` : '';
  return `<div class="dn"><div class="board">${drawRoom(room, level)}${tiles}</div>${shelf}</div>`;
}

/** As large as fits, with the items under the room or beside it. */
export function fit(stage: HTMLElement, room: Room): void {
  const box = stage.querySelector<HTMLElement>('.dn');
  const inner = stage.querySelector<HTMLElement>('.board');
  if (!box || !inner) return;
  const W = stage.clientWidth;
  const H = stage.clientHeight;
  const [vw, vh] = size(room);
  const items = stage.querySelector('.items');
  const shelf = items ? 92 : 0;
  const below = Math.min((W - 16) / vw, (H - shelf - 20) / vh);
  const beside = Math.min((W - 16 - shelf) / vw, (H - 20) / vh);
  const side = !!items && beside > below * 1.08;
  const k = Math.min(side ? beside : below, 1.2);
  box.classList.toggle('side', side);
  inner.style.width = `${vw * k}px`;
  inner.style.height = `${vh * k}px`;
}

/** Tap a tile or an item, swipe across the room, or use the arrow keys. */
export function listen(
  area: HTMLElement,
  tap: (tile: number) => void,
  swipe: (way: number) => void,
  hold: (item: Item) => void,
): void {
  let from: { x: number; y: number; id: number } | null = null;
  area.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !(e.target instanceof Element) || !e.target.closest('.board')) return;
    from = { x: e.clientX, y: e.clientY, id: e.pointerId };
    area.setPointerCapture(e.pointerId);
  });
  area.addEventListener('pointercancel', () => (from = null));
  area.addEventListener('pointerup', (e) => {
    if (from?.id !== e.pointerId) return;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    const start = from;
    from = null;
    if (Math.hypot(dx, dy) >= 26) {
      swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
      return;
    }
    const tile = document.elementFromPoint(start.x, start.y)?.closest<HTMLElement>('.tile');
    if (tile) tap(Number(tile.dataset['i']));
  });
  area.addEventListener('click', (e) => {
    const hit = e.target instanceof Element ? e.target.closest<HTMLElement>('.tile, .item') : null;
    if (!hit) return;
    const k = hit.dataset['k'] as Item | undefined;
    // The unseen switch takes the touch, and its click comes through here.
    if (k) hold(k);
    else if (e.detail === 0) tap(Number(hit.dataset['i']));
  });
  addEventListener('keydown', (e) => {
    const d = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key);
    if (d < 0 || document.querySelector('.veil:not([hidden])')) return;
    e.preventDefault();
    swipe(d);
  });
}
