import { at, isRecord } from '../../lib/util.ts';
import { cellsOf, GONE, SIZE, type Level, type Move, type Position } from './rules.ts';

const isWhole = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

const fits = (L: Level, i: number, p: unknown): p is number => {
  const c = L.cars[i];
  return c !== undefined && isWhole(p) && (p <= c.end || (p === GONE && c.taxi));
};

function isPlaces(L: Level, v: unknown): v is number[] {
  const inLot = (list: unknown[]): list is number[] => list.every((p, i) => fits(L, i, p));
  if (!Array.isArray(v) || v.length !== L.cars.length || !inLot(v)) return false;
  const taken = new Set(L.walls);
  return v.every((p, i) => {
    if (p === GONE) return true;
    return cellsOf(L, i, p).every((cell) => !taken.has(cell) && taken.add(cell).has(cell));
  });
}

function inOrder(L: Level, places: readonly number[]): boolean {
  return L.cars.every((c, i) => {
    const p = at(places, i);
    if (p === GONE) return true;
    const sameOrder = (start: number, now: number): boolean => c.start < start === p < now;
    const cars = L.cars.every((o, k) => {
      const q = at(places, k);
      return k === i || o.hor !== c.hor || o.line !== c.line || q === GONE || sameOrder(o.start, q);
    });
    return (
      cars &&
      L.walls.every((cell) => {
        const [line, along] = c.hor ? [Math.floor(cell / SIZE), cell % SIZE] : [cell % SIZE, Math.floor(cell / SIZE)];
        return line !== c.line || sameOrder(along, along);
      })
    );
  });
}

const isMove = (L: Level, v: unknown): v is Move =>
  Array.isArray(v) && v.length === 2 && isWhole(v[0]) && v[0] < L.cars.length && fits(L, v[0], v[1]);

export function read(v: unknown, L: Level): Position | null {
  if (!isRecord(v)) return null;
  const { pos, hist } = v;
  if (!isPlaces(L, pos) || !inOrder(L, pos) || !Array.isArray(hist) || !hist.every((m) => isMove(L, m))) return null;
  return { pos: [...pos], hist: hist.map(([i, from]: Move): Move => [i, from]) };
}
