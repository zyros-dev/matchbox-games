/** The saved position: the same fields as the first version wrote. */
import { isRecord } from '../../lib/util.ts';
import type { Key, Night } from './night.ts';
import { keysOf, placesOf, rowOf, type Held } from './rules.ts';

export interface State {
  /** Where each handed-out name is. */
  a: Held;
  /** Earlier positions, for undo. */
  h: Held[];
  /** How often the bell was rung. */
  r: number;
  /** Statements crossed out. */
  u: number[];
  /** The hint has shown the false statement. */
  f: boolean;
}

export const fresh = (): State => ({ a: {}, h: [], r: 0, u: [], f: false });

const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

function held(v: unknown, night: Night): Held | null {
  if (!isRecord(v)) return null;
  const keys: readonly string[] = keysOf(night);
  const taken = new Set<string>();
  const out: Held = {};
  for (const [name, place] of Object.entries(v)) {
    if (!keys.includes(name) || !isCount(place) || place >= placesOf(night)) return null;
    const k = name as Key;
    const spot = `${rowOf(night, k)}:${place}`;
    if (taken.has(spot)) return null;
    taken.add(spot);
    out[k] = place;
  }
  return out;
}

/** A checked position, or null to start the night again. */
export function read(v: unknown, night: Night): State | null {
  if (!isRecord(v)) return null;
  const a = held(v['a'], night);
  const past: unknown = v['h'] ?? [];
  const rings = v['r'] ?? 0;
  const used: unknown = v['u'] ?? [];
  const lie = v['f'] ?? false;
  if (!a || !Array.isArray(past) || !isCount(rings) || !Array.isArray(used) || typeof lie !== 'boolean') return null;
  const h = past.map((p: unknown) => held(p, night)).filter((p) => p !== null);
  if (h.length !== past.length) return null;
  const u = used.filter((i): i is number => isCount(i) && i < night.say.length);
  if (u.length !== used.length) return null;
  return { a, h, r: rings, u, f: lie };
}
