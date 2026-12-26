/** The games a player has starred, in the order they were starred. */
import { readJson, writeText } from '../../lib/util.ts';

const KEY = 'matchbox-favorites';

/** For browsers that refuse storage. */
let kept: readonly string[] = [];

export function readFavorites(v: unknown, known: readonly string[]): string[] {
  return Array.isArray(v) ? known.filter((id) => v.includes(id)).sort((a, b) => v.indexOf(a) - v.indexOf(b)) : [];
}

export function favorites(known: readonly string[]): string[] {
  return readFavorites(readJson(KEY) ?? kept, known);
}

/** Star a game, or take its star away. */
export function toggleFavorite(id: string, known: readonly string[]): void {
  const now = favorites(known);
  kept = now.includes(id) ? now.filter((x) => x !== id) : [...now, id];
  writeText(KEY, JSON.stringify(kept));
}
