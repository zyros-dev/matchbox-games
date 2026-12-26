import type { Lesson } from '../../components/frame.ts';
import { lessonArt } from './art.ts';
import { TILES } from './rules.ts';

export const LESSONS: readonly Lesson[] = [
  {
    id: 'basics',
    title: 'Build the island',
    text: 'Tap a space to place the tile from the tray. The number there is what it earns: reach the target by the last tile.',
    art: lessonArt('G', ['G', ''], 1),
    from: 1,
  },
  { id: 'village', title: 'Village', text: TILES.V.rule, art: lessonArt('V', ['F', 'G'], 3), from: 2 },
  { id: 'mill', title: 'New tile: mill', text: TILES.M.rule, art: lessonArt('M', ['F', 'G'], 1), from: 6 },
  { id: 'harbor', title: 'New tile: harbor', text: TILES.H.rule, art: lessonArt('H', ['V'], 3), from: 10 },
  { id: 'quarry', title: 'New tile: quarry', text: TILES.Q.rule, art: lessonArt('Q', ['^', 'V'], 1), from: 15 },
  { id: 'pasture', title: 'New tile: pasture', text: TILES.P.rule, art: lessonArt('P', ['', ''], 2), from: 20 },
  { id: 'lighthouse', title: 'New tile: lighthouse', text: TILES.L.rule, art: lessonArt('L', ['H'], 2), from: 26 },
  { id: 'market', title: 'New tile: market', text: TILES.K.rule, art: lessonArt('K', ['V', 'F'], 4), from: 33 },
];
