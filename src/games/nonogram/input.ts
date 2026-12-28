export interface Painter {
  readonly cell: (x: number, y: number, clamp: boolean) => number | null;
  readonly width: () => number;
  readonly begin: (i: number, other: boolean) => boolean;
  readonly aim: (i: number | null) => void;
  readonly over: (i: number) => void;
  readonly end: () => void;
}

const OTHER = 2;

export function listen(stage: HTMLElement, painter: Painter): () => void {
  let pointer: number | null = null;
  let start = 0;
  let axis: 'row' | 'column' | null = null;

  const along = (i: number): number => {
    const w = painter.width();
    const column = i % w;
    const row = Math.floor(i / w);
    const dx = Math.abs(column - (start % w));
    const dy = Math.abs(row - Math.floor(start / w));
    if (i === start) axis = null;
    else axis ??= dx >= dy ? 'row' : 'column';
    if (axis === 'row') return start - (start % w) + column;
    if (axis === 'column') return row * w + (start % w);
    return start;
  };

  stage.addEventListener('pointerdown', (e) => {
    if (pointer !== null || (e.button !== 0 && e.button !== OTHER)) return;
    const i = painter.cell(e.clientX, e.clientY, false);
    if (i === null || !painter.begin(i, e.button === OTHER)) return;
    pointer = e.pointerId;
    start = i;
    axis = null;
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') painter.aim(painter.cell(e.clientX, e.clientY, pointer !== null));
    if (e.pointerId !== pointer) return;
    const i = painter.cell(e.clientX, e.clientY, true);
    if (i !== null) painter.over(along(i));
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    stage.addEventListener(type, (e) => {
      if (e.pointerId !== pointer) return;
      pointer = null;
      painter.end();
    });

  stage.addEventListener('pointerleave', () => {
    painter.aim(null);
  });
  stage.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });

  return () => {
    pointer = null;
  };
}
