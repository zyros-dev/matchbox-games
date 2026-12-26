/** One finger on the board: where it lands, where it goes and how it leaves. Points are relative to the stage. */
export interface Hand {
  /** Returns false when the touch is not taken. */
  readonly down: (x: number, y: number) => boolean;
  /** The finger went from one point to another. */
  readonly move: (from: readonly [number, number], to: readonly [number, number]) => void;
  /** `tap` is false when the system took the finger away. */
  readonly up: (tap: boolean) => void;
}

/** Returns a function that forgets the finger, for when the board is replaced. */
export function listen(stage: HTMLElement, hand: Hand): () => void {
  let finger: number | null = null;
  let last: [number, number] = [0, 0];
  const point = (e: PointerEvent): [number, number] => {
    const box = stage.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || finger !== null) return;
    e.preventDefault();
    const to = point(e);
    if (!hand.down(...to)) return;
    finger = e.pointerId;
    last = to;
    try {
      stage.setPointerCapture(finger);
    } catch {
      // The finger has already left.
    }
  });
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerId !== finger) return;
    const to = point(e);
    hand.move(last, to);
    last = to;
  });
  const up =
    (tap: boolean) =>
    (e: PointerEvent): void => {
      if (e.pointerId !== finger) return;
      finger = null;
      hand.up(tap);
    };
  stage.addEventListener('pointerup', up(true));
  stage.addEventListener('pointercancel', up(false));
  return () => {
    finger = null;
  };
}
