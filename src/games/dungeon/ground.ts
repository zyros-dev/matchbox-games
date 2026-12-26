import { at } from '../../lib/util.ts';
import type { Kind, Room } from './rules.ts';

const g = (list: ArrayLike<number>, i: number): number => list[i] ?? 0;

export class Ground {
  readonly n: number;
  readonly kinds: readonly Kind[];
  readonly side: Int8Array;
  readonly corner: Int8Array;
  readonly wall: readonly boolean[];
  readonly pit: readonly boolean[];
  private readonly walk: (Uint8Array | undefined)[] = [];
  private readonly fly: (Uint8Array | undefined)[] = [];
  private readonly w: number;
  private readonly lines = new Map<number, readonly number[] | null>();
  private readonly around: readonly (readonly number[])[];

  constructor(room: Room) {
    this.n = room.n;
    this.w = room.w;
    this.kinds = room.kinds;
    this.wall = room.wall;
    this.pit = room.pit;
    this.side = Int8Array.from(room.side.flat());
    this.corner = Int8Array.from(room.corner.flat());
    this.around = room.wall.map((_, h) => [h, ...at(room.corner, h).filter((j) => this.open(j))]);
  }

  open(j: number): boolean {
    return j >= 0 && this.wall[j] === false;
  }

  private distances(h: number, flies: boolean): Uint8Array {
    const d = new Uint8Array(this.n).fill(99);
    const queue = [h];
    d[h] = 0;
    const reach = (near: Int8Array, from: number, far: number): void => {
      for (let k = 0; k < 4; k++) {
        const j = g(near, from * 4 + k);
        if (this.open(j) && d[j] === 99 && (flies || !this.pit[j])) {
          d[j] = far;
          queue.push(j);
        }
      }
    };
    if (flies) reach(this.side, h, 1);
    for (let k = 0; k < queue.length; k++) {
      const from = at(queue, k);
      reach(flies ? this.corner : this.side, from, g(d, from) + 1);
    }
    return d;
  }

  private line(i: number, h: number): readonly number[] | null {
    const key = i * this.n + h;
    let found = this.lines.get(key);
    if (found !== undefined) return found;
    found = null;
    for (let d = 0; d < 4 && !found; d++) {
      const line: number[] = [];
      let see = false;
      for (let j = g(this.side, i * 4 + d); this.open(j); j = g(this.side, j * 4 + d)) {
        line.push(j);
        if (j === h) see = true;
      }
      if (see) found = line;
    }
    this.lines.set(key, found);
    return found;
  }

  strike(kind: Kind, i: number, h: number): readonly number[] | null {
    if (kind === 'w') return at(this.around, h);
    if (kind === 'a') return this.line(i, h);
    const near = kind === 'b' ? this.corner : this.side;
    for (let d = 0; d < 4; d++)
      if (g(near, i * 4 + d) === h) {
        if (kind !== 't') return [h];
        const sides = [g(this.side, h * 4 + ((d + 1) % 4)), g(this.side, h * 4 + ((d + 3) % 4))];
        return [h, ...sides.filter((j) => this.open(j))];
      }
    return null;
  }

  step(kind: Kind, i: number, h: number, free: (j: number) => boolean): number {
    const flies = kind === 'b';
    const dist = ((flies ? this.fly : this.walk)[h] ??= this.distances(h, flies));
    const near = flies ? this.corner : this.side;
    const col = (j: number): number => j % this.w;
    const row = (j: number): number => (j / this.w) | 0;
    let to = -1;
    let best = -1;
    for (let d = 0; d < 4; d++) {
      const j = g(near, i * 4 + d);
      if (!this.open(j) || (this.pit[j] && !flies) || g(dist, j) >= g(dist, i) || j === h || !free(j)) continue;
      const straight = flies
        ? 99 - Math.abs(col(j) - col(h)) - Math.abs(row(j) - row(h))
        : col(j) === col(i)
          ? Math.abs(row(i) - row(h)) + 0.5
          : Math.abs(col(i) - col(h));
      if (straight > best) {
        best = straight;
        to = j;
      }
    }
    return to;
  }
}
