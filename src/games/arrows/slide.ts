import { at, calmMotion } from '../../lib/util.ts';
import { angle } from './art.ts';
import { along, CELL, pathOf, type Line } from './geometry.ts';

interface Parts {
  readonly strokes: readonly SVGPathElement[];
  readonly head: SVGGElement;
  readonly length: number;
}

export class Slides {
  private readonly running = new Set<number>();

  stop(): void {
    for (const frame of this.running) cancelAnimationFrame(frame);
    this.running.clear();
  }

  leave(arrow: SVGGElement, line: Line): void {
    const far = line.ahead + CELL;
    const parts = this.parts(arrow, line, far);
    if (calmMotion()) {
      arrow.remove();
      return;
    }
    const whole = far + parts.length;
    const time = 260 + whole * 0.45;
    this.run(
      time,
      (part) => {
        this.place(parts, line, whole * part * part * (1.6 - 0.6 * part));
      },
      () => {
        arrow.remove();
      },
    );
  }

  bump(arrow: SVGGElement, line: Line, gap: number, hit: () => void, done: () => void): void {
    if (calmMotion()) {
      hit();
      done();
      return;
    }
    const far = gap * CELL + CELL * 0.3;
    const parts = this.parts(arrow, line, far);
    const go = 110 + far * 0.35;
    const back = 240;
    let touched = false;
    this.run(
      go + back,
      (part) => {
        const t = part * (go + back);
        if (t >= go && !touched) {
          touched = true;
          hit();
        }
        const rest = 1 - (t - go) / back;
        this.place(parts, line, far * (t < go ? (t / go) ** 2 : rest * rest));
      },
      done,
    );
  }

  private parts(arrow: SVGGElement, line: Line, far: number): Parts {
    const strokes = [...arrow.querySelectorAll('path')].filter((p) => !p.closest('.head'));
    const head = arrow.querySelector<SVGGElement>('.head');
    const first = at(strokes, 0);
    const length = first.getTotalLength();
    const d = `${pathOf(line.points)}L${along(line.head, line.toward, far).join(' ')}`;
    for (const stroke of strokes) {
      stroke.setAttribute('d', d);
      stroke.style.strokeDasharray = `${length} 100000`;
    }
    if (!head) throw new Error('An arrow without a head');
    return { strokes, head, length };
  }

  private place({ strokes, head }: Parts, line: Line, moved: number): void {
    for (const stroke of strokes) stroke.style.strokeDashoffset = `${-moved}`;
    const [x, y] = along(line.head, line.toward, moved);
    head.setAttribute('transform', `translate(${x} ${y}) rotate(${angle(line)})`);
  }

  private run(time: number, step: (part: number) => void, done: () => void): void {
    let start = 0;
    let frame = 0;
    const next = (now: number): void => {
      start ||= now;
      this.running.delete(frame);
      const part = Math.min(1, (now - start) / time);
      step(part);
      if (part < 1) {
        frame = requestAnimationFrame(next);
        this.running.add(frame);
      } else done();
    };
    frame = requestAnimationFrame(next);
    this.running.add(frame);
  }
}
