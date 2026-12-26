/** The movements only books make: two of them crossing in the air, and the neighbors rocking as they land. */
import { calmMotion } from '../../lib/util.ts';
import { rush, tone } from '../../feel/sound.ts';
import type { Spot } from './layout.ts';

/** How long a book is in the air. */
export const FLIGHT = 380;

/**
 * Call after putting a book in its new place: it flies there from where it was, rising by `rise` on the way. `lean`
 * tips it in the direction of travel. A `front` book passes before the other one.
 */
export function fly(book: HTMLElement, from: Spot, to: Spot, rise: number, lean: number, front: boolean): void {
  if (calmMotion()) return;
  for (const a of book.getAnimations()) a.cancel();
  const dx = from.x - to.x;
  const dy = from.y - to.y;
  // A move straight up or down bows to the side, so the two books do not pass through each other.
  const bow = Math.abs(dx) < Math.abs(dy) ? (front ? 1 : -1) * rise * 1.4 : 0;
  const frames = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => {
    const e = t * t * (3 - 2 * t);
    const up = Math.sin(Math.PI * t);
    return {
      translate: `${dx * (1 - e) + bow * up}px ${dy * (1 - e) - rise * up}px`,
      scale: 1 + (front ? 0.12 : -0.04) * up,
      zIndex: front ? 8 : 7,
    };
  });
  book.animate(frames, { duration: FLIGHT });
  book.firstElementChild?.animate([{ rotate: '-6deg' }, { rotate: `${lean}deg`, offset: 0.55 }, { rotate: '0deg' }], {
    duration: FLIGHT,
    easing: 'ease-in-out',
  });
}

/** A book next to a landing one tips away and settles. `side` is -1 for the left neighbor. */
export function rock(book: HTMLElement, side: number): void {
  if (calmMotion()) return;
  const tip = (deg: number): { rotate: string } => ({ rotate: `${deg * side}deg` });
  book.firstElementChild?.animate([tip(0), tip(6), tip(-3), tip(1.5), tip(0)], { duration: 420, easing: 'ease-out' });
}

/** Paper through the air as two books trade places. */
export const flutter = (): void => {
  rush(0.22, 500, 1300, 0.1);
};

/** The click of a lamp being switched. */
export const click = (): void => {
  tone({ from: 2300, to: 900, length: 0.035, loud: 0.08, wave: 'square' });
};
