import type { Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';

export const WIDE = 7;
export const TALL = 8;

export interface Planted {
  readonly word: string;
  readonly row: number;
  readonly col: number;
  readonly down: boolean;
}

interface Spot extends Planted {
  readonly crosses: number;
  readonly area: number;
}

const key = (row: number, col: number): string => `${row},${col}`;

export class Bed {
  readonly words: Planted[] = [];
  private readonly letters = new Map<string, string>();
  private top = 0;
  private left = 0;
  private bottom = 0;
  private right = 0;

  constructor(first: string) {
    this.plant({ word: first, row: 0, col: 0, down: false });
  }

  add(word: string, random: Rng): boolean {
    let best: Spot | null = null;
    let score = -Infinity;
    for (const spot of this.spots(word)) {
      const value = spot.crosses * 12 - spot.area + random() * 10;
      if (value > score) {
        best = spot;
        score = value;
      }
    }
    if (best) this.plant(best);
    return best !== null;
  }

  text(): string {
    return this.words.map((w) => `${w.word}${w.row - this.top}${w.col - this.left}${w.down ? 'd' : 'a'}`).join(' ');
  }

  private plant(planted: Planted): void {
    const { word, row, col, down } = planted;
    this.words.push(planted);
    Array.from(word, (ch, i) => {
      const r = down ? row + i : row;
      const c = down ? col : col + i;
      this.letters.set(key(r, c), ch);
      this.top = Math.min(this.top, r);
      this.left = Math.min(this.left, c);
      this.bottom = Math.max(this.bottom, r);
      this.right = Math.max(this.right, c);
    });
  }

  private spots(word: string): Spot[] {
    const out: Spot[] = [];
    for (const old of this.words) {
      const down = !old.down;
      for (let i = 0; i < old.word.length; i++)
        for (let j = 0; j < word.length; j++) {
          if (word[j] !== old.word[i]) continue;
          const row = down ? old.row - j : old.row + i;
          const col = down ? old.col + i : old.col - j;
          const spot = this.spot({ word, row, col, down });
          if (spot) out.push(spot);
        }
    }
    return out;
  }

  private spot(p: Planted): Spot | null {
    const { word, row, col, down } = p;
    const n = word.length;
    const [dr, dc] = down ? [1, 0] : [0, 1];
    const tall = Math.max(this.bottom, row + dr * (n - 1)) - Math.min(this.top, row) + 1;
    const wide = Math.max(this.right, col + dc * (n - 1)) - Math.min(this.left, col) + 1;
    if (tall > TALL || wide > WIDE) return null;
    const taken = (r: number, c: number): boolean => this.letters.has(key(r, c));
    if (taken(row - dr, col - dc) || taken(row + dr * n, col + dc * n)) return null;
    let crosses = 0;
    for (let i = 0; i < n; i++) {
      const r = row + dr * i;
      const c = col + dc * i;
      const there = this.letters.get(key(r, c));
      if (there === undefined) {
        if (taken(r - dc, c - dr) || taken(r + dc, c + dr)) return null;
      } else if (there !== at(Array.from(word), i) || this.runs(r, c, down)) return null;
      else crosses++;
    }
    return crosses && crosses < n ? { ...p, crosses, area: wide + tall } : null;
  }

  private runs(row: number, col: number, down: boolean): boolean {
    return this.words.some(
      (w) =>
        w.down === down &&
        (down
          ? w.col === col && row >= w.row && row < w.row + w.word.length
          : w.row === row && col >= w.col && col < w.col + w.word.length),
    );
  }
}
