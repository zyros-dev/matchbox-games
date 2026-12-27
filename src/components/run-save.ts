import { isRecord } from '../lib/util.ts';

export interface RunSave {
  best: number;
  runs: number;
  day: string;
  dayBest: number;
  daily: boolean;
  kept: unknown;
  quiet: boolean;
  seen: boolean;
  pull: number;
}

const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

const MOST_PULL = 2;
const readPull = (v: unknown): number => (typeof v === 'number' && v >= 1 / MOST_PULL && v <= MOST_PULL ? v : 1);

export function dayOf(date: Date): string {
  const two = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export const seedOfDay = (day: string): number => Number(day.replaceAll('-', ''));

export function readRunSave(v: unknown, today: string): RunSave {
  const old = isRecord(v) ? v : {};
  const same = old['day'] === today;
  const daily = old['daily'] === true;
  return {
    ...old,
    best: count(old['best']),
    runs: count(old['runs']),
    day: today,
    dayBest: same ? count(old['dayBest']) : 0,
    daily,
    kept: daily && !same ? null : (old['kept'] ?? null),
    quiet: old['quiet'] === true,
    seen: old['seen'] === true,
    pull: readPull(old['pull']),
  };
}
