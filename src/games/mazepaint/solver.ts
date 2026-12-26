import { at } from '../../lib/util.ts';
import { floorOf, type Dir, type Graph, type Maze, type Position } from './rules.ts';

interface Edge {
  readonly dir: Dir;
  readonly to: number;
  readonly lo: number;
  readonly hi: number;
}

interface State {
  readonly node: number;
  readonly lo: number;
  readonly hi: number;
  readonly dir: Dir;
  readonly before: State | null;
  score: number;
}

const WIDTH = 160;
const DEPTH = 160;

function ones(n: number): number {
  let v = n - ((n >>> 1) & 0x55555555);
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
  return Math.imul((v + (v >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
}

export class Solver {
  private readonly ids = new Map<number, number>();
  private readonly edges: Edge[][] = [];
  private readonly bits = new Map<number, number>();
  private readonly fullLo: number;
  private readonly fullHi: number;
  private readonly seen: Int32Array;
  private readonly queue: Int32Array;
  private readonly steps: Int32Array;
  private stamp = 0;

  constructor(maze: Maze, graph: Graph) {
    floorOf(maze).forEach((cell, i) => this.bits.set(cell, i));
    [this.fullLo, this.fullHi] = this.mask(this.bits.keys());
    for (const cell of graph.keys()) this.ids.set(cell, this.ids.size);
    for (const moves of graph.values())
      this.edges.push(
        moves.map((m) => {
          const [lo, hi] = this.mask(m.path);
          return { dir: m.dir, to: this.id(m.to), lo, hi };
        }),
      );
    this.seen = new Int32Array(graph.size);
    this.queue = new Int32Array(graph.size);
    this.steps = new Int32Array(graph.size);
  }

  solve(from: Position, width = WIDTH): Dir[] | null {
    return this.search(from, width) ?? this.search(from, width * 6);
  }

  private search(from: Position, width: number): Dir[] | null {
    const [lo, hi] = this.mask(from.painted);
    let layer: State[] = [{ node: this.id(from.at), lo, hi, dir: 0, before: null, score: 0 }];
    if (this.done(lo, hi)) return [];
    const known = new Set<string>();
    for (let depth = 0; depth < DEPTH && layer.length; depth++) {
      const next: State[] = [];
      for (const state of layer)
        for (const e of at(this.edges, state.node)) {
          const made = {
            node: e.to,
            lo: (state.lo | e.lo) >>> 0,
            hi: (state.hi | e.hi) >>> 0,
            dir: e.dir,
            before: state,
            score: 0,
          };
          if (this.done(made.lo, made.hi)) return trail(made);
          const key = `${made.node},${made.lo},${made.hi}`;
          if (known.has(key)) continue;
          known.add(key);
          made.score = (ones(made.lo) + ones(made.hi)) * 64 - this.reach(made.node, made.lo, made.hi);
          next.push(made);
        }
      layer = next.sort((a, b) => b.score - a.score).slice(0, width);
    }
    return null;
  }

  private id(cell: number): number {
    const id = this.ids.get(cell);
    if (id === undefined) throw new RangeError(`The ball cannot rest on ${cell}`);
    return id;
  }

  private mask(cells: Iterable<number>): [number, number] {
    let lo = 0;
    let hi = 0;
    for (const cell of cells) {
      const bit = this.bits.get(cell) ?? 0;
      if (bit < 32) lo |= 1 << bit;
      else hi |= 1 << (bit - 32);
    }
    return [lo >>> 0, hi >>> 0];
  }

  private done(lo: number, hi: number): boolean {
    return lo === this.fullLo && hi === this.fullHi;
  }

  private reach(node: number, lo: number, hi: number): number {
    const { seen, queue, steps, edges } = this;
    const stamp = ++this.stamp;
    seen[node] = stamp;
    steps[node] = 0;
    queue[0] = node;
    let end = 1;
    for (let k = 0; k < end; k++) {
      const here = queue[k] ?? 0;
      for (const e of edges[here] ?? []) {
        if (e.lo & ~lo || e.hi & ~hi) return Math.min(63, steps[here] ?? 0);
        if (seen[e.to] === stamp) continue;
        seen[e.to] = stamp;
        steps[e.to] = (steps[here] ?? 0) + 1;
        queue[end++] = e.to;
      }
    }
    return 63;
  }
}

function trail(last: State): Dir[] {
  const dirs: Dir[] = [];
  for (let s = last; s.before; s = s.before) dirs.push(s.dir);
  return dirs.reverse();
}
