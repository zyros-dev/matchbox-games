/** The movements that only this game has. */
import { calmMotion } from '../../lib/util.ts';

/** How long a guest is in the air. */
export const HOP = 300;

/** A guest flies from where they were to where they are now. False if they did not move. */
export function fly(e: HTMLElement, from: DOMRectReadOnly): boolean {
  const to = e.getBoundingClientRect();
  const dx = from.x + from.width / 2 - to.x - to.width / 2;
  const dy = from.y + from.height / 2 - to.y - to.height / 2;
  if (Math.abs(dx) + Math.abs(dy) < 3) return false;
  if (calmMotion()) return true;
  const scale = from.width / to.width;
  const lift = Math.min(46, 14 + Math.hypot(dx, dy) * 0.18);
  const holder = e.closest<HTMLElement>('.seat, .place');
  holder?.classList.add('flying');
  const move = e.animate(
    [
      { translate: `${dx}px ${dy}px`, scale },
      { translate: `${dx * 0.45}px ${dy * 0.45 - lift}px`, scale: 1.25, offset: 0.5 },
      { translate: '0 0', scale: 1 },
    ],
    { duration: HOP, easing: 'cubic-bezier(0.35, 0.1, 0.45, 1)' },
  );
  move.onfinish = () => {
    holder?.classList.remove('flying');
  };
  return true;
}

/** The flame catches as the guest lands. */
export function ignite(candle: HTMLElement): void {
  if (calmMotion()) return;
  for (const part of candle.querySelectorAll('.fl, .glow'))
    part.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.6)', offset: 0.5 }, { transform: 'scale(1)' }], {
      duration: 420,
      delay: HOP,
      fill: 'backwards',
      easing: 'ease-out',
    });
}

/** Two hops of joy when the whole table is happy. */
export function cheer(e: HTMLElement): void {
  if (calmMotion()) return;
  e.animate(
    [
      { translate: '0 0' },
      { translate: '0 -14px', offset: 0.4 },
      { translate: '0 0' },
      { translate: '0 -6px', offset: 0.75 },
      { translate: '0 0' },
    ],
    { duration: 560, easing: 'ease-out' },
  );
}
