import { isKeyPress } from '../../feel/touch.ts';
import type { View } from './view.ts';

export interface Hands {
  readonly view: () => View;
  readonly press: (cell: number) => boolean;
  readonly over: (cell: number, sideways: boolean) => void;
  readonly end: () => void;
  readonly head: () => number;
}

const KEYS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

interface Grip {
  readonly pointer: number;
  x: number;
  y: number;
}

export function listen(stage: HTMLElement, hands: Hands): () => void {
  let grip: Grip | null = null;

  const travel = (to: Grip, x: number, y: number): void => {
    const view = hands.view();
    const dx = x - to.x;
    const dy = y - to.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (view.size / 6)));
    for (let k = 1; k <= steps; k++) {
      const spot = view.under(to.x + (dx * k) / steps, to.y + (dy * k) / steps);
      if (spot?.central) hands.over(spot.cell, view.sideways(dx, dy));
    }
    to.x = x;
    to.y = y;
  };

  const release = (e: PointerEvent): void => {
    if (grip?.pointer !== e.pointerId) return;
    grip = null;
    hands.end();
  };

  stage.addEventListener('pointerdown', (e) => {
    if (grip || e.button !== 0) return;
    const spot = hands.view().under(e.clientX, e.clientY);
    if (!spot || !hands.press(spot.cell)) return;
    grip = { pointer: e.pointerId, x: e.clientX, y: e.clientY };
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (grip?.pointer === e.pointerId) travel(grip, e.clientX, e.clientY);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    stage.addEventListener(type, release);
  stage.addEventListener('click', (e) => {
    const cell = e.target instanceof Element ? e.target.closest<HTMLElement>('.bf-cell')?.dataset['i'] : undefined;
    if (cell !== undefined && isKeyPress(e) && hands.press(Number(cell))) hands.end();
  });

  addEventListener('keydown', (e) => {
    const step = KEYS[e.key];
    if (!step || grip || document.querySelector('.veil:not([hidden])')) return;
    e.preventDefault();
    const view = hands.view();
    const { x, y } = view.onScreen(hands.head());
    const spot = view.under(x + step[0] * view.size, y + step[1] * view.size);
    if (!spot) return;
    hands.over(spot.cell, view.sideways(step[0], step[1]));
    hands.end();
  });

  return () => {
    grip = null;
  };
}
