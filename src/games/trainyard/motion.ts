/** Where the carriages are during a run: along the siding, round the loop, then down the yard. */
import { at } from '../../lib/util.ts';
import type { Layout } from './layout.ts';
import type { Route } from './rules.ts';

export interface Spot {
  readonly x: number;
  readonly y: number;
  /** Heading in degrees. */
  readonly deg: number;
  /** How far the roof leans out in a bend, in pixels. */
  readonly lean: number;
  /** It has gone into its station. */
  readonly inside: boolean;
}

/** Pixels in the time of one row, before the first switch. */
export const cruise = (g: Layout): number => Math.max(g.gapAlong * 2.2, g.gapCar);

const turned = (from: number, to: number): number => ((to - from + 540) % 360) - 180;
const limit = (deg: number): number => Math.max(-30, Math.min(30, deg));

/** `t` counts rows of track since the start. `lead` is the path of `g.lead`. */
export function whereAt(g: Layout, lead: SVGPathElement, routes: readonly Route[], depth: number, t: number): Spot[] {
  const length = lead.getTotalLength();
  const wait = length / cruise(g);
  const point = (s: number): DOMPoint => lead.getPointAtLength(Math.min(length, Math.max(0, s)));
  const heading = (s: number): number => {
    const a = point(s - 1);
    const b = point(s + 1);
    return Math.atan2(b.y - a.y, b.x - a.x) * 57.3;
  };
  return routes.map((route, i): Spot => {
    const k = t - wait - i;
    if (k < 0) {
      // Still on the siding or in the loop.
      const d = length - Math.min(-k * cruise(g), length + i * g.gapCar);
      if (d <= 0) {
        const [x, y] = g.siding(-d);
        return { x, y, deg: g.wide ? -90 : 180, lean: 0, inside: false };
      }
      const p = point(d);
      const lean = limit(turned(heading(d - 6), heading(d + 6))) * g.unit * 0.0044;
      return { x: p.x, y: p.y, deg: heading(d), lean, inside: false };
    }
    const r = Math.min(Math.floor(k), depth - 1);
    const from = at(route.lanes, r);
    const to = at(route.lanes, r + 1);
    const part = Math.min(k - r, 1);
    const [x, y, deg] = g.onEdge(r, from, to, part);
    const ahead = g.onEdge(r, from, to, Math.min(1, part + 0.12))[2];
    const behind = g.onEdge(r, from, to, Math.max(0, part - 0.12))[2];
    return { x, y, deg, lean: limit(turned(behind, ahead)) * g.unit * 0.0066, inside: k >= depth };
  });
}
