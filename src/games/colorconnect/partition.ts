import { at } from '../../lib/util.ts';
import type { Rng } from '../../lib/rng.ts';

const SHORTEST = 3;

export class Partition {
  readonly lines: number[][];
  private readonly size: number;
  private readonly random: Rng;
  private readonly around: readonly (readonly number[])[];
  private readonly owner: Int8Array;

  constructor(size: number, random: Rng) {
    this.size = size;
    this.random = random;
    this.around = Array.from({ length: size * size }, (_, c) =>
      [c - size, c + size, c % size ? c - 1 : -1, c % size < size - 1 ? c + 1 : -1].filter(
        (d) => d >= 0 && d < size * size,
      ),
    );
    const turned = random() < 0.5;
    this.lines = Array.from({ length: size }, (_, row) =>
      Array.from({ length: size }, (_cell, k) => (turned ? k * size + row : row * size + k)),
    );
    this.owner = new Int8Array(size * size);
    this.own();
  }

  stir(moves: number, least: number, most: number, near: readonly number[] = []): void {
    const cells = this.size * this.size;
    for (let done = 0, tries = 0; done < moves && tries < moves * 40; tries++) {
      const cell = near.length ? this.random.pick(near) : this.random.int(cells);
      if (this.move(cell, least, most)) done++;
    }
  }

  private own(): void {
    this.lines.forEach((line, i) => {
      for (const c of line) this.owner[c] = i;
    });
  }

  private simple(line: readonly number[]): boolean {
    for (let i = 0; i < line.length; i++) {
      const near = at(this.around, line[i] ?? 0);
      for (let j = i + 2; j < line.length; j++) if (near.includes(line[j] ?? 0)) return false;
    }
    return true;
  }

  private put(a: number, first: number[], b: number, second: number[] | null): boolean {
    if (first.length < SHORTEST || !this.simple(first)) return false;
    if (second && (second.length < SHORTEST || !this.simple(second))) return false;
    this.lines[a] = first;
    if (second) this.lines[b] = second;
    else this.lines.splice(b, 1);
    this.own();
    return true;
  }

  private move(cell: number, least: number, most: number): boolean {
    const i = this.owner[cell] ?? 0;
    const own = at(this.lines, i);
    if (own.length >= SHORTEST * 2 && this.lines.length < most && this.random() < 0.15) return this.split(i);
    if (own[0] !== cell && own.at(-1) !== cell) return false;
    const next = this.random.pick(at(this.around, cell));
    const j = this.owner[next] ?? 0;
    if (i === j) return false;
    const from = own.at(-1) === cell ? own : [...own].reverse();
    const other = at(this.lines, j);
    const k = other.indexOf(next);
    const end = k === 0 || k === other.length - 1;
    if (end && this.lines.length > least && this.random() < 0.25) {
      const rest = k === 0 ? other : [...other].reverse();
      return this.put(i, [...from, ...rest], j, null);
    }
    const flip = this.random() < 0.5;
    const taken = flip ? other.slice(0, k + 1).reverse() : other.slice(k);
    const left = flip ? other.slice(k + 1) : other.slice(0, k);
    if (!left.length) return this.lines.length > least && this.put(i, [...from, ...taken], j, null);
    return this.put(i, [...from, ...taken], j, left);
  }

  private split(i: number): boolean {
    const line = at(this.lines, i);
    const k = SHORTEST + this.random.int(line.length - SHORTEST * 2 + 1);
    this.lines.push(line.slice(k));
    this.lines[i] = line.slice(0, k);
    this.own();
    return true;
  }
}
