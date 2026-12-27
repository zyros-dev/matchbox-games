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
  readonly glide?: (way: number) => void;
  readonly lane?: (lane: number, held: boolean) => void;
  readonly drop?: () => void;
  readonly hover?: (at: Point) => void;
  readonly freed?: () => void;
}

const FAR = 22;
const KEYS: Readonly<Record<string, Way>> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
};

const GLIDES: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1 };
const LANES: Readonly<Record<string, number>> = {
  ArrowLeft: 0,
  ArrowDown: 1,
  ArrowUp: 2,
  ArrowRight: 3,
  d: 0,
  f: 1,
  j: 2,
  k: 3,
};

export const hasMouse = (): boolean => matchMedia('(hover: hover) and (pointer: fine)').matches;

export const freeMouse = (): void => {
  if (document.pointerLockElement) document.exitPointerLock();
};

const cardIsOpen = (): boolean => document.querySelector('.veil:not([hidden])') !== null;

const wayOf = ({ x, y }: Point): Way => {
  if (Math.abs(x) > Math.abs(y)) return x > 0 ? 'right' : 'left';
  return y > 0 ? 'down' : 'up';
};

export class Pad {
  private pointer: number | null = null;
  private last: Point = { x: 0, y: 0 };
  private anchor: Point = { x: 0, y: 0 };

  constructor(area: HTMLElement, touch: Touch, mouseSteers = false) {
    const place = (e: PointerEvent): Point => {
      const box = area.getBoundingClientRect();
      return { x: e.clientX - box.x, y: e.clientY - box.y };
    };
    area.addEventListener('pointerdown', (e) => {
      if (this.pointer !== null || e.button !== 0) return;
      if (mouseSteers && e.pointerType === 'mouse') return;
      this.pointer = e.pointerId;
      area.setPointerCapture(e.pointerId);
      this.last = this.anchor = place(e);
      touch.down?.(this.last);
    });
    area.addEventListener('pointermove', (e) => {
      if (this.pointer === null && e.pointerType === 'mouse') touch.hover?.(place(e));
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
    if (mouseSteers) this.mouse(area, touch);
    this.keys(area, touch);
  }

  private mouse(area: HTMLElement, touch: Touch): void {
    const place = (e: PointerEvent): Point => ({ x: e.clientX, y: e.clientY });
    const hold = async (): Promise<void> => {
      try {
        await area.requestPointerLock();
      } catch {
        freeMouse();
      }
    };
    area.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      touch.down?.(place(e));
      if (!document.pointerLockElement) void hold();
    });
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' && !cardIsOpen()) touch.move?.(place(e), { x: e.movementX, y: e.movementY });
    });
    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement) touch.freed?.();
    });
  }

  private keys(area: HTMLElement, touch: Touch): void {
    let gliding = 0;
    const glide = (way: number): void => {
      if (way === gliding) return;
      gliding = way;
      touch.glide?.(way);
    };
    addEventListener('keydown', (e) => {
      if (cardIsOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
      const way = KEYS[e.key];
      const lane = LANES[e.key.toLowerCase()] ?? LANES[e.key];
      glide(GLIDES[e.key] ?? gliding);
      if (lane !== undefined && !e.repeat) touch.lane?.(lane, true);
      if (touch.drop && (e.key === ' ' || way === 'down')) {
        if (!e.repeat) touch.drop();
        return;
      }
      const middle = { x: area.clientWidth / 2, y: area.clientHeight / 2 };
      if (way) touch.swipe?.(way);
      else if (e.key === ' ' && !e.repeat && !(e.target instanceof HTMLButtonElement)) {
        touch.down?.(middle);
        touch.up?.(middle);
      }
    });
    addEventListener('keyup', (e) => {
      if (GLIDES[e.key] === gliding) glide(0);
      const lane = LANES[e.key.toLowerCase()] ?? LANES[e.key];
      if (lane !== undefined) touch.lane?.(lane, false);
    });
    addEventListener('blur', () => {
      glide(0);
    });
  }
}
