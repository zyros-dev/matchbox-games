/** Taps and drags on the stage. A short touch without movement is a tap. */
import { feel } from '../../feel/feel.ts';
import { isKeyPress } from '../../feel/touch.ts';
import { thing } from './art.ts';
import type { From } from './rules.ts';

export interface Hands {
  readonly over: () => boolean;
  /** What would be picked up from a space or shelf slot. */
  readonly holds: (target: HTMLElement) => From | null;
  /** `y` is measured from the top of the stage. */
  readonly tap: (target: HTMLElement | null, y: number) => void;
  /** A drag began. Returns how large the held thing is drawn. */
  readonly lift: (from: From) => number;
  /** The space under a point of the screen. */
  readonly under: (x: number, y: number) => number | null;
  readonly open: (i: number) => boolean;
  readonly drop: (from: From, to: number | null, dropped: DOMRect) => void;
  readonly cancel: () => void;
}

export interface Input {
  /** Forget a drag in progress, for a new level or a new size. */
  readonly cancel: () => void;
}

interface Drag {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly target: HTMLElement | null;
  readonly from: From | null;
  ghost: HTMLElement | null;
  size: number;
}

export function listen(stage: HTMLElement, hands: Hands): Input {
  let drag: Drag | null = null;
  const pieces = (): NodeListOf<HTMLElement> => stage.querySelectorAll<HTMLElement>('.spot, .slot');
  const pieceAt = (e: Event): HTMLElement | null =>
    e.target instanceof Element ? e.target.closest<HTMLElement>('.spot, .slot') : null;
  const cancel = (): void => {
    drag?.ghost?.remove();
    drag = null;
    for (const e of pieces()) e.classList.remove('over', 'lifted', 'pressed');
  };
  stage.addEventListener('pointerdown', (e) => {
    if (hands.over() || drag || e.button !== 0) return;
    const target = pieceAt(e);
    const from = target ? hands.holds(target) : null;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, target, from, ghost: null, size: 0 };
    if (from) {
      stage.setPointerCapture(e.pointerId);
      target?.classList.add('pressed');
    }
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag?.from || e.pointerId !== drag.id) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return;
      drag.size = hands.lift(drag.from);
      drag.target?.classList.remove('pressed');
      drag.target?.classList.add('lifted');
      const ghost = document.createElement('div');
      ghost.className = 'ghost held';
      ghost.innerHTML = thing(drag.from.k, false);
      ghost.style.width = ghost.style.height = `${drag.size}px`;
      stage.append(ghost);
      drag.ghost = ghost;
    }
    const r = stage.getBoundingClientRect();
    drag.ghost.style.left = `${e.clientX - r.x - drag.size / 2}px`;
    drag.ghost.style.top = `${e.clientY - r.y - drag.size * 0.85}px`;
    const over = hands.under(e.clientX, e.clientY);
    for (const spot of stage.querySelectorAll<HTMLElement>('.spot')) {
      const i = Number(spot.dataset['i']);
      const here = i === over && hands.open(i);
      if (here && !spot.classList.contains('over')) feel.over();
      spot.classList.toggle('over', here);
    }
  });
  const up = (e: PointerEvent): void => {
    if (e.pointerId !== drag?.id) return;
    const { from, ghost, target } = drag;
    const dropped = ghost?.getBoundingClientRect() ?? null;
    cancel();
    if (hands.over()) return;
    if (from && dropped) {
      if (e.type === 'pointercancel') hands.cancel();
      else hands.drop(from, hands.under(e.clientX, e.clientY), dropped);
    } else if (e.type !== 'pointercancel') hands.tap(target, e.clientY - stage.getBoundingClientRect().y);
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
  // Keyboards and screen readers arrive as clicks without a pointer.
  stage.addEventListener('click', (e) => {
    if (!isKeyPress(e) || hands.over()) return;
    const target = pieceAt(e);
    if (target) hands.tap(target, 0);
  });
  return { cancel };
}
