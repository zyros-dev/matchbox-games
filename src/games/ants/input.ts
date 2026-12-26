export interface Hand {
  readonly down: (x: number, y: number) => boolean;
  readonly move: (from: readonly [number, number], to: readonly [number, number]) => void;
  readonly up: (tap: boolean) => void;
}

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
    } catch {}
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
