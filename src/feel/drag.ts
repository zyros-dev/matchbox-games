export interface Finger {
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
}

export interface Release {
  readonly moved: boolean;
  readonly lifted: boolean;
}

export interface Hand<T> {
  readonly grab: (target: Element, finger: Finger) => T | null;
  readonly lift?: (held: T) => boolean;
  readonly move: (held: T, finger: Finger) => void;
  readonly drop: (held: T, finger: Finger, release: Release) => void;
}

interface Grip<T> {
  readonly held: T;
  readonly pointer: number;
  readonly x: number;
  readonly y: number;
  moved: boolean;
}

const SLOP = 8;

export class Drag<T> {
  private readonly hand: Hand<T>;
  private grip: Grip<T> | null = null;

  constructor(area: HTMLElement, hand: Hand<T>) {
    this.hand = hand;
    area.addEventListener('pointerdown', (e) => {
      if (this.grip || e.button !== 0 || !(e.target instanceof Element)) return;
      const held = hand.grab(e.target, { x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
      if (held === null) return;
      this.grip = { held, pointer: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      area.setPointerCapture(e.pointerId);
    });
    area.addEventListener('pointermove', (e) => {
      this.move(e);
    });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      area.addEventListener(end, (e) => {
        this.release(e);
      });
  }

  get held(): T | null {
    return this.grip?.held ?? null;
  }

  forget(): void {
    this.grip = null;
  }

  private move(e: PointerEvent): void {
    const { grip, hand } = this;
    if (grip?.pointer !== e.pointerId) return;
    const finger = this.finger(e, grip);
    if (!grip.moved) {
      if (Math.hypot(finger.dx, finger.dy) < SLOP || hand.lift?.(grip.held) === false) return;
      grip.moved = true;
    }
    hand.move(grip.held, finger);
  }

  private release(e: PointerEvent): void {
    const { grip } = this;
    if (grip?.pointer !== e.pointerId) return;
    this.grip = null;
    this.hand.drop(grip.held, this.finger(e, grip), { moved: grip.moved, lifted: e.type === 'pointerup' });
  }

  private finger(e: PointerEvent, from: Grip<T>): Finger {
    return { x: e.clientX, y: e.clientY, dx: e.clientX - from.x, dy: e.clientY - from.y };
  }
}
