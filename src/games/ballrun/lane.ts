export const HALF = 2.25;
export const BALL = 0.42;
export const EDGE_X = HALF - BALL;
export const HIT = BALL * 0.75;
export const HOLE_GRACE = 0.1;

export type Span = readonly [from: number, to: number];

export interface Thing {
  kind: 'none' | 'block' | 'hole';
  x: number;
  from: number;
  half: number;
}

export const OPEN: readonly Span[] = [[-EDGE_X, EDGE_X]];

export const reachOf = (thing: Thing): number => thing.half + (thing.kind === 'block' ? HIT : -HOLE_GRACE);

export function safeSpans(things: readonly Thing[], slack: number): readonly Span[] {
  let spans = OPEN;
  for (const thing of things) {
    if (thing.kind === 'none') continue;
    const low = thing.x - reachOf(thing) - slack;
    const high = thing.x + reachOf(thing) + slack;
    spans = spans.flatMap(([from, to]): Span[] => {
      const left: Span = [from, Math.min(to, low)];
      const right: Span = [Math.max(from, high), to];
      return [left, right].filter(([a, b]) => b >= a);
    });
  }
  return spans;
}

export function nearest(spans: readonly Span[], x: number): number {
  let best = x;
  let far = Infinity;
  for (const [from, to] of spans) {
    const inside = Math.min(to, Math.max(from, x));
    if (Math.abs(inside - x) >= far) continue;
    far = Math.abs(inside - x);
    best = inside;
  }
  return best;
}

export function worstMove(before: readonly Span[], after: readonly Span[]): number {
  const middles = after.slice(1).map(([from], i) => (from + (after[i]?.[1] ?? from)) / 2);
  let worst = 0;
  for (const [from, to] of before)
    for (const x of [from, to, ...middles.filter((m) => m > from && m < to)])
      worst = Math.max(worst, Math.abs(nearest(after, x) - x));
  return worst;
}
