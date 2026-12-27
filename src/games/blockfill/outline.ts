import { at } from '../../lib/util.ts';

export type Point = readonly [number, number];

export interface Loop {
  readonly corners: readonly Point[];
  readonly hole: boolean;
}

export interface Frame {
  readonly left: number;
  readonly top: number;
  readonly cell: number;
}

interface Edge {
  readonly from: Point;
  readonly to: Point;
}

const turn = (a: Point, b: Point): number => a[0] * b[1] - a[1] * b[0];

const heading = (from: Point, to: Point): Point => [Math.sign(to[0] - from[0]), Math.sign(to[1] - from[1])];

function edgesOf(cells: readonly Point[]): Edge[] {
  const filled = new Set(cells.map(String));
  return cells.flatMap(([x, y]) => {
    const sides: readonly (readonly [Point, Point, Point])[] = [
      [
        [x, y - 1],
        [x, y],
        [x + 1, y],
      ],
      [
        [x + 1, y],
        [x + 1, y],
        [x + 1, y + 1],
      ],
      [
        [x, y + 1],
        [x + 1, y + 1],
        [x, y + 1],
      ],
      [
        [x - 1, y],
        [x, y + 1],
        [x, y],
      ],
    ];
    return sides.filter(([beside]) => !filled.has(String(beside))).map(([, from, to]) => ({ from, to }));
  });
}

function following(open: readonly Edge[], last: Edge): number {
  const way = heading(last.from, last.to);
  let best = -1;
  let sharpest = -Infinity;
  open.forEach((edge, i) => {
    if (String(edge.from) !== String(last.to)) return;
    const bend = turn(way, heading(edge.from, edge.to));
    if (bend > sharpest) {
      best = i;
      sharpest = bend;
    }
  });
  return best;
}

function corners(chain: readonly Edge[]): Point[] {
  return chain.flatMap((edge, i) => {
    const before = at(chain, (i + chain.length - 1) % chain.length);
    return turn(heading(before.from, before.to), heading(edge.from, edge.to)) ? [edge.from] : [];
  });
}

function area(points: readonly Point[]): number {
  return points.reduce((sum, p, i) => sum + turn(p, at(points, (i + 1) % points.length)), 0);
}

export function outline(cells: readonly Point[]): Loop[] {
  const open = edgesOf(cells);
  const loops: Loop[] = [];
  for (let first = open.pop(); first; first = open.pop()) {
    const chain = [first];
    for (let i = following(open, first); i >= 0; i = following(open, at(chain, chain.length - 1)))
      chain.push(...open.splice(i, 1));
    const points = corners(chain);
    loops.push({ corners: points, hole: area(points) < 0 });
  }
  return loops;
}

function padded(points: readonly Point[], { left, top, cell }: Frame, pad: number): Point[] {
  return points.map((p, i) => {
    const into = heading(at(points, (i + points.length - 1) % points.length), p);
    const out = heading(p, at(points, (i + 1) % points.length));
    return [left + p[0] * cell + (into[1] + out[1]) * pad, top + p[1] * cell - (into[0] + out[0]) * pad];
  });
}

export function rounded(points: readonly Point[], frame: Frame, pad: number, radius: number): string {
  const line = padded(points, frame, pad);
  const parts = line.map(([x, y], i) => {
    const before = at(line, (i + line.length - 1) % line.length);
    const after = at(line, (i + 1) % line.length);
    const r = Math.min(
      radius,
      Math.hypot(x - before[0], y - before[1]) / 2,
      Math.hypot(x - after[0], y - after[1]) / 2,
    );
    const [ax, ay] = heading(before, [x, y]);
    const [bx, by] = heading([x, y], after);
    return `${i ? 'L' : 'M'}${x - ax * r} ${y - ay * r}Q${x} ${y} ${x + bx * r} ${y + by * r}`;
  });
  return `${parts.join('')}Z`;
}
