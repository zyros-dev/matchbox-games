import { isRecord } from '../../lib/util.ts';
import { capacityOf, fresh, type Level, type Parked, type Snapshot } from './rules.ts';

export interface SavedState {
  readonly snap: Snapshot;
  readonly past: readonly Snapshot[];
}

function readParked(L: Level, v: unknown): Parked | null {
  if (!isRecord(v)) return null;
  const { id, bay, color, cap, filled } = v;
  if (
    typeof id !== 'number' ||
    typeof bay !== 'number' ||
    typeof color !== 'number' ||
    typeof cap !== 'number' ||
    typeof filled !== 'number'
  )
    return null;
  const vehicle = L.vehicles[id];
  if (!vehicle) return null;
  if (!Number.isInteger(bay) || bay < 0 || bay >= L.bays) return null;
  if (color !== vehicle.color || cap !== capacityOf(vehicle.len)) return null;
  if (!Number.isInteger(filled) || filled < 0 || filled >= cap) return null;
  return { id, bay, color, cap, filled };
}

function readSnapshot(L: Level, v: unknown): Snapshot | null {
  if (!isRecord(v)) return null;
  const { gone, bays, next } = v;
  if (!Array.isArray(gone) || !Array.isArray(bays) || typeof next !== 'number') return null;
  if (!Number.isInteger(next) || next < 0 || next > L.queue.length) return null;
  const cleanGone: number[] = [];
  const goneSet = new Set<number>();
  for (const item of gone) {
    if (typeof item !== 'number' || !Number.isInteger(item) || item < 0 || item >= L.vehicles.length) return null;
    if (goneSet.has(item)) return null;
    goneSet.add(item);
    cleanGone.push(item);
  }
  const cleanBays: Parked[] = [];
  const bayUsed = new Set<number>();
  const parkedIds = new Set<number>();
  if (bays.length > L.bays) return null;
  for (const item of bays) {
    const p = readParked(L, item);
    if (!p || bayUsed.has(p.bay) || parkedIds.has(p.id) || !goneSet.has(p.id)) return null;
    bayUsed.add(p.bay);
    parkedIds.add(p.id);
    cleanBays.push(p);
  }
  const goneCapacity = cleanGone.reduce((sum, id) => {
    const vehicle = L.vehicles[id];
    return sum + (vehicle ? capacityOf(vehicle.len) : 0);
  }, 0);
  const bayRemaining = cleanBays.reduce((sum, p) => sum + (p.cap - p.filled), 0);
  if (next !== goneCapacity - bayRemaining) return null;
  return { gone: cleanGone, bays: cleanBays, next };
}

export function read(L: Level, v: unknown): SavedState | null {
  if (!isRecord(v)) return null;
  const snap = readSnapshot(L, v['snap']);
  const pastRaw = v['past'];
  if (!snap || !Array.isArray(pastRaw)) return null;
  const past: Snapshot[] = [];
  for (const item of pastRaw) {
    const entry = readSnapshot(L, item);
    if (!entry) return null;
    past.push(entry);
  }
  return { snap, past };
}

export function emptyState(): SavedState {
  return { snap: fresh(), past: [] };
}
