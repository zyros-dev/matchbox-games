/** Ants walking along the tunnels. */
import { at } from '../../lib/util.ts';
import { ant, LOADS } from './art.ts';
import type { Board, Point } from './board.ts';
import { wayTo, type Level, type Par } from './rules.ts';

export interface Walker {
  /** The points to pass, from the nest outward. */
  readonly way: readonly Point[];
  /** Milliseconds before it sets off. */
  readonly wait: number;
  /** Milliseconds for the whole walk. */
  readonly takes: number;
  /** Walk back again, carrying something of this color. */
  readonly load?: string;
}

/** Returns a function that stops the walk and clears the ants away. `done` is called once, when all have arrived. */
export function march(layer: Element, S: number, walkers: readonly Walker[], done: () => void): () => void {
  const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  group.innerHTML = walkers
    .map(
      (w) =>
        `<g opacity="0"><g>${ant()}</g>${w.load === undefined ? '' : `<g class="load" opacity="0"><circle cx="36" r="13" fill="${w.load}"/><circle cx="33" cy="-4" r="4" fill="#fff" opacity=".6"/></g>`}</g>`,
    )
    .join('');
  layer.append(group);
  const bodies = [...group.children];
  const legs = bodies.map((b) => [...b.querySelectorAll('.legs')]);
  let start = 0;
  let frame = 0;
  const stop = (): void => {
    cancelAnimationFrame(frame);
    group.remove();
  };
  const step = (now: number): void => {
    start ||= now;
    const t = now - start;
    if (walkers.every((w) => t >= w.wait + w.takes)) {
      stop();
      done();
      return;
    }
    walkers.forEach((w, j) => {
      const body = at(bodies, j);
      const k = Math.max(0, Math.min(1, (t - w.wait) / w.takes));
      const home = w.load !== undefined && k > 0.5;
      const len = w.way.length - 1;
      const s = (w.load === undefined ? k : home ? 2 - 2 * k : 2 * k) * len;
      const a = Math.min(len - 1, Math.floor(s));
      const [x1, y1] = at(w.way, a);
      const [x2, y2] = at(w.way, a + 1);
      const f = s - a;
      const turn = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI + (home ? 180 : 0);
      // Out on one side of the tunnel and home on the other.
      const side = (home ? -1 : 1) * 0.09;
      const x = x1 + (x2 - x1) * f - (y2 - y1) * side;
      const y = y1 + (y2 - y1) * f + (x2 - x1) * side;
      body.setAttribute('transform', `translate(${x} ${y}) rotate(${turn}) scale(${(S / 100) * 0.54})`);
      body.setAttribute('opacity', k === 0 || k === 1 ? '0' : '1');
      body.querySelector('.load')?.setAttribute('opacity', home ? '1' : '0');
      const swing = Math.sin(t / 28 + j * 2) * 9;
      at(legs, j).forEach((leg, side2) => {
        leg.setAttribute('transform', `rotate(${side2 ? -swing : swing})`);
      });
    });
    frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  return stop;
}

const points = (board: Board, L: Level, par: Par, goal: number): Point[] => wayTo(L, par, goal).map((i) => board.xy(i));

/** The last walk: three ants to every food, and back with a bite of it. */
export function homeward(board: Board, L: Level, par: Par): Walker[] {
  return L.foods.flatMap((goal, j) => {
    const way = points(board, L, par, goal);
    const load = at(LOADS, board.foodKind.get(goal) ?? 0);
    return [0, 1, 2].map((k) => ({ way, wait: 150 + k * 170 + j * 60, takes: 1500, load }));
  });
}

/** A few ants run out to food that was just reached. */
export function outward(board: Board, L: Level, par: Par, goal: number): Walker[] {
  const way = points(board, L, par, goal);
  const takes = Math.min(900, 110 * way.length + 200);
  return [0, 1, 2].map((k) => ({ way, wait: k * 130, takes }));
}
