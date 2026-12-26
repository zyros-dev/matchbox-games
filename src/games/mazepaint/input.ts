import { Drag, type Finger } from '../../feel/drag.ts';
import type { Dir } from './rules.ts';

const FAR = 22;
const FLICK = 11;

interface Held {
  x: number;
  y: number;
  last: Dir | null;
}

export interface Hands {
  readonly swipe: (dir: Dir) => void;
  readonly tap: () => void;
}

const KEYS: Readonly<Record<string, Dir>> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };

function feed(held: Held, finger: Finger, far: number, hands: Hands): void {
  const dx = finger.x - held.x;
  const dy = finger.y - held.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < far) return;
  const dir: Dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
  held.x = finger.x;
  held.y = finger.y;
  if (dir === held.last) return;
  held.last = dir;
  hands.swipe(dir);
}

export function listen(area: HTMLElement, hands: Hands): Drag<Held> {
  addEventListener('keydown', (e) => {
    const dir = KEYS[e.key];
    if (dir === undefined || document.querySelector('.veil:not([hidden])')) return;
    e.preventDefault();
    hands.swipe(dir);
  });
  return new Drag<Held>(area, {
    grab: (target, finger) => (target.closest('.mz-pad') ? { x: finger.x, y: finger.y, last: null } : null),
    move: (held, finger) => {
      feed(held, finger, FAR, hands);
    },
    drop: (held, finger, { lifted }) => {
      if (!lifted) return;
      if (held.last === null) feed(held, finger, FLICK, hands);
      if (held.last === null) hands.tap();
    },
  });
}
