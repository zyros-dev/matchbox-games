import { at } from '../../lib/util.ts';
import { walled, type Level, type Paths } from './rules.ts';

const UNKNOWN = 0;
const ON = 1;
const OFF = 2;
const NODES = 4000;

interface Edge {
  readonly a: number;
  readonly b: number;
}

export interface Answer {
  readonly count: number;
  readonly sure: boolean;
  readonly found: readonly Uint8Array[];
}

export class Solver {
  readonly edges: readonly Edge[];
  readonly state: Int16Array;
  private readonly cells: number;
  private readonly level: Level;
  private readonly around: readonly (readonly number[])[];
  private readonly need: Uint8Array;
  private readonly on: number;
  private readonly unknown: number;
  private readonly mate: number;
  private readonly color: number;
  private readonly trail: number[] = [];
  private readonly queue: number[] = [];
  private readonly seen: Uint8Array;
  private readonly stack: Int16Array;
  private readonly ends: Uint8Array;
  steps = 0;

  constructor(level: Level) {
    const { size, dots } = level;
    const cells = size * size;
    const edges: Edge[] = [];
    const around: number[][] = Array.from({ length: cells }, () => []);
    for (let a = 0; a < cells; a++)
      for (const b of [a % size < size - 1 ? a + 1 : -1, a + size < cells ? a + size : -1]) {
        if (b < 0 || walled(level, a, b)) continue;
        at(around, a).push(edges.length);
        at(around, b).push(edges.length);
        edges.push({ a, b });
      }
    this.level = level;
    this.cells = cells;
    this.edges = edges;
    this.around = around;
    this.on = edges.length;
    this.unknown = this.on + cells;
    this.mate = this.unknown + cells;
    this.color = this.mate + cells;
    this.state = new Int16Array(this.color + cells);
    this.need = new Uint8Array(cells).fill(2);
    this.seen = new Uint8Array(cells);
    this.stack = new Int16Array(cells);
    this.ends = new Uint8Array(dots.length);
    for (let c = 0; c < cells; c++) {
      this.state[this.unknown + c] = at(around, c).length;
      this.state[this.mate + c] = c;
      this.state[this.color + c] = -1;
    }
    dots.forEach((pair, color) => {
      for (const c of pair) {
        this.need[c] = 1;
        this.state[this.color + c] = color;
      }
    });
  }

  get mark(): number {
    return this.trail.length;
  }

  undo(mark: number): void {
    const { trail, state } = this;
    while (trail.length > mark) {
      const old = trail.pop() ?? 0;
      state[trail.pop() ?? 0] = old;
    }
    this.queue.length = 0;
  }

  start(): boolean {
    for (let c = 0; c < this.cells; c++) this.queue.push(c);
    return this.settle();
  }

  decide(edge: number, on: boolean): boolean {
    this.steps = 0;
    return (on ? this.join(edge) : this.shut(edge)) && this.settle();
  }

  solved(): boolean {
    for (let c = 0; c < this.cells; c++) if (this.read(this.on + c) < (this.need[c] ?? 0)) return false;
    return true;
  }

  possible(): boolean {
    const { seen, stack, ends, cells } = this;
    seen.fill(0);
    for (let from = 0; from < cells; from++) {
      if (seen[from] === 1 || !this.wanting(from)) continue;
      ends.fill(0);
      let top = 0;
      let colored = 0;
      stack[top++] = from;
      seen[from] = 1;
      while (top) {
        const c = stack[--top] ?? 0;
        const color = this.read(this.color + c);
        if (color >= 0) {
          ends[color] = (ends[color] ?? 0) + 1;
          colored++;
        }
        for (const e of at(this.around, c)) {
          if (this.state[e] !== UNKNOWN) continue;
          const d = this.other(e, c);
          if (seen[d] === 1 || !this.wanting(d)) continue;
          seen[d] = 1;
          stack[top++] = d;
        }
      }
      if (!colored) return false;
      for (const n of ends) if (n === 1) return false;
    }
    return true;
  }

