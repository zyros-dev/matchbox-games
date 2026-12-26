import { at, isRecord } from '../../lib/util.ts';
import { LEVELS } from './levels.ts';
import { cellsOf, GONE, parse, type Level, type Move, type Position } from './rules.ts';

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

const isMove = (L: Level, v: unknown): v is Move =>
  Array.isArray(v) && v.length === 2 && isWhole(v[0]) && v[0] < L.cars.length && fits(L, v[0], v[1]);

export function read(v: unknown, level: number): Position | null {
  if (!isRecord(v)) return null;
  const L = parse(at(LEVELS, level - 1));
  const { pos, hist } = v;
  if (!isPlaces(L, pos) || !Array.isArray(hist) || !hist.every((m) => isMove(L, m))) return null;
  return { pos: [...pos], hist: hist.map(([i, from]: Move): Move => [i, from]) };
}
