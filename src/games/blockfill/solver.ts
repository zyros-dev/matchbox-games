import type { Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { around, candleOf, type Level } from './rules.ts';

export interface Answer {
  readonly path: readonly number[] | null;
  readonly sure: boolean;
}

export class Solver {
  private readonly near: readonly (readonly number[])[];
  private readonly shade: Uint8Array;
  private readonly used: Uint8Array;
  private readonly found: Int16Array;
  private readonly low: Int16Array;
  private readonly open: number;
  private readonly candle: number;
  private readonly path: number[] = [];
  private readonly left = [0, 0];
  private clock = 0;
  private steps = 0;
  private faults = 0;
  private readonly random: Rng | null;

  constructor(level: Level, random: Rng | null = null) {
    this.random = random;
    this.near = around(level.w, level.h, level.b);
    this.shade = Uint8Array.from(this.near, (_, i) => ((i % level.w) + Math.floor(i / level.w)) % 2);
    this.used = new Uint8Array(this.near.length);
    this.found = new Int16Array(this.near.length);
    this.low = new Int16Array(this.near.length);
    this.open = level.path.length;
    this.candle = candleOf(level) ?? -1;
  }

  solve(line: readonly number[], budget: number): Answer {
    this.used.fill(0);
    this.path.length = 0;
    this.left.fill(0);
    this.near.forEach((list, i) => {
      if (list.length) this.count(i, 1);
    });
    for (const cell of line) this.enter(cell);
    this.steps = budget;
    const solved = this.fits() && this.search();
    return { path: solved ? [...this.path] : null, sure: solved || this.steps > 0 };
  }

  private count(cell: number, by: number): void {
    const shade = this.shade[cell] ?? 0;
    this.left[shade] = (this.left[shade] ?? 0) + by;
  }

  private enter(cell: number): void {
    this.used[cell] = 1;
    this.path.push(cell);
    this.count(cell, -1);
  }

  private leave(): void {
    const cell = this.path.pop() ?? 0;
    this.used[cell] = 0;
    this.count(cell, 1);
  }

  private search(): boolean {
    if (this.path.length === this.open) return true;
    const head = at(this.path, this.path.length - 1);
    for (const next of this.choices(head)) {
      if (this.steps-- <= 0) return false;
      this.enter(next);
      if (this.fits() && this.search()) return true;
      this.leave();
    }
    return false;
  }

  private choices(head: number): number[] {
    const last = this.path.length === this.open - 1;
    const free = at(this.near, head).filter((n) => this.used[n] !== 1 && (n !== this.candle || last));
    const mixed = this.random ? this.random.shuffle(free) : free;
    return mixed.sort((a, b) => this.exits(a) - this.exits(b));
  }

  private exits(cell: number): number {
    let out = 0;
    for (const n of at(this.near, cell)) if (this.used[n] !== 1) out++;
    return out;
  }

  private fits(): boolean {
    const rest = this.open - this.path.length;
    if (rest === 0) return true;
    const head = at(this.path, this.path.length - 1);
    const mine = this.shade[head] ?? 0;
    if (this.left[1 - mine] !== Math.ceil(rest / 2)) return false;
    if (this.candle >= 0 && (this.shade[this.candle] === mine) !== (rest % 2 === 0)) return false;
    this.found.fill(0);
    this.clock = 0;
    this.faults = 0;
    this.walk(head, head);
    return this.faults === 0 && this.clock === rest + 1;
  }

  private walk(cell: number, root: number): number {
    const born = ++this.clock;
    this.found[cell] = born;
    this.low[cell] = born;
    let hard = 0;
    let children = 0;
    let holds = cell === this.candle;
    for (const n of at(this.near, cell)) {
      if (this.used[n] === 1 && n !== root) continue;
      const seen = this.found[n] ?? 0;
      if (seen > 0) {
        this.low[cell] = Math.min(this.low[cell] ?? born, seen);
        continue;
      }
      children++;
      const inner = this.walk(n, root);
      const low = this.low[n] ?? born;
      this.low[cell] = Math.min(this.low[cell] ?? born, low);
      const parted = cell !== root && low >= born;
      if (parted && this.candle >= 0 && !(inner & 2)) this.faults++;
      if (parted || inner & 1) hard++;
      holds ||= (inner & 2) !== 0;
    }
    if (hard > 1 || (cell === root && children > 1)) this.faults++;
    return (hard ? 1 : 0) | (holds ? 2 : 0);
  }
}
