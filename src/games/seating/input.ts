/** Taps and drags on chairs and place cards. */
import { swipe } from '../../feel/touch.ts';
import { feel } from '../../feel/feel.ts';
import { isKeyPress } from '../../feel/touch.ts';

export interface Hands {
  readonly over: () => boolean;
  readonly seats: () => readonly HTMLElement[];
  /** The size of a chair. */
  readonly size: () => number;
  /** The guest on a chair or card, or -1. */
  readonly guestOf: (piece: HTMLElement) => number;
  readonly tapGuest: (g: number) => void;
  readonly tapSeat: (s: number) => void;
  /** Returns the drawing to drag, or null if this guest may not move. */
  readonly lift: (g: number) => string | null;
  /** Let go over chair s, or -1 for no chair. */
  readonly drop: (g: number, s: number, ghost: DOMRect) => void;
  /** A drag was broken off. */
  readonly cancel: () => void;
}

export interface Input {
  readonly cancel: () => void;
}

interface Drag {
  readonly el: HTMLElement;
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly g: number;
  ghost: HTMLElement | null;
}

export function listen(stage: HTMLElement, hands: Hands): Input {
  let drag: Drag | null = null;

  const pieceAt = (e: Event): HTMLElement | null =>
    e.target instanceof Element ? e.target.closest<HTMLElement>('.seat, .place') : null;

  const tap = (el: HTMLElement): void => {
    const { g, s } = el.dataset;
    if (g !== undefined) hands.tapGuest(Number(g));
    else hands.tapSeat(Number(s));
  };

  const under = (x: number, y: number): number => {
    let best = -1;
    let near = hands.size() * 0.85;
    hands.seats().forEach((b, i) => {
      const r = b.getBoundingClientRect();
      const d = Math.hypot(x - r.x - r.width / 2, y - r.y - r.height / 2);
      if (d < near) {
        near = d;
        best = i;
      }
    });
    return best;
  };

  const end = (): void => {
    drag?.ghost?.remove();
    drag?.el.classList.remove('lifted');
    for (const b of hands.seats()) b.classList.remove('over');
    drag = null;
  };

  swipe(stage, '.list');
  stage.addEventListener('pointerdown', (e) => {
    const el = pieceAt(e);
    if (!el || drag || hands.over() || e.button > 0) return;
    drag = { el, id: e.pointerId, x: e.clientX, y: e.clientY, g: hands.guestOf(el), ghost: null };
  });

  stage.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return;
    const { el, g } = drag;
    if (!drag.ghost) {
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (g < 0 || Math.hypot(dx, dy) < 9) return;
      // That finger is scrolling the list.
      if (e.pointerType === 'touch' && el.classList.contains('pan') && Math.abs(dy) * 1.5 > Math.abs(dx)) {
        end();
        return;
      }
      const art = hands.lift(g);
      if (art === null) {
        end();
        return;
      }
      el.setPointerCapture(e.pointerId);
      const z = Math.max(64, hands.size() * 1.15);
      const ghost = document.createElement('div');
      ghost.className = 'ghost';
      ghost.style.cssText = `width:${z}px;height:${z}px`;
      ghost.innerHTML = art;
      document.body.append(ghost);
      drag.ghost = ghost;
      el.classList.add('lifted');
      feel.pick(el);
    }
    const z = drag.ghost.offsetWidth;
    drag.ghost.style.left = `${e.clientX - z / 2}px`;
    drag.ghost.style.top = `${e.clientY - z * 0.85}px`;
    const u = under(e.clientX, e.clientY - z * 0.3);
    hands.seats().forEach((b, i) => {
      if (i === u && !b.classList.contains('over')) feel.over();
      b.classList.toggle('over', i === u);
    });
  });

  stage.addEventListener('pointerup', (e) => {
    if (drag?.id !== e.pointerId) return;
    const { el, g, ghost } = drag;
    if (!ghost) {
      end();
      const r = el.getBoundingClientRect();
      if (e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 6 && e.clientY <= r.bottom + 6)
        tap(el);
      return;
    }
    const box = ghost.getBoundingClientRect();
    const u = under(e.clientX, e.clientY - box.width * 0.3);
    end();
    hands.drop(g, u, box);
  });

  stage.addEventListener('pointercancel', (e) => {
    if (drag?.id !== e.pointerId) return;
    const had = drag.ghost;
    end();
    if (had) hands.cancel();
  });

  // Keyboards and screen readers. The unseen switch sends its own click after a touch.
  stage.addEventListener('click', (e) => {
    const el = pieceAt(e);
    if (el && isKeyPress(e) && !hands.over()) tap(el);
  });

  return {
    cancel: () => {
      end();
    },
  };
}
