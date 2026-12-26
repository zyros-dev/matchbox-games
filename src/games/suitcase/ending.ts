/** The end of a level: the lid comes down, the clasps snap and the label goes on. */
import type { Frame } from '../../components/frame.ts';
import { land } from '../../feel/motion.ts';
import { sound, tone } from '../../feel/sound.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { calmMotion } from '../../lib/util.ts';
import type { View } from './layout.ts';
import { trip } from './levels.ts';
import { drawLid } from './scene.ts';
import { click, rustle } from './sounds.ts';

/** `still` draws it already shut, after the screen changed size. */
export function addLid(board: HTMLElement, view: View, n: number, still: boolean): void {
  const e = document.createElement('div');
  e.className = `sc-lid${still ? ' still' : ''}`;
  e.style.left = `${view.shell.x}px`;
  e.style.top = `${view.shell.y}px`;
  e.innerHTML = drawLid(view, n);
  board.append(e);
  if (still) for (const x of e.querySelectorAll('.sc-clasp, .sc-label')) x.classList.add('snapped', 'on');
}

/** Play it, then win. `current` turns false when another level has started. */
export function close(frame: Frame, board: HTMLElement, view: View, n: number, current: () => boolean): void {
  const later = (ms: number, act: () => void): void => {
    window.setTimeout(
      () => {
        if (current()) act();
      },
      calmMotion() ? 0 : ms,
    );
  };
  const part = (sel: string): HTMLElement | null => frame.stage.querySelector<HTMLElement>(sel);
  const clasp = (k: number): void => {
    const c = frame.stage.querySelectorAll<SVGElement>('.sc-clasp')[k];
    if (!c) return;
    c.classList.add('snapped');
    click();
    const b = c.getBoundingClientRect();
    frame.sparks.burst({ x: b.x + b.width / 2, y: b.y + b.height / 2, count: 9, colors: EMBERS, speed: 190 });
  };
  later(280, () => {
    board.classList.add('closing');
    addLid(board, view, n, false);
    rustle();
  });
  later(760, () => {
    tone({ from: 190, to: 80, length: 0.16, loud: 0.22 });
    const lid = part('.sc-lid');
    if (lid) land(lid);
  });
  later(880, () => {
    clasp(0);
  });
  later(1040, () => {
    clasp(1);
  });
  later(1220, () => {
    part('.sc-label')?.classList.add('on');
    sound.place();
  });
  later(1500, () => {
    frame.win(`Ready for ${trip(n).city}.`);
  });
}
