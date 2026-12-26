import type { Lesson } from '../../components/frame.ts';
import { ART } from './art.ts';

export const LESSONS: readonly Lesson[] = [
  {
    id: 'basics',
    title: 'Untangle the ropes',
    text: 'Move the ends until no ropes touch. Tap an end and then an empty hole, or drag it there.',
    art: ART.basics,
    from: 1,
  },
  { id: 'bolted', title: 'Iron plates', text: 'An end on an iron plate cannot move.', art: ART.bolted, from: 5 },
  {
    id: 'rest',
    title: 'No resting',
    text: "A rope cannot rest on another rope's end. A ring marks that end.",
    art: ART.rest,
    from: 7,
  },
  { id: 'short', title: 'Short ropes', text: 'A short rope only reaches nearby holes.', art: ART.short, from: 9 },
];
