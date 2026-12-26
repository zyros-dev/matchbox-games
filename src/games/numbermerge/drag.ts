/** A marble can be tapped or dragged onto another. A short touch without movement is a tap. */
import { buzz } from '../../feel/haptics.ts';
import { sound } from '../../feel/sound.ts';
import { isKeyPress } from '../../feel/touch.ts';
import { calmMotion } from '../../lib/util.ts';

interface Hooks {
  readonly busy: () => boolean;
  readonly node: (id: number) => HTMLElement | null;
  readonly tap: (id: number) => void;
  /** A drag has begun. */
  readonly lift: (id: number) => void;
  /** The marble a dragged one would land on. */
  readonly under: (id: number, dx: number, dy: number) => number | null;
  /** The dragged marble is over another one, or none. */
  readonly hover: (id: number, goal: number | null) => void;
  /** The stamp in use can join these two. */
  readonly fits: (id: number, goal: number) => boolean;
  readonly join: (from: number, to: number, starts?: readonly DOMRect[]) => void;
  /** Let go over nothing. */
  readonly back: () => void;
}

interface Drag {
  readonly id: number;
  readonly pointer: number;
  readonly x: number;
  readonly y: number;
  far: boolean;
  goal: number | null;
}

export function dragging(stage: HTMLElement, hooks: Hooks): void {
  let drag: Drag | null = null;
  const marbleAt = (e: Event): HTMLElement | null =>
    e.target instanceof Element ? e.target.closest<HTMLElement>('.marble[data-id]') : null;
  const clear = (): void => {
    for (const q of stage.querySelectorAll('.over')) q.classList.remove('over');
  };

  stage.addEventListener('pointerdown', (e) => {
    const target = marbleAt(e);
    if (!target || hooks.busy() || !e.isPrimary || e.button !== 0) return;
    drag = {
      id: Number(target.dataset['id']),
      pointer: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      far: false,
      goal: null,
    };
    target.setPointerCapture(e.pointerId);
    target.classList.add('held');
  });

  stage.addEventListener('pointermove', (e) => {
    if (e.pointerId !== drag?.pointer) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.far && Math.hypot(dx, dy) < 9) return;
    const me = hooks.node(drag.id);
    if (!me) return;
    if (!drag.far) {
      drag.far = true;
      hooks.lift(drag.id);
      me.classList.add('dragging');
      sound.pick();
      buzz(8);
    }
    me.style.transform = `translate(${dx}px, ${dy}px)`;
    const goal = hooks.under(drag.id, dx, dy);
    if (goal === drag.goal) return;
    drag.goal = goal;
    clear();
    if (goal !== null) hooks.node(goal)?.classList.add('over');
    hooks.hover(drag.id, goal);
  });

  const end = (e: PointerEvent): void => {
    if (e.pointerId !== drag?.pointer) return;
    const { id, far, goal } = drag;
    drag = null;
    const me = hooks.node(id);
    if (!me) return;
    me.classList.remove('held', 'dragging');
    clear();
    const dropped = e.type === 'pointerup';
    if (!far) {
      if (dropped) hooks.tap(id);
      return;
    }
    const seen = me.getBoundingClientRect();
    const moved = me.style.transform;
    me.style.transform = '';
    const other = goal === null ? null : hooks.node(goal);
    if (dropped && goal !== null && other && hooks.fits(id, goal)) {
      hooks.join(id, goal, [seen, other.getBoundingClientRect()]);
      return;
    }
    // A move that is not allowed glides home and says why.
    if (!calmMotion()) me.animate([{ transform: moved }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
    if (dropped && goal !== null) hooks.join(id, goal);
    else hooks.back();
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);

  // Keyboards only: touches are handled above.
  stage.addEventListener('click', (e) => {
    const target = marbleAt(e);
    if (target && isKeyPress(e)) hooks.tap(Number(target.dataset['id']));
  });
}
