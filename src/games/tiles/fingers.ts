import type { Point } from '../../components/pad.ts';

export interface Extra {
  readonly down: (at: Point, finger: number) => void;
  readonly up: (finger: number) => void;
}

export function extraFingers(area: HTMLElement, extra: Extra): void {
  let first: number | null = null;
  area.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (first === null) {
      first = e.pointerId;
      return;
    }
    area.setPointerCapture(e.pointerId);
    const box = area.getBoundingClientRect();
    extra.down({ x: e.clientX - box.x, y: e.clientY - box.y }, e.pointerId);
  });
  const lift = (e: PointerEvent): void => {
    if (e.pointerId === first) first = null;
    else extra.up(e.pointerId);
  };
  area.addEventListener('pointerup', lift);
  area.addEventListener('pointercancel', lift);
}
