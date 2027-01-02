import { at } from '../../lib/util.ts';

export type Dir = 'N' | 'E' | 'S' | 'W';
export type VehicleLen = 1 | 2 | 3;

export interface Vehicle {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly len: VehicleLen;
  readonly dir: Dir;
  readonly color: number;
}

export interface Level {
  readonly w: number;
  readonly h: number;
  readonly bays: number;
  readonly walls: readonly number[];
  readonly vehicles: readonly Vehicle[];
  readonly queue: readonly number[];
}

export interface Parked {
  readonly id: number;
  readonly bay: number;
  readonly color: number;
  readonly cap: number;
  readonly filled: number;
}

export interface Snapshot {
  readonly gone: readonly number[];
  readonly bays: readonly Parked[];
  readonly next: number;
}

export interface BoardEvent {
  readonly id: number;
  readonly bay: number;
  readonly color: number;
  readonly seat: number;
  readonly cap: number;
  readonly departed: boolean;
}

export type Block =
  | { readonly kind: 'wall'; readonly cell: number }
  | { readonly kind: 'car'; readonly id: number; readonly cell: number };

export interface SendResult {
  readonly snapshot: Snapshot;
  readonly bay: number;
  readonly events: readonly BoardEvent[];
  readonly won: boolean;
  readonly lost: boolean;
}

const STEP: Record<Dir, readonly [number, number]> = {
  N: [0, -1],
  E: [1, 0],
  S: [0, 1],
  W: [-1, 0],
};

export const DIR_ANGLE: Record<Dir, number> = {
  E: 0,
  S: 90,
  W: 180,
  N: 270,
};

export const isHorizontal = (dir: Dir): boolean => dir === 'E' || dir === 'W';

export const capacityOf = (len: VehicleLen): number => len * 2;

export const stepOf = (dir: Dir): readonly [number, number] => STEP[dir];

export function cellsOf(L: Pick<Level, 'w'>, v: Pick<Vehicle, 'x' | 'y' | 'len' | 'dir'>): number[] {
  const flat = isHorizontal(v.dir);
  const cells: number[] = [];
  for (let k = 0; k < v.len; k++) {
    const cx = v.x + (flat ? k : 0);
    const cy = v.y + (flat ? 0 : k);
    cells.push(cy * L.w + cx);
  }
  return cells;
}

export function sizeOf(v: Pick<Vehicle, 'len' | 'dir'>): readonly [number, number] {
  return isHorizontal(v.dir) ? [v.len, 1] : [1, v.len];
}

export function fresh(): Snapshot {
  return { gone: [], bays: [], next: 0 };
}

export function occupied(L: Level, gone: ReadonlySet<number>): Map<number, number> {
  const map = new Map<number, number>();
  for (const v of L.vehicles) {
    if (gone.has(v.id)) continue;
    for (const c of cellsOf(L, v)) map.set(c, v.id);
  }
  return map;
}

export function blocker(L: Level, gone: ReadonlySet<number>, id: number): Block | null {
  const v = L.vehicles[id];
  if (!v || gone.has(id)) return null;
  const wallSet = new Set(L.walls);
  const occ = occupied(L, gone);
  const [dx, dy] = STEP[v.dir];
  let cx = v.dir === 'E' ? v.x + v.len : v.dir === 'W' ? v.x - 1 : v.x;
  let cy = v.dir === 'S' ? v.y + v.len : v.dir === 'N' ? v.y - 1 : v.y;
  while (cx >= 0 && cy >= 0 && cx < L.w && cy < L.h) {
    const cell = cy * L.w + cx;
    if (wallSet.has(cell)) return { kind: 'wall', cell };
    const hit = occ.get(cell);
    if (hit !== undefined) return { kind: 'car', id: hit, cell };
    cx += dx;
    cy += dy;
  }
  return null;
}

export function isFree(L: Level, gone: ReadonlySet<number>, id: number): boolean {
  return !gone.has(id) && blocker(L, gone, id) === null;
}

export function freeIds(L: Level, gone: ReadonlySet<number>): number[] {
  const out: number[] = [];
  for (const v of L.vehicles) {
    if (isFree(L, gone, v.id)) out.push(v.id);
  }
  return out;
}

export function firstOpenBay(L: Level, bays: readonly Parked[]): number {
  const used = new Set(bays.map((b) => b.bay));
  for (let i = 0; i < L.bays; i++) {
    if (!used.has(i)) return i;
  }
  return -1;
}

