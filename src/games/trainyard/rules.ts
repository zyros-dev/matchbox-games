import { at } from '../../lib/util.ts';
import { LEVELS } from './levels.ts';

export type Kind = 'h' | 'f' | 'H' | 'F' | 'k' | 'j';

export interface Switch {
  readonly id: number;
  readonly kind: Kind;
  readonly row: number;
  readonly lane: number;
  readonly dirs: readonly [number, number];
  mate: number | null;
}

export type Cell = { readonly dir: number } | { readonly sw: Switch } | null;

export interface Yard {
  readonly start: number;
  readonly grid: readonly (readonly Cell[])[];
  readonly ends: string;
  readonly train: string;
  readonly loose: boolean;
  readonly switches: readonly Switch[];
}

export type Bits = number[];

export interface Route {
  readonly lanes: number[];
  readonly passed: Switch[];
  readonly end: string;
}

export const flips = (s: Switch): boolean => s.kind === 'f' || s.kind === 'F' || s.kind === 'j';
export const bolted = (s: Switch): boolean => s.kind === 'F' || s.kind === 'H';

const DIR: Readonly<Record<string, number>> = { '<': -1, '|': 0, '>': 1 };
const isKind = (c: string): c is Kind => c.length === 1 && 'hfHFkj'.includes(c);
const dir = (c: string | undefined): number => {
  const d = DIR[c ?? ''];
  if (d === undefined) throw new Error(`Not a direction: ${String(c)}`);
  return d;
};

export function parse(level: number): Yard {
  const [start = '', rows = '', ends = '', train = '', loose] = at(LEVELS, level - 1).split(' ');
  const switches: Switch[] = [];
  const grid = rows.split('/').map((row, r) => {
    let open: Switch | null = null;
    return row.split(',').map((c, lane): Cell => {
      if (!c) return null;
      if (c.length === 1) return { dir: dir(c) };
      const kind = c.charAt(0);
      if (!isKind(kind)) throw new Error(`Not a switch: ${c}`);
      const s: Switch = { id: switches.length, kind, row: r, lane, dirs: [dir(c[1]), dir(c[2])], mate: null };
      switches.push(s);
      if (kind === 'j' || kind === 'k') {
        if (open) {
          s.mate = open.id;
          open.mate = s.id;
        } else open = s;
      }
      return { sw: s };
    });
  });
  return { start: Number(start), grid, ends, train, loose: loose === 'loose', switches };
}

export function turn(bits: Bits, s: Switch): void {
  bits[s.id] = at(bits, s.id) ^ 1;
  if (s.mate !== null) bits[s.mate] = at(bits, s.mate) ^ 1;
}

export function simulate(yard: Yard, from: Readonly<Bits>, count: number): Route[] {
  const bits = from.slice();
  return Array.from({ length: count }, () => {
    let lane = yard.start;
    const lanes = [lane];
    const passed: Switch[] = [];
    for (const row of yard.grid) {
      const cell = row[lane];
      if (!cell) throw new Error('The track ends in the middle of the yard');
      if ('sw' in cell) {
        lane += at(cell.sw.dirs, at(bits, cell.sw.id));
        if (flips(cell.sw)) {
          turn(bits, cell.sw);
          passed.push(cell.sw);
        }
      } else lane += cell.dir;
      lanes.push(lane);
    }
    return { lanes, passed, end: yard.ends.charAt(lane) };
  });
}

export const freshBits = (yard: Yard): Bits => yard.switches.map(() => 0);
export const freshOrder = (yard: Yard): number[] => Array.from(yard.train).map((_, i) => i);
export const carriages = (yard: Yard, order: readonly number[]): string =>
  order.map((i) => yard.train.charAt(i)).join('');

export function arrives(yard: Yard, bits: Readonly<Bits>, order: readonly number[]): boolean {
  const want = carriages(yard, order);
  return simulate(yard, bits, want.length).every((r, i) => r.end === want[i]);
}
