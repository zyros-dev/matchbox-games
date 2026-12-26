import { calmMotion } from '../../lib/util.ts';
import { pop } from '../../feel/motion.ts';
import { EMBERS, type Sparks } from '../../feel/sparks.ts';

export function sweep(cells: readonly HTMLElement[], sparks: Sparks): void {
  if (calmMotion()) return;
  cells.forEach((cell, k) => {
    cell.firstElementChild?.animate([{ scale: 1 }, { scale: 1.18, filter: 'brightness(1.5)' }, { scale: 1 }], {
      duration: 380,
      delay: k * 40,
      easing: 'ease-out',
    });
  });
  const last = cells[cells.length - 1]?.getBoundingClientRect();
  if (last)
    sparks.burst({ x: last.x + last.width / 2, y: last.y + last.height / 2, count: 10, colors: EMBERS, speed: 180 });
}

export function tap(cell: HTMLElement): void {
  if (cell.firstElementChild instanceof HTMLElement) pop(cell.firstElementChild, 1.18);
}

export function reveal(stage: HTMLElement, grid: HTMLElement): void {
  const box = stage.getBoundingClientRect();
  const now = { x: grid.offsetLeft, y: grid.offsetTop, w: grid.offsetWidth, h: grid.offsetHeight };
  const wide = innerWidth > innerHeight * 1.6;
  const room = wide
    ? { w: Math.max(100, innerWidth / 2 - 190 - box.x - 12), h: box.height - 16 }
    : { w: box.width - 56, h: Math.max(120, Math.min(box.height, innerHeight - 250 - box.y)) };
  const scale = Math.min(room.w / now.w, room.h / now.h, 1.25);
  const x = wide ? room.w / 2 + 6 : box.width / 2;
  const y = room.h / 2 + 8;
  grid.style.transform = `translate(${x - now.x - now.w / 2}px, ${y - now.y - now.h / 2}px) scale(${scale})`;
}
