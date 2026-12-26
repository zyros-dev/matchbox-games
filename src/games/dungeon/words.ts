/** Everything the game says. Short enough for one line on a small phone. */
import type { Item, Kind } from './rules.ts';

export const NAME: Readonly<Record<Kind, string>> = {
  r: 'rat',
  a: 'archer',
  b: 'bat',
  t: 'troll',
  s: 'armor',
  w: 'witch',
};

export const TIP: Readonly<Record<Kind, string>> = {
  r: 'Rat: bites the tile beside it.',
  a: 'Archer: shoots in a straight line.',
  b: 'Bat: bites diagonally, over pits.',
  t: 'Troll: two hits. Its club is wide.',
  s: 'Armor: your blade cannot hurt it.',
  w: 'Witch: burns your tile and corners.',
};

export const FELL: Readonly<Record<Kind, string>> = {
  r: 'The rat bit you.',
  a: 'The archer shot you.',
  b: 'The bat bit you.',
  t: 'The troll clubbed you.',
  s: 'The armor struck you.',
  w: 'The witch burned you.',
};

export const ITEM: Readonly<Record<Item, { name: string; ask: string; none: string }>> = {
  k: { name: 'Boot', ask: 'Tap a monster beside you to kick it.', none: 'No monster is beside you.' },
  n: { name: 'Knife', ask: 'Tap the monster to throw at.', none: 'No clear throw from here.' },
  h: { name: 'Hook', ask: 'Tap the monster to pull in.', none: 'Nothing in line to pull.' },
  s: { name: 'Scroll', ask: 'Tap the monster to trade places with.', none: 'No monster to trade with.' },
};

const WAY = ['up', 'right', 'down', 'left'] as const;

/** A short line at the start of a few early levels. */
export const NUDGE: Readonly<Record<number, string>> = {
  1: 'Walk up to the rat and tap it.',
  3: 'Press Wait and let them come to you.',
  4: 'One strike a turn. Split up the rats.',
  5: 'Step off red and the bite misses.',
  7: 'Monsters cannot walk through bodies.',
};

/** What the hint says. `who` is the monster the move is aimed at. */
export function advice(kind: string, way: number, who: string | null): string {
  const to = WAY[way] ?? '';
  const words: Record<string, string> = {
    w: 'Tap Wait.',
    g: who === null ? `Step ${to}.` : `Strike the ${who}.`,
    k: `Kick the ${who ?? ''} ${to}.`,
    n: `Throw the knife at the ${who ?? ''}.`,
    h: `Hook the ${who ?? ''}.`,
    s: `Trade places with the ${who ?? ''}.`,
  };
  return words[kind] ?? '';
}