  count(limit = 2): Answer {
    const found: Uint8Array[] = [];
    let nodes = 0;
    const search = (): void => {
      if (found.length >= limit || ++nodes > NODES || !this.possible()) return;
      const edge = this.branch();
      if (edge < 0) {
        found.push(Uint8Array.from(this.state.subarray(0, this.edges.length)));
        return;
      }
      for (const on of [true, false]) {
        const mark = this.mark;
        if (this.decide(edge, on)) search();
        this.undo(mark);
      }
    };
    const mark = this.mark;
    if (this.start()) search();
    this.undo(mark);
    return { count: found.length, sure: nodes <= NODES || found.length >= limit, found };
  }

  paths(on: Uint8Array): Paths {
    return this.level.dots.map(([from]) => {
      const path = [from];
      let before = -1;
      let here = from;
      for (;;) {
        const e = at(this.around, here).find((k) => on[k] === ON && this.other(k, here) !== before);
        if (e === undefined) return path;
        before = here;
        here = this.other(e, here);
        path.push(here);
      }
    });
  }

  private read(i: number): number {
    return this.state[i] ?? 0;
  }

  private write(i: number, v: number): void {
    this.trail.push(i, this.state[i] ?? 0);
    this.state[i] = v;
  }

  private other(edge: number, cell: number): number {
    const { a, b } = at(this.edges, edge);
    return a === cell ? b : a;
  }

  private wanting(c: number): boolean {
    return this.read(this.on + c) < (this.need[c] ?? 0);
  }

  private clash(a: number, b: number): boolean {
    if (this.read(this.mate + a) === b) return true;
    const x = this.read(this.color + a);
    const y = this.read(this.color + b);
    return x >= 0 && y >= 0 && x !== y;
  }

  private join(edge: number): boolean {
    if (this.state[edge] !== UNKNOWN) return this.state[edge] === ON;
    const { a, b } = at(this.edges, edge);
    if (!this.wanting(a) || !this.wanting(b) || this.clash(a, b)) return false;
    const endA = this.read(this.mate + a);
    const endB = this.read(this.mate + b);
    const color = Math.max(this.read(this.color + a), this.read(this.color + b));
    this.steps++;
    this.write(edge, ON);
    for (const c of [a, b]) {
      this.write(this.on + c, this.read(this.on + c) + 1);
      this.write(this.unknown + c, this.read(this.unknown + c) - 1);
    }
    this.write(this.mate + endA, endB);
    this.write(this.mate + endB, endA);
    this.write(this.color + endA, color);
    this.write(this.color + endB, color);
    this.queue.push(a, b, endA, endB);
    return true;
  }

  private shut(edge: number): boolean {
    if (this.state[edge] !== UNKNOWN) return this.state[edge] === OFF;
    const { a, b } = at(this.edges, edge);
    this.write(edge, OFF);
    this.write(this.unknown + a, this.read(this.unknown + a) - 1);
    this.write(this.unknown + b, this.read(this.unknown + b) - 1);
    this.queue.push(a, b);
    return true;
  }

  private settle(): boolean {
    const { queue } = this;
    while (queue.length) if (!this.look(queue.pop() ?? 0)) return false;
    return true;
  }

  private look(c: number): boolean {
    if (this.read(this.unknown + c) === 0) return this.read(this.on + c) === this.need[c];
    const around = at(this.around, c);
    for (const e of around) {
      if (this.state[e] !== UNKNOWN) continue;
      const d = this.other(e, c);
      if (!this.wanting(c) || !this.wanting(d) || this.clash(c, d)) this.shut(e);
    }
    const left = (this.need[c] ?? 0) - this.read(this.on + c);
    const free = this.read(this.unknown + c);
    if (free < left) return false;
    if (left === 0 || free > left) return true;
    for (const e of around) if (this.state[e] === UNKNOWN && !this.join(e)) return false;
    return true;
  }

  private branch(): number {
    let best = -1;
    let score = Infinity;
    for (let c = 0; c < this.cells; c++) {
      if (!this.wanting(c)) continue;
      const free = this.read(this.unknown + c) - (this.need[c] ?? 0) + this.read(this.on + c);
      const s = free * 2 + (this.read(this.color + c) >= 0 ? 0 : 1);
      if (s >= score) continue;
      score = s;
      best = c;
    }
    if (best < 0) return -1;
    return at(this.around, best).find((e) => this.state[e] === UNKNOWN) ?? -1;
  }
}

export function solution(level: Level): Paths | null {
  const solver = new Solver(level);
  const [first] = solver.count(1).found;
  return first ? solver.paths(first) : null;
}
