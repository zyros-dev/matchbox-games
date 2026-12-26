import type { Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { around, candleOf, startOf, type Level } from './rules.ts';

const GAMES = 30;
const PATIENCE = 700;
const HABIT = 0.55;

export class CarefulPlayer {
  private readonly near: readonly (readonly number[])[];
  private readonly used: Uint8Array;
  private readonly queue: Int16Array;
  private readonly seen: Uint8Array;
  private readonly open: number;
  private readonly candle: number;
  private readonly start: number;
  private placed = 0;
  private steps = 0;

  constructor(level: Level) {
    this.near = around(level.w, level.h, level.b);
    this.used = new Uint8Array(this.near.length);
    this.seen = new Uint8Array(this.near.length);
    this.queue = new Int16Array(this.near.length);
    this.open = level.path.length;
    this.candle = candleOf(level) ?? -1;
    this.start = startOf(level);
  }

  wasted(random: Rng): number {
    let total = 0;
    for (let k = 0; k < GAMES; k++) total += this.play(random);
    return total / GAMES;
  }

  private play(random: Rng): number {
    this.used.fill(0);
    this.used[this.start] = 1;
    this.placed = 1;
    this.steps = 0;
    const done = this.go(this.start, random);
    return done ? this.steps - (this.open - 1) : PATIENCE;
  }

  private go(head: number, random: Rng): boolean {
    if (this.placed === this.open) return true;
    for (const next of this.order(head, random)) {
      if (this.steps >= PATIENCE) return false;
      this.used[next] = 1;
      this.placed++;
      if (this.looksFine(next)) {
        this.steps++;
        if (this.go(next, random)) return true;
      }
      this.used[next] = 0;
      this.placed--;
    }
    return false;
  }

  private order(head: number, random: Rng): number[] {
    const last = this.placed === this.open - 1;
    const list = random.shuffle(at(this.near, head).filter((n) => this.used[n] !== 1 && (n !== this.candle || last)));
    return random() < HABIT ? list.sort((a, b) => this.exits(a) - this.exits(b)) : list;
  }

  private exits(cell: number): number {
    let out = 0;
    for (const n of at(this.near, cell)) if (this.used[n] !== 1) out++;
    return out;
  }

  private looksFine(head: number): boolean {
    const rest = this.open - this.placed;
    if (rest === 0) return true;
    this.seen.fill(0);
    this.seen[head] = 1;
    this.queue[0] = head;
    let size = 1;
    let ends = this.candle >= 0 ? 1 : 0;
    for (let i = 0; i < size; i++) {
      const cell = this.queue[i] ?? 0;
      let exits = 0;
      for (const n of at(this.near, cell)) {
        if (this.used[n] === 1 && n !== head) continue;
        exits++;
        if (this.seen[n] === 1) continue;
        this.seen[n] = 1;
        this.queue[size++] = n;
      }
      if (cell !== head && cell !== this.candle && exits < 2) ends++;
    }
    return size === rest + 1 && ends <= 1;
  }
}

export function rating(level: Level, random: Rng): number {
  const wasted = new CarefulPlayer(level).wasted(random);
  return Math.round(Math.log2(1 + wasted / 2) * 0.85 * 1000) / 1000 + level.path.length / 56;
}
