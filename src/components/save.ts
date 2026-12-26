/** What the frame saves for each game. The format is the one of the first version: see wiki/concepts/saves.md. */
import { isRecord } from '../lib/util.ts';

export interface Save {
  level: number;
  max: number;
  won: number[];
  state: unknown;
  snd: boolean;
  seen: boolean;
  quiet: boolean;
  met: string[];
  opts: Record<string, boolean>;
  [older: string]: unknown;
}

const isLevel = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 1;

export function readSave(v: unknown, levels: number): Save {
  const old = isRecord(v) ? v : {};
  let level = Math.min(isLevel(old['level']) ? old['level'] : 1, levels);
  let max = Math.min(Math.max(isLevel(old['max']) ? old['max'] : 1, level), levels);
  const won = Array.isArray(old['won']) ? old['won'].filter(isLevel) : [];
  // Whoever finished every level before there were more goes on with the next one, unless they are playing one again.
  if (won.includes(max) && max < levels) {
    if (level === max && (old['state'] ?? null) === null) level++;
    max++;
  }
  const met = Array.isArray(old['met']) ? old['met'].filter((m) => typeof m === 'string') : [];
  const opts = isRecord(old['opts'])
    ? Object.fromEntries(Object.entries(old['opts']).map(([k, on]) => [k, on === true]))
    : {};
  const quiet = old['quiet'] === true;
  return {
    ...old,
    level,
    max,
    won,
    state: old['state'] ?? null,
    snd: !quiet,
    seen: old['seen'] === true,
    quiet,
    met,
    opts,
  };
}
