const g = (list: ArrayLike<number>, i: number): number => list[i] ?? 0;

export interface Puzzle {
  readonly moves: number;
  readonly low: number;
  readonly high: number;
  readonly weight: number;
  open: (low: number, high: number) => void;
  follow: (move: number) => boolean;
  solved: (low: number, high: number) => boolean;
}

export interface Limits {
  readonly depth: number;
  readonly states: number;
  readonly untilSolved?: boolean;
}

export class Graph {
  size = 0;
  goal = -1;
  readonly first: Int32Array;
  readonly to: Int32Array;
  readonly move: Uint8Array;
  readonly weight: Uint8Array;
  readonly done: Uint8Array;
  readonly depth: Uint8Array;
  private readonly low: Int32Array;
  private readonly high: Int32Array;
  private readonly parent: Int32Array;
  private readonly by: Uint8Array;
  private readonly slots: Int32Array;
  private readonly shift: number;

  constructor(capacity: number, moves: number) {
    const bits = Math.ceil(Math.log2(capacity * 4)) + 1;
    this.shift = 32 - bits;
    this.slots = new Int32Array(1 << bits);
    this.low = new Int32Array(capacity);
    this.high = new Int32Array(capacity);
    this.depth = new Uint8Array(capacity);
    this.done = new Uint8Array(capacity);
    this.parent = new Int32Array(capacity);
    this.by = new Uint8Array(capacity);
    this.first = new Int32Array(capacity + 1);
    this.to = new Int32Array(capacity * moves);
    this.move = new Uint8Array(capacity * moves);
    this.weight = new Uint8Array(capacity * moves);
  }

  explore(puzzle: Puzzle, low: number, high: number, limits: Limits): boolean {
    this.slots.fill(0);
    this.size = 0;
    this.goal = -1;
    this.depth[0] = 0;
    this.add(puzzle, this.seek(low, high), low, high);
    let edges = 0;
    for (let i = 0; i < this.size; i++) {
      if (limits.untilSolved && this.goal >= 0) break;
      this.first[i] = edges;
      const depth = g(this.depth, i);
      if (depth >= limits.depth || this.done[i] === 1) continue;
      puzzle.open(g(this.low, i), g(this.high, i));
      for (let move = 0; move < puzzle.moves; move++) {
        if (!puzzle.follow(move)) continue;
        const slot = this.seek(puzzle.low, puzzle.high);
        let next = g(this.slots, slot) - 1;
        if (next < 0) {
          if (this.size >= limits.states) return false;
          next = this.size;
          this.depth[next] = depth + 1;
          this.parent[next] = i;
          this.by[next] = move;
          this.add(puzzle, slot, puzzle.low, puzzle.high);
        }
        this.to[edges] = next;
        this.move[edges] = move;
        this.weight[edges] = puzzle.weight;
        edges++;
      }
    }
    this.first[this.size] = edges;
    return true;
  }

  find(low: number, high: number): number {
    return g(this.slots, this.seek(low, high)) - 1;
  }

  path(to: number): number[] {
    const moves: number[] = [];
    for (let i = to; i > 0; i = g(this.parent, i)) moves.unshift(g(this.by, i));
    return moves;
  }

  stepsToSolved(): Int32Array {
    const before: number[][] = Array.from({ length: this.size }, () => []);
    for (let i = 0; i < this.size; i++)
      for (let e = g(this.first, i); e < g(this.first, i + 1); e++) before[g(this.to, e)]?.push(i);
    const steps = new Int32Array(this.size).fill(-1);
    const queue: number[] = [];
    for (let i = 0; i < this.size; i++)
      if (this.done[i] === 1) {
        steps[i] = 0;
        queue.push(i);
      }
    for (const to of queue)
      for (const i of before[to] ?? [])
        if (g(steps, i) < 0) {
          steps[i] = g(steps, to) + 1;
          queue.push(i);
        }
    return steps;
  }

  private add(puzzle: Puzzle, slot: number, low: number, high: number): void {
    const i = this.size++;
    this.slots[slot] = i + 1;
    this.low[i] = low;
    this.high[i] = high;
    this.done[i] = puzzle.solved(low, high) ? 1 : 0;
    if (this.done[i] && this.goal < 0) this.goal = i;
  }

  private seek(low: number, high: number): number {
    let slot = (Math.imul(low, 0x2c1b3c6d) ^ Math.imul(high + 1, 0x297a2d39)) >>> this.shift;
    for (let found = g(this.slots, slot); found > 0; found = g(this.slots, slot)) {
      if (this.low[found - 1] === low && this.high[found - 1] === high) break;
      slot = (slot + 1) % this.slots.length;
    }
    return slot;
  }
}
