/**
 * One gesture: a tap adds or removes a petal, a swipe plants the word when the finger lifts. A tap on the middle of the
 * flower tries the tapped letters. The finger is followed on the stage; the buttons over it are for keyboards.
 */
import { piece } from '../../components/piece.ts';
import * as art from './art.ts';
import type { Layout } from './layout.ts';

/** Buttons over the petals and the middle, for keyboards and screen readers. */
export function hits(box: Layout, letters: readonly string[]): string {
  const size = Math.max(44, art.wheelSize(box.S, letters.length).r * 1.7);
  const out = letters.map((ch, i) => {
    const [x, y] = art.petalAt(box.S, letters.length, i);
    return piece({
      label: `Letter ${ch}`,
      look: 'hit',
      data: { i },
      style: `left:${box.cx + x}px;top:${box.cy + y}px;width:${size}px;height:${size}px`,
      tick: false,
    });
  });
  const hub = box.S * 0.276;
  out.push(
    piece({
      label: 'Try the word',
      look: 'hit',
      data: { hub: 1 },
      style: `left:${box.cx}px;top:${box.cy}px;width:${hub}px;height:${hub}px`,
    }),
  );
  return out.join('');
}

export interface Gestures {
  readonly size: () => Layout;
  /** How many petals there are, and where the letter of one is. */
  readonly letters: () => number;
  readonly spot: (place: number) => readonly [number, number];
  readonly picked: () => readonly number[];
  readonly busy: () => boolean;
  readonly start: () => void;
  readonly pick: (place: number) => void;
  /** Keep only the first `length` picked letters. */
  readonly trim: (length: number) => void;
  readonly plant: () => void;
  /** The letter on a petal. */
  readonly letter: (place: number) => string;
  /** A touch away from the flower. */
  readonly square: (x: number, y: number) => void;
  /** Where the finger is while it holds the vine, or null when it lifts. Also redraws. */
  readonly finger: (point: readonly [number, number] | null) => void;
}

export function gestures(stage: HTMLElement, g: Gestures): void {
  let drag: { id: number; last: readonly [number, number]; swiping: boolean } | null = null;

  const place = (e: PointerEvent): [number, number] => {
    const b = stage.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  };
  const near = (x: number, y: number, reach: number): number => {
    let best = -1;
    let d = reach;
    for (let i = 0; i < g.letters(); i++) {
      const [a, b] = g.spot(i);
      const l = Math.hypot(a - x, b - y);
      if (l < d) {
        d = l;
        best = i;
      }
    }
    return best;
  };
  /**
   * While swiping, a petal counts on its letter and outward from there. A straight line between two petals passes
   * closer to the middle than that, so it never picks up the petal in between.
   */
  const over = (x: number, y: number): number => {
    const { S, cx, cy } = g.size();
    const close = near(x, y, S * 0.09);
    if (close >= 0) return close;
    const n = g.letters();
    const far = Math.hypot(x - cx, y - cy) / S;
    const turn = (Math.atan2(x - cx, cy - y) / Math.PI / 2) * n;
    const i = Math.round(turn);
    const inner = Math.max(0.2, (0.335 * (1 + Math.cos((Math.PI * 2) / n))) / 2);
    return far < inner || far > 0.62 || Math.abs(turn - i) > 0.42 ? -1 : (i + n) % n;
  };

  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || g.busy() || drag) return;
    g.start();
    const [x, y] = place(e);
    const { S, cx, cy } = g.size();
    if (Math.hypot(x - cx, y - cy) < S * 0.15) {
      if (g.picked().length) g.plant();
      return;
    }
    const i = near(x, y, S * 0.23);
    if (i < 0) {
      g.square(x, y);
      return;
    }
    const had = g.picked().indexOf(i);
    drag = { id: e.pointerId, last: [x, y], swiping: false };
    stage.setPointerCapture(e.pointerId);
    g.finger([x, y]);
    if (had < 0) g.pick(i);
    else g.trim(had);
  });

  stage.addEventListener('pointermove', (e) => {
    if (e.pointerId !== drag?.id) return;
    const [x, y] = place(e);
    const [lx, ly] = drag.last;
    // Fast swipes skip pixels, so check the points in between.
    const steps = Math.ceil(Math.hypot(x - lx, y - ly) / 6);
    for (let k = 1; k <= steps; k++) {
      const i = over(lx + ((x - lx) * k) / steps, ly + ((y - ly) * k) / steps);
      const picked = g.picked();
      if (i < 0 || i === picked.at(-1)) continue;
      if (i === picked.at(-2)) {
        g.trim(picked.length - 1); // sliding back takes a letter off
        drag.swiping = true;
      } else if (!picked.includes(i)) {
        g.pick(i);
        drag.swiping = true;
      }
    }
    drag.last = [x, y];
    g.finger([x, y]);
  });

  stage.addEventListener('pointerup', (e) => {
    if (e.pointerId !== drag?.id) return;
    const [x, y] = place(e);
    // A finger that stops a little short of the last petal still picks it.
    const i = near(x, y, g.size().S * 0.13);
    if (i >= 0 && !g.picked().includes(i) && g.picked().length) {
      g.pick(i);
      drag.swiping = true;
    }
    const { swiping } = drag;
    drag = null;
    g.finger(null);
    if (swiping) g.plant();
  });

  stage.addEventListener('pointercancel', (e) => {
    if (e.pointerId !== drag?.id) return;
    drag = null;
    g.finger(null);
    g.trim(0);
  });

  // Keyboards and screen readers press the buttons over the drawing.
  stage.addEventListener('click', (e) => {
    if (e.detail !== 0 || !(e.target instanceof HTMLButtonElement)) return;
    const { i, hub } = e.target.dataset;
    if (hub !== undefined) g.plant();
    else if (i !== undefined && !g.busy()) {
      const n = g.picked().indexOf(Number(i));
      if (n < 0) g.pick(Number(i));
      else g.trim(n);
    }
  });

  // A keyboard works too, but nothing needs it.
  addEventListener('keydown', (e) => {
    if (g.busy() || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.veil:not([hidden])')) return;
    if (e.key === 'Backspace') g.trim(Math.max(0, g.picked().length - 1));
    else if (e.key === 'Enter' && document.activeElement === document.body) g.plant();
    else if (/^[a-z]$/i.test(e.key)) {
      for (let i = 0; i < g.letters(); i++) {
        if (g.letter(i) !== e.key.toUpperCase() || g.picked().includes(i)) continue;
        g.pick(i);
        return;
      }
    }
  });
}
