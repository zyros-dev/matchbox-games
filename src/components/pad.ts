export interface Point {
  readonly x: number;
  readonly y: number;
}

export type Way = 'left' | 'right' | 'up' | 'down';

export interface Touch {
  readonly down?: (at: Point) => void;
  readonly move?: (at: Point, by: Point) => void;
  readonly up?: (at: Point) => void;
  readonly swipe?: (way: Way) => void;
}

const FAR = 22;
const KEYS: Readonly<Record<string, Way>> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
};

const wayOf = ({ x, y }: Point): Way => {
  if (Math.abs(x) > Math.abs(y)) return x > 0 ? 'right' : 'left';
  return y > 0 ? 'down' : 'up';
};

export class Pad {
  private pointer: number | null = null;
  private last: Point = { x: 0, y: 0 };
  private anchor: Point = { x: 0, y: 0 };

  constructor(area: HTMLElement, touch: Touch) {
    const place = (e: PointerEvent): Point => {
      const box = area.getBoundingClientRect();
      return { x: e.clientX - box.x, y: e.clientY - box.y };
    };
    area.addEventListener('pointerdown', (e) => {
      if (this.pointer !== null || e.button !== 0) return;
      this.pointer = e.pointerId;
      area.setPointerCapture(e.pointerId);
      this.last = this.anchor = place(e);
      touch.down?.(this.last);
    });
    area.addEventListener('pointermove', (e) => {
      if (this.pointer !== e.pointerId) return;
      const now = place(e);
      touch.move?.(now, { x: now.x - this.last.x, y: now.y - this.last.y });
      this.last = now;
      const far = { x: now.x - this.anchor.x, y: now.y - this.anchor.y };
      if (Math.hypot(far.x, far.y) < FAR) return;
      this.anchor = now;
      touch.swipe?.(wayOf(far));
    });
    for (const end of ['pointerup', 'pointercancel'] as const)
      area.addEventListener(end, (e) => {
        if (this.pointer !== e.pointerId) return;
        this.pointer = null;
        touch.up?.(place(e));
      });
    addEventListener('keydown', (e) => {
      const way = KEYS[e.key];
      const middle = { x: area.clientWidth / 2, y: area.clientHeight / 2 };
      if (way) touch.swipe?.(way);
      else if (e.key === ' ' && !e.repeat && !(e.target instanceof HTMLButtonElement)) {
        touch.down?.(middle);
        touch.up?.(middle);
      }
    });
  }
}