function bestMatch(bays: readonly Parked[], want: number): number {
  let best = -1;
  let bestFill = -1;
  for (let i = 0; i < bays.length; i++) {
    const p = at(bays, i);
    if (p.color === want && p.filled < p.cap && p.filled > bestFill) {
      best = i;
      bestFill = p.filled;
    }
  }
  return best;
}

export function canBoard(L: Level, bays: readonly Parked[], next: number): boolean {
  if (next >= L.queue.length) return false;
  return bestMatch(bays, at(L.queue, next)) >= 0;
}

export function isWon(L: Level, snap: Snapshot): boolean {
  return snap.next >= L.queue.length && snap.gone.length >= L.vehicles.length && snap.bays.length === 0;
}

export function isLost(L: Level, snap: Snapshot): boolean {
  return !isWon(L, snap) && snap.bays.length >= L.bays && !canBoard(L, snap.bays, snap.next);
}

export function sendVehicle(L: Level, snap: Snapshot, id: number): SendResult | null {
  const v = L.vehicles[id];
  if (!v) return null;
  const goneSet = new Set(snap.gone);
  if (goneSet.has(id) || blocker(L, goneSet, id) !== null) return null;
  const bay = firstOpenBay(L, snap.bays);
  if (bay < 0) return null;
  const nextGone = [...snap.gone, id].sort((a, b) => a - b);
  let bays: Parked[] = [...snap.bays, { id: v.id, bay, color: v.color, cap: capacityOf(v.len), filled: 0 }];
  let next = snap.next;
  const events: BoardEvent[] = [];
  while (next < L.queue.length) {
    const want = at(L.queue, next);
    const idx = bestMatch(bays, want);
    if (idx < 0) break;
    const p = at(bays, idx);
    const filled = p.filled + 1;
    const departed = filled >= p.cap;
    events.push({ id: p.id, bay: p.bay, color: p.color, seat: filled - 1, cap: p.cap, departed });
    if (departed) bays = bays.filter((_, k) => k !== idx);
    else bays = bays.map((item, k) => (k === idx ? { ...item, filled } : item));
    next++;
  }
  const snapshot: Snapshot = { gone: nextGone, bays, next };
  return { snapshot, bay, events, won: isWon(L, snapshot), lost: isLost(L, snapshot) };
}

export function progressOf(L: Level, snap: Snapshot): number {
  return L.queue.length === 0 ? 1 : snap.next / L.queue.length;
}

export function writeLevel(L: Level): string {
  const walls = L.walls.join(',');
  const cars = L.vehicles.map((v) => `${v.x}.${v.y}.${v.len}.${v.dir}.${v.color}`).join(',');
  const queue = L.queue.join(',');
  return `${L.w}x${L.h}:${L.bays}|${walls}|${cars}|${queue}`;
}

const isDir = (s: string): s is Dir => s === 'N' || s === 'E' || s === 'S' || s === 'W';
const isLen = (n: number): n is VehicleLen => n === 1 || n === 2 || n === 3;

export function parseLevel(raw: string): Level {
  const parts = raw.split('|');
  if (parts.length !== 4) throw new Error('Bad level format');
  const head = at(parts, 0).split(':');
  const dims = at(head, 0).split('x');
  const w = Number(at(dims, 0));
  const h = Number(at(dims, 1));
  const bays = Number(at(head, 1));
  const walls = at(parts, 1) === '' ? [] : at(parts, 1).split(',').map(Number);
  const vehicles: Vehicle[] =
    at(parts, 2) === ''
      ? []
      : at(parts, 2)
          .split(',')
          .map((token, id) => {
            const fields = token.split('.');
            const len = Number(at(fields, 2));
            const dir = at(fields, 3);
            if (!isLen(len) || !isDir(dir)) throw new Error('Bad vehicle entry');
            return {
              id,
              x: Number(at(fields, 0)),
              y: Number(at(fields, 1)),
              len,
              dir,
              color: Number(at(fields, 4)),
            };
          });
  const queue = at(parts, 3) === '' ? [] : at(parts, 3).split(',').map(Number);
  return { w, h, bays, walls, vehicles, queue };
}

export function sameSnapshot(a: Snapshot, b: Snapshot): boolean {
  if (a.next !== b.next || a.gone.length !== b.gone.length || a.bays.length !== b.bays.length) return false;
  for (let i = 0; i < a.gone.length; i++) if (a.gone[i] !== b.gone[i]) return false;
  for (let i = 0; i < a.bays.length; i++) {
    const pa = at(a.bays, i);
    const pb = at(b.bays, i);
    if (pa.id !== pb.id || pa.bay !== pb.bay || pa.filled !== pb.filled) return false;
  }
  return true;
}
