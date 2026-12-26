/** Dragging, tapping and keys. A dragged vehicle stays exactly under the finger, along its own lane. */
import type { Frame } from '../../components/frame.ts';
import { feel } from '../../feel/feel.ts';
import { isKeyPress } from '../../feel/touch.ts';
import { at } from '../../lib/util.ts';
import { carAt, exits, range, SIZE, type Level } from './rules.ts';

interface Drag {
  readonly pointer: number;
  readonly x: number;
  readonly y: number;
  readonly cell: readonly [number, number];
  readonly car: number;
  readonly span: readonly [number, number];
  moved: boolean;
  /** How far the finger ever went, in pixels. */
  travel: number;
  /** Which end it is pressing against: -1, 1 or neither. */
  bumped: number;
  at: number;
}

export interface Board {
  readonly frame: () => Frame;
  readonly level: () => Level;
  readonly places: () => readonly number[];
  /** The box the vehicles stand in: six cells wide and high. */
  readonly layer: () => HTMLElement;
  readonly car: (i: number) => HTMLElement;
  /** Draw a vehicle at a place, which may be a fraction. */
  readonly put: (i: number, p: number) => void;
  readonly move: (i: number, to: number) => void;
  readonly tap: (i: number, cell: readonly [number, number]) => void;
  readonly knockInto: (i: number, side: number, span: readonly [number, number]) => void;
  readonly name: (i: number) => string;
  /** A drag has begun. */
  readonly started: () => void;
  /** Put every vehicle where it belongs. */
  readonly settle: () => void;
}

export interface Controls {
  readonly listen: (stage: HTMLElement) => void;
  /** Forget the finger, if one is down. */
  readonly cancel: () => void;
  readonly holds: (i: number) => boolean;
}

export function controls(board: Board): Controls {
  let drag: Drag | null = null;

  const cancel = (): void => {
    if (!drag) return;
    if (drag.car >= 0) board.car(drag.car).classList.remove('held', 'dragging');
    drag = null;
  };

  const down = (stage: HTMLElement, e: PointerEvent): void => {
    if (board.frame().over || drag || e.button !== 0) return;
    const L = board.level();
    const pos = board.places();
    const box = board.layer().getBoundingClientRect();
    const x = Math.floor(((e.clientX - box.x) / box.width) * SIZE);
    const y = Math.floor(((e.clientY - box.y) / box.height) * SIZE);
    const inside = x >= 0 && y >= 0 && x < SIZE && y < SIZE;
    const car = inside ? carAt(L, pos, y * SIZE + x) : -1;
    e.preventDefault();
    drag = {
      pointer: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      cell: inside ? [x, y] : [-1, -1],
      car,
      span: car < 0 ? [0, 0] : range(L, pos, car),
      moved: false,
      travel: 0,
      bumped: 0,
      at: car < 0 ? 0 : at(pos, car),
    };
    stage.setPointerCapture(e.pointerId);
    if (car >= 0) board.car(car).classList.add('held');
  };

  const drift = (e: PointerEvent): void => {
    const d = drag;
    if (d?.pointer !== e.pointerId || d.car < 0) return;
    const L = board.level();
    const i = d.car;
    const c = at(L.cars, i);
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.travel = Math.max(d.travel, Math.hypot(dx, dy));
    if (!d.moved) {
      if (d.travel < 5) return;
      d.moved = true;
      board.car(i).classList.add('dragging');
      board.started();
    }
    const cell = board.layer().getBoundingClientRect().width / SIZE;
    const want = at(board.places(), i) + (c.hor ? dx : dy) / cell;
    const [a, b] = d.span;
    // A free taxi can be pulled out through its gate.
    const lo = c.gate?.low && exits(L, i, a) ? a - 1.6 : a;
    const hi = c.gate && !c.gate.low && exits(L, i, b) ? b + 1.6 : b;
    const before = Math.round(d.at);
    d.at = Math.max(lo, Math.min(hi, want));
    if (Math.round(d.at) !== before) feel.over(); // one more square
    board.put(i, d.at);
    const side = want < lo - 0.07 ? -1 : want > hi + 0.07 ? 1 : 0;
    if (side && side !== d.bumped) {
      d.bumped = side;
      board.knockInto(i, side, d.span);
      if (a === b) board.frame().say(`${board.name(i)} has no room to move.`);
    } else if (!side && want > lo + 0.12 && want < hi - 0.12) d.bumped = 0;
  };

  const up = (e: PointerEvent): void => {
    const d = drag;
    if (d?.pointer !== e.pointerId) return;
    cancel();
    const p = d.car < 0 ? 0 : at(board.places(), d.car);
    const to = Math.round(d.at);
    // A finger that wobbled and came back was a tap.
    if (!d.moved || (d.travel < 14 && to === p)) board.tap(d.car, d.cell);
    else if (to === p) {
      feel.drop();
      board.settle();
    } else board.move(d.car, to);
  };

  /** For keyboards and screen readers. */
  const button = (e: Event): number | null => {
    const car = e.target instanceof Element ? e.target.closest<HTMLElement>('.car') : null;
    return car ? Number(car.dataset['i']) : null;
  };

  const listen = (stage: HTMLElement): void => {
    stage.addEventListener('pointerdown', (e) => {
      down(stage, e);
    });
    stage.addEventListener('pointermove', drift);
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', (e) => {
      if (drag?.pointer !== e.pointerId) return;
      cancel();
      board.settle();
    });
    // A quick flick must not swallow the next button tap.
    stage.addEventListener(
      'touchstart',
      (e) => {
        // a car's switch needs its touch, and stops the flick by itself
        if (!(e.target instanceof HTMLInputElement)) e.preventDefault();
      },
      { passive: false },
    );
    stage.addEventListener('click', (e) => {
      const i = button(e);
      if (i !== null && isKeyPress(e)) board.tap(i, [-1, -1]);
    });
    stage.addEventListener('keydown', (e) => {
      const i = button(e);
      if (i === null || board.frame().over) return;
      const keys = at(board.level().cars, i).hor ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
      const k = keys.indexOf(e.key);
      if (k < 0) return;
      e.preventDefault();
      board.move(i, at(board.places(), i) + (k ? 1 : -1));
    });
  };

  return { listen, cancel, holds: (i) => drag?.moved === true && drag.car === i };
}
