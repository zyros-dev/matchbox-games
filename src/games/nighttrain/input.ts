/** Fingers: taps, drags from the trolley or a window, and taps on the slip. It knows nothing about the night. */
import { feel } from '../../feel/feel.ts';
import { isKeyPress, onTap } from '../../feel/touch.ts';
import type { Key } from './night.ts';
import { picture } from './view.ts';

export interface Game {
  readonly busy: () => boolean;
  readonly ring: () => void;
  /** A tap on a passenger, a thing or a place. `k` is what was under the finger. */
  readonly tap: (el: HTMLElement, k: Key | null) => void;
  /** A line on the slip was tapped. */
  readonly cross: (line: number) => void;
  /** A drag began, or with null was cut off. */
  readonly lift: (k: Key | null) => void;
  /** A drag ended over a place, or over none. `from` is where the dragged picture was. */
  readonly letGo: (k: Key, place: number | null, from: DOMRect) => void;
}

export interface Input {
  /** Forget a drag that is under way. */
  readonly cancel: () => void;
}

interface Drag {
  readonly k: Key | null;
  readonly el: HTMLElement;
  readonly x: number;
  readonly y: number;
  readonly id: number;
  ghost: HTMLElement | null;
}

const keyOf = (e: HTMLElement): Key | null => (e.dataset['k'] ?? null) as Key | null;

/** What is drawn under the finger inside a button. */
function under(el: HTMLElement, x: number, y: number): Key | null {
  const own = keyOf(el);
  if (own !== null) return own;
  for (const e of el.querySelectorAll<HTMLElement>('[data-k]')) {
    const b = e.getBoundingClientRect();
    if (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom) return keyOf(e);
  }
  return null;
}

export function listen(area: HTMLElement, game: Game): Input {
  const page = area.ownerDocument;
  let drag: Drag | null = null;
  const slotAt = (x: number, y: number): HTMLElement | null =>
    page.elementFromPoint(x, y)?.closest<HTMLElement>('.slot') ?? null;
  const cancel = (): void => {
    drag?.ghost?.remove();
    drag = null;
    area.querySelector('.over')?.classList.remove('over');
  };

  onTap(area, '.bell', game.ring);
  // The unseen switch also clicks after a swipe, which must not cross a line out.
  let start = { x: 0, y: 0 };
  let swiped = false;
  area.addEventListener('pointerdown', (e) => {
    start = { x: e.clientX, y: e.clientY };
    swiped = false;
    if (e.button || game.busy() || drag || !(e.target instanceof Element)) return;
    const el = e.target.closest<HTMLElement>('.tok, .slot, .bell, .cart');
    if (!el || el.classList.contains('bell')) return;
    e.preventDefault();
    drag = { el, k: under(el, e.clientX, e.clientY), x: e.clientX, y: e.clientY, id: e.pointerId, ghost: null };
    area.setPointerCapture(e.pointerId);
  });
  area.addEventListener('pointermove', (e) => {
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 12) swiped = true;
    if (e.pointerId !== drag?.id || drag.k === null) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) <= 9) return;
      game.lift(drag.k);
      const ghost = page.createElement('div');
      ghost.className = 'nt-drag';
      ghost.innerHTML = picture(drag.k);
      page.body.append(ghost);
      drag.ghost = ghost;
      feel.pick(ghost);
    }
    drag.ghost.style.left = `${e.clientX}px`;
    drag.ghost.style.top = `${e.clientY}px`;
    const over = slotAt(e.clientX, e.clientY);
    if (over && !over.classList.contains('over')) feel.over();
    area.querySelectorAll('.slot').forEach((slot) => slot.classList.toggle('over', slot === over));
  });
  area.addEventListener('pointerup', (e) => {
    if (e.pointerId !== drag?.id) return;
    const { el, k, ghost } = drag;
    const from = ghost?.getBoundingClientRect();
    cancel();
    if (game.busy()) return;
    if (!from || k === null) {
      game.tap(el, k);
      return;
    }
    const slot = slotAt(e.clientX, e.clientY);
    game.letGo(k, slot ? Number(slot.dataset['s']) : null, from);
  });
  area.addEventListener('pointercancel', () => {
    const lifted = drag?.ghost ? drag.k : null;
    cancel();
    if (lifted !== null) game.lift(null);
  });
  area.addEventListener('click', (e) => {
    if (!(e.target instanceof Element)) return;
    const line = e.target.closest<HTMLElement>('.line');
    if (line) {
      if (swiped && !isKeyPress(e)) return;
      game.cross(Number(line.dataset['i']));
      return;
    }
    const el = e.target.closest<HTMLElement>('.tok, .slot');
    // Keyboard presses arrive as clicks without a count.
    if (el && isKeyPress(e)) game.tap(el, under(el, -1, -1));
  });
  return { cancel };
}
