import type { GameId } from './art.ts';

export interface Entry {
  readonly id: GameId;
  readonly name: string;
  readonly sleeve: string;
  /** Number of levels. Zero means endless. */
  readonly levels: number;
}

const RED = '#c93347';
const AMBER = '#ee9420';
const TEAL = '#148f83';
const BLUE = '#3355c9';
const VIOLET = '#7a3bc8';
const GREEN = '#4f9a28';

export const LIQUID: Entry = { id: 'liquid', name: 'Liquid sort', sleeve: RED, levels: 0 };

export const GROUPS: readonly { readonly title: string; readonly games: readonly Entry[] }[] = [
  {
    title: 'Sorting and logic',
    games: [
      { id: 'bookshelf', name: 'Bookshelf', sleeve: TEAL, levels: 48 },
      { id: 'parking', name: 'Parking jam', sleeve: AMBER, levels: 60 },
      { id: 'knots', name: 'Knots', sleeve: BLUE, levels: 2000 },
      { id: 'trainyard', name: 'Train yard', sleeve: VIOLET, levels: 48 },
      { id: 'lightbeam', name: 'Light beam', sleeve: RED, levels: 48 },
      { id: 'nighttrain', name: 'Night train', sleeve: AMBER, levels: 40 },
    ],
  },
  {
    title: 'Clues and placing',
    games: [
      { id: 'suitcase', name: 'Suitcase', sleeve: BLUE, levels: 48 },
      { id: 'terrarium', name: 'Terrarium', sleeve: GREEN, levels: 48 },
      { id: 'seating', name: 'Seating plan', sleeve: RED, levels: 42 },
    ],
  },
  {
    title: 'Words and numbers',
    games: [
      { id: 'wordladder', name: 'Word ladder', sleeve: AMBER, levels: 52 },
      { id: 'lettergarden', name: 'Letter garden', sleeve: TEAL, levels: 60 },
      { id: 'numbermerge', name: 'Number merge', sleeve: VIOLET, levels: 60 },
    ],
  },
  {
    title: 'Strategy',
    games: [
      { id: 'dungeon', name: 'One-room dungeon', sleeve: VIOLET, levels: 48 },
      { id: 'island', name: 'Island builder', sleeve: TEAL, levels: 48 },
      { id: 'ants', name: 'Ant colony', sleeve: RED, levels: 48 },
    ],
  },
];

export const ALL: readonly Entry[] = [LIQUID, ...GROUPS.flatMap((g) => g.games)];
