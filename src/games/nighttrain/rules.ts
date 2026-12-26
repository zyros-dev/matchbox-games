/** What is allowed and what wins. Pure functions, no page. */
import { at } from '../../lib/util.ts';
import { ITEMS, PEOPLE, type Key, type Night, type Person, type Places } from './night.ts';

/** Where each handed-out person or thing is. Things still on the trolley are missing. */
export type Held = Partial<Record<Key, number>>;

export const isPerson = (k: Key): k is Person => (PEOPLE as readonly string[]).includes(k);

export const placesOf = (night: Night): number => night.on?.length ?? night.places?.length ?? at(night.rows, 0).length;

export const keysOf = (night: Night): Key[] => night.rows.flat();

export const rowOf = (night: Night, k: Key): number => night.rows.findIndex((r) => r.includes(k));

/** What of this row is at this place. */
export const thingAt = (night: Night, a: Held, row: number, place: number): Key | undefined =>
  at(night.rows, row).find((k) => a[k] === place);

/** The passenger at a place: already there, or handed out. */
export function personAt(night: Night, a: Held, place: number): Person | undefined {
  if (night.on) return night.on[place];
  for (let r = 0; r < night.rows.length; r++) {
    const k = thingAt(night, a, r, place);
    if (k && isPerson(k)) return k;
  }
  return undefined;
}

/** Put something at a place. What was there takes the old place, or goes back on the trolley. */
export function put(night: Night, a: Held, k: Key, place: number): Held {
  const from = a[k];
  const other = thingAt(night, a, rowOf(night, k), place);
  let next: Held = { ...a };
  if (other && other !== k) next = from === undefined ? without(next, other) : { ...next, [other]: from };
  next[k] = place;
  return next;
}

export function without(a: Held, k: Key): Held {
  return Object.fromEntries(Object.entries(a).filter(([key]) => key !== k));
}

/** How many places still miss something, counted once for each row. */
export function gaps(night: Night, a: Held): number {
  let left = 0;
  for (let r = 0; r < night.rows.length; r++)
    for (let s = 0; s < placesOf(night); s++) if (!thingAt(night, a, r, s)) left++;
  return left;
}

export const isFull = (night: Night, a: Held): boolean => gaps(night, a) === 0;

/** Every name with its place, NaN for the rest, as the statements read it. */
export function positions(night: Night, a: Held): Places {
  const p = Object.fromEntries([...PEOPLE, ...ITEMS].map((k) => [k, NaN])) as Places;
  for (const k of keysOf(night)) p[k] = a[k] ?? NaN;
  night.on?.forEach((who, i) => (p[who] = i));
  return p;
}

/** The statements that do not hold. */
export function falseLines(night: Night, a: Held): number[] {
  const p = positions(night, a);
  return night.say.map((line, i) => (line[2](p) ? -1 : i)).filter((i) => i >= 0);
}

export const isWon = (night: Night, a: Held): boolean =>
  isFull(night, a) && falseLines(night, a).length === (night.wrong ? 1 : 0);
