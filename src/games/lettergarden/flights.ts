/** Movement that is only this game's: letters flying to the bed, bees flying to the comb and the first finger. */
import { sound } from '../../feel/sound.ts';
import { buzz } from '../../feel/haptics.ts';
import { calmMotion } from '../../lib/util.ts';
import * as art from './art.ts';
import type { Layout } from './layout.ts';

type Point = readonly [number, number];

/** Time between two letters, and from take-off to landing. */
export const GAP = 90;
export const LANDS = 415;

const group = (): SVGGElement => document.createElementNS('http://www.w3.org/2000/svg', 'g');

/** Animate around the element's own middle. Does nothing when motion is turned down. */
export function move(
  e: Element,
  frames: Keyframe[],
  duration: number,
  more: KeyframeAnimationOptions = {},
): Animation | null {
  if (calmMotion()) return null;
  if (e instanceof SVGElement) {
    e.style.transformBox = 'fill-box';
    e.style.transformOrigin = '50% 50%';
  }
  return e.animate(frames, { duration, ...more });
}

/** A tile swells out of its square, hidden until then. */
export function swell(e: Element, delay: number): void {
  move(
    e,
    [
      { opacity: 0, scale: 0.3 },
      { opacity: 1, scale: 1.28, offset: 0.55 },
      { opacity: 1, scale: 1 },
    ],
    340,
    { delay, fill: 'backwards', easing: 'ease-out' },
  );
}

export interface Letter {
  readonly from: Point;
  readonly to: Point;
  /** The tile, drawn around 0,0. */
  readonly art: string;
}

/** Tiles hop from the petals to their squares, each with a note. Returns how long the last one takes. */
export function flyLetters(air: Element, letters: readonly Letter[], size: number): number {
  if (calmMotion()) return 0;
  letters.forEach(({ from: [sx, sy], to: [x, y], art: tile }, i) => {
    const ghost = group();
    ghost.setAttribute('transform', `translate(${x} ${y})`);
    const inner = group();
    inner.innerHTML = tile;
    ghost.append(inner);
    air.append(ghost);
    const flight = move(
      inner,
      [
        { translate: `${sx - x}px ${sy - y}px`, scale: size },
        { translate: `${(sx - x) * 0.45}px ${(sy - y) * 0.6 - 30}px`, scale: 1.5, offset: 0.5 },
        { translate: '0 0', scale: 1 },
      ],
      420,
      { delay: i * GAP, fill: 'both', easing: 'cubic-bezier(0.4, 0, 0.3, 1)' },
    );
    if (flight)
      flight.onfinish = () => {
        ghost.remove();
        sound.note(i + 2);
        buzz(8);
      };
  });
  return letters.length * GAP + LANDS;
}

/** A bee loops over the flower on its way to the comb. */
export function flyBee(air: Element, box: Layout, [x, y]: Point): void {
  if (calmMotion()) return;
  const bee = group();
  bee.innerHTML = art.bee(box.hex * 1.25);
  air.append(bee);
  const flight = bee.animate(
    [
      { translate: `${box.tagX}px ${box.tagY}px`, scale: 0.3 },
      { translate: `${box.cx - box.S * 0.3}px ${box.cy - box.S * 0.2}px`, scale: 1.3, offset: 0.3 },
      { translate: `${box.cx + box.S * 0.2}px ${box.cy - box.S * 0.34}px`, scale: 1.2, offset: 0.65 },
      { translate: `${x}px ${y}px`, scale: 0.55 },
    ],
    { duration: 600, easing: 'ease-in-out' },
  );
  flight.onfinish = () => {
    bee.remove();
  };
}

/** A fingertip that traces a word, again and again. */
export function showSwipe(air: Element, path: readonly Point[]): void {
  if (calmMotion()) return;
  air.innerHTML = '<circle class="finger" r="18"/>';
  const [a = '0 0', b = '0 0', c = '0 0'] = path.map(([x, y]) => `${x}px ${y}px`);
  air.firstElementChild?.animate(
    [
      { translate: a, opacity: 0 },
      { translate: a, opacity: 1, offset: 0.15 },
      { translate: b, offset: 0.45 },
      { translate: c, opacity: 1, offset: 0.75 },
      { translate: c, opacity: 0, offset: 0.85 },
      { translate: c, opacity: 0 },
    ],
    { duration: 2600, iterations: Infinity, easing: 'ease-in-out' },
  );
}
